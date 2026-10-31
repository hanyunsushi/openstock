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
    it('keeps both ends of a landscape mark instead of cropping its centre',async()=>{
        const src=await rasterizeLogo(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64"><path fill="red" d="M0 0h64v64H0z"/><path fill="blue" d="M64 0h64v64H64z"/></svg>'));
        const {data,info}=await sharp(Buffer.from(src.split(',')[1],'base64')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
        const pixel=(x:number,y:number)=>[...data.subarray((y*info.width+x)*4,(y*info.width+x)*4+3)];
        expect(pixel(10,32)).toEqual([255,0,0]);expect(pixel(53,32)).toEqual([0,0,255]);
        expect(pixel(32,0)).toEqual([255,255,255]);
    });
    it.each([['NFLX','https://financialmodelingprep.com/image-stock/NFLX.png'],['crypto:LTC','https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@0.18.1/128/color/ltc.png']])('normalizes dynamic %s from the existing fixed public provider',async(symbol,source)=>{
        const fetcher=vi.fn().mockResolvedValue(new Response(Buffer.from(png.split(',')[1],'base64'),{headers:{'Content-Type':'image/png'}}));
        const rasterize=vi.fn().mockResolvedValue(png);
        expect(await createAssetLogoResolver({fetcher,rasterize})(symbol)).toMatchObject({symbol,src:png,source});
        expect(fetcher.mock.calls[0][0]).toBe(source);expect(rasterize).toHaveBeenCalledTimes(1);
    });
    it('only accepts exact symbol Finnhub profile paths and falls back after provider failure',async()=>{
        const fetcher=vi.fn().mockResolvedValueOnce(new Response('',{status:404})).mockResolvedValue(new Response(Buffer.from(png.split(',')[1],'base64'),{headers:{'Content-Type':'image/png'}}));
        const resolve=createAssetLogoResolver({fetcher,rasterize:async()=>png});
        await resolve('NFLX','https://static2.finnhub.io/file/publicdatany/finnhubimage/stock_logo/NFLX.png');
        expect(fetcher.mock.calls.map(call=>call[0])).toEqual(['https://static2.finnhub.io/file/publicdatany/finnhubimage/stock_logo/NFLX.png','https://financialmodelingprep.com/image-stock/NFLX.png']);
        for(const source of ['http://127.0.0.1/a','https://static2.finnhub.io@127.0.0.1/a','https://static2.finnhub.io/file/publicdatany/finnhubimage/stock_logo/MSFT.png','https://static2.finnhub.io:123/file/publicdatany/finnhubimage/stock_logo/NFLX.png'])await resolve('NFLX',source);
        expect(fetcher).toHaveBeenCalledTimes(3);expect(fetcher.mock.calls[2][0]).toBe('https://financialmodelingprep.com/image-stock/NFLX.png');
    });
    it('keeps the official fund marks inside the circular mask at every display size',async()=>{
        for(const symbol of ['SZSE:159632','SSE:513500','SSE:510300'] as const){
            const {data,info}=await sharp(Buffer.from(logos[symbol].src.split(',')[1],'base64')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
            let clipped=0;
            for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
                const i=(y*info.width+x)*4;
                if(data[i+3]>32&&Math.min(data[i],data[i+1],data[i+2])<220&&Math.hypot(x+.5-info.width/2,y+.5-info.height/2)>info.width/2-1)clipped++;
            }
            expect(clipped,symbol).toBe(0);
        }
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
