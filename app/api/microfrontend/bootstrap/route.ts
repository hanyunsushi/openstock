import { NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { hasActiveAuthentikAdminClaim } from '@/lib/authentik';
import { getLocale } from '@/lib/locale.server';
import { getUserWatchlist } from '@/lib/actions/watchlist.actions';
import {workspaceNavigation} from '@/lib/navigation';
import { searchStocks } from '@/lib/actions/finnhub.actions';

const publicNavigation = [
    { key: 'dashboard', label: 'Overview', path: '/dashboard', public: true },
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
        navigation: workspaceNavigation(watchlist),
    }, { headers: { 'Cache-Control': 'private, no-store' } });
}
