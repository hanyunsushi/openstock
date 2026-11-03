import {beforeEach,describe,it,expect,vi} from 'vitest';
const mocks=vi.hoisted(()=>({session:vi.fn()}));
vi.mock('@/lib/better-auth/auth',()=>({getSession:mocks.session}));
vi.mock('@/lib/locale.server',()=>({getLocale:async()=> 'zh-CN'}));
vi.mock('@/lib/actions/watchlist.actions',()=>({getUserWatchlist:async()=>[{symbol:'AAPL',company:'Apple'}]}));
vi.mock('@/lib/actions/finnhub.actions',()=>({searchStocks:async()=>[]}));
import {GET} from '@/app/api/microfrontend/bootstrap/route';

describe('administrator navigation publication',()=>{
    beforeEach(()=>vi.clearAllMocks());
    it('publishes a static administration group only with an active trusted claim',async()=>{
        mocks.session.mockResolvedValue({user:{id:'admin',name:'Admin',role:'admin',roleClaimExpiresAt:Math.floor(Date.now()/1000)+300}});
        const data=await (await GET()).json();
        expect(data.isAdmin).toBe(true);
        expect(data.user.role).toBe('admin');
        expect(data.navigation.find((item:{key:string})=>item.key==='admin')).toEqual({key:'admin',label:'Administration',group:true,children:[{key:'admin-system-settings',label:'System settings',path:'/admin/data-sources'}]});
        expect(data.navigation.find((item:{key:string})=>item.key==='portfolio').children.some((item:{path:string})=>item.path.startsWith('/admin'))).toBe(false);
    });
    it('keeps administrator identity and links out of normal, expired and anonymous sessions',async()=>{
        for(const user of [null,{id:'user',role:'user',roleClaimExpiresAt:Math.floor(Date.now()/1000)+300},{id:'expired',role:'admin',roleClaimExpiresAt:1},{id:'missing-expiry',role:'admin'}]){
            mocks.session.mockResolvedValue(user?{user}:null);
            const data=await (await GET()).json();
            expect(data.isAdmin).toBe(false);
            expect(data.user?.role).not.toBe('admin');
            expect(JSON.stringify(data.navigation)).not.toContain('/admin');
        }
    });
});
