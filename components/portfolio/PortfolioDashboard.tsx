'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useApiPrefix} from '@/components/ApplicationRuntime';
import {useLocale} from '@/components/LocaleProvider';
import {type ManualHolding,type PortfolioSnapshot} from '@/lib/holdings';
import Panel from '@/components/Panel';
import DataTableFrame from '@/components/DataTableFrame';
import RefreshButton from '@/components/RefreshButton';
import LoadingIndicator from '@/components/LoadingIndicator';
import AnimatedNumber from '@/components/motion/AnimatedNumber';
import ChangePill from '@/components/ChangePill';
import CompanyLogo from '@/components/CompanyLogo';
import {Plus,Trash2,Settings2,WalletCards} from '@/components/icons';
import HoldingsHeatmap from './HoldingsHeatmap';
import HoldingEditor from './HoldingEditor';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {formatPrice} from '@/lib/utils';

export default function PortfolioDashboard(){
    const api=useApiPrefix();const {locale,t}=useLocale();const numberLocale=locale==='zh-CN'?'zh-CN':'en-US';
    const [data,setData]=useState<PortfolioSnapshot|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
    const [editor,setEditor]=useState<{holding:ManualHolding|null}|null>(null);const [remove,setRemove]=useState<ManualHolding|null>(null);const [deleting,setDeleting]=useState(false);
    const request=useRef<AbortController|null>(null);
    const refresh=useCallback(async()=>{
        request.current?.abort();const controller=new AbortController();request.current=controller;setLoading(true);setError('');
        try{const response=await fetch(`${api}/portfolio`,{cache:'no-store',signal:controller.signal});const body=await response.json();if(!response.ok)throw new Error(body.error||'Unable to load holdings.');if(!controller.signal.aborted)setData(body);}
        catch(e){if(!controller.signal.aborted)setError(t(e instanceof Error?e.message:'Unable to load holdings.'));}
        finally{if(!controller.signal.aborted)setLoading(false);}
    },[api,t]);
    useEffect(()=>{void refresh();const poll=()=>{if(document.visibilityState==='visible')void refresh();};const timer=setInterval(poll,60000);document.addEventListener('visibilitychange',poll);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',poll);request.current?.abort();};},[refresh]);
    const destroy=async()=>{if(!remove)return;setDeleting(true);try{const response=await fetch(`${api}/portfolio?symbol=${encodeURIComponent(remove.symbol)}`,{method:'DELETE'});if(!response.ok)throw new Error('Unable to remove holding.');setRemove(null);void refresh();}catch(e){setError(t(e instanceof Error?e.message:'Unable to remove holding.'));}finally{setDeleting(false);}};
    const money=(value:number|null,currency='USD')=>value==null?'—':currency?formatPrice(value,currency,numberLocale):`${value.toLocaleString(numberLocale)} · ${t('Currency unavailable')}`;
    const positions=data?.positions??[];const manual=positions.filter(p=>p.source==='manual');const crypto=positions.filter(p=>p.source==='binance');const unpriced=positions.filter(p=>p.valueUsd==null);
    return <div className="portfolio-dashboard" aria-busy={loading} data-page-preparing={loading&&!data?'true':undefined}>
        <div className="portfolio-summary"><div className="portfolio-total"><span className="kicker text-faint">{t('Total valued holdings')}</span><strong className="num">{data?<>≈ <AnimatedNumber value={data.totalUsd} format={value=>money(value)}/></>:'—'}</strong><span className="text-xs text-faint">{t('Custom stocks and Binance Spot')} · {data?new Date(data.asOf).toLocaleTimeString(numberLocale):t('Loading')}</span></div><div className="portfolio-summary-meta"><span><strong className="num">{manual.length}</strong>{t('Custom stocks')}</span><span><strong className="num">{crypto.length}</strong>{t('Crypto assets')}</span>{unpriced.length>0&&<span><strong className="num">{unpriced.length}</strong>{t('Not priced')}</span>}<RefreshButton testId="portfolio-refresh" label="Refresh holdings" loading={loading} onRefresh={()=>void refresh()}/></div></div>
        {error&&<p role="alert" className="notice is-error">{error}{data&&` · ${t('Showing the last successful snapshot.')}`}</p>}
        {data?.warnings.map(warning=><p key={warning} role="status" className="notice is-warning">{t(warning)}</p>)}
        {loading&&!data&&<div className="empty-state" role="status"><LoadingIndicator/>{t('Loading holdings…')}</div>}
        <Panel title={t('Holdings heatmap')} sub={t('Allocation by value · price performance by color')}><HoldingsHeatmap positions={positions} totalUsd={data?.totalUsd??0}/>{unpriced.length>0&&<p className="notice text-xs">{t('Excluded from allocation because price or exchange rate is unavailable:')} {unpriced.map(p=>p.company).join(' · ')}</p>}</Panel>
        <Panel title={t('Custom stock holdings')} sub={t('Your shares, valued at the latest available quote')} action={<button data-testid="holding-add" type="button" className="btn btn-primary" disabled={!data} onClick={()=>setEditor({holding:null})}><Plus/>{t('Add holding')}</button>}>
            {manual.length?<DataTableFrame><table className="data-table holdings-table"><thead><tr><th>{t('Company')}</th><th className="is-num">{t('Shares')}</th><th className="is-num">{t('Price')}</th><th className="is-num">{t('Holding value')}</th><th className="is-num">{t('Today')}</th><th><span className="sr-only">{t('Actions')}</span></th></tr></thead><tbody>{manual.map(p=><tr key={p.id}><td><Link data-testid={`holding-stock-${p.symbol}`} href={`/stocks/${encodeURIComponent(p.symbol)}`} className="holding-company"><CompanyLogo symbol={p.symbol} name={p.company}/><span><strong>{p.company}</strong><span className="mono block text-xs text-faint">{p.symbol}</span></span></Link></td><td className="num is-num">{p.quantity.toLocaleString(numberLocale,{maximumFractionDigits:12})}</td><td className="num is-num">{money(p.price,p.currency)}{(p.stale||p.delayed)&&<small className="block text-xs text-faint">{t(p.stale?'Stale':'Delayed')}</small>}</td><td className="num is-num">{money(p.value,p.currency)}{p.valueUsd!=null&&p.currency!=='USD'&&<small className="block text-xs text-faint">≈ {money(p.valueUsd)}</small>}</td><td className="is-num"><ChangePill value={p.changePercent} locale={numberLocale}/></td><td><div className="flex justify-end gap-1"><button data-testid={`holding-edit-${p.symbol}`} className="icon-btn" type="button" title={t('Edit holding')} aria-label={`${t('Edit holding')} ${p.company}`} onClick={()=>setEditor({holding:data!.holdings.find(h=>h.symbol===p.symbol)!})}><Settings2/></button><button data-testid={`holding-delete-${p.symbol}`} className="icon-btn is-danger" type="button" title={t('Remove holding')} aria-label={`${t('Remove holding')} ${p.company}`} onClick={()=>setRemove(data!.holdings.find(h=>h.symbol===p.symbol)!)}><Trash2/></button></div></td></tr>)}</tbody></table></DataTableFrame>:<div className="empty-state py-8"><WalletCards/><h3>{t('No custom holdings yet')}</h3><p>{t('Add the stocks you own and their share counts.')}</p></div>}
        </Panel>
        <Panel title={t('Binance Spot')} sub={t(data?.binanceConnected?'Connected':'Not connected')}>
            {crypto.length?<DataTableFrame><table className="data-table holdings-table"><thead><tr><th>{t('Asset')}</th><th className="is-num">{t('Available')}</th><th className="is-num">{t('In orders')}</th><th className="is-num">{t('Total')}</th><th className="is-num">{t('Est. value (USDT)')}</th><th className="is-num">{t('24h change')}</th></tr></thead><tbody>{crypto.map(p=><tr key={p.id}><td className="font-semibold">{p.symbol}</td><td className="is-num num">{p.available?.toLocaleString(numberLocale,{maximumSignificantDigits:12})??'—'}</td><td className="is-num num">{p.locked?.toLocaleString(numberLocale,{maximumSignificantDigits:12})??'—'}</td><td className="is-num num">{p.quantity.toLocaleString(numberLocale,{maximumSignificantDigits:12})}</td><td className="is-num num">{p.value==null?t('Not priced'):money(p.value,'USDT')}</td><td className="is-num"><ChangePill value={p.changePercent} locale={numberLocale}/></td></tr>)}</tbody></table></DataTableFrame>:<div className="empty-state py-8"><h3>{t(data?.binanceConnected?'No balances to display':'Connect Binance in Personal settings')}</h3><p>{t(data?.binanceConnected?'Refresh to retrieve your available spot balances.':'Your spot balances will appear here after you connect a read-only API key.')}</p>{!data?.binanceConnected&&<Link data-testid="portfolio-connect" href="/profile" className="btn btn-ghost">{t('Go to settings')}</Link>}</div>}
        </Panel>
        <p className="portfolio-footnote text-xs text-faint">{t('Refreshes every minute while visible. Quotes follow the configured provider cache; values are estimates, not trading prices.')}{data?.fxDate&&` · ${t('FX date')}: ${data.fxDate} (Frankfurter / ECB)`}</p>
        {editor&&<HoldingEditor holding={editor.holding} onClose={()=>setEditor(null)} onSaved={()=>void refresh()}/>}
        {remove&&<Dialog open onOpenChange={open=>{if(!open&&!deleting)setRemove(null);}}><DialogContent className="confirmation-dialog" onEscapeKeyDown={e=>{if(deleting)e.preventDefault();}} onPointerDownOutside={e=>{if(deleting)e.preventDefault();}}><DialogTitle>{t('Remove holding')}</DialogTitle><DialogDescription>{remove.company} · {remove.symbol}<br/>{t('This removes your manual record. It does not place an order or change any brokerage balance.')}</DialogDescription><div className="flex justify-end gap-2"><button data-testid="holding-remove-cancel" type="button" className="btn btn-ghost" disabled={deleting} onClick={()=>setRemove(null)}>{t('Cancel')}</button><button data-testid="holding-remove-confirm" type="button" className="btn btn-primary" disabled={deleting} onClick={()=>void destroy()}>{deleting&&<LoadingIndicator small/>}{t('Remove')}</button></div></DialogContent></Dialog>}
    </div>;
}
