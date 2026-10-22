import { Schema, model, models, type Document, type Model } from 'mongoose';

export interface BinanceConnectionDocument extends Document {
    userId: string;
    ciphertext: string;
    iv: string;
    authTag: string;
    version: 1;
    maskedApiKey: string;
    lastVerifiedAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

const BinanceConnectionSchema = new Schema<BinanceConnectionDocument>(
    {
        userId: { type: String, required: true, unique: true, index: true },
        ciphertext: { type: String, required: true, select: false },
        iv: { type: String, required: true, select: false },
        authTag: { type: String, required: true, select: false },
        version: { type: Number, required: true, default: 1 },
        maskedApiKey: { type: String, required: true },
        lastVerifiedAt: { type: Date, required: true },
    },
    { timestamps: true },
);

export const BinanceConnection: Model<BinanceConnectionDocument> =
    (models?.BinanceConnection as Model<BinanceConnectionDocument>) ||
    model<BinanceConnectionDocument>('BinanceConnection', BinanceConnectionSchema);
