'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { BookOpen, Code2, Info, Language, LifeBuoy, LogOut, UserRound } from '@/components/icons';
import IdentityAvatar from '@/components/IdentityAvatar';
import LoadingIndicator from '@/components/LoadingIndicator';
import { useLocale } from '@/components/LocaleProvider';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';

const resources = [
    { path: '/help', label: 'Help', icon: LifeBuoy },
    { path: '/api-docs', label: 'API docs', icon: Code2 },
    { path: '/about', label: 'About', icon: Info },
    { path: '/terms', label: 'Terms', icon: BookOpen },
];

// 顶栏 / 账户菜单：独立站和 Console 共用，菜单浮层归应用 portal 所有。
export default function WorkspaceActions({ user, onSignOut }: {
    user: { name?: string; email?: string };
    onSignOut: () => void | Promise<void>;
}) {
    const { locale, setLocale, t } = useLocale();
    const router = useRouter();
    const path = usePathname();
    const [open, setOpen] = useState('');
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);
    const leave = async () => {
        if (pending) return;
        setPending(true);
        setFailed(false);
        try { await onSignOut(); }
        catch { setFailed(true); }
        finally { setPending(false); }
    };
    return <div className="workspace-actions">
        <DropdownMenu modal={false} open={open === 'resources'} onOpenChange={value => setOpen(value ? 'resources' : '')}>
            <DropdownMenuTrigger asChild><button data-testid="topbar-resources" className="chrome-btn" aria-label={t('Resources')} title={t('Resources')}><BookOpen selected={open === 'resources'} /></button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="workspace-menu">
                <DropdownMenuLabel>{t('Resources')}</DropdownMenuLabel>
                {resources.map(({ path: href, label, icon: Icon }) => <DropdownMenuItem data-testid={`topbar-resource-${href.slice(1)}`} key={href} onSelect={() => router.push(href)} aria-current={path === href ? 'page' : undefined}><Icon selected={path === href} />{t(label)}</DropdownMenuItem>)}
            </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu modal={false} open={open === 'language'} onOpenChange={value => setOpen(value ? 'language' : '')}>
            <DropdownMenuTrigger asChild><button data-testid="topbar-language" className="chrome-btn" aria-label={t('Language')} title={t('Language')}><Language selected={open === 'language'} /></button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="workspace-menu">
                <DropdownMenuLabel>{t('Language')}</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={locale} onValueChange={value => setLocale(value === 'zh-CN' ? 'zh-CN' : 'en')}>
                    <DropdownMenuRadioItem data-testid="topbar-locale-zh-cn" value="zh-CN">简体中文</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem data-testid="topbar-locale-en" value="en">English</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu modal={false} open={open === 'account'} onOpenChange={value => { if (!pending) setOpen(value ? 'account' : ''); }}>
            <DropdownMenuTrigger asChild><button data-testid="topbar-account" className="chrome-btn account-trigger" aria-label={t('Profile')} title={user.name || t('Profile')}><IdentityAvatar name={user.name ?? ''} /><UserRound selected={open === 'account'} /></button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="workspace-menu account-menu">
                <DropdownMenuLabel className="account-summary"><strong>{user.name}</strong><span>{user.email}</span></DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem data-testid="topbar-profile" onSelect={() => router.push('/profile')}><UserRound selected={path === '/profile'} />{t('Profile')}</DropdownMenuItem>
                <DropdownMenuItem data-testid="topbar-sign-out" disabled={pending} aria-busy={pending} onSelect={event => { event.preventDefault(); void leave(); }}>
                    {pending ? <LoadingIndicator small /> : <LogOut />}{t('Sign out')}
                </DropdownMenuItem>
                {failed && <p className="notice is-error" role="alert">{t('Unable to sign out. Please try again.')}</p>}
            </DropdownMenuContent>
        </DropdownMenu>
    </div>;
}
