import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { privateHeaders } from '@/lib/microfrontend-http';
import { getUserWatchlist, isStockInWatchlist } from '@/lib/actions/watchlist.actions';
import { getUserAlerts } from '@/lib/actions/alert.actions';
import { getCompanyProfile, getLiveQuotes, getNews, getWatchlistData } from '@/lib/actions/finnhub.actions';
import { getStockSentimentInsights } from '@/lib/actions/adanos.actions';
import { getBinanceConnectionSummary } from '@/lib/actions/binance.actions';

export async function GET(request: NextRequest) {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders });
    const page = request.nextUrl.searchParams.get('page');
    let data;
    if (page === 'watchlist') {
        const [items, alerts] = await Promise.all([getUserWatchlist(), getUserAlerts()]);
        const symbols = items.map((item:{symbol:string}) => item.symbol);
        const [rows, news] = await Promise.all([getWatchlistData(symbols), getNews(symbols).catch(() => [])]);
        data = { items, alerts, rows, news };
    } else if (page === 'profile' || page === 'portfolio') {
        const [connection, watchlist, alerts] = await Promise.all([getBinanceConnectionSummary(),getUserWatchlist(),getUserAlerts()]);
        data = { connection, watchlist, alerts, encryptionConfigured:/^[a-f0-9]{64}$/i.test(process.env.BINANCE_CREDENTIALS_ENCRYPTION_KEY ?? '') };
    } else if (page === 'stock') {
        const symbol = (request.nextUrl.searchParams.get('symbol') ?? '').toUpperCase();
        if (!/^[A-Z0-9.:^=\-]{1,40}$/.test(symbol)) return NextResponse.json({error:'Invalid symbol.'},{status:400,headers:privateHeaders});
        const [isInWatchlist, quotes, profile, sentiment] = await Promise.all([isStockInWatchlist(symbol), getLiveQuotes([symbol]), getCompanyProfile(symbol), getStockSentimentInsights(symbol)]);
        data = { symbol, isInWatchlist, quote:quotes[symbol] ?? null, profile, sentiment };
    } else return NextResponse.json({ error:'Unknown page.' },{status:400,headers:privateHeaders});
    return NextResponse.json(data,{headers:privateHeaders});
}
