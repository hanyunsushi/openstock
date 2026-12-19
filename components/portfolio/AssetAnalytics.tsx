'use client';
import {useEffect,useMemo,useState} from 'react';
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
import type {PortfolioPage} from '@/lib/portfolio-navigation';
import type {EChartsOption,LineSeriesOption} from 'echarts';
import EChart from '@/components/charts/EChart';
import {CHART_COLORS,chartTheme,NUMBER_FONT} from '@/components/charts/theme';

// 普通图表：AntV G2 v5 category10原序，身份稳定且不循环复用。
const colors=CHART_COLORS;
const labels={cash:'Cash assets',stocks:'Stocks',crypto:'Crypto assets',derivatives:'Futures equity',total:'Total assets'};
const ranges={day:'Day',week:'Week',month:'Month',quarter:'Quarter',year:'Year'};
type Series={id:string;name:string;color:string;values:(number|null)[]};

function HistoryInspector({points,series,mode}:{points:HistoryPoint[];series:Series[];mode:'amount'|'percent'}){
    const {locale,t}=useLocale(),{format}=useMoney(),[selected,setSelected]=useState<number|null>(null);
    const active=Math.min(selected??points.length-1,points.length-1);
    return <details className="history-point-inspector"><summary data-testid={`history-inspect-${series[0]?.id??'empty'}`}>{t('Inspect history point')}</summary>
        <label className="history-point-control"><time>{new Date(points[active].at).toLocaleString(locale)}</time><input data-testid={`history-scrubber-${series[0]?.id??'empty'}`} aria-label={t('Inspect history point')} className="history-scrubber" type="range" min="0" max={points.length-1} value={active} onChange={e=>setSelected(Number(e.target.value))}/></label>
        <div className="history-inspector" aria-live="polite">{series.map(s=><span key={s.id}><i style={{background:s.color}}/>{s.name}<strong className="num">{s.values[active]==null?'—':mode==='percent'?`${s.values[active]!.toFixed(2)}%`:format(s.values[active]!)}</strong></span>)}</div>
    </details>;
}
function HistoryPlot({points,series,mode}:{points:HistoryPoint[];series:Series[];mode:'amount'|'percent'}){
    const {locale,t}=useLocale(),{format}=useMoney();
    const chart=series.map(s=>{const first=s.values.find(v=>v!=null)??null;return {...s,values:s.values.map(v=>{const change=valueChange(first,v);return mode==='amount'?change.amount:change.percent;})};});
    const all=chart.flatMap(s=>s.values.filter((v):v is number=>v!=null));
    if(points.length<2||!chart.some(s=>s.values.filter(v=>v!=null).length>=2)||!all.length)return <div className="empty-state history-empty" role="status">{t('History is collecting. A chart appears after two observations. Earlier balances are not reconstructed.')}</div>;
    const fmt=(value:number)=>mode==='percent'?`${Math.abs(value)<.005?'0.00':value.toFixed(2)}%`:format(value,'USD',{compact:true});
    // 普通图表：连续时间不平滑；空点显式保留组合、覆盖和观测间断，不跨缺价连线。
    const lines:LineSeriesOption[]=chart.map((s,index)=>({id:s.id,name:s.name,type:'line',smooth:false,connectNulls:false,showSymbol:false,symbol:['circle','rect','triangle','diamond'][index%4],symbolSize:7,lineStyle:{width:2.5,type:(['solid','dashed','dotted'] as const)[index%3]},itemStyle:{color:s.color==='var(--text)'?'#1c1c1e':s.color},emphasis:{focus:'series'},data:points.flatMap((p,i)=>[...(p.breakBefore?[[Date.parse(p.at),null]]:[]),[Date.parse(p.at),s.values[i]]])}));
    const base=chartTheme();
    const option:EChartsOption={...base,
        grid:{left:8,right:16,top:12,bottom:50,containLabel:true},
        xAxis:{...base.xAxis,axisLabel:{fontFamily:NUMBER_FONT,color:'#6c6c70',hideOverlap:true,formatter:(value:number)=>Date.parse(points.at(-1)!.at)-Date.parse(points[0].at)<172800000?new Date(value).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'}):new Date(value).toLocaleDateString(locale,{month:'numeric',day:'numeric'})}},
        legend:{type:'scroll',selectedMode:series[0]?.id==='total',bottom:0,left:0,right:0,itemWidth:10,itemHeight:10,itemGap:18,icon:'circle',textStyle:{fontSize:12,fontFamily:NUMBER_FONT,color:'#6c6c70'}},
        yAxis:{...base.yAxis,min:(v:{min:number})=>Math.min(0,v.min),max:(v:{max:number})=>Math.max(0,v.max),axisLabel:{fontFamily:NUMBER_FONT,color:'#6c6c70',formatter:fmt}},
        tooltip:{...base.tooltip,trigger:'axis',axisPointer:{type:'line',lineStyle:{color:'#8e8e93',type:'dashed'}},formatter:raw=>{
            const rows=(Array.isArray(raw)?raw:[raw]) as {seriesName?:string;value?:[number,number|null]}[];
            const time=rows.find(row=>row.value)?.value?.[0];
            return [time?new Date(time).toLocaleString(locale):'',...rows.map(row=>`${row.seriesName}: ${row.value?.[1]==null?'—':mode==='percent'?fmt(row.value[1]):format(row.value[1])}`)].join('\n');
        }},series:lines};
    return <div className="history-plot"><EChart option={option} label={t('Asset value changes over the selected period')} legends={series[0]?.id==='total'?chart.map(s=>({name:s.name,color:s.color})):[]}/><HistoryInspector points={points} series={chart} mode={mode}/></div>;
}
export function AssetAllocation({snapshot}:{snapshot:PortfolioSnapshot}){
    const {t}=useLocale(),{format}=useMoney();
    const sums=Object.fromEntries(ASSET_CATEGORIES.map(c=>[c,0]));let liabilities=0;
    for(const p of snapshot.positions)if(p.valueUsd!=null){if(p.valueUsd>0)sums[assetCategory(p)]+=p.valueUsd;else liabilities+=p.valueUsd;}
    const positive=Object.values(sums).reduce((a,b)=>a+b,0),base=chartTheme();
    const option:EChartsOption={...base,xAxis:{show:false},yAxis:{show:false},
        tooltip:{...base.tooltip,trigger:'item',formatter:raw=>{const item=raw as {name?:string;value?:number;percent?:number};return `${item.name}\n${format(Number(item.value))} · ${(item.percent??0).toFixed(2)}%`;}},
        series:[{id:'asset-allocation',type:'pie',radius:['52%','76%'],center:['50%','50%'],stillShowZeroSum:false,label:{show:false},itemStyle:{borderColor:'#fff',borderWidth:2},emphasis:{scale:true},data:ASSET_CATEGORIES.map((c,i)=>({id:c,name:t(labels[c]),value:sums[c],itemStyle:{color:colors[i]}}))}]};
    return <Panel title={t('Asset allocation')} sub={t('Allocation by positive asset value · liabilities deducted from net total')}><div className="asset-allocation">
        <div className="asset-donut"><EChart option={option} label={ASSET_CATEGORIES.map(c=>`${t(labels[c])} ${positive?(sums[c]/positive*100).toFixed(2):0}%`).join(', ')}/><div className="asset-donut-total"><span>{t('Total assets')}</span><strong className="num">{format(snapshot.totalUsd)}</strong></div></div>
        <ul>{ASSET_CATEGORIES.map((c,i)=><li key={c}><i style={{background:colors[i]}}/><span>{t(labels[c])}</span><strong className="num">{format(sums[c])}</strong><small className="num">{positive?(sums[c]/positive*100).toFixed(2):'0.00'}%</small></li>)}{liabilities<0&&<li><span>{t('Liabilities')}</span><strong className="num">{format(liabilities)}</strong></li>}</ul>
    </div></Panel>;
}
function HistoryPanel({history,holdings,range,onRange,loading}:{history:PortfolioHistory|null;holdings:boolean;range:HistoryRange;onRange:(range:HistoryRange)=>void;loading:boolean}){
    const {t}=useLocale(),{format}=useMoney();const [mode,setMode]=useState<'amount'|'percent'>('amount'),[selected,setSelected]=useState<string[]|null>(null),[slots,setSlots]=useState<string[]>([]);
    const points=history?.points??[],last=points.at(-1),first=points[0];
    const choices = useMemo(() => {
        if (!holdings || !history) return [];
        // Map keeps the first appearance order but the most recent name for each position.
        const latest = new Map<string, HistoryPoint['positions'][number]>();
        for (const p of history.points) {
            for (const a of p.positions) if (a.category !== 'cash') latest.set(a.id, a);
        }
        return Array.from(latest.values(), a => {
            const identity = assetIdentity(a.symbol, a.name, a.category === 'stocks' ? 'stock' : 'crypto');
            const parts = a.id.split(':');
            const account = parts[0] === 'binance' ? parts[1] : null;
            const suffix = account ? [t(BINANCE_ACCOUNT_LABELS[account as BinanceAccountKind] ?? 'Binance'), ...parts.slice(2, -1)].join(' · ') : '';
            return { id: a.id, name: identity.name + ' · ' + identity.symbol + (account ? ' · ' + suffix : '') };
        });
    }, [history, holdings, t]);
    const active=selected??choices.slice(0,5).map(a=>a.id);
    const visible=choices.filter(a=>active.includes(a.id));
    const colorSlots=slots.map(id=>visible.some(a=>a.id===id)?id:'');
    for(const a of visible)if(!colorSlots.includes(a.id)){const empty=colorSlots.indexOf('');if(empty<0)colorSlots.push(a.id);else colorSlots[empty]=a.id;}
    const series:Series[]=holdings?visible.map(a=>({id:a.id,name:a.name,color:colors[colorSlots.indexOf(a.id)],values:points.map(p=>p.positions.find(v=>v.id===a.id)?.valueUsd??null)})):
        ['total',...ASSET_CATEGORIES].map((id,i)=>({id,name:t(labels[id as keyof typeof labels]),color:id==='total'?'var(--text)':colors[i-1],values:points.map(p=>p.complete||p.coverage?id==='total'?p.totalUsd:p.categories[id as keyof typeof p.categories]:null)}));
    const adjusted=points.some((p,i)=>i>0&&p.composition!==points[i-1].composition);
    const complete=points.filter(p=>p.complete||p.coverage);
    const comparable=!!complete[0]&&!!complete.at(-1)&&complete[0].coverage===complete.at(-1)!.coverage;
    const change=valueChange(comparable?complete[0]?.totalUsd??null:null,comparable?complete.at(-1)?.totalUsd??null:null);
    return <Panel title={t(holdings?'Holding value changes':'Total asset changes')} sub={t('Observed value changes include quantity adjustments and exchange rates; they are not investment returns.')} bodyClassName="history-panel-body">
        <div className="analytics-controls"><FollowingSurface selected={range} className="route-switch analytics-range" label={t('Time range')}>{HISTORY_RANGES.map(r=><button data-testid={`${holdings?'holdings':'assets'}-range-${r}`} data-follow-key={r} aria-pressed={range===r} key={r} onClick={()=>onRange(r)}>{t(ranges[r])}</button>)}</FollowingSurface><FollowingSurface selected={mode} className="route-switch analytics-mode" label={t('Change measure')}>{(['amount','percent'] as const).map(m=><button data-testid={`${holdings?'holdings':'assets'}-measure-${m}`} data-follow-key={m} key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{t(m==='amount'?'Amount':'Percentage')}</button>)}</FollowingSurface></div>
        {holdings&&choices.length>0&&<fieldset className="history-series-options"><legend>{t('Choose up to 10 holdings')}</legend>{choices.map(a=><label key={a.id} className="history-series-choice"><input data-testid={`history-series-${a.id}`} type="checkbox" disabled={!active.includes(a.id)&&active.length>=10} checked={active.includes(a.id)} onChange={e=>{setSlots(colorSlots);setSelected(e.target.checked?[...active,a.id]:active.filter(id=>id!==a.id));}}/><span>{a.name}</span></label>)}</fieldset>}
        {!holdings&&<div className="history-change-summary"><span>{t('Period change')} <strong className="num">{change.amount==null?'—':format(change.amount,'USD',{signed:true})}</strong></span><span className="num">{change.percent==null?'—':`${change.percent>=0?'+':''}${change.percent.toFixed(2)}%`}</span></div>}
        {loading&&<p role="status" className="text-xs text-faint">{t('Loading history…')}</p>}
        <HistoryPlot points={points} series={series} mode={mode}/>
        {series.length>0&&points.length>0&&<DataTableFrame><table className="data-table history-summary-table"><thead><tr><th>{t(holdings?'Holding':'Asset category')}</th><th className="is-num">{t('Beginning value')}</th><th className="is-num">{t('Ending value')}</th><th className="is-num">{t('Change amount')}</th><th className="is-num">{t('Change percentage')}</th></tr></thead><tbody>{series.map(s=>{
            const start=s.values.findIndex(v=>v!=null),end=s.values.reduce<number>((last,v,i)=>v!=null?i:last,-1);const before=s.values[start]??null,after=s.values[end]??null,delta=valueChange(!holdings&&!comparable?null:before,after);
            return <tr key={s.id}><td><span className="history-series-name"><i style={{background:s.color}}/>{s.name}</span></td><td className="num is-num" title={points[start]?.at}>{before==null?'—':format(before)}</td><td className="num is-num" title={points[end]?.at}>{after==null?'—':format(after)}</td><td className="num is-num">{delta.amount==null?'—':format(delta.amount,'USD',{signed:true})}</td><td className="num is-num">{delta.percent==null?'—':`${delta.percent>=0?'+':''}${delta.percent.toFixed(2)}%`}</td></tr>;
        })}</tbody></table></DataTableFrame>}
        {series.length>0&&points.length>0&&<details className="history-data"><summary data-testid={`${holdings?'holdings':'assets'}-history-data`}>{t('View recorded values')}</summary><DataTableFrame><table className="data-table"><thead><tr><th>{t('Observation time')}</th>{series.map(s=><th className="is-num" key={s.id}>{s.name}</th>)}</tr></thead><tbody>{points.map((p,i)=><tr key={`${p.at}-${i}`}><td><time>{new Date(p.at).toLocaleString()}</time></td>{series.map(s=><td className="num is-num" key={s.id}>{s.values[i]==null?'—':format(s.values[i]!)}</td>)}</tr>)}</tbody></table></DataTableFrame></details>}
        <div className="history-notices">
        {adjusted&&<Notice>{t('This period includes balance or holding quantity adjustments. Value changes are not pure price gains or losses.')}</Notice>}
        {points.some(p=>!p.complete)&&<Notice kind="warning">{t('Partial observations show priced assets only. Changes in the priced assets or account coverage break comparisons; missing assets are not assumed to be zero.')}</Notice>}
        </div>
        <p className="history-footnote text-xs text-faint">{t('History begins')}: {history?.startedAt?new Date(history.startedAt).toLocaleString():'—'} · {t('Hourly observations; recorded while the page is closed too. Comparisons use the first and last available observations. Gaps and adjustments break the line. No earlier account history is assumed.')}{first&&last&&` · ${points.length} ${t('observations')}`}</p>
    </Panel>;
}
export default function AssetAnalytics({snapshot,page='assets'}:{snapshot:PortfolioSnapshot;page?:Exclude<PortfolioPage,'settings'>}){
    const {t}=useLocale(),api=useApiPrefix(),[range,setRange]=useState<HistoryRange>('month');
    const [history,setHistory]=useState<PortfolioHistory|null>(null),[error,setError]=useState('');
    useEffect(()=>{const controller=new AbortController();setError('');setHistory(null);void fetch(`${api}/portfolio/history?range=${range}`,{cache:'no-store',signal:controller.signal}).then(async r=>{if(!r.ok)throw Error();const h=await r.json();if(!controller.signal.aborted)setHistory(h);}).catch(()=>{if(!controller.signal.aborted)setError('Unable to load asset history.');});return()=>controller.abort();},[api,range,snapshot.asOf]);
    return <>{error&&<Notice kind="error">{t(error)}</Notice>}{snapshot.historyRecordingError&&<Notice kind="warning">{t('Current values loaded, but history could not be recorded. Please retry later.')}</Notice>}{page==='assets'&&<AssetAllocation snapshot={snapshot}/>}<HistoryPanel history={history} holdings={page==='stocks'} range={range} onRange={setRange} loading={!history&&!error}/></>;
}
