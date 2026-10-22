'use client';

import { BookOpen, ChevronDown, Github, MessageCircle } from 'lucide-react';
import PageHero from '@/components/marketing/PageHero';
import SectionHead from '@/components/marketing/SectionHead';
import IconCard from '@/components/marketing/IconCard';
import { DISCORD_URL, REPO_URL } from '@/lib/constants';
import { useLocale } from '@/components/LocaleProvider';


const FAQS = [
    {
        question: 'Is OpenStock free?',
        answer: 'OpenStock is open-source software. Self-host it with your own provider credentials and infrastructure.',
    },
    {
        question: 'How do I add a stock to my watchlist?',
        answer: 'Search for a company or symbol, open its details, then select Watch. It will appear in your watchlist.',
    },
    {
        question: 'Where does the market data come from?',
        answer: 'Charts are embedded from TradingView. US quotes use Finnhub when configured; A-share and Hong Kong quotes use the self-hosted market adapter.',
    },
    {
        question: 'Which markets are supported?',
        answer: 'The dashboard includes US, A-share, Hong Kong, crypto and forex views. Quote availability depends on the configured provider and its coverage.',
    },
    {
        question: 'My alert hasn’t fired.',
        answer: 'Email alerts require a configured Inngest endpoint, signing keys and mail transport. Check the alert status on your watchlist page.',
    },
    {
        question: 'Can I contribute code or designs?',
        answer: 'Yes. Open an issue or pull request on GitHub. Documentation, code and design contributions are welcome.',
    },
];

export default function HelpPage() {
    const { t } = useLocale();
    return (
        <>
            <PageHero kicker={t('Help')} title={t('How can we help?')} sub={t('Community-powered support for everyone.')} />

            <section className="mx-auto mt-14 grid max-w-[1200px] gap-3 px-5 md:grid-cols-3">
                <IconCard icon={BookOpen} title={t('How it works')} footer={<a data-testid="help-architecture" href="/api-docs" className="btn btn-ghost w-full">{t('Read the architecture')}</a>}>
                    {t('Data sources, background jobs and the AI behind the emails.')}
                </IconCard>
                <IconCard icon={MessageCircle} title={t('Community chat')} footer={<a data-testid="help-discord" href={DISCORD_URL} target="_blank" rel="noreferrer" className="btn btn-ghost w-full">{t('Join Discord')}</a>}>
                    {t('Get answers from other users and the maintainers.')}
                </IconCard>
                <IconCard icon={Github} title={t('Report a bug')} footer={<a data-testid="help-report-issue" href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer" className="btn btn-ghost w-full">{t('Open an issue')}</a>}>
                    {t('Found something broken? Tell us on GitHub.')}
                </IconCard>
            </section>

            <section className="mx-auto mt-24 max-w-[1200px] px-5">
                <SectionHead kicker={t('FAQ')} title={t('Common questions.')} />
                <div className="hatch">
                    <div className="card row-list overflow-hidden">
                        {FAQS.map(({ question, answer }) => (
                            <details key={question} className="group">
                                {/* Padding lives on the summary so the whole row is the click target, in every browser */}
                                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-foreground transition-colors hover:bg-hover/40 [&::-webkit-details-marker]:hidden">
                                    {t(question)}
                                    <ChevronDown className="size-4 flex-none text-faint transition-transform duration-200 group-open:rotate-180" />
                                </summary>
                                <p className="max-w-3xl px-5 pb-5 text-[15px] leading-relaxed text-muted-foreground">{t(answer)}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <section className="mx-auto mt-24 max-w-[1200px] px-5">
                <div className="hatch">
                    <div className="card flex flex-col items-start justify-between gap-5 p-8 md:flex-row md:items-center">
                        <div>
                            <h2 className="text-[22px] font-bold tracking-[-0.03em]">{t('Still stuck?')}</h2>
                            <p className="mt-1 text-muted-foreground">{t('Our team and community answer emails, for free.')}</p>
                        </div>
                        <a data-testid="help-email-support" href="mailto:opendevsociety@gmail.com" className="btn btn-primary h-11 px-5 text-[15px]">{t('Email support')}</a>
                    </div>
                </div>
            </section>
        </>
    );
}
