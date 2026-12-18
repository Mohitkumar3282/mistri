import Order from '../models/Order.js';
import User from '../models/User.js';
import { WalletTransaction } from '../models/Referral.js';
import { MilestoneConfig } from '../models/Milestone.js';

export const getMilestoneConfig = async () =>
  (
    await MilestoneConfig.findOneAndUpdate(
      { key: 'default' },
      { $setOnInsert: { key: 'default' } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  ).toObject();

// Same "actually completed" definition the referral program uses, so a cancelled or
// refunded order can never count toward (or, once credited, revoke) a gift.
const completedSuccessfully = (order) => {
  const status = String(order.statusCode || order.status || '').toLowerCase();
  const payment = String(order.paymentStatus || order.payment?.status || '').toLowerCase();
  return (
    ['completed', 'delivered', 'successful', 'complete'].includes(status) &&
    !/cancel|fail|refund/.test(`${status} ${payment}`) &&
    !/failed|refund|cancel/.test(payment)
  );
};

export const getQualifyingSpend = async (userId) => {
  const orders = await Order.find({ userId: String(userId) })
    .select('statusCode status paymentStatus payment grandTotal total')
    .lean();
  return orders.filter(completedSuccessfully).reduce((sum, o) => sum + Number(o.grandTotal || o.total || 0), 0);
};

export const tierTransactionId = (userId, tierId) => `MILESTONE-${userId}-${tierId}`;

// Called whenever an order is created or changes status (see orderController.js). Walks
// every configured tier in ascending threshold order and credits the wallet for any tier
// the customer's total qualifying spend has now reached and hasn't already been paid for
// - idempotent via the same walletTransactionIds guard the referral program uses, so a
// retried/duplicate status update can never double-credit a tier.
export const processMilestoneRewards = async (order) => {
  const userId = String(order.userId || '');
  if (!userId) return;
  if (!completedSuccessfully(order)) return;

  const config = await getMilestoneConfig();
  if (!config.enabled || !config.tiers?.length) return;

  const totalSpend = await getQualifyingSpend(userId);
  const tiers = [...config.tiers].sort((a, b) => Number(a.thresholdAmount) - Number(b.thresholdAmount));

  for (const tier of tiers) {
    if (totalSpend < Number(tier.thresholdAmount || 0)) continue;
    const amount = Number(tier.giftAmount || 0);
    if (!(amount > 0)) continue;
    const transactionId = tierTransactionId(userId, tier.id);
    const credited = await User.findOneAndUpdate(
      { _id: userId, walletTransactionIds: { $ne: transactionId } },
      { $inc: { walletBalance: amount }, $addToSet: { walletTransactionIds: transactionId } },
      { new: true }
    )
      .select('walletBalance')
      .lean();
    if (!credited) continue; // this tier was already credited for this customer
    await WalletTransaction.create({
      transactionId,
      userId,
      type: 'milestone_reward',
      status: 'Credited',
      amount,
      balanceAfter: credited.walletBalance,
      description: tier.label
        ? `Purchase milestone gift: ${tier.label}`
        : `Purchase milestone gift (₹${tier.thresholdAmount} spent)`,
    });
  }
};
