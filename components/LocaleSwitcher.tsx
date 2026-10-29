'use client';

import { useLocale } from '@/components/LocaleProvider';
import FollowingSurface from '@/components/motion/FollowingSurface';

export default function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
    const { locale, setLocale } = useLocale();
    return (
        <FollowingSurface label={locale === 'zh-CN' ? '语言' : 'Language'} className={`locale-switch ${compact ? 'is-compact' : ''}`} selected={locale}>
            <button data-follow-key="en" data-testid="locale-en" type="button" aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>EN</button>
            <button data-follow-key="zh-CN" data-testid="locale-zh-cn" type="button" aria-pressed={locale === 'zh-CN'} onClick={() => setLocale('zh-CN')}>中文</button>
        </FollowingSurface>
    );
}
