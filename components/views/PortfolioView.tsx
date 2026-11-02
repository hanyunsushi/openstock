'use client';

import { useLocale } from '@/components/LocaleProvider';
import PortfolioDashboard from '@/components/portfolio/PortfolioDashboard';
import {PORTFOLIO_PAGES,type PortfolioPage} from '@/lib/portfolio-navigation';

// 展示信息模块：独立站和 Console 共用同一资产页及状态入口。
export default function PortfolioView({
    connection: _connection,
    page = 'assets',
    settings,
    name = '',
}: {
    connection: { maskedApiKey: string } | null;
    page?:PortfolioPage;
    settings?:React.ReactNode;
    name?:string;
}) {
    const { t } = useLocale();
    void _connection;
    return (
        <>
            <header className="page-head">
                <div>
                    <h1 className="page-title">{t(page==='settings'?'Personal settings':'My assets')}</h1>
                    <p className="page-sub">
                        {t(page==='settings'?'Manage your account and investment preferences':PORTFOLIO_PAGES.find(item=>item.id===page)!.label)}
                    </p>
                </div>
            </header>
            {page==='settings'?settings:<PortfolioDashboard key={page} page={page} name={name}/>}
        </>
    );
}
