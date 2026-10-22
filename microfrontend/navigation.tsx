import React, { useMemo } from 'react';
import { useApplicationRuntime } from '@/components/ApplicationRuntime';

export function useRouter() {
    const runtime = useApplicationRuntime();
    if (!runtime) throw new Error('Embedded application runtime is missing.');
    return useMemo(() => ({
        push: (path: string) => runtime.navigate(path),
        replace: (path: string) => runtime.navigate(path, true),
        refresh: runtime.refresh,
        back: () => window.history.back(),
        prefetch: () => undefined,
    }), [runtime]);
}
export function usePathname() { return useApplicationRuntime()?.path.split(/[?#]/)[0] ?? '/'; }
export function useSearchParams() { return new URLSearchParams(useApplicationRuntime()?.path.split('?')[1]?.split('#')[0]); }

export default function Link({ href, onClick, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
    const runtime = useApplicationRuntime();
    const internal = href.startsWith('/') && !href.startsWith('//');
    return <a {...props} href={internal ? `/openstock${href}` : href} onClick={event => {
        onClick?.(event);
        if (event.defaultPrevented || !internal || !runtime || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || props.target === '_blank') return;
        event.preventDefault(); runtime.navigate(href);
    }}>{children}</a>;
}
