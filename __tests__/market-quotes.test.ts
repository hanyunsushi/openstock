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
            url.includes('/search?')?{result:[row]}:{code:'510300',t:Math.floor(Date.now()/1000),c:4.2,dp:1.25,currency:'CNY',name:row.description,exchange:'SSE',provider:'tencent'}
        ),{status:200}));
        vi.stubGlobal('fetch',fetchMock);
        expect(await searchStocks('510300')).toEqual([expect.objectContaining({symbol:row.symbol,name:row.description,type:'ETF',exchange:'SSE'})]);
        expect((await getLiveQuotes(['SSE:510300','159915.SZ']))['SSE:510300']).toMatchObject({c:4.2,currency:'CNY'});
        expect(await getCompanyProfile('510300.SS')).toMatchObject({name:row.description,currency:'CNY',exchange:'SSE'});
        expect(fetchMock.mock.calls.every(([url])=>String(url).includes('market-adapter:8000/'))).toBe(true);
    });

    it('uses public Binance quotes in the same batch path as other supported symbols', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
            symbol:'BTCUSDT', lastPrice: '67000',
            priceChange: '1000',
            priceChangePercent: '1.5',
            highPrice: '68000',
            lowPrice: '65000',
            openPrice: '66000',
            prevClosePrice: '66000',
            closeTime: Date.now(),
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

describe('US stock quote fallback',()=>{
    afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.restoreAllMocks();});
    const quote={code:'AAPL',t:Math.floor(Date.now()/1000),c:348.91,dp:1.48,currency:'USD',name:'Apple Inc.',exchange:'NASDAQ',marketCap:5092055344000,delayed:true,provider:'tencent'};
    it('uses the adapter for US prices and profiles when Finnhub is not configured',async()=>{
        vi.resetModules();vi.stubEnv('FINNHUB_API_KEYS','');
        const fetchMock=vi.fn().mockImplementation(async()=>Response.json(quote));vi.stubGlobal('fetch',fetchMock);
        const actions=await import('@/lib/actions/finnhub.actions');
        expect((await actions.getLiveQuotes(['AAPL'])).AAPL).toMatchObject({dp:1.48,currency:'USD',delayed:true});
        expect(await actions.getCompanyProfile('AAPL')).toMatchObject({name:'Apple Inc.',exchange:'NASDAQ',marketCapitalization:5092055.344});
        expect(fetchMock.mock.calls.every(([url])=>String(url).includes('market-adapter:8000/quote?symbol=AAPL'))).toBe(true);
    });
    it.each([503,200])('falls back when configured Finnhub fails or returns an empty quote (%s)',async status=>{
        vi.resetModules();vi.stubEnv('FINNHUB_API_KEYS','test-key');vi.spyOn(console,'error').mockImplementation(()=>{});
        const fetchMock=vi.fn(async(url:string)=>url.startsWith('https://finnhub.io')?Response.json({c:0,dp:0},{status}):Response.json(quote));vi.stubGlobal('fetch',fetchMock);
        const actions=await import('@/lib/actions/finnhub.actions');
        expect((await actions.getLiveQuotes(['AAPL'])).AAPL).toMatchObject({c:348.91,dp:1.48,provider:'tencent'});
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    it('keeps successful Finnhub stock quotes as the primary source',async()=>{
        vi.resetModules();vi.stubEnv('FINNHUB_API_KEYS','test-key');
        const fetchMock=vi.fn().mockResolvedValue(Response.json({c:350,pc:350/1.02,d:350-350/1.02,dp:2,t:Math.floor(Date.now()/1000)}));vi.stubGlobal('fetch',fetchMock);
        const actions=await import('@/lib/actions/finnhub.actions');
        expect((await actions.getLiveQuotes(['AAPL'])).AAPL).toMatchObject({c:350,dp:2});
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0][0]).toContain('https://finnhub.io');
    });
});

describe('source failure semantics',()=>{
    afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.unstubAllEnvs();vi.restoreAllMocks();});
    it('does not present a source outage as an empty search',async()=>{
        vi.resetModules();vi.stubEnv('FINNHUB_API_KEYS','');vi.spyOn(console,'error').mockImplementation(()=>{});
        vi.stubGlobal('fetch',vi.fn().mockImplementation(async()=>Response.json({}, {status:503})));
        const auth=await import('@/lib/better-auth/auth');vi.mocked(auth.getSession).mockResolvedValue({user:{id:'test'}} as Awaited<ReturnType<typeof auth.getSession>>);
        const actions=await import('@/lib/actions/finnhub.actions');
        await expect(actions.searchStocks('159632')).rejects.toThrow('temporarily unavailable');
    });
    it('expires fallback prices by the original fetch time instead of renewing them forever',async()=>{
        vi.resetModules();vi.stubEnv('FINNHUB_API_KEYS','test');vi.spyOn(console,'error').mockImplementation(()=>{});
        vi.useFakeTimers();const now=Date.now();vi.setSystemTime(now);
        let healthy=true;
        vi.stubGlobal('fetch',vi.fn().mockImplementation(async(url:string)=>url.startsWith('https://finnhub.io') && healthy
            ? Response.json({c:100,pc:98,d:2,dp:2/98*100,t:Math.floor(now/1000)}) : Response.json({}, {status:503})));
        const actions=await import('@/lib/actions/finnhub.actions');
        const first=await actions.getQuote('AAPL',15);expect(first?.c).toBe(100);
        healthy=false;vi.setSystemTime(now+16_000);
        expect(await actions.getQuote('AAPL',15)).toMatchObject({stale:true,fetchedAt:first?.fetchedAt});
        vi.setSystemTime(now+601_000);
        expect(await actions.getQuote('AAPL',15)).toBeNull();
    });
});
