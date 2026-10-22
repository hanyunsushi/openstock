'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LOCALE_COOKIE, translate, type Locale } from '@/lib/i18n';
import { useApplicationRuntime } from '@/components/ApplicationRuntime';

type LocaleContextValue = { locale: Locale; t: (source: string, values?: Record<string, string | number>) => string; setLocale: (locale: Locale) => void };
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ initialLocale, children }: { initialLocale: Locale; children: React.ReactNode }) {
    const [locale, setCurrentLocale] = useState(initialLocale);
    const router = useRouter();
    const embedded = useApplicationRuntime();
    const setLocale = useCallback((next: Locale) => {
        setCurrentLocale(next);
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`;
        if (!embedded) document.documentElement.lang = next;
        router.refresh();
    }, [router, embedded]);
    const value = useMemo<LocaleContextValue>(() => ({ locale, t: (source, values) => translate(locale, source, values), setLocale }), [locale, setLocale]);
    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
    const context = useContext(LocaleContext);
    if (!context) throw new Error('LocaleProvider is missing.');
    return context;
}
