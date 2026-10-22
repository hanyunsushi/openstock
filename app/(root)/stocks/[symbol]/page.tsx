import { Suspense } from 'react';
import StockDetailsView from '@/components/views/StockDetailsView';
import StockHeader, { StockHeaderSkeleton } from '@/components/stocks/StockHeader';
import StockSentimentCard from '@/components/stocks/StockSentimentCard';
import Panel from '@/components/Panel';
import { getStockSentimentInsights } from '@/lib/actions/adanos.actions';
import { translate } from '@/lib/i18n';
import { getLocale } from '@/lib/locale.server';
async function Sentiment({ symbol, locale }: { symbol: string; locale: import('@/lib/i18n').Locale }) {
    const insight = await getStockSentimentInsights(symbol);
    if (!insight) return null;
    return (
        <Panel title={translate(locale, 'Sentiment')} sub={translate(locale, 'Reddit, X.com, news and Polymarket')}>
            <StockSentimentCard insight={insight} />
        </Panel>
    );
}

export default async function StockDetails({ params }:StockDetailsPageProps) {
    const {symbol:rawSymbol} = await params;
    const symbol = decodeURIComponent(rawSymbol).toUpperCase();
    const locale = await getLocale();
    return <StockDetailsView symbol={symbol} header={<Suspense fallback={<StockHeaderSkeleton />}><StockHeader symbol={symbol} /></Suspense>} sentiment={<Suspense fallback={null}><Sentiment symbol={symbol} locale={locale} /></Suspense>} />;
}
