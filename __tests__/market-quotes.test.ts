import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/better-auth/auth', () => ({ getSession: vi.fn() }));
import { getLiveQuotes } from '@/lib/actions/finnhub.actions';
import { QUOTE_TTL_SECONDS } from '@/lib/market-data';

describe('live quote provider routing', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('uses public Binance quotes in the same batch path as other supported symbols', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
            lastPrice: '67000',
            priceChange: '1000',
            priceChangePercent: '1.5',
            highPrice: '68000',
            lowPrice: '65000',
            openPrice: '66000',
            prevClosePrice: '66000',
            closeTime: 1_792_588_800_000,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        vi.stubGlobal('fetch', fetchMock);

        const quotes = await getLiveQuotes(['BINANCE:BTCUSDT']);

        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringContaining('/api/v3/ticker/24hr?symbol=BTCUSDT'),
            expect.objectContaining({ next: { revalidate: QUOTE_TTL_SECONDS } }),
        );
        expect(quotes['BINANCE:BTCUSDT']).toEqual(expect.objectContaining({
            c: 67000,
            dp: 1.5,
            currency: 'USDT',
            provider: 'binance',
        }));
    });
});
