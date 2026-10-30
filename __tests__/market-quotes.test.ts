import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/better-auth/auth', () => ({ getSession: vi.fn() }));
import { getLiveQuotes, getCompanyProfile, searchStocks } from '@/lib/actions/finnhub.actions';
import { getSession } from '@/lib/better-auth/auth';
import { QUOTE_TTL_SECONDS } from '@/lib/market-data';

describe('live quote provider routing', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('preserves ETF search type and uses adapter quotes for profiles and live prices', async () => {
        vi.mocked(getSession).mockResolvedValue({user:{id:'test-user'}} as Awaited<ReturnType<typeof getSession>>);
        const row={symbol:'510300.SS',description:'沪深300ETF华泰柏瑞',type:'ETF',exchange:'SSE'};
        const fetchMock=vi.fn().mockImplementation(async(url:string)=>new Response(JSON.stringify(
            url.includes('/search?')?{result:[row]}:{c:4.2,dp:1.25,currency:'CNY',name:row.description,exchange:'SSE',provider:'tencent'}
        ),{status:200}));
        vi.stubGlobal('fetch',fetchMock);
        expect(await searchStocks('510300')).toEqual([expect.objectContaining({symbol:row.symbol,name:row.description,type:'ETF',exchange:'SSE'})]);
        expect((await getLiveQuotes(['SSE:510300','159915.SZ']))['SSE:510300']).toMatchObject({c:4.2,currency:'CNY'});
        expect(await getCompanyProfile('510300.SS')).toMatchObject({name:row.description,currency:'CNY',exchange:'SSE'});
        expect(fetchMock.mock.calls.every(([url])=>String(url).includes('market-adapter:8000/'))).toBe(true);
    });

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
