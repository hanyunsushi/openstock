'use client';

import React from 'react';
import { useLocale } from '@/components/LocaleProvider';
import Panel from '@/components/Panel';
import TradingViewWidget from '@/components/TradingViewWidget';
import MarketExplorer from '@/components/MarketExplorer';
import MarketSwitcher from '@/components/MarketSwitcher';
import PageTransition from '@/components/motion/PageTransition';
import { Search } from '@/components/icons';
import { SearchButton } from '@/components/SearchCommand';
import DataFreshness from '@/components/DataFreshness';
import { MARKETS, isMarketOpen, type Market } from '@/lib/markets';
import { CRYPTO_HEATMAP_CONFIG, STOCK_HEATMAP_CONFIG, timelineConfig } from '@/lib/constants';
const scriptUrl = 'https://s3.tradingview.com/external-embedding/embed-widget-';
export default function DashboardView({ market, pulse }: { market: Market; pulse: React.ReactNode }) {
    const { locale, t } = useLocale();
    const tvLocale = locale === 'zh-CN' ? 'zh_CN' : 'en';
    const open = isMarketOpen(market);
    const native = market.pulse.some((p) => p.finnhub);
    const heatmap = market.heatmap === 'stocks'
        ? { script: 'stock-heatmap.js', config: { ...STOCK_HEATMAP_CONFIG, locale: tvLocale }, title: 'S&P 500 heatmap' }
        : market.heatmap === 'crypto'
            ? { script: 'crypto-coins-heatmap.js', config: { ...CRYPTO_HEATMAP_CONFIG, locale: tvLocale }, title: 'Crypto heatmap' }
            : null;

    return (
        <>
            <header className="page-head">
                <div>
                    <h1 className="page-title">{t('Markets')}</h1>
                    <p className="page-sub">{t('Your research workspace')} · {t(market.name)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3"><span className="pill"><span className={`status-dot ${open ? 'is-open' : ''}`} aria-hidden="true" />{t(open ? 'open now' : 'closed now')}</span><SearchButton className="btn btn-primary"><Search aria-hidden="true" />{t('Search stocks')}</SearchButton></div>
            </header>

            <MarketSwitcher active={market.id} openIds={MARKETS.filter((m) => isMarketOpen(m)).map((m) => m.id)} />
            <PageTransition routeKey={market.id}>
            <section className="hatch">
                <div className="section-head">
                    <div>
                        <h2 className="section-title">{t('Pulse')}</h2>
                        <p className="section-sub">{native ? (market.id === 'cn' || market.id === 'hk' ? t('Market snapshots') : t('Our shared quotes via Finnhub')) : `${t(market.feed)} ${t('Quotes')} via TradingView`}</p>
                    </div>
                    {native && <DataFreshness delayed={market.id === 'cn' || market.id === 'hk'} />}
                </div>
                {/* Keyed so switching markets swaps the tiles instead of reusing old widgets */}
                {pulse}
            </section>

            <div key={market.id} className="flex flex-col gap-5">
                <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                    <Panel title={t('Leaders')} sub={t('Trends by group and period')}>
                        <MarketExplorer market={market} chart />
                    </Panel>
                    {heatmap ? (
                        <Panel title={t(heatmap.title)} sub={t('Sized by market cap, coloured by today’s move')}>
                            <TradingViewWidget scriptUrl={`${scriptUrl}${heatmap.script}`} config={heatmap.config} height={560} allowExpand />
                        </Panel>
                    ) : (
                        <Panel title={t('Quotes')} sub={`${t(market.name)} ${t('leaders by group')}`}>
                            <MarketExplorer market={market} />
                        </Panel>
                    )}
                </div>

                <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    {heatmap && (
                        <Panel title={t('Quotes')} sub={`${t(market.name)} ${t('leaders by group')}`}>
                            <MarketExplorer market={market} />
                        </Panel>
                    )}
                    <Panel title={t('Top stories')} sub={t('Newest first')} className={heatmap ? '' : 'xl:col-span-2'}>
                        <TradingViewWidget scriptUrl={`${scriptUrl}timeline.js`} config={timelineConfig(market.news, tvLocale)} height={560} />
                    </Panel>
                </div>
            </div>
            </PageTransition>
        </>
    );
}
