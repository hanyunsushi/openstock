'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { SidebarLabel, SidebarList, staggerVariants } from './SidebarMotion';
import { useReducedMotion } from '@/components/motion/useReducedMotion';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    PanelLeftClose,
    Star,
    WalletCards,
    X,
} from '@/components/icons';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/LocaleProvider';
import Brand from '@/components/Brand';
import CompanyLogo from '@/components/CompanyLogo';

type SidebarProps = {
    watchlist: { symbol: string; company: string; logo?:string }[];
    collapsed: boolean;
    mobile: boolean;
    onCollapse: () => void;
    onDismiss: () => void;
};
export default function Sidebar({
    watchlist,
    collapsed,
    mobile,
    onCollapse,
    onDismiss,
}: SidebarProps) {
    const pathname = usePathname();
    const { t } = useLocale();
    const reduce = useReducedMotion();
    const collapseLabel = t(mobile ? 'Close menu' : collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    return (
        <motion.aside
            layoutScroll
            className="sidebar"
            aria-label={t('Main navigation')}
            initial={false}
            animate={collapsed ? 'closed' : 'open'}
            variants={{ open: { width: 264 }, closed: { width: 72 } }}
            transition={reduce ? { duration: 0 } : { type: 'tween', duration: 0.2, ease: 'easeOut', staggerChildren: 0.1 }}
        >
            <motion.div
                className="sidebar-content"
                variants={{ open: { display: 'flex', opacity: 1 }, closed: { display: 'flex', opacity: 1 } }}
            >
                {/* 品牌标识 / 侧边栏：真实导航状态；图形使用 SF Symbols 真实默认/Fill配对。 */}
                <div className="sidebar-brand">
                    <Link
                        data-testid="sidebar-home"
                        href="/dashboard"
                        aria-label={t('OpenStock dashboard')}
                    >
                        <Brand compact />
                    </Link>
                    <button
                        data-testid="sidebar-mobile-close"
                        type="button"
                        onClick={onDismiss}
                        className="icon-btn mobile-nav-close ml-auto"
                        aria-label={t('Close menu')}
                    >
                        <X />
                    </button>
                </div>
                <motion.nav
                    className="sidebar-navigation"
                    variants={reduce ? undefined : staggerVariants}
                >
                    <p className="side-label">{t('Workspace')}</p>
                    <SidebarList>
                        {[
                            {
                                href: '/dashboard',
                                label: 'Overview',
                                icon: LayoutDashboard,
                            },
                            {
                                href: '/watchlist',
                                label: 'Watchlist',
                                icon: Star,
                            },
                            {
                                href: '/portfolio',
                                label: 'My assets',
                                icon: WalletCards,
                            },
                        ].map(({ href, label, icon: Icon }) => (
                            <Link
                                key={href}
                                data-testid={`sidebar-${href.slice(1)}`}
                                href={href}
                                title={t(label)}
                                aria-current={
                                    pathname === href ? 'page' : undefined
                                }
                                className={cn(
                                    'side-item',
                                    pathname === href && 'is-active'
                                )}
                            >
                                <Icon selected={pathname === href} aria-hidden="true" />
                                <SidebarLabel className="flex flex-1 items-center">
                                    {t(label)}
                                    {href === '/watchlist' && <span className="sidebar-count num text-xs text-faint">{watchlist.length}</span>}
                                </SidebarLabel>
                            </Link>
                        ))}
                    </SidebarList>
                <div
                    inert={collapsed || undefined}
                    className="sidebar-watchlist flex min-h-0 flex-col"
                    hidden={collapsed}
                >
                    <p className="side-label">{t('Watching')}</p>
                    {watchlist.length ? (
                        <div className="scrollbar-hide-default min-h-0 overflow-y-auto">
                            <SidebarList>
                                {watchlist.map(({ symbol, company, logo }) => (
                                    <Link
                                        key={symbol}
                                        data-testid={`sidebar-stock-${symbol}`}
                                        href={`/stocks/${symbol}`}
                                        title={company}
                                        aria-current={
                                            pathname === `/stocks/${symbol}`
                                                ? 'page'
                                                : undefined
                                        }
                                        className={cn(
                                            'side-item',
                                            pathname === `/stocks/${symbol}` &&
                                                'is-active'
                                        )}
                                    >
                                        <CompanyLogo symbol={symbol} name={company} logo={logo}/>
                                        <span className="min-w-0 flex-1">
                                            <span className="mono block truncate text-xs">
                                                {symbol}
                                            </span>
                                            {company !== symbol && (
                                                <span className="block truncate text-[11px] text-faint">
                                                    {company}
                                                </span>
                                            )}
                                        </span>
                                    </Link>
                                ))}
                            </SidebarList>
                        </div>
                    ) : (
                        <p className="px-3 text-xs leading-relaxed text-faint">
                            {t('Star a stock to pin it here.')}
                        </p>
                    )}
                </div>
                </motion.nav>
                <div className="sidebar-footer">
                    <div className="sidebar-footer-actions">
                        <button
                            data-testid="sidebar-collapse"
                            type="button"
                            onClick={mobile ? onDismiss : onCollapse}
                            className="sidebar-collapse-button"
                            title={collapseLabel}
                            aria-label={collapseLabel}
                            aria-expanded={!collapsed}
                            aria-controls="openstock-sidebar"
                        >
                            <motion.span
                                className="sidebar-collapse-symbol"
                                animate={{ rotate: collapsed ? 180 : 0 }}
                                transition={{ duration: reduce ? 0 : 0.3, ease: [0.25, 0.1, 0.25, 1] }}
                            >
                                <PanelLeftClose selected={collapsed} />
                            </motion.span>
                            <span className="sidebar-collapse-copy">{collapseLabel}</span>
                        </button>
                    </div>
                </div>
            </motion.div>
        </motion.aside>
    );
}
