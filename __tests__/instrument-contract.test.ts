import {describe, it, expect, vi, afterEach} from 'vitest';
import coverage from '@/market-adapter/coverage-cases.json';
import {MARKETS} from '@/lib/markets';
import cases from '@/market-adapter/instrument-cases.json';
import {identifyInstrument, rankSearchCandidates} from '@/lib/instruments';
import {validateQuote, bestQuote} from '@/lib/quote-quality';
import {normalizeHoldingSymbol} from '@/lib/holdings';
import {getBinancePublicQuote} from '@/lib/binance';

describe('shared instrument identity',()=>{
    it.each(cases)('$input resolves to $canonical', row=>{
        const item=identifyInstrument(row.input);
        expect(item?.canonical ?? null).toBe(row.canonical);
        expect(item?.market ?? null).toBe(row.market);
    });
    it('requires live coverage fixtures for every default native market symbol',()=>{
        const tested=new Set(coverage.securities.map(s=>identifyInstrument(s.query)!.canonical));
        for(const market of MARKETS.filter(m=>['us','cn','hk'].includes(m.id))) {
            for(const symbol of [...market.pulse.map(p=>p.symbol),...market.groups.flatMap(g=>g.symbols.map(([symbol])=>symbol))]) expect(tested.has(identifyInstrument(symbol)!.canonical),symbol).toBe(true);
        }
        expect(coverage.spotPairs).toEqual(expect.arrayContaining(MARKETS.find(m=>m.id==='crypto')!.pulse.map(p=>p.symbol.slice(8))));
    });
    it('uses the same identities in holdings and keeps unsupported instruments out',()=>{
        for(const row of cases) {
            if(row.canonical) expect(normalizeHoldingSymbol(row.input)).toBe(row.canonical);
            else expect(()=>normalizeHoldingSymbol(row.input)).toThrow();
        }
    });
    it('merges aliases and prioritizes exact identity, rejecting conflicting markets and types',()=>{
        const rows=[{symbol:'600519.SS',description:'贵州茅台',type:'Common Stock',exchange:'SSE'}, {symbol:'SSE:600519',description:'茅台',type:'Common Stock',exchange:'SSE'}, {symbol:'159632.SZ',description:'纳斯达克ETF华安',type:'ETF',exchange:'SZSE'}, {symbol:'VOD.L',description:'Vodafone',type:'Common Stock'}];
        expect(rankSearchCandidates('SSE:600519',rows).map(r=>r.symbol)).toEqual(['600519.SS']);
        expect(rankSearchCandidates('纳斯达克',rows)[0].symbol).toBe('159632.SZ');
        expect(rankSearchCandidates('NYSE:AAPL',[{symbol:'AAPL',description:'Apple',type:'Common Stock',exchange:'NASDAQ'}])).toEqual([]);
    });
});

describe('complete quote snapshots',()=>{
    afterEach(()=>vi.unstubAllGlobals());
    const quote=()=>({code:'600519',c:100,pc:98,d:2,dp:2/98*100,t:Math.floor(Date.now()/1000),currency:'CNY',exchange:'SSE',provider:'tencent'});
    it('requires identity, time, correct currency and coherent change at the web boundary',()=>{
        for(const change of [{code:'000001'},{currency:'USD'},{t:0},{dp:90},{d:undefined,pc:undefined,c:NaN}]) expect(validateQuote({...quote(),...change},'600519.SS','adapter')).toBeNull();
        expect(validateQuote({...quote(),d:undefined,dp:undefined},'SSE:600519','adapter')).toMatchObject({d:2,dp:2/98*100});
    });
    it('chooses a whole newer snapshot and preserves missing change instead of splicing sessions',()=>{
        const primary=quote(), backup={...quote(),c:101,t:primary.t+120,d:undefined,dp:undefined,pc:undefined,provider:'eastmoney'};
        expect(bestQuote(primary,backup)).toEqual(backup);
    });
    it('identifies Binance quote currency and rejects mismatched response identities',async()=>{
        expect(identifyInstrument('BINANCE:BTCUSDC')?.currency).toBe('USDC');
        expect(identifyInstrument('BINANCE:ETHBTC')?.currency).toBe('BTC');
        expect(identifyInstrument('BINANCE:BTCBOGUS')).toBeNull();
        const fetch=vi.fn().mockImplementation(async()=>Response.json({symbol:'BTCUSDC',lastPrice:'100',closeTime:Date.now(),priceChange:'',priceChangePercent:''}));vi.stubGlobal('fetch',fetch);
        expect(await getBinancePublicQuote('BINANCE:BTCUSDC')).toMatchObject({currency:'USDC',d:undefined,dp:undefined});
        expect(await getBinancePublicQuote('BINANCE:ETHBTC')).toBeNull();
    });
});
