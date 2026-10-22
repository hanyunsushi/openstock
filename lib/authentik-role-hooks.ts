import type { BetterAuthOptions } from 'better-auth';
import { resolveAuthentikRole, type AuthentikRole } from '@/lib/authentik';

// Better Auth excludes input:false fields even from provider profile mapping.
// Carry verified OAuth claims to database hooks within this request only.
export function createAuthentikRoleHooks(expectedIssuer: string | undefined, adminGroup: string | undefined, groupsClaim = 'groups') {
    const claimsByRequest = new WeakMap<object, { role: AuthentikRole; roleClaimExpiresAt: number }>();
    const validateUserInfo: NonNullable<NonNullable<BetterAuthOptions['user']>['validateUserInfo']> = async ({ source }, context) => {
        const profile = source.oauth?.profile;
        if (source.method !== 'oauth' || source.oauth?.providerId !== 'authentik'
            || !expectedIssuer || profile?.iss !== expectedIssuer || typeof profile.sub !== 'string' || !profile.sub
            || typeof profile.exp !== 'number' || !Number.isFinite(profile.exp) || profile.exp * 1000 <= Date.now()) {
            return { error: 'invalid_authentik_identity' };
        }
        // generic-oauth has verified the ID token before producing this profile.
        claimsByRequest.set(context, {
            role: resolveAuthentikRole(profile, adminGroup, groupsClaim),
            roleClaimExpiresAt: profile.exp,
        });
    };
    const databaseHooks = {
        user: {
            create: {
                before: async (user, context) => {
                    const claims = context && claimsByRequest.get(context);
                    return claims ? { data: { ...user, ...claims } } : false;
                },
            },
            update: {
                before: async (user, context) => {
                    const claims = context && claimsByRequest.get(context);
                    return { data: { ...user, ...(claims || {}) } };
                },
            },
        },
    } satisfies NonNullable<BetterAuthOptions['databaseHooks']>;
    return { validateUserInfo, databaseHooks };
}
