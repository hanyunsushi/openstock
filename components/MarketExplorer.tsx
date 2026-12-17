'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApiPrefix } from '@/components/ApplicationRuntime';
import { useLocale } from '@/components/LocaleProvider';
import FollowingSurface from '@/components/motion/FollowingSurface';
import TradingViewWidget from '@/components/TradingViewWidget';
import RefreshButton from '@/components/RefreshButton';
import LoadingIndicator from '@/components/LoadingIndicator';
import DataTableFrame from '@/components/DataTableFrame';
import ChangePill from '@/components/ChangePill';
import PriceFlash from '@/components/PriceFlash';
import { marketQuotesConfig } from '@/lib/constants';
import { type Market } from '@/lib/markets';
import {cn} from '@/lib/utils';
import Money from '@/components/Money';
import CompanyLogo from '@/components/CompanyLogo';
import { isRealtime } from '@/lib/market-data';
import { type LiveQuote } from '@/hooks/useLiveQuotes';

const script = 'https://s3.tradingview.com/external-embedding/embed-widget-';
const ranges = [['1D', '1D'], ['1M', '1M'], ['3M', '3M'], ['12M', '1Y'], ['60M', '5Y'], ['ALL', 'All']] as const;
const nativeMarkets = new Set(['us', 'cn', 'hk', 'crypto']);
// Only US exchange prefixes are aliases for the existing Finnhub quote contract.
const quoteSymbol = (symbol: string) => symbol.replace(/^(NASDAQ|NYSE|AMEX):/, '');
const finite = (value: number | undefined): value is number => value != null && Number.isFinite(value);

