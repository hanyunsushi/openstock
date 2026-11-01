import {beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({findOne:vi.fn(),find:vi.fn(),updateOne:vi.fn()}));
vi.mock('@/database/mongoose',()=>({connectToDatabase:vi.fn()}));
vi.mock('@/database/models/portfolio-history.model',()=>({PortfolioHistoryModel:mocks}));
import {recordPortfolioSnapshot,getPortfolioHistory} from '@/lib/portfolio-history.server';
import type {PortfolioSnapshot} from '@/lib/holdings';
const snapshot:PortfolioSnapshot={asOf:'2026-11-01T12:10:00.000Z',holdings:[],positions:[],totalUsd:100,binanceConnected:false,warnings:[],fxDate:null,valuationComplete:true};
const query=(value:unknown)=>({select:vi.fn().mockReturnThis(),sort:vi.fn().mockReturnThis(),limit:vi.fn().mockReturnThis(),lean:vi.fn().mockResolvedValue(value)});
describe('private hourly portfolio records',()=>{
 beforeEach(()=>{vi.clearAllMocks();mocks.findOne.mockReturnValue(query(null));mocks.updateOne.mockResolvedValue({});});
 it('uses owner-scoped hourly buckets and partial updates never replace a complete value',async()=>{
  await recordPortfolioSnapshot('owner',snapshot);
  expect(mocks.updateOne).toHaveBeenLastCalledWith({userId:'owner',bucket:'2026-11-01T12'},expect.objectContaining({$set:expect.objectContaining({point:expect.objectContaining({totalUsd:100,complete:true})})}),{upsert:true});
  await recordPortfolioSnapshot('owner',{...snapshot,totalUsd:0,valuationComplete:false});
  expect(mocks.updateOne).toHaveBeenCalledWith({userId:'owner',bucket:'2026-11-01T12','point.complete':{$ne:true}},expect.objectContaining({$set:expect.objectContaining({point:expect.objectContaining({complete:false})})}));expect(mocks.updateOne.mock.lastCall?.[1]).toHaveProperty('$setOnInsert');expect(mocks.updateOne.mock.lastCall?.[1]).not.toHaveProperty('$set');
 });
 it('retains the previous observation when composition changes in the same hour',async()=>{
  const point={at:'2026-11-01T12:00:00.000Z',composition:'old',totalUsd:50};mocks.findOne.mockReturnValue(query({point}));
  await recordPortfolioSnapshot('owner',{...snapshot,valuationComplete:false});
  expect(mocks.updateOne).toHaveBeenCalledWith({userId:'owner',bucket:`event:${snapshot.asOf}`},expect.objectContaining({$setOnInsert:expect.objectContaining({point:expect.objectContaining({complete:false})})}),{upsert:true});
  expect(mocks.updateOne).toHaveBeenCalledWith({userId:'owner',bucket:`event:${point.at}`},{$setOnInsert:{capturedAt:new Date(point.at),point}},{upsert:true});
 });
 it('deduplicates an event and hourly observation captured at the same instant',async()=>{
  const point={at:snapshot.asOf,totalUsd:100,positions:[],categories:{cash:100,stocks:0,crypto:0,derivatives:0},complete:true,composition:'same',coverage:'same'};mocks.find.mockReturnValue(query([{point},{point}]));
  const result=await getPortfolioHistory('owner','day',new Date('2026-11-01T13:00:00Z'));expect(result.points).toHaveLength(1);
 });
 it('bounds the selected range and reads only the current owner history',async()=>{
  mocks.find.mockReturnValue(query([]));mocks.findOne.mockReturnValue(query({capturedAt:new Date('2026-10-01Z')}));
  const now=new Date('2026-11-01T12:00:00Z');const result=await getPortfolioHistory('owner','week',now);
  expect(mocks.find).toHaveBeenCalledWith({userId:'owner',capturedAt:{$gte:new Date('2026-10-25T12:00:00Z'),$lte:now}});expect(mocks.findOne).toHaveBeenCalledWith({userId:'owner'});expect(result.startedAt).toBe('2026-10-01T00:00:00.000Z');
 });
});
