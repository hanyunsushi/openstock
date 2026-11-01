import {beforeEach,describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mocks=vi.hoisted(()=>({session:vi.fn(),origin:vi.fn(),read:vi.fn(),save:vi.fn()}));
vi.mock('@/lib/better-auth/auth',()=>({getSession:mocks.session}));
vi.mock('@/lib/data-source-settings.server',()=>({publicDataSourceSettings:mocks.read,saveDataSourceSettings:mocks.save}));
vi.mock('@/lib/microfrontend-http',()=>({privateHeaders:{'Cache-Control':'private, no-store'},requireSameOrigin:mocks.origin}));
import {GET,PUT} from '@/app/api/admin/data-sources/route';
const request=(body:unknown)=>new NextRequest('http://local/api/admin/data-sources',{method:'PUT',body:JSON.stringify(body)});
describe('administrator data sources',()=>{
    beforeEach(()=>{vi.clearAllMocks();mocks.origin.mockResolvedValue(undefined);mocks.session.mockResolvedValue({user:{id:'admin',role:'admin',roleClaimExpiresAt:Math.floor(Date.now()/1000)+300}});mocks.read.mockResolvedValue({secrets:{finnhub:{configured:true,count:1}}});});
    it('denies anonymous, normal and expired administrator claims despite client role fields',async()=>{
        for(const user of [null,{id:'user',role:'user'},{id:'expired',role:'admin',roleClaimExpiresAt:1}]){mocks.session.mockResolvedValue(user?{user}:null);expect((await GET()).status).toBe(403);expect((await PUT(request({role:'admin'}))).status).toBe(403);}expect(mocks.read).not.toHaveBeenCalled();expect(mocks.save).not.toHaveBeenCalled();
    });
    it('returns only the public configuration and authorizes writes with trusted session identity',async()=>{
        const r=await GET();expect(r.status).toBe(200);expect(r.headers.get('Cache-Control')).toContain('no-store');expect(await r.json()).toEqual({secrets:{finnhub:{configured:true,count:1}}});
        expect((await PUT(request({revision:1,userId:'victim'}))).status).toBe(200);expect(mocks.save).toHaveBeenCalledWith({revision:1,userId:'victim'},'admin');
    });
    it('blocks foreign origins and never exposes a provider exception or secret',async()=>{
        mocks.origin.mockResolvedValue(new Response('',{status:403}));expect((await PUT(request({}))).status).toBe(403);expect(mocks.save).not.toHaveBeenCalled();
        mocks.origin.mockResolvedValue(undefined);mocks.save.mockRejectedValue(new Error('token=very-secret'));const r=await PUT(request({}));expect(r.status).toBe(503);expect(JSON.stringify(await r.json())).not.toContain('very-secret');
    });
});
