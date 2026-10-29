'use client';

import Link from 'next/link';
import { Settings2 } from '@/components/icons';
import { useLocale } from '@/components/LocaleProvider';
import PortfolioDashboard from '@/components/portfolio/PortfolioDashboard';

// 展示信息模块：独立站和 Console 共用同一资产页及状态入口。
export default function PortfolioView({
    connection: _connection,
}: {
    connection: { maskedApiKey: string } | null;
}) {
    const { t } = useLocale();
    void _connection;
    return (
        <>
            <header className="page-head">
                <div>
                    <h1 className="page-title">{t('My assets')}</h1>
                    <p className="page-sub">
                        {t('Your stocks and crypto, together')}
                    </p>
                </div>
                <Link
                    data-testid="portfolio-settings"
                    href="/profile"
                    className="btn btn-ghost"
                >
                    <Settings2 aria-hidden="true" />
                    {t('Personal settings')}
                </Link>
            </header>
            <PortfolioDashboard/>
        </>
    );
}
