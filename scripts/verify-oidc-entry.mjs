import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

// Keep state and cookies only in memory; never print authorization URLs or tokens.
for (const [origin, prefix, callback] of [
    ['https://stock.kreeper.cc', '/api/auth', '/dashboard'],
    ['https://console.kreeper.cc', '/api/openstock/auth', '/openstock/dashboard'],
]) {
    const started = Date.now();
    const response = await fetch(`${origin}${prefix}/sign-in/social`, {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'authentik', callbackURL: callback, disableRedirect: true }),
        signal: AbortSignal.timeout(15000),
    });
    assert.equal(response.status, 200);
    const { url } = await response.json();
    const authorization = new URL(url);
    assert.equal(authorization.origin, 'https://oidc.kreeper.cc');
    assert.equal(authorization.searchParams.get('client_id'), 'openstock');
    assert.equal(authorization.searchParams.get('redirect_uri'), `${origin}${prefix}/callback/authentik`);
    assert.equal(authorization.searchParams.get('code_challenge_method'), 'S256');
    assert.ok(authorization.searchParams.get('nonce'));
    const setCookies = response.headers.getSetCookie();
    assert.ok(setCookies.length);
    for (const cookie of setCookies) {
        assert.match(cookie, /; Secure/i);
        assert.match(cookie, /; HttpOnly/i);
        assert.doesNotMatch(cookie, /; Domain=/i);
    }
    const target = new URL(`${origin}${prefix}/callback/authentik`);
    target.searchParams.set('state', authorization.searchParams.get('state'));
    target.searchParams.set('code', `nonexistent-test-${randomUUID()}`);
    const rejected = await fetch(target, {
        headers: { Cookie: setCookies.map(value => value.split(';')[0]).join('; ') },
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
    });
    assert.equal(rejected.status, 302);
    const location = new URL(rejected.headers.get('location'), origin);
    assert.equal(location.searchParams.get('error'), 'invalid_code');
    console.log(JSON.stringify({ origin, configured: true, pkce: true, nonce: true, hostOnlySecureCookies: true, invalidCodeRejected: true, elapsedMs: Date.now() - started }));
}
