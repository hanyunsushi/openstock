import {beforeEach,describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mocks=vi.hoisted(()=>({session:vi.fn(),resolve:vi.fn()}));
vi.mock('@/lib/better-auth/auth',()=>({getSession:mocks.session}));
vi.mock('@/lib/asset-logo.server',()=>({resolveAssetLogo:mocks.resolve}));
import {GET} from '@/app/api/asset-logo/route';
import {GET as consoleGET} from '@/app/api/microfrontend/asset-logo/route';
const request=(symbol='600000.SS')=>new NextRequest(`https://stock.kreeper.cc/api/asset-logo?symbol=${encodeURIComponent(symbol)}`);
describe('shared logo endpoint',()=>{
    beforeEach(()=>{vi.clearAllMocks();mocks.session.mockResolvedValue({user:{id:'test'}});});
    it('requires authentication before fetching any source',async()=>{
        mocks.session.mockResolvedValueOnce(null);expect((await GET(request())).status).toBe(401);expect(mocks.resolve).not.toHaveBeenCalled();
    });
    it('shares the exact route between standalone and Console, rejects invalid markets, and reports missing marks',async()=>{
        expect(consoleGET).toBe(GET);
        expect((await GET(request('SZSE:600000'))).status).toBe(400);expect(mocks.resolve).not.toHaveBeenCalled();
        mocks.resolve.mockResolvedValueOnce(null);const missing=await GET(request());expect(missing.status).toBe(404);expect(missing.headers.get('Cache-Control')).toContain('no-store');
        mocks.resolve.mockResolvedValueOnce({symbol:'SSE:600000',src:'test',role:'company'});
        expect((await GET(request())).status).toBe(200);
    });
});
