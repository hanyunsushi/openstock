'use client';

import React from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/LocaleProvider';
import { Bell, ShieldCheck, Star } from '@/components/icons';
import Panel from '@/components/Panel';
import IdentityAvatar from '@/components/IdentityAvatar';
import AnimatedNumber from '@/components/motion/AnimatedNumber';
import ProfileForm from '@/components/profile/ProfileForm';
import BinanceSettings from '@/components/profile/BinanceSettings';
import MarketColorSettings from '@/components/profile/MarketColorSettings';
import CurrencySettings from '@/components/profile/CurrencySettings';
import { alertsEnabled } from '@/lib/market-data';
export type ProfileUser = {
    name: string;
    email: string;
    createdAt: string | Date;
    role?: string | null;
    country?: string | null;
    investmentGoals?: string | null;
    riskTolerance?: string | null;
    preferredIndustry?: string | null;
};
export default function ProfileView({
    user,
    connection,
    watchlist,
    alerts,
    encryptionConfigured,
    embedded=false,
}: {
    user: ProfileUser;
    connection: React.ComponentProps<typeof BinanceSettings>['connection'];
    watchlist: unknown[];
    alerts: { triggered?: boolean }[];
    encryptionConfigured: boolean;
    embedded?:boolean;
}) {
    const { locale, t } = useLocale();
    const activeAlerts = alerts.filter((a) => !a.triggered).length;
    const memberSince = new Date(user.createdAt).toLocaleDateString(
        locale === 'zh-CN' ? 'zh-CN' : 'en-US',
        { month: 'long', year: 'numeric' }
    );
    const stats = [
        { label: 'Watching', value: watchlist.length, icon: Star },
        {
            label: alertsEnabled ? 'Active alerts' : 'Paused alerts',
            value: activeAlerts,
            icon: Bell,
        },
        {
            label: 'Access role',
            value: t(user.role === 'admin' ? 'Administrator' : 'User'),
            icon: ShieldCheck,
        },
    ];
    return (
        <>
            {!embedded&&<header className="page-head">
                <div>
                    <h1 className="page-title">{t('Personal settings')}</h1>
                    <p className="page-sub">
                        {t('Manage your account and investment preferences')}
                    </p>
                </div>
            </header>}
            {/* 展示信息模块 / 区分-身份牌：账户身份与真实权限分开呈现。 */}
            <section className="hatch">
                <div className="card profile-identity">
                    <IdentityAvatar
                        name={user.name}
                        className="size-12 text-xl"
                    />
                    <div className="min-w-0 flex-1">
                        <h2 className="truncate text-xl">{user.name}</h2>
                        <p className="truncate text-xs text-faint">
                            {user.email}
                        </p>
                    </div>
                    <p className="text-xs text-faint">
                        {t('member since')}{' '}
                        <span className="num">{memberSince}</span>
                    </p>
                </div>
                <div className="bento profile-stats">
                    {stats.map(({ label, value, icon: Icon }) => (
                        <div key={label} className="bento-tile">
                            <div className="bento-head">
                                <span className="bento-ico">
                                    <Icon aria-hidden="true" />
                                </span>
                                {t(label)}
                            </div>
                            <p
                                className={
                                    typeof value === 'number'
                                        ? 'bento-value'
                                        : 'bento-value role-value'
                                }
                            >
                                {typeof value === 'number' ? <AnimatedNumber value={value} format={number => Math.round(number).toLocaleString(locale === 'zh-CN' ? 'zh-CN' : 'en-US')} /> : value}
                            </p>
                        </div>
                    ))}
                </div>
            </section>
            <Panel title={t('Display preferences')} sub={t('Choose currencies and price colors across OpenStock')}><CurrencySettings/><MarketColorSettings/></Panel>
            {user.role==='admin'&&<Panel title={t('Administrator settings')} sub={t('Manage shared data providers and API credentials')}><Link data-testid="profile-data-sources" href="/admin/data-sources" className="btn btn-primary"><ShieldCheck/>{t('Data sources')}</Link></Panel>}
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,1fr)]">
                <Panel
                    title={t('Details')}
                    sub={t(
                        'Your name and what your welcome email is tailored to'
                    )}
                >
                    <ProfileForm
                        initial={{
                            name: user.name,
                            country: user.country ?? 'US',
                            investmentGoals: user.investmentGoals ?? 'Growth',
                            riskTolerance: user.riskTolerance ?? 'Medium',
                            preferredIndustry:
                                user.preferredIndustry ?? 'Technology',
                        }}
                    />
                </Panel>
                <Panel
                    title={t('Binance account')}
                    sub={t(
                        'Connect your personal Binance accounts with a read-only API key'
                    )}
                >
                    <BinanceSettings
                        connection={connection}
                        encryptionConfigured={encryptionConfigured}
                    />
                </Panel>
            </div>
        </>
    );
}
