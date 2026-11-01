import { redirect } from 'next/navigation';
import ProfileView from '@/components/views/ProfileView';
import PortfolioView from '@/components/views/PortfolioView';
import { getSession } from '@/lib/better-auth/auth';
import { hasActiveAuthentikAdminClaim } from '@/lib/authentik';
import { getBinanceConnectionSummary } from '@/lib/actions/binance.actions';
import { getUserWatchlist } from '@/lib/actions/watchlist.actions';
import { getUserAlerts } from '@/lib/actions/alert.actions';
export const metadata = { title: 'Personal settings | OpenStock' };
export default async function ProfilePage() {
    const session = await getSession();
    if (!session?.user) redirect('/sign-in');
    const [connection, watchlist, alerts] = await Promise.all([getBinanceConnectionSummary(), getUserWatchlist(), getUserAlerts()]);
    const user = { ...session.user, role:hasActiveAuthentikAdminClaim(session.user.role, session.user.roleClaimExpiresAt) ? 'admin' : 'user' };
    return <PortfolioView connection={connection} page="settings" settings={<ProfileView embedded user={user} connection={connection} watchlist={watchlist} alerts={alerts} encryptionConfigured={/^[a-f0-9]{64}$/i.test(process.env.BINANCE_CREDENTIALS_ENCRYPTION_KEY ?? '')} />}/>;
}
