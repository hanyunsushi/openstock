import { getSession } from "@/lib/better-auth/auth";
import { redirect } from "next/navigation";
import AppShell from "@/components/shell/AppShell";
import { getCompanyProfile, searchStocks } from "@/lib/actions/finnhub.actions";
import { getUserWatchlist } from "@/lib/actions/watchlist.actions";
import { hasActiveAuthentikAdminClaim } from '@/lib/authentik';

const Layout = async ({ children }: { children: React.ReactNode }) => {
    const session = await getSession();

    if (!session?.user) redirect('/sign-in');

    const user: User = {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: hasActiveAuthentikAdminClaim(session.user.role,session.user.roleClaimExpiresAt) ? 'admin' : 'user',
    }

    const [initialStocks, watchlist] = await Promise.all([
        searchStocks(),
        getUserWatchlist(),
    ]);
    const sidebarWatchlist=await Promise.all(watchlist.map(async({symbol,company}:{symbol:string;company:string})=>({symbol,company,logo:(await getCompanyProfile(symbol))?.logo})));

    return (
        <>
            <AppShell
                user={user}
                watchlist={sidebarWatchlist}
                initialStocks={initialStocks}
            >
                {children}
            </AppShell>
        </>
    )
}
export default Layout
