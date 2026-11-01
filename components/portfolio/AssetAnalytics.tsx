'use client';
import {useEffect,useState} from 'react';
import {useApiPrefix} from '@/components/ApplicationRuntime';
import {useLocale} from '@/components/LocaleProvider';
import {useMoney} from '@/components/Money';
import Panel from '@/components/Panel';
import {assetIdentity} from '@/lib/asset-identity';
import {BINANCE_ACCOUNT_LABELS,type BinanceAccountKind} from '@/lib/binance-accounts';
import Notice from '@/components/Notice';
import DataTableFrame from '@/components/DataTableFrame';
import FollowingSurface from '@/components/motion/FollowingSurface';
import {ASSET_CATEGORIES,HISTORY_RANGES,assetCategory,valueChange,type HistoryRange,type PortfolioHistory,type HistoryPoint} from '@/lib/portfolio-history';
import type {PortfolioSnapshot} from '@/lib/holdings';

// 普通图表：AntV G2 v5 category10原序，身份稳定且不循环复用。
const colors=['#1783FF','#00C9C9','#F0884D','#D580FF','#7863FF','#60C42D','#BD8F24','#FF80CA','#2491B3','#17C76F'];
const labels={cash:'Cash assets',stocks:'Stocks',crypto:'Crypto assets',derivatives:'Futures equity',total:'Total assets'};
const ranges={day:'Day',week:'Week',month:'Month',quarter:'Quarter',year:'Year'};
type Series={id:string;name:string;color:string;values:(number|null)[]};

