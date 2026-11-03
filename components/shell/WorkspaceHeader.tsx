'use client';

import { usePathname, useRouter } from 'next/navigation';
import { ChevronRight, Menu, Search } from '@/components/icons';
import { openSearch } from '@/components/SearchCommand';
import { useLocale } from '@/components/LocaleProvider';
import WorkspaceActions from './WorkspaceActions';
import {PORTFOLIO_PAGES} from '@/lib/portfolio-navigation';
import { signOut } from '@/lib/actions/auth.actions';

const PAGE_LABELS: Record<string, string> = {
    '/dashboard': 'Overview',
    '/watchlist': 'Watchlist',
    '/profile': 'Profile',
    '/admin/data-sources': 'System settings',
    ...Object.fromEntries(PORTFOLIO_PAGES.map(page=>[page.path,page.label])),
    '/help': 'Help',
    '/api-docs': 'API docs',
    '/about': 'About',
    '/terms': 'Terms',
};
const pageLabel = (path: string) => {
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
export default function WorkspaceHeader({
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
    return (
        // 顶栏：上下文、搜索及账户操作；页面导航统一由侧边栏负责。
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
                <strong>{t(pageLabel(pathname) ?? 'OpenStock')}</strong>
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
            <WorkspaceActions user={user} isAdmin={user.role==='admin'} onSignOut={async () => { await signOut(); router.push('/sign-in'); }} />
        </header>
    );
}
