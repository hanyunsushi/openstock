import { beforeEach, describe, expect, it, vi } from 'vitest';

const getSession = vi.fn();
vi.mock('@/lib/better-auth/auth', () => ({ getSession: () => getSession() }));
const connectToDatabase = vi.fn();
vi.mock('@/database/mongoose', () => ({ connectToDatabase: () => connectToDatabase() }));

const findOne = vi.fn();
vi.mock('@/database/models/binance-connection.model', () => ({ BinanceConnection: { findOne: (...args: unknown[]) => findOne(...args) } }));
const getBinancePortfolio = vi.fn();
vi.mock('@/lib/binance', () => ({ getBinancePortfolio: (...args: unknown[]) => getBinancePortfolio(...args) }));

import { GET } from '@/app/api/binance/portfolio/route';

function connectionQuery(value: unknown) {
    return { select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(value) };
}

describe('Binance portfolio HTTP route', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getSession.mockResolvedValue({ user: { id: 'user-a' } });
        connectToDatabase.mockResolvedValue({});
        findOne.mockReturnValue(connectionQuery({ userId: 'user-a', ciphertext: 'private', iv: 'iv', authTag: 'tag', version: 1 }));
        getBinancePortfolio.mockResolvedValue({ assets: [], totalEstimatedUsdt: 0, asOf: '2026-10-21T00:00:00.000Z', source: 'Binance Spot' });
    });

    it('rejects anonymous requests before connecting to the database', async () => {
        getSession.mockResolvedValue(null);
        const response = await GET();
        expect(response.status).toBe(401);
        expect(response.headers.get('Cache-Control')).toContain('no-store');
        expect(connectToDatabase).not.toHaveBeenCalled();
    });

    it('loads only the authenticated user’s connection and marks the response private', async () => {
        const response = await GET();
        expect(findOne).toHaveBeenCalledWith({ userId: 'user-a' });
        expect(getBinancePortfolio).toHaveBeenCalledWith(expect.objectContaining({ userId: 'user-a' }), 'user-a');
        expect(response.headers.get('Cache-Control')).toBe('private, no-store, max-age=0');
        expect(await response.json()).toEqual(expect.objectContaining({ assets: [], source: 'Binance Spot' }));
    });
    it('returns partial-account coverage without credentials or provider error details', async () => {
        getBinancePortfolio.mockResolvedValue({assets:[],accounts:[{account:'funding',status:'unavailable',error:'access'}],futuresPositions:[],partial:true,warnings:['Some Binance accounts could not be read. The total includes retrieved accounts only.'],source:'Binance'});
        const response=await GET();expect(response.status).toBe(200);expect(await response.json()).toMatchObject({partial:true,accounts:[{account:'funding',status:'unavailable',error:'access'}]});expect(response.headers.get('Cache-Control')).toContain('no-store');
    });

});
