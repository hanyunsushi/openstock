'use client';

import { useSyncExternalStore } from 'react';

const subscribe = (notify: () => void) => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    media.addEventListener('change', notify);
    return () => media.removeEventListener('change', notify);
};
// Subscribe to changes too: the OS preference can change while the app is open.
export function useReducedMotion() {
    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        () => true
    );
}
