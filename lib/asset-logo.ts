import {identifyInstrument} from '@/lib/instruments';

export type ResolvedAssetLogo = {symbol:string;src:string;source:string;role:'company'|'fund-manager';label?:string};
export const isLogoPng=(value:unknown):value is string=>typeof value==='string'&&value.length<=32768&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(value);
export function logoInstrument(symbol:string){
    if(symbol.length>64)return null;
    const crypto=/^crypto:([A-Z0-9]{1,20})$/i.exec(symbol);
    if(crypto)return {market:'crypto' as const,code:crypto[1].toUpperCase(),canonical:`crypto:${crypto[1].toUpperCase()}`,exchange:'BINANCE'};
    const item=identifyInstrument(symbol);
    return item&&['CN','HK','US'].includes(item.market)?item:null;
}

// Only the existing fixed public providers; never proxy an arbitrary profile URL.
export function publicLogoSources(item:NonNullable<ReturnType<typeof logoInstrument>>,hint?:string){
    if(item.market==='crypto')return [`https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@0.18.1/128/color/${item.code.toLowerCase()}.png`];
    if(item.market!=='US')return [];
    const fallback=`https://financialmodelingprep.com/image-stock/${item.code}.png`;
    if(hint&&hint.length<=256){
        try{
            const url=new URL(hint);
            const path=`/file/publicdatany/finnhubimage/stock_logo/${item.code}.png`;
            if(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&!url.search&&!url.hash&&
                ['static2.finnhub.io','finnhub.io'].includes(url.hostname)&&url.pathname.toUpperCase()===path.toUpperCase())return [url.href,fallback];
        }catch{/* Unsupported profile URLs use the existing symbol-based provider. */}
    }
    return [fallback];
}
