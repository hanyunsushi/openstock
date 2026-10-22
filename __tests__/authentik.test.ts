import { describe, expect, it } from 'vitest';
import { hasActiveAuthentikAdminClaim, hasAuthentikCredentials, profileFromAuthentikIdToken, resolveAuthentikAccountSubject, resolveAuthentikRole } from '@/lib/authentik';

function idToken(claims: Record<string, unknown>) {
    return `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
}

describe('Authentik identity mapping', () => {
    it('keys an account by the verified issuer and subject, not email', () => {
        const token = idToken({ iss: 'https://id.example/application/o/openstock/', sub: 'user-42' });
        expect(resolveAuthentikAccountSubject(token, { sub: 'user-42', email: 'other@example.com' }, 'https://id.example/application/o/openstock/'))
            .toBe('https://id.example/application/o/openstock/|user-42');
    });

    it('rejects an issuer or user-info subject that differs from the verified ID token', () => {
        const token = idToken({ iss: 'https://id.example/', sub: 'user-42' });
        expect(() => resolveAuthentikAccountSubject(token, { sub: 'user-42' }, 'https://attacker.example/')).toThrow(/issuer or subject/);
        expect(() => resolveAuthentikAccountSubject(token, { sub: 'user-99' }, 'https://id.example/')).toThrow(/issuer or subject/);
    });

    it('resolves role claims from the ID-token profile', () => {
        const token = idToken({ iss: 'https://id.example/', sub: 'user-42', groups: ['openstock-admin'], email_verified: true });
        const profile = profileFromAuthentikIdToken(token, 'https://id.example/');
        expect(resolveAuthentikRole(profile, 'openstock-admin')).toBe('admin');
        expect(profile.email_verified).toBe(true);
    });

    it('grants admin only when the configured trusted group is present', () => {
        expect(resolveAuthentikRole({ groups: ['openstock-admin'] }, 'openstock-admin', 'groups')).toBe('admin');
        expect(resolveAuthentikRole({ groups: ['users'] }, 'openstock-admin', 'groups')).toBe('user');
        expect(resolveAuthentikRole({ groups: ['openstock-admin'] }, undefined, 'groups')).toBe('user');
    });

    it('supports a configured group claim containing named objects', () => {
        expect(resolveAuthentikRole({ entitlements: [{ name: 'openstock-admin' }] }, 'openstock-admin', 'entitlements')).toBe('admin');
    });

    it('uses issuer and subject from the ID token and rejects a different configured issuer', () => {
        const token = idToken({ iss: 'https://id.example/', sub: 'user-42', groups: ['openstock-admin'] });
        expect(() => profileFromAuthentikIdToken(token, 'https://attacker.example/')).toThrow(/issuer or subject/);
        expect(() => profileFromAuthentikIdToken(undefined, 'https://id.example/')).toThrow(/missing/);
    });

    it('does not advertise Authentik sign-in when an expected issuer is missing', () => {
        expect(hasAuthentikCredentials({
            AUTHENTIK_DISCOVERY_URL: 'https://id.example/.well-known/openid-configuration',
            AUTHENTIK_CLIENT_ID: 'client',
            AUTHENTIK_CLIENT_SECRET: 'secret',
        })).toBe(false);
        expect(hasAuthentikCredentials({
            AUTHENTIK_DISCOVERY_URL: 'https://id.example/.well-known/openid-configuration',
            AUTHENTIK_EXPECTED_ISSUER: 'https://id.example/',
            AUTHENTIK_CLIENT_ID: 'client',
            AUTHENTIK_CLIENT_SECRET: 'secret',
        })).toBe(true);
    });

    it('expires administrator authorization with the verified ID token', () => {
        expect(hasActiveAuthentikAdminClaim('admin', 200, 199_999)).toBe(true);
        expect(hasActiveAuthentikAdminClaim('admin', 200, 200_000)).toBe(false);
        expect(hasActiveAuthentikAdminClaim('user', 300, 199_999)).toBe(false);
        expect(hasActiveAuthentikAdminClaim('admin', undefined, 1)).toBe(false);
    });
});
