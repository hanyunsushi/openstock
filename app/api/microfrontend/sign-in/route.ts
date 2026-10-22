import { NextResponse } from 'next/server';
import { getRequestAuth, isAuthentikConfigured } from '@/lib/better-auth/auth';
import { headers } from 'next/headers';
import { requireSameOrigin } from '@/lib/microfrontend-http';

export async function POST() {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    const callbackURL = process.env.CONSOLE_OPENSTOCK_URL;
    if (!isAuthentikConfigured || !callbackURL) {
        return NextResponse.json({ error: 'Authentik sign-in is not configured for the Console.' }, { status: 503 });
    }
    try {
        const h = await headers();
        const auth = await getRequestAuth(h);
        const { response: { url }, headers: resultHeaders } = await auth.api.signInSocial({
            headers: h, returnHeaders: true,
            body: { provider: 'authentik', callbackURL: `${callbackURL.replace(/\/$/, '')}/dashboard`, errorCallbackURL:`${callbackURL.replace(/\/$/, '')}/sign-in` },
        });
        if (!url) return NextResponse.json({ error: 'Authentik did not return a sign-in URL.' }, { status: 502 });
        const response = NextResponse.json({ success: true, url }, { headers: { 'Cache-Control': 'private, no-store' } });
        for (const cookie of resultHeaders.getSetCookie()) response.headers.append('Set-Cookie', cookie);
        return response;
    } catch {
        return NextResponse.json({ error: 'Unable to start Authentik sign-in.' }, { status: 502 });
    }
}
