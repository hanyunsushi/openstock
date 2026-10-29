import { redirect } from 'next/navigation';
import PortfolioView from '@/components/views/PortfolioView';
import { getBinanceConnectionSummary } from '@/lib/actions/binance.actions';
import { getSession } from '@/lib/better-auth/auth';
export const metadata = { title: 'My assets | OpenStock' };
export default async function PortfolioPage() {
    const session = await getSession();
    if (!session?.user) redirect('/sign-in');
    return <PortfolioView connection={await getBinanceConnectionSummary()} />;
}
