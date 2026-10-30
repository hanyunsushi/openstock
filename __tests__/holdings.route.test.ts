import {beforeEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mocks=vi.hoisted(()=>({session:vi.fn(),connect:vi.fn(),origin:vi.fn(),update:vi.fn(),remove:vi.fn(),snapshot:vi.fn(),search:vi.fn()}));
vi.mock('@/lib/better-auth/auth',()=>({getSession:mocks.session}));
vi.mock('@/database/mongoose',()=>({connectToDatabase:mocks.connect}));
vi.mock('@/database/models/holding.model',()=>({Holding:{findOneAndUpdate:mocks.update,deleteOne:mocks.remove}}));
vi.mock('@/lib/actions/finnhub.actions',()=>({searchStocks:mocks.search}));
vi.mock('@/lib/portfolio.server',()=>({getPortfolioSnapshot:mocks.snapshot}));
vi.mock('@/lib/microfrontend-http',()=>({privateHeaders:{'Cache-Control':'private, no-store'},requireSameOrigin:mocks.origin}));
import {GET,PUT,DELETE} from '@/app/api/portfolio/route';
describe('user scoped holdings API',()=>{
    beforeEach(()=>{vi.clearAllMocks();mocks.session.mockResolvedValue({user:{id:'owner-a'}});mocks.origin.mockResolvedValue(undefined);mocks.snapshot.mockResolvedValue({holdings:[]});mocks.search.mockResolvedValue([{symbol:'AAPL',name:'Apple'}]);});
    it('rejects anonymous access before storage or external valuation',async()=>{mocks.session.mockResolvedValue(null);expect((await GET()).status).toBe(401);expect(mocks.snapshot).not.toHaveBeenCalled();});
    it('ignores client userId and prices when upserting the authenticated user holding',async()=>{
        const response=await PUT(new NextRequest('http://local/api/portfolio',{method:'PUT',body:JSON.stringify({symbol:'NASDAQ:AAPL',company:'Apple',shares:2,userId:'victim',price:1,valueUsd:999})}));
        expect(response.status).toBe(200);expect(mocks.update).toHaveBeenCalledWith({userId:'owner-a',symbol:'AAPL'},{$set:{symbol:'AAPL',company:'Apple',shares:2}},{upsert:true,runValidators:true});
    });
    it('rejects forged-origin mutations and invalid quantities before writes',async()=>{
        mocks.origin.mockResolvedValue(new Response('Forbidden',{status:403}));expect((await PUT(new NextRequest('http://local',{method:'PUT',body:'{}'}))).status).toBe(403);expect(mocks.update).not.toHaveBeenCalled();
        mocks.origin.mockResolvedValue(undefined);expect((await PUT(new NextRequest('http://local',{method:'PUT',body:JSON.stringify({symbol:'AAPL',company:'Apple',shares:-1})}))).status).toBe(400);expect(mocks.connect).not.toHaveBeenCalled();
    });
    it('rejects an unverified listing and takes the name from the directory',async()=>{
        mocks.search.mockResolvedValue([]);
        expect((await PUT(new NextRequest('http://local',{method:'PUT',body:JSON.stringify({symbol:'AAPL',company:'Fake',shares:1})}))).status).toBe(422);
        expect(mocks.update).not.toHaveBeenCalled();
        mocks.search.mockResolvedValue([{symbol:'AAPL',name:'Verified Apple'}]);
        await PUT(new NextRequest('http://local',{method:'PUT',body:JSON.stringify({symbol:'AAPL',company:'Fake',shares:1})}));
        expect(mocks.update.mock.calls[0][1].$set.company).toBe('Verified Apple');
    });
    it('scopes reads and deletion to session user and returns no-store',async()=>{
        const response=await GET();expect(mocks.snapshot).toHaveBeenCalledWith('owner-a');expect(response.headers.get('Cache-Control')).toContain('no-store');
        await DELETE(new NextRequest('http://local/api/portfolio?symbol=700.HK&userId=victim',{method:'DELETE'}));expect(mocks.remove).toHaveBeenCalledWith({userId:'owner-a',symbol:'HKEX:00700'});
    });
});
