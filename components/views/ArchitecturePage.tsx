'use client';

import DataTableFrame from '@/components/DataTableFrame';
import { BarChart2, Clock, Mail } from '@/components/icons';
import PageHero from '@/components/marketing/PageHero';
import SectionHead from '@/components/marketing/SectionHead';
import IconCard from '@/components/marketing/IconCard';
import { REPO_URL } from '@/lib/constants';
import { useLocale } from '@/components/LocaleProvider';


const DATA_MODES = [
    { name: 'Cached', cadence: 'Hourly', body: 'Quote data is reused through the shared cache for the configured interval.' },
    { name: 'Realtime', cadence: 'Every 15 seconds', body: 'Set NEXT_PUBLIC_OPENSTOCK_DATA_MODE=realtime to refresh on-screen quote data every 15 seconds. Email alerts need separate job and mail configuration.' },
];

const COVERAGE = [
    ['US stocks', 'TradingView', 'Finnhub when configured'],
    ['A-shares, Hong Kong', 'TradingView', 'Tencent + AKShare adapter'],
    ['Crypto', 'TradingView', 'Binance public data'],
    ['Forex', 'TradingView', 'Finnhub when configured'],
];

const FLOW = ['A user signs in with Authentik, or a cron fires', 'Inngest runs the function', 'Gemini writes the text', 'MiniMax takes over if Gemini fails', 'The email goes out'];

const JOBS = [
    { icon: Mail, title: 'Welcome email', trigger: 'On first sign-in', body: 'An optional AI-written intro using the account profile details.' },
    { icon: BarChart2, title: 'Weekly news', trigger: 'Mon 09:00', body: 'Summarises the week’s market news and sends it as a Kit broadcast.' },
    { icon: Clock, title: 'Price alerts', trigger: 'Every 5 min', body: 'Checks every active alert against Finnhub quotes and emails the owner when one fires. Realtime mode only.' },
];

const STACK = [
    ['Finnhub', 'Quotes, company profiles, search and news. A pool of keys, rotated per request.', 'https://finnhub.io'],
    ['TradingView', 'Charts, heatmaps, technicals and market widgets, embedded live.', 'https://www.tradingview.com/widget/'],
    ['Inngest', 'Background jobs and schedules, with retries.', 'https://www.inngest.com'],
    ['Better Auth', 'Authentik OIDC single sign-on with MongoDB sessions.', 'https://www.better-auth.com'],
    ['MongoDB', 'Users, watchlists and alerts.', 'https://www.mongodb.com/docs/'],
    ['Kit', 'Newsletter broadcasts for the weekly digest.', 'https://kit.com'],
];

export default function ArchitecturePage() {
    const { t } = useLocale();
    return (
        <>
            <PageHero
                kicker={t('Architecture')}
                title={t('How OpenStock works.')}
                sub={t('A transparent look at the event-driven, multi-provider system behind your market data and emails.')}
            >
                <span className="pill h-8 px-3">v1.0.0</span>
                <span className="pill h-8 px-3">{t('Gemini with MiniMax fallback')}</span>
                <span className="pill h-8 px-3">{t('Open source · AGPL-3.0')}</span>
            </PageHero>

            <section className="public-section mx-auto mt-20 max-w-[1200px] px-5">
                <SectionHead kicker={t('Market data')} title={t('Two data modes, one cache.')} sub={t('Charts always stream from TradingView. Everything we price ourselves goes through a shared cache with timeouts, so a slow provider never stalls a page.')} />
                <div className="grid gap-5 md:grid-cols-2">
                    {DATA_MODES.map(({ name, cadence, body }) => (
                        <div key={name} className="hatch">
                            <div className="card flex h-full flex-col gap-2 p-5">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-[16px] font-medium">{t(name)}</h3>
                                    <span className="pill is-brand">{t(cadence)}</span>
                                </div>
                                <p className="text-[14px] leading-relaxed text-muted-foreground">{t(body)}</p>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="hatch mt-3">
                    <div className="card"><DataTableFrame>
                        <table className="data-table">
                            <thead><tr><th>{t('Market')}</th><th>{t('Charts')}</th><th>{t('Quote source')}</th></tr></thead>
                            <tbody>
                                {COVERAGE.map(([market, charts, quotes]) => (
                                    <tr key={market}>
                                        <td className="font-semibold text-foreground">{t(market)}</td>
                                        <td className="text-muted-foreground">{t(charts)}</td>
                                        <td><span className="pill">{t(quotes)}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </DataTableFrame></div>
                </div>
                <a data-testid="market-support-notes" href={`${REPO_URL}/blob/main/MARKET_SUPPORT.md`} target="_blank" rel="noreferrer" className="btn btn-ghost mt-4">{t('Full market support notes')}</a>
            </section>

            <section className="public-section mx-auto mt-24 grid max-w-[1200px] items-start gap-10 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div>
                    <SectionHead kicker={t('AI')} title={t('Emails that don’t go down with a provider.')} sub={t('Welcome emails and news summaries are written by Gemini 2.5 Flash-Lite. If it fails, the request is retried on MiniMax-M3, or any OpenAI-compatible provider you configure.')} />
                </div>
                <div className="hatch">
                    <ol className="card flex flex-col gap-1 p-4">
                        {FLOW.map((step, i) => (
                            <li key={step} className="flex items-center gap-5 rounded-[10px] px-2 py-2.5">
                                <span className="mono grid size-7 flex-none place-items-center rounded-full bg-page text-[12px] text-brand-ink shadow-[inset_0_0_0_1px_var(--line)]">{i + 1}</span>
                                <span className="font-semibold">{t(step)}</span>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            <section className="public-section mx-auto mt-24 max-w-[1200px] px-5">
                <SectionHead kicker={t('Background jobs')} title={t('Four jobs keep things moving.')} />
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {JOBS.map(({ icon, title, trigger, body }) => (
                        <IconCard key={title} icon={icon} title={t(title)} footer={<span className="pill mono">{t(trigger)}</span>}>{t(body)}</IconCard>
                    ))}
                </div>
            </section>

            <section className="public-section mx-auto mt-24 max-w-[1200px] px-5">
                <SectionHead kicker={t('Stack')} title={t('Built on services you can inspect.')} />
                <div className="hatch">
                    <div className="card row-list">
                        {STACK.map(([name, body, url]) => (
                            <a data-testid={`service-${name.toLowerCase().replaceAll(' ', '-')}`} key={name} href={url} target="_blank" rel="noreferrer" className="group flex flex-col gap-1 px-5 py-4 transition-colors hover:bg-hover/40 sm:flex-row sm:items-center sm:gap-6">
                                <span className="w-40 flex-none font-bold text-foreground group-hover:text-brand-ink">{name}</span>
                                <span className="text-muted-foreground">{t(body)}</span>
                            </a>
                        ))}
                    </div>
                </div>
            </section>
        </>
    );
}
