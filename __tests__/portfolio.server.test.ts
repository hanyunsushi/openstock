import {beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({find:vi.fn(),cash:vi.fn(),record:vi.fn(),connection:vi.fn(),quotes:vi.fn(),binance:vi.fn()}));
vi.mock('@/database/mongoose',()=>({connectToDatabase:vi.fn()}));
vi.mock('@/database/models/holding.model',()=>({Holding:{find:mocks.find}}));
vi.mock('@/database/models/binance-connection.model',()=>({BinanceConnection:{findOne:mocks.connection}}));
vi.mock('@/lib/actions/finnhub.actions',()=>({getLiveQuotes:mocks.quotes}));
vi.mock('@/lib/binance',()=>({getBinancePortfolio:mocks.binance}));
vi.mock('@/database/models/cash-asset.model',()=>({CashAssetModel:{find:mocks.cash}}));
vi.mock('@/lib/portfolio-history.server',()=>({recordPortfolioSnapshot:mocks.record}));
import {getPortfolioSnapshot} from '@/lib/portfolio.server';
const query=(value:unknown)=>({select:vi.fn().mockReturnThis(),sort:vi.fn().mockReturnThis(),lean:vi.fn().mockResolvedValue(value)});
describe('combined portfolio valuation',()=>{
 beforeEach(()=>{vi.clearAllMocks();mocks.cash.mockReturnValue(query([]));mocks.record.mockResolvedValue(undefined);mocks.find.mockReturnValue(query([{symbol:'SSE:600519',company:'Moutai',shares:10}]));mocks.connection.mockReturnValue(query({userId:'owner-a'}));mocks.quotes.mockResolvedValue({'SSE:600519':{c:1400,currency:'CNY',dp:2}});mocks.binance.mockResolvedValue({assets:[{id:'spot:BTC',account:'spot',asset:'BTC',total:.1,priceUsdt:60000,valueUsdt:6000,changePercent:-2,quoteTime:1}]});});
 it('values cash in its original currency, includes it once, and records only the owner snapshot',async()=>{
  mocks.cash.mockReturnValue(query([{id:'cash-x',name:'Bank',currency:'CNY',amount:700}]));
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({base:'USD',date:'2026-10-31',rates:{CNY:7}}))));
  const p=await getPortfolioSnapshot('owner-a');expect(p.totalUsd).toBe(8100);expect(p.positions[1]).toMatchObject({source:'cash',value:700,valueUsd:100,changePercent:null});expect(mocks.cash).toHaveBeenCalledWith({userId:'owner-a'});expect(mocks.record).toHaveBeenCalledWith('owner-a',p);vi.unstubAllGlobals();
 });
 it('combines amounts only after FX conversion and requests only the current owner',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({base:'USD',date:'2026-10-28',rates:{CNY:7}}))));
  const data=await getPortfolioSnapshot('owner-a');expect(data.totalUsd).toBe(8000);expect(data.positions.map(p=>p.valueUsd)).toEqual([2000,6000]);expect(mocks.find).toHaveBeenCalledWith({userId:'owner-a'});expect(mocks.connection).toHaveBeenCalledWith({userId:'owner-a'});expect(mocks.binance).toHaveBeenCalledWith({userId:'owner-a'},'owner-a');vi.unstubAllGlobals();
 });
 it('retains local stock amounts when FX fails and never fabricates weights',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('offline')));const data=await getPortfolioSnapshot('owner-a');expect(data.totalUsd).toBe(6000);expect(data.positions[0]).toMatchObject({value:14000,valueUsd:null});expect(data.warnings).toHaveLength(1);vi.unstubAllGlobals();
 });
 it('keeps stock data when Binance fails and makes the partial total explicit',async()=>{
  mocks.quotes.mockResolvedValue({'SSE:600519':null});mocks.binance.mockRejectedValue(new Error('private failure'));const data=await getPortfolioSnapshot('owner-a');expect(data.positions).toHaveLength(1);expect(data.totalUsd).toBe(0);expect(data.warnings.join('')).not.toContain('private failure');expect(data.warnings[0]).toContain('excludes');
 });
 it('preserves account provenance, negative liabilities and partial-account diagnostics',async()=>{
  mocks.quotes.mockResolvedValue({'SSE:600519':null});
  mocks.binance.mockResolvedValue({assets:[{id:'spot:USDT',account:'spot',asset:'USDT',total:100,free:100,locked:0,priceUsdt:1,valueUsdt:100,changePercent:0,quoteTime:null},{id:'cross-margin:USDT',account:'cross-margin',asset:'USDT',total:-30,free:0,locked:0,borrowed:29,interest:1,priceUsdt:1,valueUsdt:-30,changePercent:0,quoteTime:null},{id:'usd-m-futures:USDT',account:'usd-m-futures',asset:'USDT',total:50,priceUsdt:1,valueUsdt:50,changePercent:null,quoteTime:null}],accounts:[{account:'funding',status:'unavailable',error:'access'}],futuresPositions:[{account:'usd-m-futures',symbol:'BTCUSDT',side:'LONG',quantity:1,unrealizedProfit:5,initialMargin:10,settlementAsset:'USDT'}],warnings:['Some Binance accounts could not be read. The total includes retrieved accounts only.']});
  const p=await getPortfolioSnapshot('owner-a');expect(p.totalUsd).toBe(120);expect(p.positions.map(x=>x.id)).toContain('binance:cross-margin:USDT');expect(p.positions[2]).toMatchObject({borrowed:29,interest:1,valueUsd:-30});expect(p.positions[3].available).toBeUndefined();expect(p.binanceAccounts).toContainEqual({account:'funding',status:'unavailable',error:'access'});expect(p.futuresPositions).toHaveLength(1);expect(p.warnings).toHaveLength(1);
 });
 it('supplements EQ stock changes without replacing Binance quantities, prices, values or existing changes',async()=>{
  mocks.find.mockReturnValue(query([]));
  mocks.quotes.mockImplementation(async(symbols:string[])=>Object.fromEntries(symbols.map(symbol=>[symbol,symbol==='AAPL'?{c:348.91,dp:1.48,t:123,currency:'USD',delayed:true}:null])));
  mocks.binance.mockResolvedValue({assets:[
   {id:'funding:EQ_AAPL',account:'funding',asset:'EQ_AAPL',total:123,priceUsdt:2,valueUsdt:246,changePercent:null,quoteTime:null},
   {id:'spot:EQ_AAPL',account:'spot',asset:'EQ_AAPL',total:1,priceUsdt:3,valueUsdt:3,changePercent:null,quoteTime:null},
   {id:'funding:EQ_NVDA',account:'funding',asset:'EQ_NVDA',total:2,priceUsdt:5,valueUsdt:10,changePercent:0,quoteTime:42},
   {id:'usd-m-futures:EQ_AAPL',account:'usd-m-futures',asset:'EQ_AAPL',total:4,priceUsdt:5,valueUsdt:20,changePercent:null,quoteTime:null},
   {id:'funding:EQ_MISSING',account:'funding',asset:'EQ_MISSING',total:1,priceUsdt:5,valueUsdt:5,changePercent:null,quoteTime:null},
   {id:'funding:LDUSDT',account:'funding',asset:'LDUSDT',total:1,priceUsdt:null,valueUsdt:null,changePercent:null,quoteTime:null},
  ]});
  const data=await getPortfolioSnapshot('owner-a');
  expect(mocks.quotes.mock.calls).toEqual([[[]],[['AAPL','MISSING']]]);
  expect(data.positions[0]).toMatchObject({id:'binance:funding:EQ_AAPL',symbol:'EQ_AAPL',quantity:123,price:2,valueUsd:246,changePercent:1.48,changeSource:'underlying-stock',quoteTime:123,delayed:true});
  expect(data.positions[1]).toMatchObject({valueUsd:3,changePercent:1.48});
  expect(data.positions[2]).toMatchObject({changePercent:0,quoteTime:42});
  expect(data.positions.slice(3).map(p=>p.changePercent)).toEqual([null,null,null]);
  expect(data.totalUsd).toBe(284);
 });
 it.each([{c:100,dp:null},{c:0,dp:2},{c:Infinity,dp:2},{c:100,dp:NaN},null])('leaves an unavailable underlying stock change unknown: %j',async quote=>{
  mocks.find.mockReturnValue(query([]));mocks.quotes.mockResolvedValue({AAPL:quote});
  mocks.binance.mockResolvedValue({assets:[{id:'funding:EQ_AAPL',account:'funding',asset:'EQ_AAPL',total:1,priceUsdt:300,valueUsdt:300,changePercent:null,quoteTime:null}]});
  const data=await getPortfolioSnapshot('owner-a');expect(data.positions[0]).toMatchObject({valueUsd:300,changePercent:null});expect(data.positions[0].changeSource).toBeUndefined();
 });

});
