'use server';

import { revalidatePath } from 'next/cache';
import { connectToDatabase } from '@/database/mongoose';
import { BinanceConnection } from '@/database/models/binance-connection.model';
import { encryptBinanceCredentials, validateBinanceCredentials } from '@/lib/binance-credentials';
import { getBinancePortfolio, verifyBinanceReadOnlyCredentials } from '@/lib/binance';
import { requireUserId } from '@/lib/better-auth/auth';

export async function getBinanceConnectionSummary() {
    const userId = await requireUserId();
    await connectToDatabase();
    const connection = await BinanceConnection.findOne({ userId }).select('maskedApiKey lastVerifiedAt updatedAt').lean();
    if (!connection) return null;
    return {
        maskedApiKey: connection.maskedApiKey,
        lastVerifiedAt: new Date(connection.lastVerifiedAt).toISOString(),
    };
}

export async function saveBinanceConnection(input: unknown) {
    const userId = await requireUserId();
    let encrypted;
    let apiKey: string;
    try {
        const credentials = validateBinanceCredentials(input);
        apiKey = credentials.apiKey;
        encrypted = encryptBinanceCredentials(credentials, userId);
        await verifyBinanceReadOnlyCredentials(encrypted, userId);
    } catch (error) {
        return {
            success: false as const,
            error: error instanceof Error ? error.message : 'Could not verify the Binance read-only key.',
        };
    }

    try {
        await connectToDatabase();
        await BinanceConnection.findOneAndUpdate(
            { userId },
            {
                userId,
                ...encrypted,
                maskedApiKey: `${apiKey.slice(0, 4)}…${apiKey.slice(-4)}`,
                lastVerifiedAt: new Date(),
            },
            { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
        );
        revalidatePath('/profile');
        revalidatePath('/portfolio');
        return { success: true as const, maskedApiKey: `${apiKey.slice(0, 4)}…${apiKey.slice(-4)}` };
    } catch {
        return { success: false as const, error: 'The verified Binance key could not be saved.' };
    }
}

export async function disconnectBinance() {
    const userId = await requireUserId();
    try {
        await connectToDatabase();
        await BinanceConnection.deleteOne({ userId });
        revalidatePath('/profile');
        revalidatePath('/portfolio');
        return { success: true as const };
    } catch {
        return { success: false as const, error: 'Could not disconnect this Binance account.' };
    }
}

export async function getBinancePortfolioForCurrentUser() {
    const userId = await requireUserId();
    await connectToDatabase();
    const connection = await BinanceConnection.findOne({ userId })
        .select('+ciphertext +iv +authTag version')
        .lean();
    if (!connection) return { connected: false as const };
    const { assets, totalEstimatedUsdt, asOf, source } = await getBinancePortfolio(connection, userId);
    return { connected: true as const, assets, totalEstimatedUsdt, asOf, source };
}
