import mongoose from 'mongoose';

// A code the admin hands to a service partner (e.g. a plumber or electrician), who can
// then pass it on to their own customers. Whenever someone else places a qualifying
// order using the code, the partner (ownerUserId) - not the customer who placed the
// order - gets a percentage of that order credited to their wallet. Unlike a coupon,
// this never discounts the buyer's order; it only pays the partner a commission.
const partnerCodeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    ownerUserId: { type: String, required: true, index: true },
    ownerName: { type: String, default: '' },
    commissionPercent: { type: Number, required: true, min: 0, max: 100 },
    minOrderValue: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    note: { type: String, default: '' },
    usageCount: { type: Number, default: 0 },
    totalCommissionPaid: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const PartnerCode = mongoose.models.PartnerCode || mongoose.model('PartnerCode', partnerCodeSchema);
