'use client';
import {useEffect,useState} from 'react';
import Image from 'next/image';
import {assetIdentity,type AssetKind} from '@/lib/asset-identity';
import {useApiPrefix} from '@/components/ApplicationRuntime';
import {loadAssetLogo} from '@/lib/asset-logo.client';
import {logoInstrument,type ResolvedAssetLogo} from '@/lib/asset-logo';
// 品牌标识：同源内嵌品牌资产优先于缺失行情资料；失败仍保留可识别首字。
export default function CompanyLogo({symbol,name,logo,className='',kind='stock'}:{symbol:string;name:string;logo?:string;className?:string;kind?:AssetKind}){
    const identity=assetIdentity(symbol,name,kind);
    const apiPrefix=useApiPrefix();
    const [resolved,setResolved]=useState<ResolvedAssetLogo|null>(null);
    const [failed,setFailed]=useState<string[]>([]);
    const canonical=identity.symbol;
    const needsLogo=identity.kind==='stock'&&!identity.logo&&(!logo||failed.includes(logo))&&!!logoInstrument(canonical);
    useEffect(()=>{
        if(!needsLogo)return;
        let cancelled=false;
        void loadAssetLogo(canonical,apiPrefix).then(value=>{if(!cancelled)setResolved(value);});
        return()=>{cancelled=true;};
    },[canonical,apiPrefix,needsLogo]);
    const fallback=/^[A-Z][A-Z0-9.-]{0,14}$/.test(identity.symbol)?identity.kind==='crypto'?`https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@0.18.1/128/color/${identity.symbol.toLowerCase()}.png`:`https://financialmodelingprep.com/image-stock/${identity.symbol}.png`:undefined;
    const dynamic=resolved?.symbol===canonical?resolved:undefined;
    const src=[identity.logo,logo,dynamic?.src,fallback].find(source=>source&&!failed.includes(source));
    return <span className={`company-logo ${!src?'is-empty':''} ${className}`} aria-hidden="true" data-asset-kind={identity.kind}>
        {src?<Image src={src} alt="" width={36} height={36} unoptimized onError={()=>setFailed(previous=>[...previous,src])}/>:<span>{identity.name.slice(0,1).toUpperCase()}</span>}
    </span>;
}
