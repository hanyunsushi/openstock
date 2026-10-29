import { getSession } from '@/lib/better-auth/auth';
import { getRepoStats } from '@/lib/github';
import { getLocale } from '@/lib/locale.server';
import ProductPreview from '@/components/landing/ProductPreview';
import LandingView from '@/components/views/LandingView';

export default async function LandingPage() {
    const [session, repo, locale] = await Promise.all([getSession(), getRepoStats(), getLocale()]);
    return <LandingView signedIn={!!session?.user} repo={repo} preview={<ProductPreview locale={locale} />} />;
}
