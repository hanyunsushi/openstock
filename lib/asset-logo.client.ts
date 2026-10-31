import {isLogoPng,logoInstrument,publicLogoSources,type ResolvedAssetLogo} from '@/lib/asset-logo';

const cache=new Map<string,{expires:number;value:Promise<ResolvedAssetLogo|null>}>();
export function loadAssetLogo(raw:string,apiPrefix='/api',hint?:string):Promise<ResolvedAssetLogo|null>{
    const item=logoInstrument(raw);if(!item)return Promise.resolve(null);
    const sources=publicLogoSources(item,hint),source=sources[0];
    const key=`${apiPrefix}:${item.canonical}:${source??''}`;const hit=cache.get(key);
    if(hit&&hit.expires>Date.now())return hit.value;
    const entry={expires:Date.now()+60_000,value:Promise.resolve<ResolvedAssetLogo|null>(null)};
    const params=new URLSearchParams({symbol:item.canonical});
    if(sources.length>1)params.set('source',source);
    entry.value=fetch(`${apiPrefix}/asset-logo?${params}`,{credentials:'same-origin',signal:AbortSignal.timeout(15000)})
        .then(async response=>{
            if(!response.ok)return null;
            const value=await response.json();
            if(value?.symbol!==item.canonical||!isLogoPng(value.src)||!['company','fund-manager'].includes(value.role))return null;
            entry.expires=Date.now()+86_400_000;return value as ResolvedAssetLogo;
        }).catch(()=>null);
    if(cache.size>=1000)cache.delete(cache.keys().next().value!);
    cache.set(key,entry);return entry.value;
}
