'use client';

import Link from 'next/link';
import {
    Bell,
    CandlestickChart,
    Command,
    Github,
    Grid3x3,
    MailOpen,
    MessagesSquare,
} from '@/components/icons';
import { MarketDial, MarketStatus } from '@/components/landing/MarketClock';
import SectionHead from '@/components/marketing/SectionHead';
import IconCard from '@/components/marketing/IconCard';
import { formatCount, type getRepoStats } from '@/lib/github';
import { GOOD_FIRST_ISSUES_URL, REPO_URL } from '@/lib/constants';
import { useLocale } from '@/components/LocaleProvider';

const FEATURES = [
    {
        icon: CandlestickChart,
        title: 'Charts that move',
        body: 'TradingView candles, technicals and financials for any listed company, full screen when you need room.',
    },
    {
        icon: Bell,
        title: 'Alerts by email',
        body: 'Configure realtime quote mode, scheduled checks and mail delivery to receive price alerts.',
    },
    {
        icon: MessagesSquare,
        title: 'Sentiment in one read',
        body: 'Buzz and bullishness from Reddit, X.com, news and Polymarket, side by side for each stock.',
    },
    {
        icon: Grid3x3,
        title: 'The whole market',
        body: 'Sector heatmap, movers and top stories on one screen before the bell.',
    },
    {
        icon: Command,
        title: 'Find anything with ⌘K',
        body: 'Search every exchange Finnhub covers and open a stock as a tab, like a browser.',
    },
    {
        icon: MailOpen,
        title: 'A Monday digest',
        body: 'A short, AI-written summary of the week’s news for the stocks you watch.',
    },
];

