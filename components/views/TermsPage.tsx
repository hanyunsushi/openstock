'use client';

import { AlertTriangle, Check, X } from '@/components/icons';
import PageHero from '@/components/marketing/PageHero';
import SectionHead from '@/components/marketing/SectionHead';
import { useLocale } from '@/components/LocaleProvider';


const PROMISES = [
    'Core features will remain free forever.',
    'We will never sell your personal data.',
    'Terms changes will be discussed openly.',
    'You own your watchlists and analysis.',
];

const RULES = {
    do: ['Share knowledge freely', 'Use the API for personal projects', 'Respect other members'],
    dont: ['Scrape data excessively', 'Share API keys', 'Use OpenStock for high-frequency trading'],
};

export default function TermsPage() {
    const { t } = useLocale();
    return (
        <>
            <PageHero
                kicker={t('Terms · Last updated October 2025')}
                title={t('Terms of Service')}
                sub={t('Built on trust, transparency and community values. No hidden gotchas, just clear rules.')}
            />

            <section className="public-section mx-auto mt-14 max-w-[1200px] px-5">
                <div className="hatch">
                    <div className="notice is-warning p-6">
                        <AlertTriangle className="mt-0.5 size-5 flex-none text-warn" />
                        <div>
                            <h2 className="font-medium text-warn">{t('Investment disclaimer')}</h2>
                            <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">
                                <strong className="text-foreground">{t('OpenStock is an educational and analysis tool, not a financial advisor.')}</strong>{' '}
                                {t('Data is provided as is, for information only. Never invest money you cannot afford to lose. Always do your own research or consult a certified professional before making financial decisions.')}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="public-section mx-auto mt-20 max-w-[1200px] px-5">
                <SectionHead kicker={t('Our promise')} title={t('What you can count on.')} />
                <div className="grid gap-5 sm:grid-cols-2">
                    {PROMISES.map((promise) => (
                        <div key={promise} className="hatch">
                            <div className="card flex h-full items-center gap-5 p-5">
                                <span className="bento-ico bg-brand-soft text-brand-ink"><Check /></span>
                                <span className="font-semibold">{t(promise)}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="public-section mx-auto mt-20 max-w-[1200px] px-5">
                <SectionHead kicker={t('Community rules')} title={t('Do’s and don’ts.')} />
                <div className="grid gap-5 md:grid-cols-2">
                    {([['Do', RULES.do, Check, 'text-success'], ['Don’t', RULES.dont, X, 'text-danger']] as const).map(([title, items, Icon, tone]) => (
                        <div key={title} className="hatch">
                            <div className="card h-full p-5">
                                <h3 className="kicker">{t(title)}</h3>
                                <ul className="mt-3 flex flex-col gap-2.5">
                                    {items.map((item) => (
                                        <li key={item} className="flex items-center gap-2.5">
                                            <Icon className={`size-4 flex-none ${tone}`} />
                                            <span className="text-muted-foreground">{t(item)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>
                <p className="mt-8 text-muted-foreground">
                    {t('Questions about these terms? Email')} <a data-testid="terms-email" href="mailto:opendevsociety@gmail.com" className="font-semibold text-brand-ink hover:underline">opendevsociety@gmail.com</a>.
                </p>
            </section>
        </>
    );
}
