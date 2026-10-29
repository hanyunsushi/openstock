import { Schema, model, models, type Model } from 'mongoose';
import type { ManualHolding } from '@/lib/holdings';
type Holding = ManualHolding & { userId: string };
const schema = new Schema<Holding>({
    userId: { type: String, required: true, index: true },
    symbol: { type: String, required: true },
    company: { type: String, required: true, maxlength: 160 },
    shares: { type: Number, required: true, min: Number.MIN_VALUE, max: 1e12, validate: Number.isFinite },
}, { timestamps: true });
schema.index({ userId: 1, symbol: 1 }, { unique: true });
export const Holding: Model<Holding> = models.Holding || model<Holding>('Holding', schema);
