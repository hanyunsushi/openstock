'use client';

import Link from 'next/link';
import { useLocale } from '@/components/LocaleProvider';
import PortfolioDashboard from '@/components/portfolio/PortfolioDashboard';
import FollowingSurface from '@/components/motion/FollowingSurface';
import {PORTFOLIO_PAGES,type PortfolioPage} from '@/lib/portfolio-navigation';

// 展示信息模块：独立站和 Console 共用同一资产页及状态入口。
export default function PortfolioView({
    connection: _connection,
    page = 'assets',
    settings,
}: {
    connection: { maskedApiKey: string } | null;
    page?:PortfolioPage;
    settings?:React.ReactNode;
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
            {/* 路由切换组件：独立URL和侧栏共用页级状态，保留链接的前进后退语义。 */}
            <FollowingSurface as="nav" selected={page} className="route-switch portfolio-routes" label={t('My assets')}>
                {PORTFOLIO_PAGES.map(item=><Link data-testid={`portfolio-page-${item.id}`} data-follow-key={item.id} key={item.id} href={item.path} aria-current={page===item.id?'page':undefined}>{t(item.label)}</Link>)}
            </FollowingSurface>
            {page==='settings'?settings:<PortfolioDashboard key={page} page={page}/>}
        </>
    );
}
