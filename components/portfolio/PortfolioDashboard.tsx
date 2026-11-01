'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useApiPrefix} from '@/components/ApplicationRuntime';
import {useLocale} from '@/components/LocaleProvider';
import {type ManualHolding,type PortfolioSnapshot} from '@/lib/holdings';
import Panel from '@/components/Panel';
import CashAssets from './CashAssets';
import AssetAnalytics from './AssetAnalytics';
import DataTableFrame from '@/components/DataTableFrame';
import RefreshButton from '@/components/RefreshButton';
import LoadingIndicator from '@/components/LoadingIndicator';
import AnimatedNumber from '@/components/motion/AnimatedNumber';
import ChangePill from '@/components/ChangePill';
import Notice from '@/components/Notice';
import {assetIdentity} from '@/lib/asset-identity';
import CompanyLogo from '@/components/CompanyLogo';
import {Plus,Trash2,Settings2,WalletCards} from '@/components/icons';
import HoldingsHeatmap from './HoldingsHeatmap';
import HoldingEditor from './HoldingEditor';
import {BinanceAccountCoverage,BinanceBalancesTable,BinanceFuturesTable} from './BinanceAccountDetails';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import Money,{useMoney} from '@/components/Money';
import type {PortfolioPage} from '@/lib/portfolio-navigation';

