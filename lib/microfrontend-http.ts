import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { isMutationOriginAllowed } from '@/lib/auth-origins';

export const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0' };
// JSON endpoints are not Server Actions: validate the browser origin before mutations.
export async function requireSameOrigin() {
    const h = await headers();
    if (!isMutationOriginAllowed(h, process.env.BETTER_AUTH_URL, process.env.CONSOLE_OPENSTOCK_URL)) {
        return NextResponse.json({ error: 'Forbidden origin.' }, { status: 403, headers: privateHeaders });
    }
}
