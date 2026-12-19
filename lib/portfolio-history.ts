import {assetIdentity} from '@/lib/asset-identity';
import {DISPLAY_CURRENCIES} from '@/lib/currency';
import type {HoldingPosition,PortfolioSnapshot} from '@/lib/holdings';

export type CashAsset={id:string;name:string;currency:string;amount:number};
export const HISTORY_RANGES=['day','week','month','quarter','year'] as const;
export type HistoryRange=typeof HISTORY_RANGES[number];
export const ASSET_CATEGORIES=['cash','stocks','crypto','derivatives'] as const;
export type AssetCategory=typeof ASSET_CATEGORIES[number];
export type HistoryPoint={at:string;totalUsd:number;categories:Record<AssetCategory,number>;positions:{id:string;name:string;symbol:string;valueUsd:number|null;quantity:number;category:AssetCategory}[];complete:boolean;composition:string;coverage?:string;breakBefore?:boolean};
export type PortfolioHistory={range:HistoryRange;points:HistoryPoint[];startedAt:string|null;asOf:string;recordingError?:boolean};
export function parseCashAsset(input:unknown):CashAsset{
    if(!input||typeof input!=='object')throw Error('Invalid cash asset.');
    const {id,name,currency,amount}=input as Record<string,unknown>;
    if(typeof id!=='string'||!/^cash-[a-f0-9-]{36}$/.test(id))throw Error('Invalid cash asset.');
    if(typeof name!=='string'||!name.trim()||name.trim().length>80)throw Error('Enter an account name.');
    if(!DISPLAY_CURRENCIES.includes(currency as typeof DISPLAY_CURRENCIES[number]))throw Error('Choose a supported currency.');
    if(typeof amount!=='number'||!Number.isFinite(amount)||amount<0||amount>1e12)throw Error('Enter an amount between 0 and 1 trillion.');
    return {id,name:name.trim(),currency:currency as string,amount};
}
export function assetCategory(p:HoldingPosition):AssetCategory{
    if(p.source==='cash')return 'cash';
    if(p.account?.endsWith('futures'))return 'derivatives';
    return assetIdentity(p.symbol,p.company,p.source==='manual'?'stock':'crypto').kind==='stock'?'stocks':'crypto';
}
export function historyPoint(snapshot:PortfolioSnapshot):HistoryPoint{
    const categories:Record<AssetCategory,number>={cash:0,stocks:0,crypto:0,derivatives:0};
    const positions=snapshot.positions.map(p=>{const category=assetCategory(p);categories[category]+=p.valueUsd??0;return {id:p.id,name:p.company,symbol:p.symbol,valueUsd:p.valueUsd,quantity:p.quantity,category};});
    const coverage=JSON.stringify({valued:snapshot.positions.filter(p=>p.valueUsd!=null).map(p=>[p.id,!!p.stale]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))),accounts:snapshot.binanceAccounts?.map(a=>[a.account,a.status]).sort((a,b)=>a[0].localeCompare(b[0]))??[],connected:snapshot.binanceConnected});
    return {coverage,at:snapshot.asOf,totalUsd:snapshot.totalUsd,categories,positions,complete:snapshot.valuationComplete??(!snapshot.positions.some(p=>p.valueUsd==null||p.stale)&&!snapshot.warnings.length),composition:JSON.stringify(snapshot.positions.map(p=>[p.id,p.quantity,p.currency]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))))};
}
export function rangeStart(range:HistoryRange,now:Date){
    const days={day:1,week:7,month:30,quarter:90,year:365}[range];
    return new Date(now.getTime()-days*86400000);
}
export function valueChange(first:number|null,last:number|null){
    if(first==null||last==null)return {amount:null,percent:null};
    return {amount:last-first,percent:first>0?(last-first)/first*100:null};
}
// Keep observed endpoints/extrema. Carry breaks across sampling so outages and adjustments
// cannot become continuous price movements when intermediate observations are omitted.
export function sampleHistory(points: HistoryPoint[], limit = 360) {
    if (!points.length) return [];
    const indices = [0];
    const buckets = Math.floor(limit / 2) - 1;
    if (points.length <= limit) {
        for (let i = 1; i < points.length - 1; i++) indices.push(i);
    } else if (buckets > 0) {
        const size = Math.ceil((points.length - 2) / buckets);
        for (let start = 1; start < points.length - 1; start += size) {
            const end = Math.min(start + size, points.length - 1);
            // Match the first and last entries of a stable ascending sort, including ties.
            let low = start, high = start;
            for (let i = start + 1; i < end; i++) {
                if (points[i].totalUsd < points[low].totalUsd) low = i;
                if (points[i].totalUsd >= points[high].totalUsd) high = i;
            }
            indices.push(Math.min(low, high));
            if (low !== high) indices.push(Math.max(low, high));
        }
    }
    if (points.length > 1) indices.push(points.length - 1);

    // Observations arrive in time order. Check omitted rows too, without copying every point.
    return indices.map((index, slot) => {
        let breakBefore = false;
        for (let i = slot ? indices[slot - 1] + 1 : 1; i <= index; i++) {
            const p = points[i], prev = points[i - 1];
            if (p.composition !== prev.composition || p.coverage !== prev.coverage ||
                (!p.coverage && (!p.complete || !prev.complete)) ||
                Date.parse(p.at) - Date.parse(prev.at) > 3 * 3600000) {
                breakBefore = true;
                break;
            }
        }
        return { ...points[index], breakBefore };
    });
}
