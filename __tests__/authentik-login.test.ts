import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { genericOAuth } from 'better-auth/plugins/generic-oauth';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createAuthentikRoleHooks } from '@/lib/authentik-role-hooks';
import { profileFromAuthentikIdToken, resolveAuthentikAccountSubject } from '@/lib/authentik';

describe('Authentik protected role fields through real OAuth callbacks', () => {
    let server: Server;
    let issuer: string;
    let jwks: object;
    const keys = generateKeyPair('RS256');

    beforeAll(async () => {
        const { publicKey } = await keys;
        jwks = { keys: [{ ...await exportJWK(publicKey), kid: 'test', alg: 'RS256', use: 'sig' }] };
        server = createServer((req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(req.url === '/jwks' ? jwks : {
                issuer, jwks_uri: `${issuer}jwks`, authorization_endpoint: `${issuer}authorize`,
                token_endpoint: `${issuer}token`, id_token_signing_alg_values_supported: ['RS256'],
            }));
        });
        await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('Test issuer did not listen');
        issuer = `http://127.0.0.1:${address.port}/`;
    });

    afterAll(async () => {
        await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    });

    it('creates admin, synchronizes demotion/promotion, and rejects client role edits', async () => {
        const db: Record<string, Record<string, unknown>[]> = { user: [], account: [], session: [], verification: [] };
        const hooks = createAuthentikRoleHooks(issuer, 'admins');
        let nonce = '';
        let groups = ['admins'];
        const base = 'http://localhost:3000';
        const auth = betterAuth({
            secret: 'integration-test-only-authentication-secret', baseURL: base,
            database: memoryAdapter(db),
            account: { accountLinking: { enabled: false } },
            user: {
                validateUserInfo: hooks.validateUserInfo,
                additionalFields: {
                    role: { type: 'string', defaultValue: 'user', input: false },
                    roleClaimExpiresAt: { type: 'number', defaultValue: 0, input: false },
                },
            },
            databaseHooks: hooks.databaseHooks,
            plugins: [genericOAuth({ config: [{
                providerId: 'authentik', clientId: 'test-client', clientSecret: 'test-only',
                discoveryUrl: `${issuer}discovery`, scopes: ['openid', 'profile', 'email'],
                requireIdTokenVerification: true, overrideUserInfo: true,
                getToken: async () => ({
                    accessToken: 'test-only',
                    idToken: await new SignJWT({ sub: 'subject-1', email: 'user@example.test', name: 'User', groups, nonce })
                        .setProtectedHeader({ alg: 'RS256', kid: 'test' }).setIssuer(issuer)
                        .setAudience('test-client').setIssuedAt().setExpirationTime('15m').sign((await keys).privateKey),
                }),
                getUserInfo: async tokens => ({ ...profileFromAuthentikIdToken(tokens.idToken, issuer), emailVerified: false }),
                accountSubject: ({ tokens, profile }) => resolveAuthentikAccountSubject(tokens.idToken, profile, issuer),
            }] })],
        });

        async function login() {
            const start = await auth.handler(new Request(`${base}/api/auth/sign-in/social`, {
                method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base },
                body: JSON.stringify({ provider: 'authentik', callbackURL: '/dashboard' }),
            }));
            expect(start.status).toBe(200);
            const url = new URL((await start.json()).url);
            nonce = url.searchParams.get('nonce')!;
            const callback = await auth.handler(new Request(`${base}/api/auth/callback/authentik?code=test&state=${url.searchParams.get('state')}`, {
                headers: { Cookie: start.headers.getSetCookie().map(c => c.split(';')[0]).join('; ') },
            }));
            expect(callback.headers.get('location')).toBe('/dashboard');
            return callback.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
        }

        let cookies = await login();
        expect(db.user).toHaveLength(1);
        expect(db.user[0]).toMatchObject({ role: 'admin' });
        expect(db.user[0].roleClaimExpiresAt).toBeGreaterThan(Date.now() / 1000);
        groups = [];
        cookies = await login();
        expect(db.user[0]).toMatchObject({ role: 'user' });
        const edit = await auth.handler(new Request(`${base}/api/auth/update-user`, {
            method: 'POST', headers: { Cookie: cookies, Origin: base, 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'admin', roleClaimExpiresAt: 9999999999 }),
        }));
        expect(edit.status).toBe(400);
        expect(db.user[0].role).toBe('user');
        groups = ['admins'];
        await login();
        expect(db.user[0].role).toBe('admin');
        expect(db.user).toHaveLength(1);
        expect(db.account).toHaveLength(1);
    });
});
