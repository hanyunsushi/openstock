import { Suspense } from "react";
import { LayoutDashboard } from "@/components/icons";
import IndexPulse, { PulseSkeleton } from "@/components/IndexPulse";
import DataFreshness from "@/components/DataFreshness";
import TradingViewWidget from "@/components/TradingViewWidget";
import { translate, type Locale } from '@/lib/i18n';

const MINI_CHART = 'https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js';
const miniChart = (symbol: string, locale: string) => ({
    symbol, locale, dateRange: '1M', colorTheme: 'light', isTransparent: true, autosize: true,
    trendLineColor: '#0088ff', underLineColor: 'rgba(0, 136, 255, 0.14)', underLineBottomColor: 'rgba(0, 136, 255, 0)',
});

// The real app chrome with the same live data a signed-in user sees. Used on the landing and auth pages,
// so marketing never shows a stale screenshot.
export default function ProductPreview({ locale = 'en' }: { locale?: Locale }) {
    const t = (source: string) => translate(locale, source);
    const tvLocale = locale === 'zh-CN' ? 'zh_CN' : 'en';
    return (
        <div className="product-preview">
            <div className="product-preview-header"><LayoutDashboard className="size-4 text-brand" aria-hidden="true" /><span>OpenStock</span><span aria-hidden="true">/</span><span>{t('Overview')}</span></div>
            <div className="product-preview-content">
                <section className="hatch">
                    <div className="section-head">
                        <div>
                            <h3 className="section-title">{t('Index pulse')}</h3>
                            <p className="section-sub">{t('Tracking ETFs via Finnhub')}</p>
                        </div>
                        <DataFreshness />
                    </div>
                    <Suspense fallback={<PulseSkeleton />}>
                        <IndexPulse locale={tvLocale} />
                    </Suspense>
                </section>
                <div className="grid gap-3 md:grid-cols-2">
                    {['AMEX:SPY', 'NASDAQ:QQQ'].map((symbol) => (
                        <section key={symbol} className="hatch">
                            <div className="card overflow-hidden">
                                <TradingViewWidget scriptUrl={MINI_CHART} config={miniChart(symbol, tvLocale)} height={220} />
                            </div>
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
}
