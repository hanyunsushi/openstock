'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    ChevronRight,
    LayoutDashboard,
    Menu,
    Plus,
    Search,
    Star,
    X,
} from '@/components/icons';
import { openSearch } from '@/components/SearchCommand';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/LocaleProvider';
import WorkspaceActions from './WorkspaceActions';
import {PORTFOLIO_PAGES} from '@/lib/portfolio-navigation';
import { signOut } from '@/lib/actions/auth.actions';
import FollowingSurface from '@/components/motion/FollowingSurface';

const PINNED = ['/dashboard', '/watchlist'];
const STORAGE_KEY = 'openstock-tabs';
const MAX_TABS = 12;
const PAGE_LABELS: Record<string, string> = {
    '/dashboard': 'Overview',
    '/watchlist': 'Watchlist',
    '/profile': 'Profile',
    '/admin/data-sources': 'Data sources',
    ...Object.fromEntries(PORTFOLIO_PAGES.map(page=>[page.path,page.label])),
    '/help': 'Help',
    '/api-docs': 'API docs',
    '/about': 'About',
    '/terms': 'Terms',
};
const tabLabel = (path: string) => {
    const stock = path.match(/^\/stocks\/([^/]+)$/);
    if (stock) {
        try {
            return decodeURIComponent(stock[1]).toUpperCase();
        } catch {
            return null;
        }
    }
    return PAGE_LABELS[path] ?? null;
};
const withTab = (tabs: string[], path: string) => {
    if (!tabLabel(path) || tabs.includes(path)) return tabs;
    const next = [...tabs, path];
    while (next.length > MAX_TABS)
        next.splice(
            next.findIndex((p) => !PINNED.includes(p)),
            1
        );
    return next;
};

export default function TabBar({
    user,
    onMenu,
    menuOpen,
}: {
    user: User;
    onMenu: () => void;
    menuOpen: boolean;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const { t } = useLocale();
    const [tabs, setTabs] = useState(() => withTab(PINNED, pathname));
    const [restored, setRestored] = useState(false);
    const activeRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        try {
            const saved: unknown = JSON.parse(
                localStorage.getItem(STORAGE_KEY) ?? '[]'
            );
            if (Array.isArray(saved))
                setTabs((current) =>
                    withTab(
                        saved
                            .filter((p): p is string => typeof p === 'string')
                            .map(p=>p==='/profile'?'/portfolio/settings':p)
                            .reduce(withTab, [...PINNED]),
                        pathname
                    ).reduce(withTab, current)
                );
        } catch {
            /* Storage can be unavailable in private sessions. */
        }
        setRestored(true);
        // Restore once; subsequent navigation is handled separately.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    useEffect(
        () => setTabs((current) => withTab(current, pathname)),
        [pathname]
    );
    useEffect(() => {
        if (restored) {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(tabs));
            } catch {
                /* Optional convenience. */
            }
        }
    }, [tabs, restored]);
    useEffect(() => {
        const el = activeRef.current;
        const track = el?.parentElement;
        if (el && track)
            track.scrollLeft = Math.max(
                0,
                el.offsetLeft - track.offsetLeft - 12
            );
    }, [pathname, tabs]);
    const closeTab = (path: string) => {
        const index = tabs.indexOf(path);
        const next = tabs.filter((p) => p !== path);
        setTabs(next);
        if (path === pathname)
            router.push(next[Math.max(0, index - 1)] ?? '/dashboard');
    };
    return (
        <>
            {/* 顶栏：上下文和股票搜索；页面操作保留在页面内。 */}
            <header className="topbar">
                <button
                    data-testid="workspace-menu"
                    type="button"
                    onClick={onMenu}
                    className="chrome-btn lg:hidden"
                    aria-label={t('Open menu')}
                    aria-controls="openstock-sidebar"
                    aria-expanded={menuOpen}
                >
                    <Menu selected={menuOpen} />
                </button>
                <div className="topbar-breadcrumb">
                    <span>OpenStock</span>
                    <ChevronRight
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                    />
                    <strong>{t(tabLabel(pathname) ?? 'OpenStock')}</strong>
                </div>
                <button
                    data-testid="workspace-search"
                    type="button"
                    onClick={openSearch}
                    className="topbar-search"
                    aria-label={t('Search stocks')}
                >
                    <Search />
                    <span className="search-copy">
                        {t('Search by company or symbol')}
                    </span>
                    <kbd className="kbd ml-auto">⌘ K</kbd>
                </button>
                <WorkspaceActions user={user} onSignOut={async () => { await signOut(); router.push('/sign-in'); }} />
            </header>
            {/* 二级切换路由：浏览历史、固定入口和独立关闭按钮。 */}
            <nav className="tabbar" aria-label={t('Open pages')}>
                <FollowingSurface className="tabs" selected={pathname} underline>
                    {tabs.map((path) => {
                        const active = path === pathname;
                        return (
                            <div
                                key={path}
                                data-follow-key={path}
                                ref={active ? activeRef : undefined}
                                className={cn('tab', active && 'is-active')}
                            >
                                <Link
                                    data-testid={`workspace-tab-${path.replaceAll('/', '-').replace(/^-/, '')}`}
                                    href={path}
                                    aria-current={active ? 'page' : undefined}
                                    className="flex min-w-0 items-center gap-2"
                                >
                                    {path === '/dashboard' && (
                                        <LayoutDashboard selected={active} aria-hidden="true" />
                                    )}
                                    {path === '/watchlist' && (
                                        <Star selected={active} aria-hidden="true" />
                                    )}
                                    <span
                                        className={cn(
                                            'tab-label',
                                            path.startsWith('/stocks/') &&
                                                'mono'
                                        )}
                                    >
                                        {t(tabLabel(path) ?? '')}
                                    </span>
                                </Link>
                                {!PINNED.includes(path) && (
                                    <button
                                        data-testid={`workspace-tab-close-${path.replaceAll('/', '-').replace(/^-/, '')}`}
                                        type="button"
                                        aria-label={t('Close {label}', {
                                            label: t(tabLabel(path) ?? ''),
                                        })}
                                        className="tab-close"
                                        onClick={() => closeTab(path)}
                                    >
                                        <X aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </FollowingSurface>
                <button
                    data-testid="workspace-open-stock"
                    type="button"
                    onClick={openSearch}
                    className="chrome-btn"
                    aria-label={t('Open a stock')}
                    title={`${t('Open a stock')} (⌘K)`}
                >
                    <Plus />
                </button>
            </nav>
        </>
    );
}
