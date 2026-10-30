import {describe,expect,it} from 'vitest';
import {normalizeHoldingSymbol,parseHolding,valueManualHoldings,layoutHoldings} from '@/lib/holdings';
import {marketPalette,parseMarketColors} from '@/lib/market-colors';
describe('manual holding input and valuation',()=>{
    it('canonicalizes share symbols without merging share classes or accepting paths',()=>{
        expect(normalizeHoldingSymbol('600519.SS')).toBe('SSE:600519');
        expect(normalizeHoldingSymbol('0700.HK')).toBe('HKEX:00700');
        expect(normalizeHoldingSymbol('HKEX:700')).toBe('HKEX:00700');
        expect(normalizeHoldingSymbol('NASDAQ:AAPL')).toBe('AAPL');
        expect(normalizeHoldingSymbol('BRK.B')).toBe('BRK.B');
        for(const value of ['../../users','BINANCE:BTCUSDT','SSE:000001','SZSE:600519',''])expect(()=>normalizeHoldingSymbol(value)).toThrow();
    });
    it('rejects nonnumeric, zero, negative and nonfinite shares; allows fractional holdings',()=>{
        for(const shares of ['12',null,NaN,Infinity,0,-1,1e20])expect(()=>parseHolding({symbol:'AAPL',company:'Apple',shares})).toThrow();
        expect(parseHolding({symbol:' aapl ',company:'Apple',shares:0.125})).toEqual({symbol:'AAPL',company:'Apple',shares:0.125});
    });
    it('accepts both ETF exchanges and values shares using the CNY quote',()=>{
        const sh=parseHolding({symbol:'510300.SS',company:'沪深300ETF',shares:1000});
        const sz=parseHolding({symbol:'159915.CN',company:'创业板ETF',shares:200});
        expect(sh.symbol).toBe('SSE:510300');expect(sz.symbol).toBe('SZSE:159915');
        expect(valueManualHoldings([sh],{'SSE:510300':{c:4.2,dp:1.25,currency:'CNY'}},{CNY:7})[0]).toMatchObject({value:4200,valueUsd:600,changePercent:1.25,currency:'CNY'});
        for(const symbol of ['510300.SZ','159915.SS','SZSE:518880','SSE:159934'])expect(()=>normalizeHoldingSymbol(symbol)).toThrow();
    });
    it('uses real currency and FX for area while preserving local amounts and missing data',()=>{
        const values=valueManualHoldings([{symbol:'SSE:600519',company:'Moutai',shares:10},{symbol:'AAPL',company:'Apple',shares:2},{symbol:'HKEX:00700',company:'Tencent',shares:5}],{'SSE:600519':{c:1400,dp:2,currency:'CNY',stale:true},AAPL:{c:200,dp:-1},'HKEX:00700':null},{CNY:7,USD:1});
        expect(values[0]).toMatchObject({value:14000,valueUsd:2000,changePercent:2,stale:true});
        expect(values[1]).toMatchObject({value:400,valueUsd:400,changePercent:-1});
        expect(values[2]).toMatchObject({value:null,valueUsd:null,changePercent:null});
        expect(valueManualHoldings([{symbol:'SSE:600519',company:'M',shares:1}],{'SSE:600519':{c:1400,currency:'CNY'}},{} )[0]).toMatchObject({value:1400,valueUsd:null});
    });
});
describe('holdings rectangle allocation',()=>{
    it('preserves exact value ratios, total area and disjoint tiles for desktop and mobile',()=>{
        for(const [w,h] of [[1200,380],[296,320]]){
            const rows=[{id:'stock',valueUsd:300},{id:'crypto',valueUsd:100},{id:'small',valueUsd:0.01},{id:'missing',valueUsd:null},{id:'zero',valueUsd:0}];
            const tiles=layoutHoldings(rows,w,h);expect(tiles).toHaveLength(3);
            expect(tiles.reduce((n,t)=>n+t.width*t.height,0)).toBeCloseTo(w*h,5);
            for(const tile of tiles){expect(tile.width*tile.height/(w*h)).toBeCloseTo(rows.find(r=>r.id===tile.id)!.valueUsd!/400.01,8);expect(tile.x+tile.width).toBeLessThanOrEqual(w+1e-8);expect(tile.y+tile.height).toBeLessThanOrEqual(h+1e-8);}
            for(let i=0;i<tiles.length;i++)for(let j=i+1;j<tiles.length;j++){const a=tiles[i],b=tiles[j];expect(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)<=1e-8||Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)<=1e-8).toBe(true);}
        }
    });
    it('defaults red up and reverses only market direction colors',()=>{expect(parseMarketColors(null)).toBe('red-up');expect(marketPalette('red-up')).toEqual({up:'#FF383C',down:'#34C759'});expect(marketPalette('green-up')).toEqual({up:'#34C759',down:'#FF383C'});});
});
