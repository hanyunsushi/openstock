import { NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { hasActiveAuthentikAdminClaim } from '@/lib/authentik';
import { getLocale } from '@/lib/locale.server';
import { getUserWatchlist } from '@/lib/actions/watchlist.actions';
import { searchStocks } from '@/lib/actions/finnhub.actions';

const publicNavigation = [
    { key: 'dashboard', label: 'Overview', path: '/dashboard', public: true },
];

const authenticatedNavigation = [
    ...publicNavigation,
    { key: 'watchlist', label: 'Watchlist', path: '/watchlist' },
    { key: 'portfolio', label: 'My assets', path: '/portfolio' },
];

export async function GET() {
    const session = await getSession();
    const locale = await getLocale();

    if (!session?.user) {
        return NextResponse.json({
            authenticated: false,
            isAdmin: false,
            username: '',
            locale,
            navigation: publicNavigation,
        }, { headers: { 'Cache-Control': 'private, no-store' } });
    }

    const [watchlist, initialStocks] = await Promise.all([getUserWatchlist(),searchStocks()]);
    return NextResponse.json({
        authenticated: true,
        isAdmin: hasActiveAuthentikAdminClaim(session.user.role, session.user.roleClaimExpiresAt),
        username: session.user.name || session.user.email,
        locale,
        user: { ...session.user, role: hasActiveAuthentikAdminClaim(session.user.role,session.user.roleClaimExpiresAt) ? 'admin' : 'user' },
        initialStocks,
        navigation: [...authenticatedNavigation, ...watchlist.map((item:{symbol:string;company:string}) => ({ key:`stock-${item.symbol}`, label:item.company || item.symbol, path:`/stocks/${encodeURIComponent(item.symbol)}` })),
            ...['help','api-docs','about','terms'].map((path,index) => ({key:path,label:['Help','API docs','About','Terms'][index],path:`/${path}`,public:true}))],
    }, { headers: { 'Cache-Control': 'private, no-store' } });
}
