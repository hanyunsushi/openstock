import { getSession } from '@/lib/better-auth/auth';
import { getRepoStats } from '@/lib/github';
import MarketingLayoutView from '@/components/views/MarketingLayoutView';

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
    const [session, repo] = await Promise.all([getSession(), getRepoStats()]);
    return <MarketingLayoutView signedIn={!!session?.user} stars={repo?.stars ?? null} year={new Date().getFullYear()}>{children}</MarketingLayoutView>;
}