export default function LandingView({
    signedIn,
    repo,
    preview,
}: {
    signedIn: boolean;
    repo: Awaited<ReturnType<typeof getRepoStats>>;
    preview: React.ReactNode;
}) {
    const { t } = useLocale();
    const start = signedIn
        ? { href: '/dashboard', label: 'Open dashboard' }
        : { href: '/sign-in', label: 'Sign in with Authentik' };

    return (
        <>
            <section className="public-section mx-auto grid max-w-[1200px] items-center gap-12 px-5 pt-14 md:pt-20 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div>
                    <MarketStatus />
                    <h1 className="mt-6 text-[44px] font-medium leading-[1.12] tracking-[-0.025em] md:text-[68px]">
                        {t('Markets, minus the paywall.')}
                    </h1>
                    <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted-foreground">
                        {t(
                            'OpenStock is an open-source alternative to expensive market platforms. Track prices, the whole market and company insights in one open-source app.'
                        )}
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-2">
                        <Link
                            data-testid="landing-primary-action"
                            href={start.href}
                            className="btn btn-primary px-5 text-[15px]"
                        >
                            {t(start.label)}
                        </Link>
                        <a
                            data-testid="landing-github"
                            href={REPO_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost px-5 text-[15px]"
                        >
                            <Github /> {t('Self-host it')}
                            {repo && (
                                <span className="num text-faint">
                                    {formatCount(repo.stars)} {t('stars')}
                                </span>
                            )}
                        </a>
                    </div>
                </div>
                <div className="hatch">
                    <div className="card px-6 pb-5 pt-6">
                        <MarketDial />
                    </div>
                </div>
            </section>

            <section className="public-section mx-auto mt-16 max-w-[1200px] px-5">
                {preview}
            </section>

            <section
                id="inside"
                className="public-section mx-auto mt-28 max-w-[1200px] scroll-mt-24 px-5"
            >
                <SectionHead
                    kicker={t("What's inside")}
                    title={t("A terminal for people who aren't at a bank.")}
                    sub={t(
                        'Everything you need to follow the market, in one place, without a subscription.'
                    )}
                />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {FEATURES.map(({ icon, title, body }) => (
                        <IconCard key={title} icon={icon} title={t(title)}>
                            {t(body)}
                        </IconCard>
                    ))}
                </div>
            </section>

            <section
                id="data"
                className="public-section mx-auto mt-28 max-w-[1200px] scroll-mt-24 px-5"
            >
                <SectionHead
                    kicker={t('Data')}
                    title={t('Self-hosted data sources')}
                    sub={t(
                        'Charts and heatmaps use TradingView. US quotes use Finnhub when configured. A-share and Hong Kong quotes use the self-hosted Tencent and AKShare adapters.'
                    )}
                />
                <div className="hatch">
                    <div className="card p-5">
                        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                            {t(
                                'Your account credentials and Binance keys stay on your server. Personal asset data is scoped to the signed-in account.'
                            )}
                        </p>
                    </div>
                </div>
            </section>

            <section
                id="self-host"
                className="public-section mx-auto mt-28 grid max-w-[1200px] scroll-mt-24 items-start gap-10 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
            >
                <div>
                    <SectionHead
                        kicker={t('Self-host')}
                        title={t('Your server, your keys, live quotes.')}
                        sub={t(
                            'Configure FINNHUB_API_KEYS on the server and select realtime mode to refresh on-screen quotes every 15 seconds.'
                        )}
                    />
                    <a
                        data-testid="landing-readme"
                        href={`${REPO_URL}#docker-setup`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost"
                    >
                        {t('Full setup in the README')}
                    </a>
                </div>
                <div className="hatch">
                    <pre className="card mono overflow-x-auto p-5 text-[13px] leading-7 text-muted-foreground">
                        <span className="text-faint">$ </span>
                        <span className="text-foreground">
                            git clone {REPO_URL}.git
                        </span>
                        {'\n'}
                        <span className="text-faint">$ </span>
                        <span className="text-foreground">cd OpenStock</span>
                        {'\n\n'}
                        <span className="text-faint">
                            # .env (every variable is in the README)
                        </span>
                        {'\n'}
                        <span className="text-brand-ink">FINNHUB_API_KEYS</span>
                        =key_one,key_two,key_three{'\n'}
                        <span className="text-brand-ink">
                            NEXT_PUBLIC_OPENSTOCK_DATA_MODE
                        </span>
                        =realtime{'\n\n'}
                        <span className="text-faint">$ </span>
                        <span className="text-foreground">
                            docker compose up -d --build
                        </span>
                    </pre>
                </div>
            </section>

            <section
                id="community"
                className="public-section mx-auto mt-28 max-w-[1200px] scroll-mt-24 px-5"
            >
                <SectionHead
                    kicker={t('Contribute')}
                    title={t('Build with the community.')}
                    sub={t(
                        'Improve documentation, contribute code, or share the project with other developers.'
                    )}
                />
                <div className="hatch">
                    <div className="card flex flex-wrap gap-2 p-5">
                        <a
                            data-testid="landing-good-first-issues"
                            href={GOOD_FIRST_ISSUES_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost"
                        >
                            {t('Good first issues')}
                        </a>
                        <a
                            data-testid="landing-github-community"
                            href={REPO_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost"
                        >
                            <Github /> {t('OpenStock on GitHub')}
                        </a>
                    </div>
                </div>
            </section>

            <section className="public-section mx-auto mt-28 max-w-[1200px] px-5">
                <div className="hatch">
                    <div className="card grid gap-10 p-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:p-12">
                        <div>
                            <p className="kicker text-brand-ink">
                                Open Dev Society
                            </p>
                            <blockquote className="mt-4 text-[26px] font-semibold leading-snug tracking-[-0.03em] md:text-[30px]">
                                {t(
                                    'Technology should belong to everyone. Knowledge should be open, free, and accessible.'
                                )}
                            </blockquote>
                            <div className="mt-8 flex flex-wrap gap-2">
                                <Link
                                    data-testid="landing-footer-primary-action"
                                    href={start.href}
                                    className="btn btn-primary px-5 text-[15px]"
                                >
                                    {t(start.label)}
                                </Link>
                                <Link
                                    data-testid="landing-about"
                                    href="/about"
                                    className="btn btn-ghost px-5 text-[15px]"
                                >
                                    {t('Read the manifesto')}
                                </Link>
                            </div>
                        </div>
                        {repo && (
                            <dl className="grid grid-cols-2 content-end gap-3">
                                {[
                                    ['Stars', formatCount(repo.stars)],
                                    ['Forks', formatCount(repo.forks)],
                                    ['License', repo.license ?? 'AGPL-3.0'],
                                    ['Written in', 'TypeScript'],
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="bento-tile col-span-1 bg-page"
                                    >
                                        <dt className="kicker">{t(label)}</dt>
                                        <dd className="bento-value text-[26px]">
                                            {value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                    </div>
                </div>
            </section>
        </>
    );
}
