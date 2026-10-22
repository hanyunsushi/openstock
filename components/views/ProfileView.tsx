'use client';

import React from 'react';
import { useLocale } from '@/components/LocaleProvider';
import { Bell, ShieldCheck, Star } from 'lucide-react';
import Panel from '@/components/Panel';
import ProfileForm from '@/components/profile/ProfileForm';
import BinanceSettings from '@/components/profile/BinanceSettings';
import { alertsEnabled } from '@/lib/market-data';
export type ProfileUser = { name:string; email:string; createdAt:string | Date; role?:string | null; country?:string | null; investmentGoals?:string | null; riskTolerance?:string | null; preferredIndustry?:string | null };
export default function ProfileView({ user, connection, watchlist, alerts, encryptionConfigured }: { user:ProfileUser; connection:React.ComponentProps<typeof BinanceSettings>['connection']; watchlist:unknown[]; alerts:{triggered?:boolean}[]; encryptionConfigured:boolean }) {
    const { locale, t } = useLocale();
    const activeAlerts = alerts.filter((a: { triggered?: boolean }) => !a.triggered).length;
    const memberSince = new Date(user.createdAt).toLocaleDateString(locale === 'zh-CN' ? 'zh-CN' : 'en-US', { month: 'long', year: 'numeric' });

    const stats = [
        { label: t('Watching'), value: watchlist.length, icon: Star },
        { label: alertsEnabled ? 'Active alerts' : 'Paused alerts', value: activeAlerts, icon: Bell },
        { label: 'Access role', value: t(user.role === 'admin' ? 'Administrator' : 'User'), icon: ShieldCheck },
    ];

    return (
        <>
            <section className="hatch">
                <div className="card flex flex-wrap items-center gap-4 p-5">
                    <span className="grid size-14 flex-none place-items-center rounded-full bg-brand-soft text-[22px] font-bold text-brand-ink">
                        {user.name?.[0]?.toUpperCase() ?? '?'}
                    </span>
                    <div className="min-w-0 flex-1">
                        <h1 className="truncate text-[22px] font-bold tracking-[-0.03em]">{user.name}</h1>
                        <p className="truncate text-faint">{user.email} · {t('member since')} {memberSince}</p>
                    </div>
                </div>
                <div className="bento mt-[3px]">
                    {stats.map(({ label, value, icon: Icon }) => (
                        <div key={label} className="bento-tile col-span-4 gap-2.5 max-lg:col-span-12">
                            <div className="bento-head"><span className="bento-ico"><Icon /></span>{t(label)}</div>
                            <p className="bento-value text-[26px]">{value}</p>
                        </div>
                    ))}
                </div>
            </section>

            <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
                <Panel title={t('Details')} sub={t('Your name and what your welcome email is tailored to')}>
                    <ProfileForm
                        initial={{
                            name: user.name,
                            country: user.country ?? 'US',
                            investmentGoals: user.investmentGoals ?? 'Growth',
                            riskTolerance: user.riskTolerance ?? 'Medium',
                            preferredIndustry: user.preferredIndustry ?? 'Technology',
                        }}
                    />
                </Panel>

                <Panel title={t('Binance account')} sub={t('Connect your personal spot account with a read-only API key')}>
                    <BinanceSettings
                        connection={connection}
                        encryptionConfigured={encryptionConfigured}
                    />
                </Panel>
            </div>
        </>
    );
}
