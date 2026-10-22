import { Suspense } from 'react';
import WatchlistView from '@/components/views/WatchlistView';
import WatchlistTable from '@/components/watchlist/WatchlistTable';
import NewsList from '@/components/watchlist/NewsList';
import { getUserWatchlist } from '@/lib/actions/watchlist.actions';
import { getUserAlerts } from '@/lib/actions/alert.actions';
import { getNews, getWatchlistData } from '@/lib/actions/finnhub.actions';
import { getLocale } from '@/lib/locale.server';

const RowsSkeleton = ({ rows = 4 }: { rows?: number }) => (
    <div className="row-list" aria-busy="true">
        {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex items-center gap-3 px-3.5 py-3.5">
                <span className="size-8 animate-pulse rounded-full bg-hover" />
                <span className="h-3.5 flex-1 animate-pulse rounded-md bg-hover" />
                <span className="h-3.5 w-20 animate-pulse rounded-md bg-hover" />
            </div>
        ))}
    </div>
);

async function Symbols({ symbols }: { symbols: string[] }) {
    return <WatchlistTable initialRows={await getWatchlistData(symbols)} />;
}

async function News({ symbols, locale }: { symbols: string[]; locale: import('@/lib/i18n').Locale }) {
    return <NewsList news={await getNews(symbols).catch(() => [] as MarketNewsArticle[])} locale={locale} />;
}

export default async function WatchlistPage() {
    const locale = await getLocale();
    const [items, alerts] = await Promise.all([getUserWatchlist(), getUserAlerts()]);
    const symbols: string[] = items.map((item: {symbol:string}) => item.symbol);
    return <WatchlistView symbols={symbols} alerts={alerts} symbolsContent={<Suspense fallback={<RowsSkeleton />}><Symbols symbols={symbols} /></Suspense>} newsContent={<Suspense fallback={<RowsSkeleton />}><News symbols={symbols} locale={locale} /></Suspense>} />;
}
