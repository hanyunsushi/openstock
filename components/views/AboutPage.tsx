'use client';

import Image from 'next/image';
import { Code, Globe, Heart } from '@/components/icons';
import PageHero from '@/components/marketing/PageHero';
import SectionHead from '@/components/marketing/SectionHead';
import IconCard from '@/components/marketing/IconCard';
import { GOOD_FIRST_ISSUES_URL, REPO_URL } from '@/lib/constants';
import { useLocale } from '@/components/LocaleProvider';


const PRINCIPLES = [
    { icon: Globe, title: 'Open access', body: 'No paywall on the core. Charts, watchlists and research stay free for everyone, and self-hosting unlocks everything.' },
    { icon: Code, title: 'Open source', body: 'Fully transparent codebase. Audit our algorithms, contribute features, and build with us.' },
    { icon: Heart, title: 'Community driven', body: 'Built and maintained in the open by contributors. We answer to our users, not shareholders.' },
];

export default function AboutPage() {
    const { t } = useLocale();
    return (
        <>
            <PageHero
                kicker={t('About')}
                title={t('Tools for everyone.')}
                sub={t('We believe financial intelligence shouldn’t be locked behind paywalls. OpenStock is built by the community, for the community.')}
            >
                <a data-testid="about-github" href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-primary px-5 text-[15px]">{t('See the code')}</a>
                <a data-testid="about-contribute" href={GOOD_FIRST_ISSUES_URL} target="_blank" rel="noreferrer" className="btn btn-ghost px-5 text-[15px]">{t('Contribute')}</a>
            </PageHero>

            <section className="public-section mx-auto mt-20 max-w-[1200px] px-5">
                <SectionHead kicker={t('Principles')} title={t('What we won’t compromise on.')} />
                <div className="grid gap-5 md:grid-cols-3">
                    {PRINCIPLES.map(({ icon, title, body }) => <IconCard key={title} icon={icon} title={t(title)}>{t(body)}</IconCard>)}
                </div>
            </section>

            <section className="public-section mx-auto mt-24 max-w-[1200px] px-5">
                <div className="hatch">
                    <div className="card grid items-center gap-10 p-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:p-12">
                        <div className="flex flex-col gap-4">
                            <p className="kicker text-brand-ink">Open Dev Society</p>
                            <h2 className="text-[30px] font-medium leading-tight tracking-normal">{t('Born from a simple frustration.')}</h2>
                            <p className="text-[16px] leading-relaxed text-muted-foreground">
                                {t('Why are powerful financial tools so expensive? OpenStock is our answer.')}
                            </p>
                            <p className="text-[16px] leading-relaxed text-muted-foreground">
                                {t('We are a collective of developers, designers and financial enthusiasts working under the Open Dev Society banner. Our mission is to democratise software by building high-quality, open-source alternatives to proprietary platforms.')}
                            </p>
                            <a data-testid="about-organization-github" href="https://github.com/Open-Dev-Society" target="_blank" rel="noreferrer" className="btn btn-ghost mt-2 self-start">
                                {t('Open Dev Society on GitHub')}
                            </a>
                        </div>
                        <div className="relative grid aspect-square max-h-[340px] place-items-center rounded-[16px] bg-page shadow-[inset_0_0_0_1px_var(--line)]">
                            <Image src="/assets/icons/odsLogo.svg" alt="Open Dev Society" fill className="object-contain p-16 opacity-90" />
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
