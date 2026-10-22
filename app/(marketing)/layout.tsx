import Link from "next/link";
import Image from "next/image";
import { Github } from "lucide-react";
import { getSession } from "@/lib/better-auth/auth";
import { formatCount, getRepoStats } from "@/lib/github";
import { REPO_URL } from "@/lib/constants";
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { translate } from '@/lib/i18n';
import { getLocale } from '@/lib/locale.server';

const FOOTER_LINKS = [
    { href: '/about', label: 'About' },
    { href: '/help', label: 'Help' },
    { href: '/api-docs', label: 'Architecture' },
    { href: '/terms', label: 'Terms' },
    { href: REPO_URL, label: 'GitHub' },
];

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
    const [session, repo, locale] = await Promise.all([getSession(), getRepoStats(), getLocale()]);
    const t = (source: string) => translate(locale, source);
    const signedIn = !!session?.user;

    return (
        <div className="min-h-dvh bg-page">
            <header className="sticky top-0 z-40 border-b border-transparent bg-page/80 backdrop-blur-md">
                <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5">
                    <Link data-testid="marketing-home" href="/" aria-label={t('OpenStock home')} className="shrink-0">
                        <Image src="/assets/images/logo.png" alt="OpenStock" width={140} height={35} priority />
                    </Link>
                    <nav className="hidden items-center gap-1 md:flex">
                        {[['/#inside', 'Product'], ['/#data', 'Data'], ['/#self-host', 'Self-host'], ['/about', 'About']].map(([href, label]) => (
                            <Link data-testid={`marketing-nav-${label.toLowerCase()}`} key={href} href={href} className="side-item h-8 font-semibold">{t(label)}</Link>
                        ))}
                    </nav>
                    <div className="ml-auto flex items-center gap-2">
                        <LocaleSwitcher compact />
                        <a data-testid="marketing-github" href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-ghost hidden h-9 px-3 sm:inline-flex" aria-label={t('OpenStock on GitHub')}>
                            <Github />
                            {repo && <span className="num">{formatCount(repo.stars)}</span>}
                        </a>
                        {signedIn ? (
                            <Link data-testid="marketing-dashboard" href="/dashboard" className="btn btn-primary h-9">{t('Open dashboard')}</Link>
                        ) : (
                            <>
                                <Link data-testid="marketing-sign-in" href="/sign-in" className="btn h-9 px-3 text-muted-foreground hover:text-foreground">{t('Sign in with Authentik')}</Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main>{children}</main>

            <footer className="mx-auto mt-24 flex max-w-[1200px] flex-col gap-6 px-5 pb-10 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-col gap-3">
                    <Image src="/assets/images/logo.png" alt="OpenStock" width={120} height={30} />
                    <p className="text-[13px] text-faint">© {new Date().getFullYear()} Open Dev Society · AGPL-3.0</p>
                </div>
                <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-muted-foreground">
                    {FOOTER_LINKS.map(({ href, label }) => (
                        <Link data-testid={`marketing-footer-${label.toLowerCase().replaceAll(' ', '-')}`} key={label} href={href} className="transition-colors hover:text-foreground" {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>
                            {t(label)}
                        </Link>
                    ))}
                </nav>
            </footer>
        </div>
    );
}