export default function PortfolioDashboard({page='assets'}:{page?:PortfolioPage}){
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
    const {format:money,displayCurrency,fxDate}=useMoney();
    const positions=data?.positions??[];const manual=positions.filter(p=>p.source==='manual');const crypto=positions.filter(p=>p.source==='binance');const unpriced=positions.filter(p=>p.valueUsd==null);
    return <div className="portfolio-dashboard" aria-busy={loading} data-page-preparing={loading&&!data?'true':undefined}>
        {page==='assets'&&<div className="portfolio-summary"><div className="portfolio-total"><span className="kicker text-faint">{t('Total assets')}</span><strong className="num">{data?<><AnimatedNumber value={data.totalUsd} format={value=>money(value)}/></>:'—'}</strong><span className="text-xs text-faint">{t('Cash, custom stocks and Binance accounts')} · {data?new Date(data.asOf).toLocaleTimeString(numberLocale):t('Loading')}</span></div><div className="portfolio-summary-meta"><span><strong className="num">{manual.length}</strong>{t('Custom stocks')}</span><span><strong className="num">{new Set(crypto.filter(p=>assetIdentity(p.symbol,p.company,'crypto').kind==='crypto').map(p=>p.symbol)).size}</strong>{t('Crypto assets')}</span>{crypto.some(p=>assetIdentity(p.symbol,p.company,'crypto').kind==='stock')&&<span><strong className="num">{new Set(crypto.filter(p=>assetIdentity(p.symbol,p.company,'crypto').kind==='stock').map(p=>p.symbol)).size}</strong>{t('Binance stocks')}</span>}{unpriced.length>0&&<span><strong className="num">{unpriced.length}</strong>{t('Not priced')}</span>}<RefreshButton testId="portfolio-refresh" label="Refresh holdings" loading={loading} onRefresh={()=>void refresh()}/></div></div>}
        {page!=='assets'&&<div className="portfolio-page-toolbar"><RefreshButton testId="portfolio-refresh" label="Refresh holdings" loading={loading} onRefresh={()=>void refresh()}/></div>}
        {error&&<Notice kind="error">{error}{data&&` · ${t('Showing the last successful snapshot.')}`}</Notice>}
        {data?.warnings.map(warning=><Notice key={warning} kind={warning.includes('BTC valuation')?'info':'warning'}>{t(warning)}</Notice>)}
        {loading&&!data&&<div className="empty-state" role="status"><LoadingIndicator/>{t('Loading holdings…')}</div>}
        {data&&page==='assets'&&<AssetAnalytics snapshot={data} page={page}/>}
        {page==='assets'&&<>
        <CashAssets assets={data?.cashAssets??[]} disabled={!data} onSaved={()=>void refresh()}/>
        </>}
        {page==='stocks'&&<Panel title={t('Holdings heatmap')} sub={t('Allocation by value · price performance by color')}><HoldingsHeatmap positions={positions.filter(p=>p.source!=='cash')} totalUsd={data?.totalUsd??0}/>{unpriced.length>0&&<Notice>{t('Excluded from allocation because price or exchange rate is unavailable:')} {unpriced.map(p=>assetIdentity(p.symbol,p.company,p.source==='manual'?'stock':'crypto').name).join(' · ')}</Notice>}</Panel>}
        {data&&page==='stocks'&&<AssetAnalytics snapshot={data} page={page}/>}
        {page==='stocks'&&<>
        <Panel title={t('Custom stock holdings')} sub={t('Your shares, valued at the latest available quote')} action={<button data-testid="holding-add" type="button" className="btn btn-primary" disabled={!data} onClick={()=>setEditor({holding:null})}><Plus/>{t('Add holding')}</button>}>
            {manual.length?<DataTableFrame><table className="data-table holdings-table"><thead><tr><th>{t('Company')}</th><th className="is-num">{t('Shares')}</th><th className="is-num">{t('Price')}</th><th className="is-num">{t('Holding value')}</th><th className="is-num">{t('Today')}</th><th><span className="sr-only">{t('Actions')}</span></th></tr></thead><tbody>{manual.map(p=><tr key={p.id}><td><Link data-testid={`holding-stock-${p.symbol}`} href={`/stocks/${encodeURIComponent(p.symbol)}`} className="holding-company"><CompanyLogo symbol={p.symbol} name={p.company}/><span><strong>{p.company}</strong><span className="mono block text-xs text-faint">{p.symbol}</span></span></Link></td><td className="num is-num">{p.quantity.toLocaleString(numberLocale,{maximumFractionDigits:12})}</td><td className="num is-num"><Money value={p.price} currency={p.currency}/>{(p.stale||p.delayed)&&<small className="block text-xs text-faint">{t(p.stale?'Stale':'Delayed')}</small>}</td><td className="num is-num"><Money value={p.value} currency={p.currency}/>{displayCurrency==='native'&&p.valueUsd!=null&&p.currency!=='USD'&&<small className="block text-xs text-faint">≈ {money(p.valueUsd)}</small>}</td><td className="is-num"><ChangePill value={p.changePercent} locale={numberLocale}/></td><td><div className="flex justify-end gap-1"><button data-testid={`holding-edit-${p.symbol}`} className="icon-btn" type="button" title={t('Edit holding')} aria-label={`${t('Edit holding')} ${p.company}`} onClick={()=>setEditor({holding:data!.holdings.find(h=>h.symbol===p.symbol)!})}><Settings2/></button><button data-testid={`holding-delete-${p.symbol}`} className="icon-btn is-danger" type="button" title={t('Remove holding')} aria-label={`${t('Remove holding')} ${p.company}`} onClick={()=>setRemove(data!.holdings.find(h=>h.symbol===p.symbol)!)}><Trash2/></button></div></td></tr>)}</tbody></table></DataTableFrame>:<div className="empty-state py-8"><WalletCards/><h3>{t('No custom holdings yet')}</h3><p>{t('Add the stocks you own and their share counts.')}</p></div>}
        </Panel>
        <Panel title={t('Binance accounts')} sub={t(data?.binanceConnected?'Connected':'Not connected')}>
            {data?.binanceConnected&&<BinanceAccountCoverage accounts={data.binanceAccounts??[]}/>}
            {crypto.length?<BinanceBalancesTable positions={crypto}/>:<div className="empty-state py-8"><h3>{t(data?.binanceConnected?'No balances retrieved':'Connect Binance in Personal settings')}</h3><p>{t(data?.binanceConnected?'Refresh to retrieve balances from accessible accounts.':'Your balances will appear here after you connect a read-only API key.')}</p>{!data?.binanceConnected&&<Link data-testid="portfolio-connect" href="/portfolio/settings" className="btn btn-ghost">{t('Go to settings')}</Link>}</div>}
            <BinanceFuturesTable positions={data?.futuresPositions??[]} balances={crypto}/>
            <p className="text-xs text-faint mt-4">{t('Margin balances deduct borrowed funds and interest. Futures use wallet equity including unrealized P/L, not leveraged notional. Futures equity has no comparable 24h return and stays gray.')}</p>
        </Panel>
        </>}
        <p className="portfolio-footnote text-xs text-faint">{t('Refreshes every minute while visible. Quotes follow the configured provider cache; values are estimates, not trading prices.')}{(fxDate||data?.fxDate)&&` · ${t('FX date')}: ${fxDate||data?.fxDate} (Frankfurter / ECB)`}</p>
        {editor&&<HoldingEditor holding={editor.holding} onClose={()=>setEditor(null)} onSaved={()=>void refresh()}/>}
        {remove&&<Dialog open onOpenChange={open=>{if(!open&&!deleting)setRemove(null);}}><DialogContent className="confirmation-dialog" onEscapeKeyDown={e=>{if(deleting)e.preventDefault();}} onPointerDownOutside={e=>{if(deleting)e.preventDefault();}}><DialogTitle>{t('Remove holding')}</DialogTitle><DialogDescription>{remove.company} · {remove.symbol}<br/>{t('This removes your manual record. It does not place an order or change any brokerage balance.')}</DialogDescription><div className="flex justify-end gap-2"><button data-testid="holding-remove-cancel" type="button" className="btn btn-ghost" disabled={deleting} onClick={()=>setRemove(null)}>{t('Cancel')}</button><button data-testid="holding-remove-confirm" type="button" className="btn btn-primary" disabled={deleting} onClick={()=>void destroy()}>{deleting&&<LoadingIndicator small/>}{t('Remove')}</button></div></DialogContent></Dialog>}
    </div>;
}
