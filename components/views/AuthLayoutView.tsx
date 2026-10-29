'use client';

import Link from 'next/link';
import { useLocale } from '@/components/LocaleProvider';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import Brand from '@/components/Brand';
import { MarketDial } from '@/components/landing/MarketClock';
import PageTransition from '@/components/motion/PageTransition';

// 展示信息模块：独立站登录外观与本地预览共用，认证仍由服务端控制。
export default function AuthLayoutView({
    children,
    year,
}: {
    children: React.ReactNode;
    year: number;
}) {
    const { t } = useLocale();
    return (
        <main className="auth-layout">
            <section className="auth-left-section">
                <div className="flex items-center justify-between gap-3">
                    <Link
                        data-testid="auth-home"
                        href="/"
                        aria-label={t('OpenStock home')}
                    >
                        <Brand />
                    </Link>
                    <LocaleSwitcher compact />
                </div>
                <div className="auth-content"><PageTransition routeKey="auth">{children}</PageTransition></div>
                <p className="text-xs text-faint">
                    © {year} Open Dev Society · AGPL-3.0
                </p>
            </section>
            <aside className="auth-right-section">
                <MarketDial />
                <div>
                    <p className="kicker mb-4">OpenStock</p>
                    <blockquote className="auth-blockquote">
                        {t('Markets, minus the paywall.')}
                    </blockquote>
                    <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
                        {t(
                            'OpenStock is an open-source alternative to expensive market platforms. Track prices, the whole market and company insights in one open-source app.'
                        )}
                    </p>
                </div>
                <Link
                    data-testid="auth-about"
                    href="/about"
                    className="text-sm text-brand"
                >
                    {t('Read the manifesto')} →
                </Link>
            </aside>
        </main>
    );
}
