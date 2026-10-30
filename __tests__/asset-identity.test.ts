import {describe,it,expect} from 'vitest';
import {assetIdentity} from '@/lib/asset-identity';
import {workspaceNavigation} from '@/lib/navigation';
import {presentNavigation} from '@/microfrontend/navigation-presentation';
describe('asset presentation',()=>{
    it('identifies Binance equities without changing the original holding key',()=>{
        expect(assetIdentity('EQ_AAPL','EQ_AAPL','crypto')).toMatchObject({symbol:'AAPL',name:'Apple',kind:'stock'});
        expect(assetIdentity('EQ_SPCX','EQ_SPCX','crypto')).toMatchObject({symbol:'SPCX',name:'SpaceX',kind:'stock'});
        expect(assetIdentity('EQ_AAPL_USDT','EQ_AAPL_USDT','crypto').symbol).toBe('EQ_AAPL_USDT');
    });
    it('resolves aliases to the same bundled logo without a quote provider',()=>{
        expect(assetIdentity('AAPL').logo).toMatch(/^data:image\/png;base64,/);
        expect(assetIdentity('NASDAQ:AAPL').logo).toBe(assetIdentity('EQ_AAPL').logo);
        expect(assetIdentity('600519.SS').logo).toBe(assetIdentity('SSE:600519').logo);
        expect(assetIdentity('00700.HK').logo).toBe(assetIdentity('HKEX:700').logo);
        expect(assetIdentity('BINANCE:BTCUSDT').logo).toBe(assetIdentity('BTC','BTC','crypto').logo);
        expect(assetIdentity('USDT','USDT','crypto')).toMatchObject({symbol:'USDT',name:'Tether',kind:'crypto'});
        expect(assetIdentity('USDT','USDT','crypto').logo).toBeTruthy();
        expect(assetIdentity('LDUSDT','LDUSDT','crypto').logo).toBeUndefined();
    });
    it('publishes stocks under watchlist and keeps resources in the topbar',()=>{
        const items=presentNavigation(workspaceNavigation([{symbol:'SSE:600519',company:'贵州茅台'}]),label=>label);
        expect(items.find(item=>item.key==='watchlist')?.children?.[0]).toMatchObject({label:'贵州茅台',path:'/stocks/SSE%3A600519'});
        expect(items.some(item=>item.key==='stock-SSE:600519')).toBe(false);
        expect(items.find(item=>item.key==='help')?.sidebar).toBe(false);
        expect(items.find(item=>item.key==='portfolio')?.iconSvg).toContain('<svg');
    });
    it('keeps ETF aliases on their actual exchange',()=>{
        expect(assetIdentity('510300.CN','沪深300ETF')).toMatchObject({symbol:'SSE:510300',name:'沪深300ETF'});
        expect(assetIdentity('159915.SZ','创业板ETF')).toMatchObject({symbol:'SZSE:159915',name:'创业板ETF'});
    });
});
