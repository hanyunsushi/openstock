import {describe,it,expect} from 'vitest';
import {parseCashAsset,assetCategory,historyPoint,valueChange,rangeStart,sampleHistory,type HistoryPoint} from '@/lib/portfolio-history';
import type {HoldingPosition} from '@/lib/holdings';
const p=(extra:Partial<HoldingPosition>):HoldingPosition=>({id:'x',source:'manual',symbol:'AAPL',company:'Apple',quantity:1,currency:'USD',price:10,value:10,valueUsd:10,changePercent:null,quoteTime:1,stale:false,delayed:false,...extra});
const cash={id:'cash-12345678-1234-1234-1234-123456789abc',name:' Savings ',currency:'CNY',amount:700};
describe('cash and history contracts',()=>{
    it('accepts zero, trims names and rejects invalid amounts or currencies',()=>{
        expect(parseCashAsset({...cash,amount:0})).toEqual({...cash,name:'Savings',amount:0});
        for(const amount of [-1,NaN,Infinity,1e13,'100'])expect(()=>parseCashAsset({...cash,amount})).toThrow();
        expect(()=>parseCashAsset({...cash,currency:'BTC'})).toThrow();
    });
    it('classifies EQ as stock, futures as equity and manual cash independently of token symbols',()=>{
        expect(assetCategory(p({source:'binance',symbol:'EQ_AAPL'}))).toBe('stocks');
        expect(assetCategory(p({source:'binance',symbol:'USDT',account:'usd-m-futures'}))).toBe('derivatives');
        expect(assetCategory(p({source:'cash',symbol:'CNY'}))).toBe('cash');
    });
    it('keeps negative liabilities, missing prices and composition changes without invented zero prices',()=>{
        const one=historyPoint({holdings:[],positions:[p({}),p({id:'b',source:'binance',symbol:'BTC',valueUsd:-5})],totalUsd:5,binanceConnected:true,warnings:[],asOf:'2026-11-01T00:00:00Z',fxDate:null});
        expect(one.categories).toMatchObject({stocks:10,crypto:-5});expect(one.complete).toBe(true);
        const two=historyPoint({holdings:[],positions:[p({quantity:2,valueUsd:null})],totalUsd:0,binanceConnected:false,warnings:[],asOf:one.at,fxDate:null});
        const changedCurrency=historyPoint({holdings:[],positions:[p({currency:'CNY'})],totalUsd:10,binanceConnected:false,warnings:[],asOf:one.at,fxDate:null});
        expect(changedCurrency.composition).not.toBe(historyPoint({holdings:[],positions:[p({})],totalUsd:10,binanceConnected:false,warnings:[],asOf:one.at,fxDate:null}).composition);
        expect(two.complete).toBe(false);expect(two.positions[0].valueUsd).toBeNull();expect(two.composition).not.toBe(one.composition);
    });
    it('never divides by zero or reports a negative starting balance as an investment return',()=>{
        expect(valueChange(100,110)).toEqual({amount:10,percent:10});expect(valueChange(0,10)).toEqual({amount:10,percent:null});expect(valueChange(-10,5).percent).toBeNull();expect(valueChange(null,5)).toEqual({amount:null,percent:null});
    });
    it('allows comparable priced portions while breaking changes in coverage',()=>{
        const points=Array.from({length:4},(_,i)=>({at:new Date(i*3600000).toISOString(),totalUsd:100+i,complete:false,composition:'same',coverage:i<2?'priced-A':'priced-B'} as HistoryPoint));
        const sampled=sampleHistory(points);expect(sampled[1].breakBefore).toBe(false);expect(sampled[2].breakBefore).toBe(true);expect(sampled[3].breakBefore).toBe(false);
    });
    it('preserves outage and adjustment boundaries after downsampling',()=>{
        const points=Array.from({length:1000},(_,i)=>({at:new Date(i*3600000).toISOString(),totalUsd:1000+i,complete:i!==500,composition:i<700?'before':'after'} as HistoryPoint));
        const result=sampleHistory(points);
        expect(result.some(p=>p.breakBefore&&Date.parse(p.at)>=Date.parse(points[500].at))).toBe(true);
        expect(sampleHistory(points.slice(698,702))[2].breakBefore).toBe(true);
    });
    it('uses explicit trailing windows and retains observed extrema and endpoints',()=>{
        expect(rangeStart('week',new Date('2026-11-01T00:00:00Z')).toISOString()).toBe('2026-10-25T00:00:00.000Z');
        const points=Array.from({length:1000},(_,i)=>({at:new Date(i*1000).toISOString(),totalUsd:i===123?100000:i} as HistoryPoint));
        const sampled=sampleHistory(points);expect(sampled.length).toBeLessThanOrEqual(360);expect(sampled[0]).toMatchObject(points[0]);expect(sampled.at(-1)).toMatchObject(points.at(-1)!);expect(sampled).toContainEqual(expect.objectContaining(points[123]));
    });
});

it('preserves first minimum, last maximum, gaps and endpoints when sampling ties', () => {
    const points = [1, 4, 4, 2, 2, 4, 3, 3, 3, 3, 3, 5].map((totalUsd, i) => ({
        at: new Date(3600000 * i).toISOString(), totalUsd, composition: i === 7 ? 'changed' : 'same', complete: true,
    } as HistoryPoint));
    const result = sampleHistory(points, 6);
    expect(result.map(p => p.at)).toEqual([0, 3, 5, 6, 10, 11].map(i => points[i].at));
    expect(result.map(p => p.breakBefore)).toEqual([false, false, false, false, true, false]);
    expect(sampleHistory(points, 2).map(p => p.at)).toEqual([points[0].at, points[11].at]);
    expect(sampleHistory([], 2)).toEqual([]);
    expect(points.every(p => !('breakBefore' in p))).toBe(true);
});
