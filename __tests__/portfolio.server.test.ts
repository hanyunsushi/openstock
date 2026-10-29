import {beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({find:vi.fn(),connection:vi.fn(),quotes:vi.fn(),binance:vi.fn()}));
vi.mock('@/database/mongoose',()=>({connectToDatabase:vi.fn()}));
vi.mock('@/database/models/holding.model',()=>({Holding:{find:mocks.find}}));
vi.mock('@/database/models/binance-connection.model',()=>({BinanceConnection:{findOne:mocks.connection}}));
vi.mock('@/lib/actions/finnhub.actions',()=>({getLiveQuotes:mocks.quotes}));
vi.mock('@/lib/binance',()=>({getBinancePortfolio:mocks.binance}));
import {getPortfolioSnapshot} from '@/lib/portfolio.server';
const query=(value:unknown)=>({select:vi.fn().mockReturnThis(),sort:vi.fn().mockReturnThis(),lean:vi.fn().mockResolvedValue(value)});
describe('combined portfolio valuation',()=>{
 beforeEach(()=>{vi.clearAllMocks();mocks.find.mockReturnValue(query([{symbol:'SSE:600519',company:'Moutai',shares:10}]));mocks.connection.mockReturnValue(query({userId:'owner-a'}));mocks.quotes.mockResolvedValue({'SSE:600519':{c:1400,currency:'CNY',dp:2}});mocks.binance.mockResolvedValue({assets:[{asset:'BTC',total:.1,priceUsdt:60000,valueUsdt:6000,changePercent:-2,quoteTime:1}]});});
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
});
