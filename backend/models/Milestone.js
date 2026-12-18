import mongoose from 'mongoose';

// A single spend-threshold rule: "once a customer's lifetime completed-order spend
// reaches thresholdAmount, credit their wallet with giftAmount." Admin can configure
// any number of these (e.g. ₹50,000 → ₹2,500, ₹1,00,000 → ₹6,000, ...).
const tierSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, default: '' },
    thresholdAmount: { type: Number, required: true, min: 0 },
    giftAmount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const configSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    enabled: { type: Boolean, default: false },
    tiers: { type: [tierSchema], default: [] },
  },
  { timestamps: true }
);

export const MilestoneConfig = mongoose.models.MilestoneConfig || mongoose.model('MilestoneConfig', configSchema);
