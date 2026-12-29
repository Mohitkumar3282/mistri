import User from '../models/User.js';
import { PartnerCode } from '../models/PartnerCode.js';
import { generatePartnerCode, lookupPartnerCodeForOrder } from '../services/partnerCodes.js';

/**
 * @desc    A signed-in customer checks a partner code before placing an order
 * @route   GET /api/partner-codes/validate?code=XXX
 * @access  Private
 */
export const validatePartnerCode = async (req, res, next) => {
  try {
    const snapshot = await lookupPartnerCodeForOrder({ code: req.query.code, customerId: String(req.user._id) });
    if (!snapshot) return res.status(400).json({ success: false, message: 'Enter a partner code' });
    res.json({
      success: true,
      data: {
        code: snapshot.partnerCode,
        minOrderValue: snapshot.partnerCodeMinOrderValue,
        commissionPercent: snapshot.partnerCommissionPercent,
      },
    });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    next(error);
  }
};

/**
 * @desc    List every partner code the admin has created
 * @route   GET /api/admin/partner-codes
 * @access  Admin
 */
export const adminListPartnerCodes = async (_req, res, next) => {
  try {
    const codes = await PartnerCode.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: codes });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new partner code for a service partner's account
 * @route   POST /api/admin/partner-codes
 * @access  Admin
 */
export const adminCreatePartnerCode = async (req, res, next) => {
  try {
    const { ownerUserId, commissionPercent, minOrderValue, note } = req.body || {};
    if (!ownerUserId) return res.status(400).json({ success: false, message: 'Choose which account owns this code' });
    const percent = Number(commissionPercent);
    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) {
      return res.status(400).json({ success: false, message: 'Commission must be a percentage between 0 and 100' });
    }
    const owner = await User.findById(ownerUserId).select('name phone').lean();
    if (!owner) return res.status(404).json({ success: false, message: 'That account was not found' });

    let code = String(req.body?.code || '').trim().toUpperCase();
    if (code) {
      if (await PartnerCode.exists({ code })) {
        return res.status(400).json({ success: false, message: 'That code is already in use' });
      }
    } else {
      code = await generatePartnerCode(owner.name);
    }

    const created = await PartnerCode.create({
      code,
      ownerUserId: String(owner._id),
      ownerName: owner.name || '',
      commissionPercent: percent,
      minOrderValue: Math.max(0, Number(minOrderValue) || 0),
      note: note || '',
    });
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ success: false, message: 'That code is already in use' });
    next(error);
  }
};

/**
 * @desc    Update a partner code's terms or active state
 * @route   PUT /api/admin/partner-codes/:code
 * @access  Admin
 */
export const adminUpdatePartnerCode = async (req, res, next) => {
  try {
    const update = {};
    if (req.body?.commissionPercent !== undefined) {
      const percent = Number(req.body.commissionPercent);
      if (!Number.isFinite(percent) || percent <= 0 || percent > 100) {
        return res.status(400).json({ success: false, message: 'Commission must be a percentage between 0 and 100' });
      }
      update.commissionPercent = percent;
    }
    if (req.body?.minOrderValue !== undefined) update.minOrderValue = Math.max(0, Number(req.body.minOrderValue) || 0);
    if (req.body?.isActive !== undefined) update.isActive = Boolean(req.body.isActive);
    if (req.body?.note !== undefined) update.note = String(req.body.note);

    const updated = await PartnerCode.findOneAndUpdate(
      { code: String(req.params.code).toUpperCase() },
      { $set: update },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Partner code not found' });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a partner code (already-earned commissions are not reversed)
 * @route   DELETE /api/admin/partner-codes/:code
 * @access  Admin
 */
export const adminDeletePartnerCode = async (req, res, next) => {
  try {
    const deleted = await PartnerCode.findOneAndDelete({ code: String(req.params.code).toUpperCase() });
    if (!deleted) return res.status(404).json({ success: false, message: 'Partner code not found' });
    res.json({ success: true, data: deleted });
  } catch (error) {
    next(error);
  }
};