// 展示信息模块 / 切换路由：分组、时间范围与原生报价；图表保留供应商数据和署名。
export default function MarketExplorer({ market, chart = false }: { market: Market; chart?: boolean }) {
    const { locale, t } = useLocale();
    const apiPrefix = useApiPrefix();
    const [groupIndex, setGroupIndex] = useState(0);
    const [picked, setPicked] = useState('');
    const [range, setRange] = useState('12M');
    const [vendor, setVendor] = useState(false);
    const [revision, setRevision] = useState(0);
    const [state, setState] = useState<{ key: string; quotes: Record<string, LiveQuote | null>; pending: boolean; error: boolean }>({ key: '', quotes: {}, pending: true, error: false });
    const native = nativeMarkets.has(market.id);
    const group = market.groups[groupIndex] ?? market.groups[0];
    const selected = group.symbols.find(([symbol]) => symbol === picked) ?? group.symbols[0];
    const symbols = [...new Set(market.groups.flatMap(g => g.symbols.map(([symbol]) => quoteSymbol(symbol))))].join(',');
    const requestKey = `${market.id}:${symbols}`;
    const current = state.key === requestKey;
    const pending = native && (!current || state.pending);
    useEffect(() => {
        if (!native) return;
        const abort = new AbortController();
        let loading = false;
        const load = async () => {
            if (loading) return;
            loading = true;
            setState(previous => ({ key: requestKey, quotes: previous.key === requestKey ? previous.quotes : {}, pending: true, error: false }));
            try {
                const response = await fetch(`${apiPrefix}/quotes?symbols=${encodeURIComponent(symbols)}`, { signal: abort.signal });
                if (!response.ok) throw new Error('Quote request failed');
                const quotes: Record<string, LiveQuote | null> = await response.json();
                if (!abort.signal.aborted) setState({ key: requestKey, quotes, pending: false, error: false });
            } catch {
                if (!abort.signal.aborted) setState(previous => ({ ...previous, pending: false, error: true }));
            } finally { loading = false; }
        };
        void load();
        const refresh = () => { if (document.visibilityState === 'visible') void load(); };
        const timer = setInterval(refresh, isRealtime ? 15_000 : 3_600_000);
        document.addEventListener('visibilitychange', refresh);
        return () => { abort.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
    }, [apiPrefix, native, requestKey, symbols, revision]);
    const quote = (symbol: string) => current ? state.quotes[quoteSymbol(symbol)] : null;
    const available = group.symbols.some(([symbol]) => finite(quote(symbol)?.c));
    const delayed = group.symbols.some(([symbol]) => quote(symbol)?.delayed);
    const stale = group.symbols.some(([symbol]) => quote(symbol)?.stale);
    const prefix = chart ? 'leaders' : 'quotes';
    const tvLocale = locale === 'zh-CN' ? 'zh_CN' : 'en';
    return <div className={cn("market-explorer", chart && "has-chart")}>
        <FollowingSurface selected={group.title} label={t('Market groups')} className="route-switch market-group-tabs">
            {market.groups.map((item, index) => <button data-testid={`${prefix}-group-${index}`} data-follow-key={item.title} key={item.title} type="button" aria-pressed={item === group} onClick={() => { setGroupIndex(index); setPicked(''); }} className={cn(item === group && 'is-active')}>{t(item.title)}</button>)}
        </FollowingSurface>
        {chart && <>
            <div className="market-chart-caption"><span className="mono">{selected[0].split(':').at(-1)}</span><strong>{selected[1]}</strong></div>
            <TradingViewWidget scriptUrl={`${script}mini-symbol-overview.js`} height={174} config={{ symbol: selected[0], dateRange: range, chartOnly: true, noTimeScale: false, colorTheme: 'light', isTransparent: true, locale: tvLocale, trendLineColor: '#0088ff', underLineColor: 'rgba(0,136,255,.12)', underLineBottomColor: 'rgba(0,136,255,0)' }} />
            <FollowingSurface selected={range} label={t('Chart period')} className="route-switch market-range">
                {ranges.map(([value, label]) => <button data-testid={`${prefix}-range-${value.toLowerCase()}`} type="button" data-follow-key={value} key={value} aria-pressed={range === value} onClick={() => setRange(value)} className={cn(range === value && 'is-active')}>{t(label)}</button>)}
            </FollowingSurface>
        </>}
        {native && <div className="market-data-status">
            <span role="status" data-page-preparing={pending || undefined}>{pending ? <><LoadingIndicator small />{t('Loading')}</> : state.error ? t('Unable to load quotes') : !available ? t('Quotes unavailable') : t(stale ? 'Cached quotes' : delayed ? 'Delayed quotes' : 'Latest quotes')}</span>
            <div className="flex items-center gap-1"><button data-testid={`${prefix}-provider-toggle`} type="button" className="market-provider-toggle" aria-pressed={vendor} onClick={() => setVendor(value => !value)}>{vendor ? t('Table view') : 'TradingView'}</button><RefreshButton testId={`${prefix}-refresh`} loading={pending} label="Refresh quotes" onRefresh={() => setRevision(value => value + 1)} /></div>
        </div>}
        {!native || vendor ? <TradingViewWidget scriptUrl={`${script}market-quotes.js`} height={chart ? 360 : 480} config={marketQuotesConfig([group], tvLocale)} /> : <DataTableFrame className="market-quotes-scroll" preparing={pending && !Object.keys(state.quotes).length}>
            <table className="data-table market-quotes-table" aria-label={`${t(group.title)} ${t('Quotes')}`} aria-busy={pending}>
                <thead><tr><th scope="col">{t('Company')}</th><th scope="col" className="is-num">{t('Price')}</th><th scope="col" className="is-num">{t('Today')}</th></tr></thead>
                <tbody>{group.symbols.map(([symbol, name]) => {
                    const q = quote(symbol);
                    const price = q?.c;
                    return <tr key={symbol}>
                        <td>{chart ? <button data-testid={`${prefix}-symbol-${symbol}`} type="button" className="market-company" aria-pressed={selected[0] === symbol} onClick={() => setPicked(symbol)}><CompanyLogo symbol={symbol} name={name}/><span className="market-company-copy"><strong>{name}</strong><span className="mono">{symbol.split(':').at(-1)}</span></span></button> : <Link data-testid={`${prefix}-stock-${symbol}`} className="market-company" href={`/stocks/${quoteSymbol(symbol)}`}><CompanyLogo symbol={symbol} name={name}/><span className="market-company-copy"><strong>{name}</strong><span className="mono">{symbol.split(':').at(-1)}</span></span></Link>}</td>
                        <td className="is-num"><PriceFlash value={price}>{finite(price) ? <Money value={price} currency={q?.currency??(market.id==='cn'?'CNY':market.id==='hk'?'HKD':market.id==='crypto'?'USDT':'USD')}/> : '—'}</PriceFlash></td>
                        <td className="is-num"><ChangePill value={finite(price) ? q?.dp : null} locale={locale} /></td>
                    </tr>;
                })}</tbody>
            </table>
        </DataTableFrame>}
        {native && !pending && !vendor && !available && <p className="market-quote-note">{t('View this market on TradingView while native quotes are unavailable.')}</p>}
    </div>;
}
