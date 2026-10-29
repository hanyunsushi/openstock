'use client';

import React from 'react';
import { useLocale } from '@/components/LocaleProvider';

import { CandlestickChart } from "@/components/icons";
import TradingViewWidget from "@/components/TradingViewWidget";


import Panel from "@/components/Panel";
import {
    CANDLE_CHART_WIDGET_CONFIG,
    TECHNICAL_ANALYSIS_WIDGET_CONFIG,
    COMPANY_PROFILE_WIDGET_CONFIG,
    COMPANY_FINANCIALS_WIDGET_CONFIG,
} from "@/lib/constants";

import { formatSymbolForTradingView, isChartEmbeddable, tradingViewSymbolUrl } from '@/lib/utils';



const scriptUrl = 'https://s3.tradingview.com/external-embedding/embed-widget-';
export default function StockDetailsView({ symbol, header, sentiment }: {symbol:string; header:React.ReactNode; sentiment:React.ReactNode}) {
    const {locale,t} = useLocale();
    const tvSymbol = formatSymbolForTradingView(symbol);
    const tvLocale = locale === 'zh-CN' ? 'zh_CN' : 'en';
    return (
        <>
            {header}

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,400px)]">
                <div className="flex min-w-0 flex-col gap-5">
                    {isChartEmbeddable(tvSymbol) ? (
                        <Panel title={t('Chart')} sub={t('Live from TradingView · switch interval and style in the chart')}>
                            <TradingViewWidget
                                scriptUrl={`${scriptUrl}advanced-chart.js`}
                                config={CANDLE_CHART_WIDGET_CONFIG(tvSymbol, tvLocale)}
                                height={560}
                                allowExpand
                            />
                        </Panel>
                    ) : (
                        // TradingView refuses this exchange's chart in embeds; say so instead of showing its error
                        <Panel title={t('Chart')} sub={t('Only on TradingView for this exchange')}>
                            <div className="empty-state py-14">
                                <span className="empty-icon"><CandlestickChart className="size-5" /></span>
                                <h3>{t('Chart not available here')}</h3>
                                <p className="max-w-80 text-[13px]">
                                    {t('TradingView doesn’t license {exchange} charts for other sites. Financials, technicals and the profile below still work.', { exchange: tvSymbol.split(':')[0] })}
                                </p>
                                <a data-testid="open-tradingview-chart" href={tradingViewSymbolUrl(tvSymbol)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-2">
                                    {t('Open chart on TradingView')}
                                </a>
                            </div>
                        </Panel>
                    )}
                    <Panel title={t('Financials')} sub={t('Income statement, balance sheet and ratios')}>
                        <TradingViewWidget
                            scriptUrl={`${scriptUrl}financials.js`}
                            config={COMPANY_FINANCIALS_WIDGET_CONFIG(tvSymbol, tvLocale)}
                            height={500}
                        />
                    </Panel>
                </div>

                <div className="flex min-w-0 flex-col gap-5">
                    <Panel title={t('Technicals')} sub={t('Oscillators and moving averages, 1h')}>
                        <TradingViewWidget
                            scriptUrl={`${scriptUrl}technical-analysis.js`}
                            config={TECHNICAL_ANALYSIS_WIDGET_CONFIG(tvSymbol, tvLocale)}
                            height={400}
                        />
                    </Panel>
                    {sentiment}
                    <Panel title={t('Company profile')} sub={t('What the company does')}>
                        <TradingViewWidget
                            scriptUrl={`${scriptUrl}symbol-profile.js`}
                            config={COMPANY_PROFILE_WIDGET_CONFIG(tvSymbol, tvLocale)}
                            height={440}
                        />
                    </Panel>
                </div>
            </div>
        </>
    );
}
