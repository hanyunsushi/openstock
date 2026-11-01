import {beforeEach,describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mocks=vi.hoisted(()=>({session:vi.fn(),origin:vi.fn(),update:vi.fn(),remove:vi.fn(),count:vi.fn(),exists:vi.fn(),history:vi.fn()}));
vi.mock('@/lib/better-auth/auth',()=>({getSession:mocks.session}));
vi.mock('@/database/mongoose',()=>({connectToDatabase:vi.fn()}));
vi.mock('@/database/models/cash-asset.model',()=>({CashAssetModel:{findOneAndUpdate:mocks.update,deleteOne:mocks.remove,countDocuments:mocks.count,exists:mocks.exists}}));
vi.mock('@/lib/portfolio-history.server',()=>({getPortfolioHistory:mocks.history}));
vi.mock('@/lib/microfrontend-http',()=>({privateHeaders:{'Cache-Control':'private, no-store'},requireSameOrigin:mocks.origin}));
import {PUT,DELETE} from '@/app/api/portfolio/cash/route';
import {GET} from '@/app/api/portfolio/history/route';
const cash={id:'cash-12345678-1234-1234-1234-123456789abc',name:'Bank',currency:'USD',amount:20};
const request=(body:unknown)=>new NextRequest('http://local/api/portfolio/cash',{method:'PUT',body:JSON.stringify(body)});
describe('private cash and historical APIs',()=>{
    beforeEach(()=>{vi.clearAllMocks();mocks.session.mockResolvedValue({user:{id:'owner'}});mocks.origin.mockResolvedValue(undefined);mocks.count.mockResolvedValue(0);mocks.history.mockResolvedValue({points:[]});});
    it('rejects anonymous reads and writes before any private data access',async()=>{
        mocks.session.mockResolvedValue(null);expect((await PUT(request(cash))).status).toBe(401);expect((await GET(new NextRequest('http://local/api/portfolio/history'))).status).toBe(401);expect(mocks.update).not.toHaveBeenCalled();expect(mocks.history).not.toHaveBeenCalled();
    });
    it('uses the session owner and validates cash, regardless of client-provided owner or valuation',async()=>{
        expect((await PUT(request({...cash,userId:'victim',valueUsd:99999}))).status).toBe(200);expect(mocks.update).toHaveBeenCalledWith({userId:'owner',id:cash.id},{$set:cash},{upsert:true,runValidators:true});
        expect((await PUT(request({...cash,amount:-1}))).status).toBe(400);
        await DELETE(new NextRequest(`http://local/api/portfolio/cash?id=${cash.id}&userId=victim`,{method:'DELETE'}));expect(mocks.remove).toHaveBeenCalledWith({userId:'owner',id:cash.id});
    });
    it('blocks foreign origins, bounds account count and only reads the owners selected range',async()=>{
        mocks.origin.mockResolvedValue(new Response('',{status:403}));expect((await PUT(request(cash))).status).toBe(403);expect(mocks.count).not.toHaveBeenCalled();
        mocks.origin.mockResolvedValue(undefined);mocks.count.mockResolvedValue(100);expect((await PUT(request(cash))).status).toBe(422);
        const response=await GET(new NextRequest('http://local/api/portfolio/history?range=quarter&userId=victim'));expect(response.status).toBe(200);expect(response.headers.get('Cache-Control')).toContain('no-store');expect(mocks.history).toHaveBeenCalledWith('owner','quarter');expect((await GET(new NextRequest('http://local/?range=invalid'))).status).toBe(400);
    });
});
