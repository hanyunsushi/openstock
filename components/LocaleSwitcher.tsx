'use client';

import { cn } from '@/lib/utils';
import { useLocale } from '@/components/LocaleProvider';

export default function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
    const { locale, setLocale } = useLocale();
    return (
        <div role="group" aria-label={locale === 'zh-CN' ? '语言' : 'Language'} className={cn('inline-flex h-8 items-center gap-0.5 rounded-md border border-line p-0.5', compact ? 'text-[11px]' : 'text-xs')}>
            <button data-testid="locale-en" type="button" aria-pressed={locale === 'en'} onClick={() => setLocale('en')} className={cn('h-full rounded px-2 font-semibold transition-colors', locale === 'en' ? 'bg-hover text-foreground' : 'text-faint hover:text-foreground')}>EN</button>
            <button data-testid="locale-zh-cn" type="button" aria-pressed={locale === 'zh-CN'} onClick={() => setLocale('zh-CN')} className={cn('h-full rounded px-2 font-semibold transition-colors', locale === 'zh-CN' ? 'bg-hover text-foreground' : 'text-faint hover:text-foreground')}>中文</button>
        </div>
    );
}
