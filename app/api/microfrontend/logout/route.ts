import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/better-auth/auth';
import { requireSameOrigin } from '@/lib/microfrontend-http';

export async function POST() {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    const h = await headers();
    const auth = await getRequestAuth(h);
    const result = await auth.api.signOut({ headers: h, returnHeaders: true });
    const response = NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } });
    for (const cookie of result.headers.getSetCookie()) response.headers.append('Set-Cookie', cookie);
    return response;
}
