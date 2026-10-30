import {identifyInstrument} from '@/lib/instruments';

export type ResolvedAssetLogo = {symbol:string;src:string;source:string;role:'company'|'fund-manager';label?:string};
export const isLogoPng=(value:unknown):value is string=>typeof value==='string'&&value.length<=32768&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(value);
export function logoInstrument(symbol:string){
    if(symbol.length>64)return null;
    const item=identifyInstrument(symbol);
    return item&&['CN','HK'].includes(item.market)?item:null;
}
