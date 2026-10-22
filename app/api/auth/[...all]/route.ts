import { getRequestAuth } from '@/lib/better-auth/auth';

// Authentik OIDC callback: /api/auth/callback/authentik
async function handle(request: Request) {
    let auth;
    try { auth = await getRequestAuth(request.headers); }
    catch { return new Response('Unrecognized authentication host.', {status:400}); }
    const url = new URL(request.url);
    const consoleUrl = process.env.CONSOLE_OPENSTOCK_URL;
    if (consoleUrl && request.headers.get('host') === new URL(consoleUrl).host) {
        url.pathname = url.pathname.replace(/^\/api\/auth/, '/api/openstock/auth');
        return auth.handler(new Request(url, request));
    }
    return auth.handler(request);
}
export const GET = handle;
export const POST = handle;
