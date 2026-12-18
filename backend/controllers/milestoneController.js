import User from '../models/User.js';
import { MilestoneConfig } from '../models/Milestone.js';
import { getMilestoneConfig, getQualifyingSpend, tierTransactionId } from '../services/milestones.js';

const id = (user) => String(user._id);

/**
 * @desc    The signed-in customer's progress toward every configured spend milestone
 * @route   GET /api/milestones/me
 * @access  Private
 */
export const myMilestoneProgress = async (req, res, next) => {
  try {
    const userId = id(req.user);
    const config = await getMilestoneConfig();
    const totalSpend = await getQualifyingSpend(userId);
    const user = await User.findById(userId).select('walletTransactionIds').lean();
    const claimedIds = new Set(user?.walletTransactionIds || []);

    const tiers = [...(config.tiers || [])]
      .sort((a, b) => Number(a.thresholdAmount) - Number(b.thresholdAmount))
      .map((tier) => ({
        ...tier,
        claimed: claimedIds.has(tierTransactionId(userId, tier.id)),
        reached: totalSpend >= Number(tier.thresholdAmount || 0),
      }));
    const nextTier = tiers.find((t) => !t.reached) || null;

    res.json({
      success: true,
      data: {
        enabled: Boolean(config.enabled) && tiers.length > 0,
        totalSpend,
        tiers,
        nextTier: nextTier
          ? { ...nextTier, remainingAmount: Math.max(0, Number(nextTier.thresholdAmount) - totalSpend) }
          : null,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Read the admin-configured milestone tiers
 * @route   GET /api/admin/milestones/config
 * @access  Admin
 */
export const adminGetMilestoneConfig = async (_req, res, next) => {
  try {
    const config = await getMilestoneConfig();
    res.json({ success: true, data: config });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Replace the milestone tiers / enabled flag
 * @route   PUT /api/admin/milestones/config
 * @access  Admin
 */
export const adminSaveMilestoneConfig = async (req, res, next) => {
  try {
    const enabled = Boolean(req.body?.enabled);
    const tiers = Array.isArray(req.body?.tiers) ? req.body.tiers : [];
    for (const tier of tiers) {
      if (!tier?.id || !Number.isFinite(Number(tier.thresholdAmount)) || Number(tier.thresholdAmount) <= 0) {
        return res.status(400).json({ success: false, message: 'Each tier needs a purchase amount greater than 0' });
      }
      if (!Number.isFinite(Number(tier.giftAmount)) || Number(tier.giftAmount) < 0) {
        return res.status(400).json({ success: false, message: 'Each tier needs a valid gift amount' });
      }
    }
    const config = await MilestoneConfig.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          enabled,
          tiers: tiers.map((t) => ({
            id: String(t.id),
            label: String(t.label || ''),
            thresholdAmount: Number(t.thresholdAmount),
            giftAmount: Number(t.giftAmount),
          })),
        },
        $setOnInsert: { key: 'default' },
      },
      { upsert: true, new: true, runValidators: true }
    );
    res.json({ success: true, data: config });
  } catch (error) {
    next(error);
  }
};
