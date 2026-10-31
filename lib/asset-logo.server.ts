import logos from '@/lib/asset-logos.json';
import {isLogoPng,logoInstrument,publicLogoSources,type ResolvedAssetLogo} from '@/lib/asset-logo';
import {normalizeAssetLogo} from '@/lib/normalize-asset-logo';

// Fund marks identify the verified manager, never a constituent or an unverified parent logo.
const managers=[
    {pattern:/^HuaAn\s/i,symbol:'SZSE:159632'},
    {pattern:/^Bosera\s/i,symbol:'SSE:513500'},
    {pattern:/^Huatai-PineBridge\s/i,symbol:'SSE:510300'},
    {pattern:/^E Fund\s/i,symbol:'SZSE:159915'},
];
const bundled=logos as Record<string,{src:string;source:string;role?:'company'|'fund-manager';label?:string}>;
async function boundedBody(response:Response,limit:number){
    if(!response.ok||Number(response.headers.get('content-length')??0)>limit||!response.body)throw new Error('Logo source unavailable');
    const reader=response.body.getReader();const chunks:Uint8Array[]=[];let size=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit)throw new Error('Logo source too large');chunks.push(value);}}
    finally{await reader.cancel();}
    return Buffer.concat(chunks);
}
export async function rasterizeLogo(bytes:Buffer){
    const {png}=await normalizeAssetLogo(bytes);
    const src=`data:image/png;base64,${png.toString('base64')}`;
    if(!isLogoPng(src))throw new Error('Invalid logo output');
    return src;
}
export function createAssetLogoResolver({fetcher=fetch,rasterize=rasterizeLogo,now=Date.now}:{fetcher?:typeof fetch;rasterize?:(bytes:Buffer)=>Promise<string>;now?:()=>number}={}){
    const cache=new Map<string,{expires:number;value:ResolvedAssetLogo|null}>();
    const inflight=new Map<string,Promise<ResolvedAssetLogo|null>>();
    let active=0;const queue:(()=>void)[]=[];
    async function lookup(symbol:string,hint?:string):Promise<ResolvedAssetLogo|null>{
        const item=logoInstrument(symbol)!;
        const signal=AbortSignal.timeout(8000);
        const options={signal,redirect:'error' as const,cache:'no-store' as const,headers:{'User-Agent':'Mozilla/5.0','Origin':'https://www.tradingview.com'}};
        const publicSources=publicLogoSources(item,hint);
        if(publicSources.length){
            for(const source of publicSources){
                try{
                    const response=await fetcher(source,options);
                    if(!/^image\/png(?:;|$)/i.test(response.headers.get('content-type')??''))continue;
                    const src=await rasterize(await boundedBody(response,256_000));
                    if(isLogoPng(src))return {symbol:item.canonical,src,source,role:'company'};
                }catch{/* A failed profile source can fall back to the existing public provider. */}
            }
            return null;
        }
        const text=item.market==='HK'?String(Number(item.code)):item.code;
        const url=new URL('https://symbol-search.tradingview.com/symbol_search/v3/');
        url.search=new URLSearchParams({text,hl:'0',exchange:item.exchange,lang:'en',search_type:'undefined',domain:'production'}).toString();
        const metadata=JSON.parse((await boundedBody(await fetcher(url,options),512_000)).toString('utf8'));
        const rows=Array.isArray(metadata.symbols)?metadata.symbols:[];
        const row=rows.find((row:Record<string,unknown>)=>row&&row.exchange===item.exchange&&row.symbol===text);
        if(!row||!Array.isArray(row.typespecs))return null;
        if(row.type==='fund'&&row.typespecs.includes('etf')){
            const manager=managers.find(manager=>typeof row.description==='string'&&manager.pattern.test(row.description));
            const logo=manager&&bundled[manager.symbol];
            return logo?{symbol:item.canonical,...logo,role:'fund-manager'}:null;
        }
        if(row.type!=='stock'||!row.typespecs.includes('common')||typeof row.logoid!=='string'||!(/^[a-z0-9][a-z0-9-]{0,150}$/).test(row.logoid))return null;
        const source=`https://s3-symbol-logo.tradingview.com/${row.logoid}--big.svg`;
        const response=await fetcher(source,options);
        if(!/^image\/svg\+xml(?:;|$)/i.test(response.headers.get('content-type')??''))return null;
        const src=await rasterize(await boundedBody(response,256_000));
        return isLogoPng(src)?{symbol:item.canonical,src,source,role:'company'}:null;
    }
    return function resolveAssetLogo(raw:string,hint?:string):Promise<ResolvedAssetLogo|null>{
        const item=logoInstrument(raw);if(!item)return Promise.resolve(null);
        const symbol=item.canonical;const local=bundled[symbol];
        if(local)return Promise.resolve({...local,symbol,role:local.role??'company'});
        const key=`${symbol}:${publicLogoSources(item,hint)[0]??''}`;
        const hit=cache.get(key);if(hit&&hit.expires>now())return Promise.resolve(hit.value);
        const pending=inflight.get(key);if(pending)return pending;
        // Bound pending work as well as network concurrency for authenticated arbitrary input.
        if(inflight.size>=100)return Promise.resolve(null);
        const result=(async()=>{
            if(active>=4)await new Promise<void>(resolve=>queue.push(resolve));
            else active++;
            let value:ResolvedAssetLogo|null=null;
            try{value=await lookup(symbol,hint);}catch{/* An unavailable brand source is not an asset identity. */}
            finally{const next=queue.shift();if(next)next();else active--;}
            if(cache.size>=1000)cache.delete(cache.keys().next().value!);
            cache.set(key,{value,expires:now()+(value?86_400_000:60_000)});
            inflight.delete(key);return value;
        })();
        inflight.set(key,result);return result;
    };
}
export const resolveAssetLogo=createAssetLogoResolver();
