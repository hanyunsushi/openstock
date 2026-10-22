import StockHeaderView from '@/components/views/StockHeaderView';
import { isStockInWatchlist } from '@/lib/actions/watchlist.actions';
import { getCompanyProfile, getLiveQuotes } from '@/lib/actions/finnhub.actions';
export default async function StockHeader({symbol}: {symbol:string}) {
    const [isInWatchlist,quotes,profile] = await Promise.all([isStockInWatchlist(symbol),getLiveQuotes([symbol]),getCompanyProfile(symbol)]);
    return <StockHeaderView symbol={symbol} isInWatchlist={isInWatchlist} quote={quotes[symbol] ?? null} profile={profile} />;
}

export function StockHeaderSkeleton() {
    return (
        <section className="hatch" aria-busy="true">
            <div className="card flex items-center gap-3 p-4">
                <span className="size-11 animate-pulse rounded-full bg-hover" />
                <span className="flex flex-col gap-2">
                    <span className="h-5 w-48 animate-pulse rounded-md bg-hover" />
                    <span className="h-3 w-32 animate-pulse rounded-md bg-hover" />
                </span>
                <span className="ml-auto h-8 w-36 animate-pulse rounded-md bg-hover" />
            </div>
            <div className="bento mt-[3px]">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="bento-tile h-[104px]"><span className="h-full animate-pulse rounded-lg bg-hover/60" /></div>
                ))}
            </div>
        </section>
    );
}
