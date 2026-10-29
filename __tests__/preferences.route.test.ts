import {beforeEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mocks=vi.hoisted(()=>({session:vi.fn(),connect:vi.fn(),origin:vi.fn(),find:vi.fn(),update:vi.fn()}));
vi.mock('@/lib/better-auth/auth',()=>({getSession:mocks.session}));vi.mock('@/database/mongoose',()=>({connectToDatabase:mocks.connect}));
vi.mock('@/database/models/market-preference.model',()=>({MarketPreference:{findOne:mocks.find,findOneAndUpdate:mocks.update}}));
vi.mock('@/lib/microfrontend-http',()=>({privateHeaders:{'Cache-Control':'private, no-store'},requireSameOrigin:mocks.origin}));
import {GET,PUT} from '@/app/api/preferences/route';
describe('account market color preferences',()=>{
 beforeEach(()=>{vi.clearAllMocks();mocks.session.mockResolvedValue({user:{id:'owner'}});mocks.origin.mockResolvedValue(undefined);mocks.find.mockReturnValue({lean:vi.fn().mockResolvedValue(null)});});
 it('defaults to red up without a stored preference',async()=>expect(await(await GET()).json()).toEqual({marketColors:'red-up',displayCurrency:'native'}));
 it('uses the session owner, ignores supplied identity, and persists a valid preference',async()=>{const res=await PUT(new NextRequest('https://local/api/preferences',{method:'PUT',body:JSON.stringify({marketColors:'green-up',userId:'victim'})}));expect(mocks.update).toHaveBeenCalledWith({userId:'owner'},{$set:{marketColors:'green-up'}},{upsert:true,runValidators:true});expect(res.cookies.get('openstock-market-colors')?.value).toBe('green-up');expect(res.headers.get('Cache-Control')).toContain('no-store');});
 it('rejects anonymous and invalid values before writing',async()=>{mocks.session.mockResolvedValue(null);expect((await GET()).status).toBe(401);mocks.session.mockResolvedValue({user:{id:'owner'}});expect((await PUT(new NextRequest('http://local',{method:'PUT',body:'{"marketColors":"blue"}'}))).status).toBe(400);expect(mocks.update).not.toHaveBeenCalled();});
 it('patches currency independently, without overwriting market colors or trusting a supplied owner',async()=>{
  const res=await PUT(new NextRequest('https://local/api/preferences',{method:'PUT',body:JSON.stringify({displayCurrency:'CNY',userId:'victim'})}));
  expect(res.status).toBe(200);expect(mocks.update).toHaveBeenCalledWith({userId:'owner'},{$set:{displayCurrency:'CNY'}},{upsert:true,runValidators:true});
  expect(res.cookies.get('openstock-display-currency')?.value).toBe('CNY');expect(res.cookies.get('openstock-market-colors')).toBeUndefined();
 });
 it('returns a stored currency and rejects invalid or empty currency patches atomically',async()=>{
  mocks.find.mockReturnValue({lean:vi.fn().mockResolvedValue({displayCurrency:'JPY',marketColors:'green-up'})});expect(await(await GET()).json()).toEqual({marketColors:'green-up',displayCurrency:'JPY'});
  for(const body of [{displayCurrency:'BTC'},{displayCurrency:null},{marketColors:'red-up',displayCurrency:'xyz'},{}])expect((await PUT(new NextRequest('https://local',{method:'PUT',body:JSON.stringify(body)}))).status).toBe(400);
  expect(mocks.update).not.toHaveBeenCalled();
 });

});
