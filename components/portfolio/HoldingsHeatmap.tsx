'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {layoutHoldings,type HoldingPosition} from '@/lib/holdings';
import {useMoney} from '@/components/Money';
import {useLocale} from '@/components/LocaleProvider';
import {useMarketPreferences} from '@/components/MarketPreferencesProvider';
import {BINANCE_ACCOUNT_LABELS} from '@/lib/binance-accounts';
import CompanyLogo from '@/components/CompanyLogo';
import {assetIdentity} from '@/lib/asset-identity';
import {marketPalette} from '@/lib/market-colors';

export default function HoldingsHeatmap({positions}:{positions:HoldingPosition[];totalUsd:number}){
    const {t}=useLocale();const {scheme}=useMarketPreferences();const palette=marketPalette(scheme);
    const ref=useRef<HTMLDivElement>(null);const [size,setSize]=useState({width:0,height:0});const [active,setActive]=useState<string|null>(null);
    useEffect(()=>{const element=ref.current;if(!element)return;const resize=new ResizeObserver(([entry])=>setSize({width:entry.contentRect.width,height:entry.contentRect.height}));resize.observe(element);return()=>resize.disconnect();},[]);
    const tiles=layoutHoldings(positions,size.width,size.height);
    const priced=positions.filter(p=>p.valueUsd!=null&&p.valueUsd>0);
    const current=priced.find(p=>p.id===active)??priced[0];
    const identify=(p:HoldingPosition)=>assetIdentity(p.symbol,p.company,p.source==='manual'?'stock':'crypto');
    const currentIdentity=current?identify(current):null;
    const positiveTotal=priced.reduce((sum,p)=>sum+p.valueUsd!,0);
    const accountName=(p:HoldingPosition)=>t(p.source==='manual'?'Custom stocks':BINANCE_ACCOUNT_LABELS[p.account??'spot']);
    const {format:money}=useMoney();
    const percent=(value:number|null)=>value==null?'—':`${value>0?'+':''}${value.toFixed(2)}%`;
    const tileColor=(value:number|null)=>value==null?'#8E8E93':value===0?'#E5E5EA':`color-mix(in srgb, ${value>0?palette.up:palette.down} ${Math.min(100,45+Math.abs(value)*11)}%, white)`;
    return <div className="holdings-heatmap-module">
        {/* 展示信息模块 / 数字展示：矩形面积严格按统一USD估值；涨跌有符号，不只依赖红绿。 */}
        <div className="holdings-heatmap" ref={ref} data-testid="holdings-heatmap" aria-label={t('Holdings heatmap')}>
            {tiles.map(tile=>{const p=positions.find(p=>p.id===tile.id)!;const identity=identify(p);const compact=tile.width<100||tile.height<150;const tiny=tile.width<44||tile.height<32;
                return <button data-testid={`heatmap-${p.id}`} key={p.id} type="button" onFocus={()=>setActive(p.id)} onPointerEnter={()=>setActive(p.id)} onClick={()=>setActive(p.id)}
                    aria-label={`${identity.name} · ${identity.symbol} · ${accountName(p)} · ${money(p.valueUsd!)} · ${p.changeSource==='underlying-stock'?`${t('Underlying stock today')} `:''}${percent(p.changePercent)}`} aria-pressed={current?.id===p.id}
                    className={`holding-tile ${compact?'is-compact':''} ${tiny?'is-tiny':''}`} style={{left:tile.x,top:tile.y,width:tile.width,height:tile.height,background:tileColor(p.changePercent)} as CSSProperties}>
                    {!tiny&&<>{tile.width>=48&&tile.height>=85&&<CompanyLogo symbol={p.symbol} name={identity.name} kind={identity.kind} className="heatmap-logo"/>}<span className="holding-tile-symbol">{identity.symbol.split(':').pop()}</span>{!compact&&<span className="holding-tile-name">{identity.name!==identity.symbol?identity.name:null}</span>}<strong className="num">{percent(p.changePercent)}</strong>{!compact&&<span className="num holding-tile-value">{money(p.valueUsd!)}</span>}</>}
                </button>;
            })}
            {!priced.length&&<div className="heatmap-empty"><p>{t('Your holdings, at a glance')}</p><span>{t('Add a stock or connect Binance to see your allocation.')}</span></div>}
        </div>
        <div className="heatmap-detail" aria-live="polite">{current?<><span className="heatmap-asset"><CompanyLogo symbol={current.symbol} name={currentIdentity!.name} kind={currentIdentity!.kind}/><span><strong>{currentIdentity!.name}</strong>{currentIdentity!.name!==currentIdentity!.symbol&&<span className="mono text-faint"> {currentIdentity!.symbol}</span>}<small>{accountName(current)}</small></span></span><span className="num">{money(current.valueUsd??0)}<small>{positiveTotal>0?`${((current.valueUsd??0)/positiveTotal*100).toFixed(2)}% · `:''}{t('of positive valued holdings')}</small></span><span className={`num ${current.changePercent==null?'text-faint':current.changePercent>0?'text-up':current.changePercent<0?'text-down':''}`}>{percent(current.changePercent)}<small>{t(current.changeSource==='underlying-stock'?'Underlying stock today':current.account?.endsWith('futures')?'Account equity':currentIdentity!.kind==='stock'?'Today':'24h change')}</small></span></>:<span className="text-faint">{t('Only holdings with a current valuation appear in the heatmap.')}</span>}</div>
        <div className="heatmap-legend"><span>{t('Down')}</span>{[-5,-2,0,2,5].map(value=><span key={value} className="num" style={{background:tileColor(value)}}>{value>0?'+':''}{value}%</span>)}<span>{t('Up')}</span><span className="heatmap-unknown"><i/>{t('Change unavailable')}</span></div>
        <p className="text-xs text-faint">{t('Area uses positive net asset values. Debts reduce the total but have no tile. Stocks compare with previous close; crypto uses 24h prices. Futures equity stays gray. USDT approximates USD.')}</p>
        {positions.some(p=>p.changeSource==='underlying-stock')&&<p className="text-xs text-faint">{t('Binance stocks show underlying stock price changes, not account returns. Their balances and valuations remain from Binance.')}</p>}
    </div>;
}
