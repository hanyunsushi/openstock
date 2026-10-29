'use client';
import {useState} from 'react';
import Image from 'next/image';
import {normalizeHoldingSymbol} from '@/lib/holdings';
// 品牌标识：企业自己的Logo，不使用状态点或功能SF符号冒充。
export default function CompanyLogo({symbol,name,logo,className=''}:{symbol:string;name:string;logo?:string;className?:string}){
    const [failed,setFailed]=useState<string|null>(null);
    let normalized=symbol;try{normalized=normalizeHoldingSymbol(symbol);}catch{}
    const known:Record<string,string>={
        'SSE:600519':'https://www.moutaichina.com/mtgf/imageDir/siteIcon.ico',
        'HKEX:00700':'https://s3-symbol-logo.tradingview.com/tencent--big.svg',
        MSFT:'https://s3-symbol-logo.tradingview.com/microsoft--big.svg',
        AAPL:'https://s3-symbol-logo.tradingview.com/apple--big.svg',
    };
    const src=logo||known[normalized];
    return <span className={`company-logo ${className}`} aria-hidden="true">
        {src&&failed!==src?<Image src={src} alt="" width={28} height={28} unoptimized onError={()=>setFailed(src)}/>:<span>{(name||symbol).slice(0,1).toUpperCase()}</span>}
    </span>;
}
