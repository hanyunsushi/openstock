'use client';

import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {createCard,type CardInstance} from 'crd-ui';
import {useLocale} from '@/components/LocaleProvider';
import AnimatedNumber from '@/components/motion/AnimatedNumber';
import {fitCardBalance} from '@/lib/fit-card-balance';
import 'crd-ui/styles.css';
import './golden-card.css';

/** 展示卡片：已确认的墨黑钛金毛卡面；金额和姓名来自当前用户与组合快照。 */
export default function PortfolioAssetCard({name,value,format}:{name:string;value:number|null;format:(value:number)=>string}) {
    const mount=useRef<HTMLDivElement>(null);
    const instance=useRef<CardInstance|null>(null);
    const balanceBox=useRef<HTMLElement|null>(null),balanceAmount=useRef<HTMLSpanElement|null>(null);
    const [front,setFront]=useState<HTMLElement|null>(null);
    const {t}=useLocale();
    const chipId=useId();
    const label=value==null?'—':format(value);
    useLayoutEffect(()=>{
        const card=createCard(mount.current!,{brand:'amex',variant:'graphite',layout:'display',tilt:true,
            classNames:{root:'golden-card'}});
        instance.current=card;
        setFront(card.element.querySelector<HTMLElement>('.crd__front'));
        return()=>{instance.current=null;card.destroy();};
    },[]);
    useLayoutEffect(()=>{
        if(front&&balanceBox.current&&balanceAmount.current)return fitCardBalance(balanceBox.current,balanceAmount.current);
    },[front]);
    useEffect(()=>{
        instance.current?.update({name});
        instance.current?.element.setAttribute('aria-label',`Kreeper & Co · ${name} · ${t('Total assets')}: ${label}`);
    },[name,label,t]);
    return <div className="golden-card-mount" ref={mount} data-testid="portfolio-asset-card">
        {front&&createPortal(<div className="golden-art" aria-hidden="true">
            <div className="golden-engraving"/>
            <div className="golden-wordmark">Kreeper &amp; Co</div>
            <div className="golden-medallion"/>
            <svg className="golden-chip" viewBox="0 0 72 55" fill="none">
                <defs><linearGradient id={chipId} x1="5" y1="0" x2="72" y2="60" gradientUnits="userSpaceOnUse"><stop stopColor="#c5c6c0"/><stop offset=".4" stopColor="#8f928f"/><stop offset=".62" stopColor="#c2c3bc"/><stop offset="1" stopColor="#757977"/></linearGradient></defs>
                <rect x="1" y="1" width="70" height="53" rx="10" fill={`url(#${chipId})`} stroke="#d3d4cc" strokeOpacity=".45"/>
                <g stroke="#414645" strokeWidth=".9"><rect x="23" y="13" width="26" height="29" rx="6"/><path d="M1 17h17l5 5M1 37h17l5-5M71 17H54l-5 5M71 37H54l-5-5M27 1v12m18-12v12M27 42v12m18-12v12M1 27h22m26 0h22"/></g>
                <path d="M6 7h59" stroke="#fff" strokeOpacity=".15"/>
            </svg>
            <svg className="golden-contactless" viewBox="0 0 25 30" fill="none"><path d="M4 11a8 8 0 0 1 0 8m5-12a15 15 0 0 1 0 16M14 3a23 23 0 0 1 0 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            {/* 数字展示：与页面其余资产共用计价格式；未知不补零。 */}
            <div className="golden-balance" data-testid="portfolio-card-balance">
                <span>{t('Balance')}</span>
                <strong ref={balanceBox} title={label}>
                    <span ref={balanceAmount} className="golden-balance-amount">
                        {value==null?'—':<AnimatedNumber value={value} format={format}/>}
                    </span>
                </strong>
            </div>
            <div className="golden-edition">CENTURION</div>
        </div>,front)}
    </div>;
}
