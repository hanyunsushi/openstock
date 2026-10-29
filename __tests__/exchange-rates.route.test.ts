import {beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({session:vi.fn(),rates:vi.fn()}));
vi.mock('@/lib/better-auth/auth',()=>({getSession:mocks.session}));vi.mock('@/lib/exchange-rates.server',()=>({getExchangeRates:mocks.rates}));
import {GET} from '@/app/api/exchange-rates/route';
describe('display exchange rates API',()=>{
 beforeEach(()=>{vi.clearAllMocks();mocks.session.mockResolvedValue({user:{id:'owner'}});});
 it('requires a session and returns private no-store data from the shared rates service',async()=>{
  mocks.session.mockResolvedValueOnce(null);expect((await GET()).status).toBe(401);expect(mocks.rates).not.toHaveBeenCalled();
  mocks.rates.mockResolvedValue({base:'USD',date:'2026-10-29',rates:{USD:1,CNY:7}});const r=await GET();expect((await r.json()).rates.CNY).toBe(7);expect(r.headers.get('Cache-Control')).toContain('no-store');
 });
 it('reports a sanitized outage instead of fake unit conversion rates',async()=>{
  mocks.rates.mockRejectedValue(new Error('private provider response'));const r=await GET();expect(r.status).toBe(503);expect(await r.text()).not.toContain('private provider');
 });
});
