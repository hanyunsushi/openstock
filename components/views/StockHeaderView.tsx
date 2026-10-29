'use client';

import React from 'react';
import Image from 'next/image';
import { useLocale } from '@/components/LocaleProvider';
import { Bell, CalendarClock, Gauge, Landmark, MoveVertical } from "@/components/icons";
import WatchlistButton from "@/components/WatchlistButton";
import CreateAlertModal from "@/components/watchlist/CreateAlertModal";


import Money from '@/components/Money';
import StockLivePrice from "@/components/stocks/StockLivePrice";


import { formatSymbolForTradingView } from "@/lib/utils";
import { hasFinnhubQuotes, hasOpenStockQuotes } from "@/lib/markets";
import { symbolInfoConfig } from "@/lib/constants";
import TradingViewWidget from "@/components/TradingViewWidget";

import type { getCompanyProfile } from '@/lib/actions/finnhub.actions';
import type { LiveQuote } from '@/hooks/useLiveQuotes';
function TradingViewHeader({ symbol, isInWatchlist }: {symbol:string; isInWatchlist:boolean}) {
    const tvSymbol = formatSymbolForTradingView(symbol);
    const {locale,t} = useLocale();
    const tvLocale = locale === 'zh-CN' ? 'zh_CN' : 'en';
    return (
        <section className="hatch">
            <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                    <h1 className="mono truncate text-xl font-medium tracking-[-0.02em]">{symbol}</h1>
                    <p className="text-[12.5px] text-faint">{tvSymbol.split(':')[0]} · {t('quote via TradingView')}</p>
                </div>
                <div className="flex items-center gap-2">
                    <WatchlistButton symbol={symbol} company={symbol} isInWatchlist={isInWatchlist} />
                    <span className="pill h-9 px-3" title={t('Price alerts need a quote source we can check every 5 minutes')}>
                        <Bell /> {t('Alerts: US stocks and crypto')}
                    </span>
                </div>
            </div>
            <div className="card mt-0 p-1">
                <TradingViewWidget scriptUrl="https://s3.tradingview.com/external-embedding/embed-widget-symbol-info.js" config={symbolInfoConfig(tvSymbol, tvLocale)} height={180} />
            </div>
        </section>
    );
}

export default function StockHeaderView({symbol, isInWatchlist, quote, profile}: {symbol:string; isInWatchlist:boolean; quote:LiveQuote | null; profile:Awaited<ReturnType<typeof getCompanyProfile>>}) {
    const {t} = useLocale();
    if (!hasOpenStockQuotes(symbol)) return <TradingViewHeader symbol={symbol} isInWatchlist={isInWatchlist} />;
    const currency = quote?.currency||profile?.currency||(symbol.startsWith('BINANCE:')?'USDT':symbol.startsWith('HKEX:')?'HKD':/^(SSE|SZSE):/.test(symbol)?'CNY':'USD');
    const company = profile?.name || symbol;
    const money = (value?: number) => <Money value={value} currency={currency}/>;

    const stats = [
        { label: t('Open'), icon: CalendarClock, value: money(quote?.o), hint: t('First trade of the session') },
        { label: t('Day range'), icon: MoveVertical, value: quote?.l && quote?.h ? <>{money(quote.l)} – {money(quote.h)}</> : '—', hint: t('Low to high') },
        { label: t('Prev close'), icon: Gauge, value: money(quote?.pc), hint: t('Last session') },
        { label: t('Market cap'), icon: Landmark, value: profile?.marketCapitalization ? <Money value={profile.marketCapitalization*1e6} currency={currency} compact/> : '—', hint: t('Reference valuation') },
    ];

    return (
        <section className="hatch">
            <div className="card flex flex-wrap items-center gap-x-6 gap-y-4 p-4">
                <div className="flex min-w-0 flex-1 basis-64 items-center gap-5">
                    {profile?.logo ? (
                        <span className="logo-well size-11"><Image src={profile.logo} alt="" width={44} height={44} unoptimized className="size-full object-contain p-1.5" /></span>
                    ) : (
                        <span className="logo-well is-empty size-11">{symbol[0]}</span>
                    )}
                    <div className="min-w-0">
                        <h1 className="truncate text-xl font-medium tracking-[-0.03em]">{company}</h1>
                        <p className="mono truncate text-[12.5px] text-faint">
                            {[symbol, profile?.exchange, profile?.finnhubIndustry].filter(Boolean).join(' · ')}
                        </p>
                    </div>
                </div>

                <StockLivePrice symbol={symbol} initial={quote} currency={currency} />

                <div className="flex items-center gap-2">
                    <WatchlistButton symbol={symbol} company={company} isInWatchlist={isInWatchlist} />
                    {hasFinnhubQuotes(symbol) && !symbol.startsWith('BINANCE:') && (
                        <CreateAlertModal symbol={symbol} currentPrice={quote?.c} currency={currency}>
                            <button data-testid="stock-create-alert" type="button" className="btn btn-primary"><Bell /> {t('Set alert')}</button>
                        </CreateAlertModal>
                    )}
                </div>
            </div>

            <div className="bento mt-0">
                {stats.map(({ label, icon: Icon, value, hint }) => (
                    <div key={label} className="bento-tile gap-3">
                        <div className="bento-head"><span className="bento-ico"><Icon /></span>{label}</div>
                        <p className="num truncate text-[17px] font-bold tracking-[-0.02em]">{value}</p>
                        <p className="text-[12px] text-faint">{hint}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}
