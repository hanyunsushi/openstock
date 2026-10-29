'use client';

import Link from 'next/link';
import Brand from '@/components/Brand';
import { Github } from '@/components/icons';
import { formatCount } from '@/lib/github';
import { REPO_URL } from '@/lib/constants';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { useLocale } from '@/components/LocaleProvider';
import { usePathname } from 'next/navigation';
import PageTransition from '@/components/motion/PageTransition';

const FOOTER_LINKS = [
    { href: '/about', label: 'About' },
    { href: '/help', label: 'Help' },
    { href: '/api-docs', label: 'Architecture' },
    { href: '/terms', label: 'Terms' },
    { href: REPO_URL, label: 'GitHub' },
];

export default function MarketingLayoutView({
    children,
    signedIn,
    stars,
    year,
}: {
    children: React.ReactNode;
    signedIn: boolean;
    stars: number | null;
    year: number;
}) {
    const { t } = useLocale();
    const pathname = usePathname();

    return (
        <div className="marketing-layout min-h-dvh bg-page">
            <header className="marketing-header">
                <div className="public-section mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-5">
                    <Link
                        data-testid="marketing-home"
                        href="/"
                        aria-label={t('OpenStock home')}
                        className="shrink-0"
                    >
                        <Brand />
                    </Link>
                    <nav className="hidden items-center gap-1 md:flex">
                        {[
                            ['/#inside', 'Product'],
                            ['/#data', 'Data'],
                            ['/#self-host', 'Self-host'],
                            ['/about', 'About'],
                        ].map(([href, label]) => (
                            <Link
                                data-testid={`marketing-nav-${label.toLowerCase()}`}
                                key={href}
                                href={href}
                                className="side-item"
                            >
                                {t(label)}
                            </Link>
                        ))}
                    </nav>
                    <div className="ml-auto flex items-center gap-2">
                        <LocaleSwitcher compact />
                        <a
                            data-testid="marketing-github"
                            href={REPO_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost hidden px-3 sm:inline-flex"
                            aria-label={t('OpenStock on GitHub')}
                        >
                            <Github />
                            {stars !== null && (
                                <span className="num">
                                    {formatCount(stars)}
                                </span>
                            )}
                        </a>
                        {signedIn ? (
                            <Link
                                data-testid="marketing-dashboard"
                                href="/dashboard"
                                className="btn btn-primary"
                            >
                                {t('Open dashboard')}
                            </Link>
                        ) : (
                            <>
                                <Link
                                    data-testid="marketing-sign-in"
                                    href="/sign-in"
                                    className="btn btn-primary"
                                >
                                    {t('Sign in with Authentik')}
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main><PageTransition routeKey={pathname}>{children}</PageTransition></main>

            <footer className="marketing-footer mx-auto mt-24 flex max-w-[1200px] flex-col gap-4 px-5 pb-10 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-col gap-3">
                    <Brand />
                    <p className="text-[13px] text-faint">
                        © {year} Open Dev Society · AGPL-3.0
                    </p>
                </div>
                <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-muted-foreground">
                    {FOOTER_LINKS.map(({ href, label }) => (
                        <Link
                            data-testid={`marketing-footer-${label.toLowerCase().replaceAll(' ', '-')}`}
                            key={label}
                            href={href}
                            className="transition-colors hover:text-foreground"
                            {...(href.startsWith('http')
                                ? { target: '_blank', rel: 'noreferrer' }
                                : {})}
                        >
                            {t(label)}
                        </Link>
                    ))}
                </nav>
            </footer>
        </div>
    );
}
