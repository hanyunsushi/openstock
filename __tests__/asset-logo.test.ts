import {describe,it,expect,vi} from 'vitest';
import sharp from 'sharp';
import logos from '@/lib/asset-logos.json';
import {assetIdentity} from '@/lib/asset-identity';
import {createAssetLogoResolver,rasterizeLogo} from '@/lib/asset-logo.server';
import {isLogoPng} from '@/lib/asset-logo';
import {presentNavigation,hydrateNavigationLogos} from '@/microfrontend/navigation-presentation';
import {workspaceNavigation} from '@/lib/navigation';

const png=logos.AAPL.src;
const listing={symbol:'600000',exchange:'SSE',type:'stock',typespecs:['common'],description:'Shanghai Pudong Development Bank',logoid:'shanghai-pudong-development-bank'};
const metadata=(rows:unknown[])=>new Response(JSON.stringify({symbols:rows}));
const svg=()=>new Response('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="red"/></svg>',{headers:{'Content-Type':'image/svg+xml'}});
describe('verified listing logos',()=>{
    it('bundles mainland dashboard marks and the correct ETF managers without quote keys',()=>{
        for(const symbol of ['600036.SS','000858.SZ','688981.SS','301269.SZ','159632.SZ','513500.SS','510300.SS','159915.SZ'])expect(isLogoPng(assetIdentity(symbol).logo),symbol).toBe(true);
        expect(logos['SZSE:159632']).toMatchObject({label:'华安基金',role:'fund-manager',source:'https://www.huaan.com.cn/img/home_nav_logo.png'});
        expect(logos['SSE:513500'].label).toBe('博时基金');
    });
    it('uses exact listing identity, coalesces aliases, and retains successful cache entries',async()=>{
        const fetcher=vi.fn().mockResolvedValueOnce(metadata([listing])).mockResolvedValueOnce(svg());
        const rasterize=vi.fn().mockResolvedValue(png);
        const resolve=createAssetLogoResolver({fetcher,rasterize});
        const [one,two]=await Promise.all([resolve('600000.SS'),resolve('SSE:600000')]);
        expect(one).toEqual(two);expect(one).toMatchObject({symbol:'SSE:600000',src:png,role:'company'});
        await resolve('600000');expect(fetcher).toHaveBeenCalledTimes(2);
        expect(String(fetcher.mock.calls[0][0])).toContain('exchange=SSE');
        expect(fetcher.mock.calls[1][0]).toBe('https://s3-symbol-logo.tradingview.com/shanghai-pudong-development-bank--big.svg');
    });
    it.each([
        {...listing,exchange:'SZSE'},{...listing,symbol:'600001'},
        {...listing,type:'index'}, {...listing,typespecs:['preferred']},
        {...listing,logoid:'../other'},{...listing,logoid:'country/CN'},
        {...listing,type:'fund',typespecs:['etf'],description:'Unknown ETF manager'},
    ])('refuses mismatched, unverified, or unsafe metadata: %j',async row=>{
        const fetcher=vi.fn().mockResolvedValue(metadata([row]));
        expect(await createAssetLogoResolver({fetcher})('600000.SS')).toBeNull();
        expect(fetcher).toHaveBeenCalledTimes(1);
    });
    it('selects verified ETF manager identity instead of the provider parent logo',async()=>{
        const fetcher=vi.fn().mockResolvedValue(metadata([{symbol:'159660',exchange:'SZSE',type:'fund',typespecs:['etf'],description:'HuaAn Example ETF',logoid:'guotai-junan-securities-co-ltd'}]));
        const value=await createAssetLogoResolver({fetcher})('159660.SZ');
        expect(value).toMatchObject({symbol:'SZSE:159660',role:'fund-manager',label:'华安基金',src:logos['SZSE:159632'].src});
        expect(fetcher).toHaveBeenCalledTimes(1);
    });
    it('searches Hong Kong listings without leading zeros but returns canonical identity',async()=>{
        const fetcher=vi.fn().mockResolvedValueOnce(metadata([{...listing,symbol:'5',exchange:'HKEX',logoid:'hsbc'}])).mockResolvedValueOnce(svg());
        const value=await createAssetLogoResolver({fetcher,rasterize:async()=>png})('00005.HK');
        expect(value?.symbol).toBe('HKEX:00005');expect(String(fetcher.mock.calls[0][0])).toContain('text=5&');
    });
    it('negative-caches outages briefly and retries later',async()=>{
        let time=0;
        const fetcher=vi.fn().mockRejectedValue(new Error('timeout'));
        const resolve=createAssetLogoResolver({fetcher,now:()=>time});
        expect(await resolve('600000.SS')).toBeNull();await resolve('600000.SS');expect(fetcher).toHaveBeenCalledTimes(1);
        time=60_001;await resolve('600000.SS');expect(fetcher).toHaveBeenCalledTimes(2);
        await resolve('SZSE:600000');await resolve('https://example.com');expect(fetcher).toHaveBeenCalledTimes(2);
    });
    it('rejects oversized sources before rendering',async()=>{
        const fetcher=vi.fn().mockResolvedValueOnce(metadata([listing])).mockResolvedValueOnce(new Response('<svg/>',{headers:{'Content-Type':'image/svg+xml','Content-Length':'256001'}}));
        const rasterize=vi.fn();expect(await createAssetLogoResolver({fetcher,rasterize})('600000.SS')).toBeNull();expect(rasterize).not.toHaveBeenCalled();
    });
    it('rasterizes locally to a bounded PNG and refuses external SVG resources',async()=>{
        const src=await rasterizeLogo(Buffer.from(await svg().text()));
        expect(isLogoPng(src)).toBe(true);
        expect(await sharp(Buffer.from(src.split(',')[1],'base64')).metadata()).toMatchObject({format:'png',width:64,height:64});
        await expect(rasterizeLogo(Buffer.from('<svg><image href="https://example.com/a"/></svg>'))).rejects.toThrow();
    });
    it('enriches Console nested rows with PNG data only and preserves routes and structure',async()=>{
        const navigation=presentNavigation(workspaceNavigation([{symbol:'600000.SS',company:'浦发银行'}]),label=>label);
        const items=await hydrateNavigationLogos(navigation,async()=>({symbol:'SSE:600000',src:png,source:'test',role:'company'}));
        const child=items.find(item=>item.key==='watchlist')!.children![0];
        expect(child).toMatchObject({label:'浦发银行',iconImage:png,path:'/stocks/600000.SS'});
        const unsafe=await hydrateNavigationLogos(navigation,async()=>({symbol:'SSE:600000',src:'https://example.com/a.svg',source:'test',role:'company'}));
        expect(unsafe.find(item=>item.key==='watchlist')!.children![0].iconImage).toBeUndefined();
    });
});
