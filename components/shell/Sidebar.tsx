'use client';

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, Code2, Info, LayoutDashboard, LifeBuoy, LogOut, Search, Star, WalletCards } from "lucide-react";
import { openSearch } from "@/components/SearchCommand";
import { signOut } from "@/lib/actions/auth.actions";
import { cn } from "@/lib/utils";
import { useLocale } from '@/components/LocaleProvider';
import LocaleSwitcher from '@/components/LocaleSwitcher';

type SidebarProps = {
    user: User;
    watchlist: { symbol: string; company: string }[];
};

const RESOURCES = [
    { href: '/help', label: 'Help', icon: LifeBuoy },
    { href: '/api-docs', label: 'API docs', icon: Code2 },
    { href: '/about', label: 'About', icon: Info },
    { href: '/terms', label: 'Terms', icon: BookOpen },
];

const Sidebar = ({ user, watchlist }: SidebarProps) => {
    const pathname = usePathname();
    const router = useRouter();
    const { t } = useLocale();
    const handleSignOut = async () => {
        await signOut();
        router.push('/sign-in');
    };

    return (
        <aside className="sidebar">
            <Link data-testid="sidebar-home" href="/dashboard" className="px-2 pt-1 pb-2" aria-label={t('OpenStock dashboard')}>
                <Image src="/assets/images/logo.png" alt="OpenStock" width={150} height={38} priority />
            </Link>

            <button data-testid="sidebar-search" type="button" onClick={openSearch} className="side-cta">
                <Search className="size-4" strokeWidth={2.5} />
                <span className="flex-1 text-left">{t('Search stocks')}</span>
                <kbd className="kbd bg-on-brand/10">⌘K</kbd>
            </button>

            <nav className="flex flex-col gap-0.5">
                <Link data-testid="sidebar-dashboard" href="/dashboard" className={cn('side-item', pathname === '/dashboard' && 'is-active')}>
                    <LayoutDashboard /> {t('Overview')}
                </Link>
                <Link data-testid="sidebar-watchlist" href="/watchlist" className={cn('side-item', pathname === '/watchlist' && 'is-active')}>
                    <Star /> <span className="flex-1">{t('Watchlist')}</span>
                    <span className="num text-xs text-faint">{watchlist.length}</span>
                </Link>
                <Link data-testid="sidebar-portfolio" href="/portfolio" className={cn('side-item', pathname === '/portfolio' && 'is-active')}>
                    <WalletCards /> {t('My assets')}
                </Link>
            </nav>

            <div className="flex min-h-0 flex-col gap-1">
                <p className="side-label shrink-0">{t('Watching')}</p>
                {watchlist.length === 0 ? (
                    <p className="px-2.5 text-[12.5px] text-faint">{t('Star a stock to pin it here.')}</p>
                ) : (
                    <ul className="scrollbar-hide-default flex min-h-0 flex-col gap-0.5 overflow-y-auto">
                        {watchlist.map(({ symbol, company }) => (
                            <li key={symbol}>
                                <Link
                                    data-testid={`sidebar-stock-${symbol}`}
                                    href={`/stocks/${symbol}`}
                                    title={company}
                                    className={cn('side-item h-8 font-medium', pathname === `/stocks/${symbol}` && 'is-active')}
                                >
                                    <span className="mono w-14 shrink-0 text-[12.5px] font-semibold text-foreground">{symbol}</span>
                                    {company !== symbol && <span className="truncate text-[12.5px] text-faint">{company}</span>}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div className="mt-auto flex flex-col gap-0.5">
                {RESOURCES.map(({ href, label, icon: Icon }) => (
                    <Link data-testid={`sidebar-resource-${href.slice(1)}`} key={href} href={href} className={cn('side-item h-8', pathname === href && 'is-active')}>
                        <Icon /> {t(label)}
                    </Link>
                ))}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-line pt-3 px-1">
                <LocaleSwitcher compact />
                <Link data-testid="sidebar-profile" href="/profile" className={cn('-m-1 flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] p-1 transition-colors hover:bg-white/5', pathname === '/profile' && 'bg-white/5')}>
                    <span className="grid size-8 flex-none place-items-center rounded-full bg-brand-soft text-[13px] font-bold text-brand-ink">
                        {user.name?.[0]?.toUpperCase() ?? '?'}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-foreground">{user.name}</span>
                        <span className="block truncate text-[12px] text-faint">{user.email}</span>
                    </span>
                </Link>
                <button data-testid="sidebar-sign-out" type="button" onClick={handleSignOut} className="icon-btn" title={t('Sign out')} aria-label={t('Sign out')}>
                    <LogOut />
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
