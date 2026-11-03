'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { SidebarLabel, SidebarList, staggerVariants } from './SidebarMotion';
import { useReducedMotion } from '@/components/motion/useReducedMotion';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    Settings2 as Settings,
    PanelLeftClose,
    X,
} from '@/components/icons';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/LocaleProvider';
import Brand from '@/components/Brand';
import WatchlistBranch from './WatchlistBranch';
import PortfolioBranch from './PortfolioBranch';

type SidebarProps = {
    isAdmin?: boolean;
    watchlist: { symbol: string; company: string; logo?:string }[];
    collapsed: boolean;
    mobile: boolean;
    onCollapse: () => void;
    onDismiss: () => void;
};
export default function Sidebar({
    isAdmin=false,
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
            layoutRoot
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
                {/* 侧边栏 / 组件绘制动画：固定壳层隔离正文坐标，滚动补偿只绑定真实导航滚动区。 */}
                <motion.nav
                    layoutScroll
                    className="sidebar-navigation"
                    variants={reduce ? undefined : staggerVariants}
                >
                    <p className="side-label">{t('Workspace')}</p>
                    <SidebarList><Link data-testid="sidebar-dashboard" href="/dashboard" title={t('Overview')} aria-current={pathname==='/dashboard'?'page':undefined} className={cn('side-item',pathname==='/dashboard'&&'is-active')}><LayoutDashboard selected={pathname==='/dashboard'}/><SidebarLabel>{t('Overview')}</SidebarLabel></Link></SidebarList>
                    <PortfolioBranch collapsed={collapsed} onExpand={onCollapse}/>
                    <WatchlistBranch watchlist={watchlist} collapsed={collapsed} onExpand={onCollapse}/>
                    {isAdmin&&<section aria-label={t('Administration')}><p className="side-label">{t('Administration')}</p><SidebarList><Link data-testid="sidebar-system-settings" href="/admin/data-sources" title={t('System settings')} aria-current={pathname==='/admin/data-sources'?'page':undefined} className={cn('side-item',pathname==='/admin/data-sources'&&'is-active')}><Settings selected={pathname==='/admin/data-sources'}/><SidebarLabel>{t('System settings')}</SidebarLabel></Link></SidebarList></section>}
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