function HistoryPlot({points,series,mode}:{points:HistoryPoint[];series:Series[];mode:'amount'|'percent'}){
    const {locale,t}=useLocale(),{format}=useMoney();const [hover,setHover]=useState<number|null>(null);
    const chart=series.map(s=>{const first=s.values.find(v=>v!=null)??null;return {...s,values:s.values.map(v=>{const change=valueChange(first,v);return mode==='amount'?change.amount:change.percent;})};});
    const all=chart.flatMap(s=>s.values.filter((v):v is number=>v!=null));
    if(points.length<2||!chart.some(s=>s.values.filter(v=>v!=null).length>=2)||!all.length)return <div className="empty-state history-empty" role="status">{t('History is collecting. A chart appears after two observations. Earlier balances are not reconstructed.')}</div>;
    const minimum=Math.min(0,...all),maximum=Math.max(0,...all),span=maximum-minimum||1;
    const low=minimum-span*.08,high=maximum+span*.08,first=Date.parse(points[0].at),last=Date.parse(points.at(-1)!.at);
    const x=(i:number)=>64+(Date.parse(points[i].at)-first)/Math.max(1,last-first)*660,y=(v:number)=>20+(high-v)/(high-low)*190;
    const fmt=(v:number)=>mode==='percent'?`${v.toFixed(2)}%`:format(v,'USD',{compact:true});
    const active=hover==null?points.length-1:Math.min(hover,points.length-1);
    return <div className="history-plot">
        <svg viewBox="0 0 744 244" role="img" aria-label={t('Asset value changes over the selected period')} onPointerLeave={()=>setHover(null)} onPointerMove={event=>{const rect=event.currentTarget.getBoundingClientRect(),position=(event.clientX-rect.left)/rect.width*744;let best=0;for(let i=1;i<points.length;i++)if(Math.abs(x(i)-position)<Math.abs(x(best)-position))best=i;setHover(best);}}>
            {[0,.5,1].map(f=>{const value=low+(high-low)*f;return <g key={f}><line x1="64" x2="724" y1={y(value)} y2={y(value)} stroke="var(--line)"/><text x="58" y={y(value)+4} textAnchor="end">{fmt(value)}</text></g>;})}
            {chart.map(s=>{let d='',open=false;s.values.forEach((v,i)=>{if(points[i].breakBefore)open=false;if(v==null){open=false;return;}d+=`${open?'L':'M'}${x(i)},${y(v)} `;open=true;});return <path key={s.id} d={d} fill="none" stroke={s.color} strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>;})}
            <line x1={x(active)} x2={x(active)} y1="20" y2="210" stroke="var(--faint)" strokeDasharray="3 4"/>
            <text x="64" y="236">{new Date(first).toLocaleDateString(locale,{month:'numeric',day:'numeric',...(last-first<172800000?{hour:'2-digit',minute:'2-digit'}:{})})}</text><text x="724" y="236" textAnchor="end">{new Date(last).toLocaleDateString(locale,{month:'numeric',day:'numeric',...(last-first<172800000?{hour:'2-digit',minute:'2-digit'}:{})})}</text>
        </svg>
        <div className="history-inspector" aria-live="polite"><time>{new Date(points[active].at).toLocaleString(locale)}</time>{chart.map(s=><span key={s.id}><i style={{background:s.color}}/>{s.name}<strong className="num">{s.values[active]==null?'—':fmt(s.values[active]!)}</strong></span>)}</div>
        <input data-testid={`history-scrubber-${series[0]?.id??'empty'}`} aria-label={t('Inspect history point')} className="history-scrubber" type="range" min="0" max={points.length-1} value={active} onChange={e=>setHover(Number(e.target.value))}/>
    </div>;
}
export function AssetAllocation({snapshot}:{snapshot:PortfolioSnapshot}){
    const {t}=useLocale(),{format}=useMoney();
    const sums=Object.fromEntries(ASSET_CATEGORIES.map(c=>[c,0]));let liabilities=0;
    for(const p of snapshot.positions)if(p.valueUsd!=null){if(p.valueUsd>0)sums[assetCategory(p)]+=p.valueUsd;else liabilities+=p.valueUsd;}
    const positive=Object.values(sums).reduce((a,b)=>a+b,0);let offset=0;
    const slices=ASSET_CATEGORIES.map((c,i)=>{const start=offset;offset+=positive?sums[c]/positive*100:0;return `${colors[i]} ${start}% ${offset}%`;});
    return <Panel title={t('Asset allocation')} sub={t('Allocation by positive asset value · liabilities deducted from net total')}><div className="asset-allocation"><div className="asset-donut" role="img" aria-label={ASSET_CATEGORIES.map(c=>`${t(labels[c])} ${positive?(sums[c]/positive*100).toFixed(2):0}%`).join(', ')} style={{background:positive?`conic-gradient(${slices.join(',')})`:'var(--surface-depth-3)'}}><div><span>{t('Total assets')}</span><strong className="num">{format(snapshot.totalUsd)}</strong></div></div><ul>{ASSET_CATEGORIES.map((c,i)=><li key={c}><i style={{background:colors[i]}}/><span>{t(labels[c])}</span><strong className="num">{format(sums[c])}</strong><small className="num">{positive?(sums[c]/positive*100).toFixed(2):'0.00'}%</small></li>)}{liabilities<0&&<li><span>{t('Liabilities')}</span><strong className="num">{format(liabilities)}</strong></li>}</ul></div></Panel>;
}
function HistoryPanel({history,holdings,range,onRange,loading}:{history:PortfolioHistory|null;holdings:boolean;range:HistoryRange;onRange:(range:HistoryRange)=>void;loading:boolean}){
    const {t}=useLocale(),{format}=useMoney();const [mode,setMode]=useState<'amount'|'percent'>('amount'),[selected,setSelected]=useState<string[]|null>(null),[slots,setSlots]=useState<string[]>([]);
    const points=history?.points??[],last=points.at(-1),first=points[0];
    const assets=new Map<string,{id:string;name:string}>();
    points.forEach(p=>p.positions.forEach(a=>{if(a.category!=='cash'){const identity=assetIdentity(a.symbol,a.name,a.category==='stocks'?'stock':'crypto');const account=a.id.startsWith('binance:')?a.id.split(':')[1]:null;assets.set(a.id,{id:a.id,name:`${identity.name} · ${identity.symbol}${account?` · ${[t(BINANCE_ACCOUNT_LABELS[account as BinanceAccountKind]??'Binance'),...a.id.split(':').slice(2,-1)].join(' · ')}`:''}`});}}));
    const choices=[...assets.values()];const active=selected??choices.slice(0,5).map(a=>a.id);
    const visible=choices.filter(a=>active.includes(a.id));
    const colorSlots=slots.map(id=>visible.some(a=>a.id===id)?id:'');
    for(const a of visible)if(!colorSlots.includes(a.id)){const empty=colorSlots.indexOf('');if(empty<0)colorSlots.push(a.id);else colorSlots[empty]=a.id;}
    const series:Series[]=holdings?visible.map(a=>({id:a.id,name:a.name,color:colors[colorSlots.indexOf(a.id)],values:points.map(p=>p.positions.find(v=>v.id===a.id)?.valueUsd??null)})):
        ['total',...ASSET_CATEGORIES].map((id,i)=>({id,name:t(labels[id as keyof typeof labels]),color:id==='total'?'var(--text)':colors[i-1],values:points.map(p=>p.complete||p.coverage?id==='total'?p.totalUsd:p.categories[id as keyof typeof p.categories]:null)}));
    const adjusted=points.some((p,i)=>i>0&&p.composition!==points[i-1].composition);
    const complete=points.filter(p=>p.complete||p.coverage);
    const comparable=!!complete[0]&&!!complete.at(-1)&&complete[0].coverage===complete.at(-1)!.coverage;
    const change=valueChange(comparable?complete[0]?.totalUsd??null:null,comparable?complete.at(-1)?.totalUsd??null:null);
    return <Panel title={t(holdings?'Holding value changes':'Total asset changes')} sub={t('Observed value changes include quantity adjustments and exchange rates; they are not investment returns.')}>
        <div className="analytics-controls"><FollowingSurface selected={range} className="route-switch analytics-range" label={t('Time range')}>{HISTORY_RANGES.map(r=><button data-testid={`${holdings?'holdings':'assets'}-range-${r}`} data-follow-key={r} aria-pressed={range===r} key={r} onClick={()=>onRange(r)}>{t(ranges[r])}</button>)}</FollowingSurface><FollowingSurface selected={mode} className="route-switch analytics-mode" label={t('Change measure')}>{(['amount','percent'] as const).map(m=><button data-testid={`${holdings?'holdings':'assets'}-measure-${m}`} data-follow-key={m} key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{t(m==='amount'?'Amount':'Percentage')}</button>)}</FollowingSurface></div>
        {holdings&&choices.length>0&&<div className="history-series-options" aria-label={t('Choose up to 10 holdings')}>{choices.map(a=><label key={a.id}><input data-testid={`history-series-${a.id}`} type="checkbox" disabled={!active.includes(a.id)&&active.length>=10} checked={active.includes(a.id)} onChange={e=>{setSlots(colorSlots);setSelected(e.target.checked?[...active,a.id]:active.filter(id=>id!==a.id));}}/>{a.name}</label>)}</div>}
        {!holdings&&<div className="history-change-summary"><span>{t('Period change')} <strong className="num">{change.amount==null?'—':format(change.amount,'USD',{signed:true})}</strong></span><span className="num">{change.percent==null?'—':`${change.percent>=0?'+':''}${change.percent.toFixed(2)}%`}</span></div>}
        {loading&&<p role="status" className="text-xs text-faint">{t('Loading history…')}</p>}
        <HistoryPlot points={points} series={series} mode={mode}/>
        {series.length>0&&points.length>0&&<DataTableFrame><table className="data-table history-summary-table"><thead><tr><th>{t(holdings?'Holding':'Asset category')}</th><th className="is-num">{t('Beginning value')}</th><th className="is-num">{t('Ending value')}</th><th className="is-num">{t('Change amount')}</th><th className="is-num">{t('Change percentage')}</th></tr></thead><tbody>{series.map(s=>{
            const start=s.values.findIndex(v=>v!=null),end=s.values.reduce<number>((last,v,i)=>v!=null?i:last,-1);const before=s.values[start]??null,after=s.values[end]??null,delta=valueChange(!holdings&&!comparable?null:before,after);
            return <tr key={s.id}><td><span className="history-series-name"><i style={{background:s.color}}/>{s.name}</span></td><td className="num is-num" title={points[start]?.at}>{before==null?'—':format(before)}</td><td className="num is-num" title={points[end]?.at}>{after==null?'—':format(after)}</td><td className="num is-num">{delta.amount==null?'—':format(delta.amount,'USD',{signed:true})}</td><td className="num is-num">{delta.percent==null?'—':`${delta.percent>=0?'+':''}${delta.percent.toFixed(2)}%`}</td></tr>;
        })}</tbody></table></DataTableFrame>}
        {series.length>0&&points.length>0&&<details className="history-data"><summary data-testid={`${holdings?'holdings':'assets'}-history-data`}>{t('View recorded values')}</summary><DataTableFrame><table className="data-table"><thead><tr><th>{t('Observation time')}</th>{series.map(s=><th className="is-num" key={s.id}>{s.name}</th>)}</tr></thead><tbody>{points.map((p,i)=><tr key={`${p.at}-${i}`}><td><time>{new Date(p.at).toLocaleString()}</time></td>{series.map(s=><td className="num is-num" key={s.id}>{s.values[i]==null?'—':format(s.values[i]!)}</td>)}</tr>)}</tbody></table></DataTableFrame></details>}
        {adjusted&&<Notice>{t('This period includes balance or holding quantity adjustments. Value changes are not pure price gains or losses.')}</Notice>}
        {points.some(p=>!p.complete)&&<Notice kind="warning">{t('Partial observations show priced assets only. Changes in the priced assets or account coverage break comparisons; missing assets are not assumed to be zero.')}</Notice>}
        <p className="text-xs text-faint">{t('History begins')}: {history?.startedAt?new Date(history.startedAt).toLocaleString():'—'} · {t('Hourly observations; recorded while the page is closed too. Comparisons use the first and last available observations. Gaps and adjustments break the line. No earlier account history is assumed.')}{first&&last&&` · ${points.length} ${t('observations')}`}</p>
    </Panel>;
}
export default function AssetAnalytics({snapshot}:{snapshot:PortfolioSnapshot}){
    const {t}=useLocale(),api=useApiPrefix();const [assetRange,setAssetRange]=useState<HistoryRange>('month'),[holdingRange,setHoldingRange]=useState<HistoryRange>('month');
    const [histories,setHistories]=useState<Record<string,PortfolioHistory>>({}),[error,setError]=useState('');
    useEffect(()=>{const controller=new AbortController();setError('');setHistories({});for(const range of new Set([assetRange,holdingRange]))void fetch(`${api}/portfolio/history?range=${range}`,{cache:'no-store',signal:controller.signal}).then(async r=>{if(!r.ok)throw Error();const h=await r.json();if(!controller.signal.aborted)setHistories(v=>({...v,[range]:h}));}).catch(()=>{if(!controller.signal.aborted)setError('Unable to load asset history.');});return()=>controller.abort();},[api,assetRange,holdingRange,snapshot.asOf]);
    return <>{error&&<Notice kind="error">{t(error)}</Notice>}{snapshot.historyRecordingError&&<Notice kind="warning">{t('Current values loaded, but history could not be recorded. Please retry later.')}</Notice>}<AssetAllocation snapshot={snapshot}/><HistoryPanel history={histories[assetRange]??null} holdings={false} range={assetRange} onRange={setAssetRange} loading={!histories[assetRange]&&!error}/><HistoryPanel history={histories[holdingRange]??null} holdings range={holdingRange} onRange={setHoldingRange} loading={!histories[holdingRange]&&!error}/></>;
}
