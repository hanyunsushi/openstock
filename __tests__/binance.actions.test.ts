import { beforeEach, describe, expect, it, vi } from 'vitest';

const requireUserId = vi.fn();
vi.mock('@/lib/better-auth/auth', () => ({ requireUserId: () => requireUserId() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/database/mongoose', () => ({ connectToDatabase: vi.fn().mockResolvedValue({}) }));

const findOne = vi.fn();
const findOneAndUpdate = vi.fn();
const deleteOne = vi.fn();
vi.mock('@/database/models/binance-connection.model', () => ({
    BinanceConnection: {
        findOne: (...args: unknown[]) => findOne(...args),
        findOneAndUpdate: (...args: unknown[]) => findOneAndUpdate(...args),
        deleteOne: (...args: unknown[]) => deleteOne(...args),
    },
}));

const encryptBinanceCredentials = vi.fn();
const verifyBinanceReadOnlyCredentials = vi.fn();
const getBinancePortfolio = vi.fn();
vi.mock('@/lib/binance-credentials', () => ({
    encryptBinanceCredentials: (...args: unknown[]) => encryptBinanceCredentials(...args),
    validateBinanceCredentials: (input: unknown) => input,
}));
vi.mock('@/lib/binance', () => ({
    verifyBinanceReadOnlyCredentials: (...args: unknown[]) => verifyBinanceReadOnlyCredentials(...args),
    getBinancePortfolio: (...args: unknown[]) => getBinancePortfolio(...args),
}));

import { disconnectBinance, getBinancePortfolioForCurrentUser, saveBinanceConnection } from '@/lib/actions/binance.actions';

const encrypted = { ciphertext: 'encrypted', iv: 'iv', authTag: 'tag', version: 1 as const };
const storedConnection = { userId: 'user-a', ...encrypted, maskedApiKey: 'abcd…wxyz', lastVerifiedAt: new Date() };

function queryReturning(value: unknown) {
    return { select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(value) };
}

describe('Binance server actions are scoped to the authenticated user', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        requireUserId.mockResolvedValue('user-a');
        findOne.mockReturnValue(queryReturning(storedConnection));
        findOneAndUpdate.mockResolvedValue(storedConnection);
        deleteOne.mockResolvedValue({ deletedCount: 1 });
        encryptBinanceCredentials.mockReturnValue(encrypted);
        verifyBinanceReadOnlyCredentials.mockResolvedValue(true);
        getBinancePortfolio.mockResolvedValue({ assets: [], totalEstimatedUsdt: 0, asOf: new Date().toISOString(), source: 'Binance Spot' });
    });

    it('reads only the current user’s encrypted connection for portfolio requests', async () => {
        await getBinancePortfolioForCurrentUser();
        expect(findOne).toHaveBeenCalledWith({ userId: 'user-a' });
        expect(getBinancePortfolio).toHaveBeenCalledWith(storedConnection, 'user-a');
    });

    it('writes and disconnects only the current user’s connection', async () => {
        await saveBinanceConnection({ apiKey: 'k'.repeat(20), apiSecret: 's'.repeat(20), userId: 'attacker' });
        expect(findOneAndUpdate).toHaveBeenCalledWith(
            { userId: 'user-a' },
            expect.objectContaining({ userId: 'user-a', ...encrypted }),
            expect.any(Object),
        );

        await disconnectBinance();
        expect(deleteOne).toHaveBeenCalledWith({ userId: 'user-a' });
    });

    it('rejects unauthenticated access before reading private data', async () => {
        requireUserId.mockRejectedValue(new Error('Unauthorized'));
        await expect(getBinancePortfolioForCurrentUser()).rejects.toThrow('Unauthorized');
        expect(findOne).not.toHaveBeenCalled();
    });
});
