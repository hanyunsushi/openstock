import { Suspense } from 'react';
import { cookies } from 'next/headers';
import DashboardView from '@/components/views/DashboardView';
import IndexPulse, { PulseSkeleton } from '@/components/IndexPulse';
import { MARKET_COOKIE, getMarket, marketForCountry } from '@/lib/markets';
import { getSession } from '@/lib/better-auth/auth';
import { getLocale } from '@/lib/locale.server';
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ market?: string }> }) {
    const { market: requested } = await searchParams;
    const locale = await getLocale();
    const saved = (await cookies()).get(MARKET_COOKIE)?.value;
    const market = getMarket(requested ?? saved ?? marketForCountry((await getSession())?.user.country));
    return <DashboardView market={market} pulse={<Suspense key={market.id} fallback={<PulseSkeleton />}><IndexPulse market={market} locale={locale === 'zh-CN' ? 'zh_CN' : 'en'} /></Suspense>} />;
}
