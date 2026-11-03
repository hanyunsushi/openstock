'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from '@/components/shell/Sidebar';
import WorkspaceHeader from '@/components/shell/WorkspaceHeader';
import SearchCommand from '@/components/SearchCommand';
import { useLocale } from '@/components/LocaleProvider';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';
import PageTransition from '@/components/motion/PageTransition';
import { useReducedMotion } from '@/components/motion/useReducedMotion';

type AppShellProps = {
    user: User;
    watchlist: { symbol: string; company: string }[];
    initialStocks: StockWithWatchlistStatus[];
    children: React.ReactNode;
};
export default function AppShell({
    user,
    watchlist,
    initialStocks,
    children,
}: AppShellProps) {
    const pathname = usePathname();
    const { t } = useLocale();
    const reduce = useReducedMotion();
    const [navOpen, setNavOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [desktop, setDesktop] = useState(true);
    const workspaceRef = useRef<HTMLElement>(null);
    const drawerRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const media = matchMedia('(min-width: 1024px)');
        const update = () => setDesktop(media.matches);
        update();
        media.addEventListener('change', update);
        return () => media.removeEventListener('change', update);
    }, []);
    useEffect(() => {
        setNavOpen(false);
        workspaceRef.current?.scrollTo({ top: 0 });
    }, [pathname]);
    useEffect(() => {
        if (!navOpen) return;
        const previous = document.activeElement as HTMLElement | null;
        const drawer = drawerRef.current;
        const focusables = () =>
            Array.from(
                drawer?.querySelectorAll<HTMLElement>('a,button') ?? []
            ).filter(
                (el) =>
                    el.getClientRects().length && !el.hasAttribute('disabled')
            );
        focusables()[0]?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setNavOpen(false);
            if (event.key !== 'Tab') return;
            const elements = focusables();
            const first = elements[0],
                last = elements.at(-1);
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        };
        const onResize = () => {
            if (window.innerWidth >= 1024) setNavOpen(false);
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener('resize', onResize);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', onResize);
            previous?.focus();
        };
    }, [navOpen]);
    return (
        <div className={cn('shell', collapsed && 'is-collapsed')}>
            <a
                data-testid="skip-to-content"
                href="#main-content"
                className="skip-link"
            >
                {t('Skip to content')}
            </a>
            <div
                ref={drawerRef}
                inert={(!desktop && !navOpen) || undefined}
                data-testid="sidebar-drawer"
                id="openstock-sidebar"
                onClick={(event) => {
                    if (
                        event.target instanceof Element &&
                        event.target.closest('a[href]')
                    )
                        setNavOpen(false);
                }}
                role={navOpen ? 'dialog' : undefined}
                aria-modal={navOpen || undefined}
                aria-label={navOpen ? t('Main navigation') : undefined}
                className={cn('sidebar-drawer', navOpen && 'is-open')}
            >
                <Sidebar
                    watchlist={watchlist}
                    isAdmin={user.role==='admin'}
                    collapsed={collapsed && desktop}
                    mobile={!desktop}
                    onCollapse={() => setCollapsed((value) => !value)}
                    onDismiss={() => setNavOpen(false)}
                />
            </div>
            <AnimatePresence>
                {navOpen && (
                    <motion.div
                        data-testid="sidebar-backdrop"
                        aria-hidden="true"
                        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[3px] lg:hidden"
                        onClick={() => setNavOpen(false)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduce ? 0 : 0.2 }}
                    />
                )}
            </AnimatePresence>
            <div className="shell-container" inert={navOpen || undefined}>
                <div className="app">
                    <WorkspaceHeader
                        user={user}
                        onMenu={() => setNavOpen(true)}
                        menuOpen={navOpen}
                    />
                    <main
                        ref={workspaceRef}
                        id="main-content"
                        tabIndex={-1}
                        className="workspace"
                    >
                        <div className="workspace-inner">
                            <PageTransition routeKey={pathname}>
                                {children}
                            </PageTransition>
                        </div>
                    </main>
                </div>
            </div>
            <SearchCommand initialStocks={initialStocks} />
        </div>
    );
}
