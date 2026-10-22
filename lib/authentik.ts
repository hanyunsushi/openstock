import { decodeJwt } from 'jose';

export type AuthentikRole = 'admin' | 'user';

export type AuthentikProfile = Record<string, unknown> & {
    sub?: string | number | null;
};

export function profileFromAuthentikIdToken(idToken: string | undefined, expectedIssuer: string | undefined) {
    if (!idToken || !expectedIssuer) throw new Error('Authentik ID token or expected issuer is missing.');
    const profile = decodeJwt(idToken);
    if (profile.iss !== expectedIssuer || typeof profile.sub !== 'string' || !profile.sub) {
        throw new Error('Authentik issuer or subject did not match the configured identity provider.');
    }
    return profile as AuthentikProfile;
}

export function resolveAuthentikAccountSubject(
    idToken: string | undefined,
    profile: AuthentikProfile,
    expectedIssuer: string | undefined,
) {
    const claims = profileFromAuthentikIdToken(idToken, expectedIssuer);
    if (profile.sub !== claims.sub) {
        throw new Error('Authentik issuer or subject did not match the configured identity provider.');
    }
    return `${claims.iss}|${claims.sub}`;
}

export function resolveAuthentikRole(
    profile: AuthentikProfile,
    adminGroup = process.env.AUTHENTIK_ADMIN_GROUP?.trim(),
    groupsClaim = process.env.AUTHENTIK_GROUPS_CLAIM?.trim() || 'groups',
): AuthentikRole {
    if (!adminGroup) return 'user';
    const value = profile[groupsClaim];
    if (!Array.isArray(value)) return 'user';

    const groups = value.flatMap((group) => {
        if (typeof group === 'string') return [group];
        if (group && typeof group === 'object' && 'name' in group && typeof group.name === 'string') return [group.name];
        return [];
    });
    return groups.includes(adminGroup) ? 'admin' : 'user';
}

export function hasActiveAuthentikAdminClaim(role: unknown, roleClaimExpiresAt: unknown, now = Date.now()) {
    return role === 'admin'
        && typeof roleClaimExpiresAt === 'number'
        && Number.isFinite(roleClaimExpiresAt)
        && roleClaimExpiresAt * 1000 > now;
}

export function hasAuthentikCredentials(env: Record<string, string | undefined> = process.env) {
    return Boolean(env.AUTHENTIK_DISCOVERY_URL?.trim() && env.AUTHENTIK_EXPECTED_ISSUER?.trim()
        && env.AUTHENTIK_CLIENT_ID?.trim() && env.AUTHENTIK_CLIENT_SECRET);
}
