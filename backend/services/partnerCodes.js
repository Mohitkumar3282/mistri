import crypto from 'crypto';
import User from '../models/User.js';
import { PartnerCode } from '../models/PartnerCode.js';
import { WalletTransaction } from '../models/Referral.js';

const number = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const generatePartnerCode = async (ownerName = 'PARTNER') => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = `${String(ownerName).replace(/[^a-z]/gi, '').slice(0, 4).toUpperCase() || 'PTNR'}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    if (!(await PartnerCode.exists({ code }))) return code;
  }
  throw new Error('Could not generate a unique partner code');
};

/**
 * Looks up a partner code a customer typed in at checkout and returns the snapshot of
 * terms (commission %, minimum order value, owner) to store on the order itself - so a
 * later admin edit to the code can never change what an already-placed order owes.
 */
export const lookupPartnerCodeForOrder = async ({ code, customerId }) => {
  if (!code) return null;
  const cleanCode = String(code).trim().toUpperCase();
  const partnerCode = await PartnerCode.findOne({ code: cleanCode }).lean();
  if (!partnerCode) throw Object.assign(new Error('This partner code was not recognized'), { status: 400 });
  if (partnerCode.isActive === false) throw Object.assign(new Error('This partner code is no longer active'), { status: 400 });
  if (String(partnerCode.ownerUserId) === String(customerId)) {
    throw Object.assign(new Error('You cannot use your own partner code'), { status: 400 });
  }
  return {
    partnerCode: partnerCode.code,
    partnerCodeOwnerId: partnerCode.ownerUserId,
    partnerCommissionPercent: number(partnerCode.commissionPercent),
    partnerCodeMinOrderValue: number(partnerCode.minOrderValue),
  };
};

// Same "actually completed" definition the referral and milestone programs use, so a
// cancelled or refunded order can never earn (or, once credited, keep) a commission.
const completedSuccessfully = (order) => {
  const status = String(order.statusCode || order.status || '').toLowerCase();
  const payment = String(order.paymentStatus || order.payment?.status || '').toLowerCase();
  return (
    ['completed', 'delivered', 'successful', 'complete'].includes(status) &&
    !/cancel|fail|refund/.test(`${status} ${payment}`) &&
    !/failed|refund|cancel/.test(payment)
  );
};

const isRefundedOrCancelled = (order) => {
  const state = `${String(order.statusCode || '')} ${String(order.status || '')} ${String(order.paymentStatus || '')} ${String(order.payment?.status || '')}`.toLowerCase();
  return /refund|cancel/.test(state);
};

/**
 * Called whenever an order is created or changes status (see orderController.js). Pays
 * the partner code's owner a one-time commission once the order that used their code
 * actually completes, reversing it if the order is later cancelled or refunded.
 */
export const processPartnerCodeCommission = async (order) => {
  const ownerUserId = order.partnerCodeOwnerId ? String(order.partnerCodeOwnerId) : '';
  if (!ownerUserId) return;
  const orderId = String(order.id || order.orderNumber || order._id);
  const transactionId = `PARTNER-${orderId}`;

  if (isRefundedOrCancelled(order)) {
    const existing = await WalletTransaction.findOne({ transactionId, status: 'Credited' }).lean();
    if (!existing) return;
    const reversalId = `${transactionId}-REV`;
    const reversed = await User.findOneAndUpdate(
      { _id: ownerUserId, walletTransactionIds: { $ne: reversalId } },
      { $inc: { walletBalance: -Math.abs(existing.amount) }, $addToSet: { walletTransactionIds: reversalId } },
      { new: true }
    ).select('walletBalance').lean();
    if (!reversed) return;
    await WalletTransaction.create({
      transactionId: reversalId,
      userId: ownerUserId,
      orderId,
      type: 'reversal',
      status: 'Reversed',
      amount: -Math.abs(existing.amount),
      balanceAfter: reversed.walletBalance,
      description: `Partner code ${order.partnerCode} commission reversed (order ${orderId} cancelled/refunded)`,
    });
    await WalletTransaction.updateOne({ transactionId }, { $set: { status: 'Reversed' } });
    return;
  }

  if (!completedSuccessfully(order)) return;
  const orderValue = number(order.grandTotal || order.total);
  const minOrderValue = number(order.partnerCodeMinOrderValue);
  if (orderValue < minOrderValue) return;
  const commissionPercent = number(order.partnerCommissionPercent);
  const amount = Math.round(orderValue * (commissionPercent / 100));
  if (!(amount > 0)) return;

  const credited = await User.findOneAndUpdate(
    { _id: ownerUserId, walletTransactionIds: { $ne: transactionId } },
    { $inc: { walletBalance: amount }, $addToSet: { walletTransactionIds: transactionId } },
    { new: true }
  ).select('walletBalance').lean();
  if (!credited) return; // already credited for this order

  await WalletTransaction.create({
    transactionId,
    userId: ownerUserId,
    orderId,
    type: 'partner_commission',
    status: 'Credited',
    amount,
    balanceAfter: credited.walletBalance,
    description: `Partner code ${order.partnerCode} commission: ${commissionPercent}% of ₹${orderValue.toLocaleString('en-IN')} order (${orderId})`,
  });
  await PartnerCode.updateOne({ code: order.partnerCode }, { $inc: { usageCount: 1, totalCommissionPaid: amount } });
};
