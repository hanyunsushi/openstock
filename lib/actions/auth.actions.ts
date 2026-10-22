'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth, isAuthentikConfigured } from '@/lib/better-auth/auth';

export async function signInWithAuthentik() {
    if (!isAuthentikConfigured) return { success: false as const, error: 'Authentik sign-in is not configured on this server.' };
    try {
        const { url } = await auth.api.signInSocial({
            body: { provider: 'authentik', callbackURL: '/dashboard', errorCallbackURL: '/sign-in' },
        });
        return url ? { success: true as const, url } : { success: false as const, error: 'Authentik did not return a sign-in URL.' };
    } catch {
        return { success: false as const, error: 'Unable to start Authentik sign-in.' };
    }
}

export async function signOut() {
    try {
        await auth.api.signOut({ headers: await headers() });
    } finally {
        redirect('/sign-in');
    }
}
