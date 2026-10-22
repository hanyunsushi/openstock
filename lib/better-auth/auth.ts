import { betterAuth } from "better-auth";
import {mongodbAdapter} from "better-auth/adapters/mongodb";
import {connectToDatabase} from "@/database/mongoose";
import {nextCookies} from "better-auth/next-js";
import { genericOAuth } from "better-auth/plugins/generic-oauth";
import { hasActiveAuthentikAdminClaim, hasAuthentikCredentials, profileFromAuthentikIdToken, resolveAuthentikAccountSubject } from "@/lib/authentik";
import { createAuthentikRoleHooks } from '@/lib/authentik-role-hooks';
import { headers } from "next/headers";
import { cache } from "react";
import { authEntryForHost } from '@/lib/auth-origins';


type MongoDb = Parameters<typeof mongodbAdapter>[0];

const authentikDiscoveryUrl = process.env.AUTHENTIK_DISCOVERY_URL?.trim();
const authentikExpectedIssuer = process.env.AUTHENTIK_EXPECTED_ISSUER?.trim();
const authentikClientId = process.env.AUTHENTIK_CLIENT_ID?.trim();
const authentikClientSecret = process.env.AUTHENTIK_CLIENT_SECRET;
const authentikAdminGroup = process.env.AUTHENTIK_ADMIN_GROUP?.trim();
const authentikGroupsClaim = process.env.AUTHENTIK_GROUPS_CLAIM?.trim() || 'groups';
const consoleOpenstockOrigin = process.env.CONSOLE_OPENSTOCK_URL?.trim()
    ? new URL(process.env.CONSOLE_OPENSTOCK_URL).origin
    : undefined;

export const isAuthentikConfigured = hasAuthentikCredentials();
const authentikRoleHooks = createAuthentikRoleHooks(authentikExpectedIssuer, authentikAdminGroup, authentikGroupsClaim);

const authentikProvider = isAuthentikConfigured
    ? genericOAuth({
        config: [{
            providerId: 'authentik',
            name: 'Authentik',
            discoveryUrl: authentikDiscoveryUrl!,
            clientId: authentikClientId!,
            clientSecret: authentikClientSecret!,
            scopes: ['openid', 'profile', 'email'],
            pkce: true,
            requireIdTokenVerification: true,
            // Identity is verified issuer+subject; never infer verification or link by email.
            requireEmailVerification: false,
            overrideUserInfo: true,
            getUserInfo: async (tokens) => {
                const profile = profileFromAuthentikIdToken(tokens.idToken, authentikExpectedIssuer);
                // generic-oauth verifies the ID-token signature, issuer and nonce before calling this mapper.
                return { ...profile, id: profile.sub as string, emailVerified: profile.email_verified === true };
            },
            accountSubject: ({ tokens, profile }) => resolveAuthentikAccountSubject(tokens.idToken, profile, authentikExpectedIssuer),
            mapProfileToUser: (profile) => {
                return {
                    emailVerified: profile.email_verified === true,
                };
            },
        }],
    })
    : null;

// Typed from the real config, so additional user fields (country, ...) show up in session types.
// The database is omitted during `next build`; runtime requests still always use MongoDB.
const createAuth = (database?: MongoDb, consoleEntry = false) => betterAuth({
        ...(database ? { database: mongodbAdapter(database) } : {}),
        secret: process.env.BETTER_AUTH_SECRET,
        baseURL: consoleEntry ? consoleOpenstockOrigin : process.env.BETTER_AUTH_URL,
        basePath: consoleEntry ? '/api/openstock/auth' : '/api/auth',
        ...(consoleOpenstockOrigin ? { trustedOrigins: [consoleOpenstockOrigin] } : {}),
        advanced: {
            cookiePrefix: 'openstock',
        },
        // Onboarding answers live on the user so the profile page can show and edit them
        user: {
            validateUserInfo: authentikRoleHooks.validateUserInfo,
            additionalFields: {
                country: { type: "string", required: false },
                investmentGoals: { type: "string", required: false },
                riskTolerance: { type: "string", required: false },
                preferredIndustry: { type: "string", required: false },
                role: { type: "string", required: false, defaultValue: "user", input: false },
                roleClaimExpiresAt: { type: "number", required: false, defaultValue: 0, input: false },
            },
        },
        emailAndPassword: {
            enabled: false,
            disableSignUp: true,
        },
        // Signed session cookie for 5 min: pages stop paying a MongoDB round trip per request.
        // Trade-off: a revoked session can stay valid for up to 5 minutes.
        session: {
            cookieCache: { enabled: true, maxAge: 5 * 60 },
        },
        account: {
            accountLinking: { enabled: false },
        },
        socialProviders: {},
        databaseHooks: authentikRoleHooks.databaseHooks,
        plugins: [nextCookies(), ...(authentikProvider ? [authentikProvider] : [])],
});

let authInstance: ReturnType<typeof createAuth> | null = null;
let consoleAuthInstance: ReturnType<typeof createAuth> | null = null;
export const getRequestAuth = async (requestHeaders: Headers) => {
    if (authEntryForHost(requestHeaders.get('host'), process.env.BETTER_AUTH_URL, consoleOpenstockOrigin) === 'standalone') return auth;
    if (!consoleAuthInstance) {
        const mongoose = await connectToDatabase();
        consoleAuthInstance = createAuth(mongoose.connection.db, true);
    }
    return consoleAuthInstance;
};

export const getAuth = async () => {
    if (authInstance) return authInstance;

    const mongoose = await connectToDatabase();
    const database = mongoose.connection.db;
    if (!database) {
        throw new Error("MongoDB connection not found!");
    }

    authInstance = createAuth(database);
    return authInstance;
}

const isNextBuild = process.env.NEXT_PHASE === 'phase-production-build';
export const auth = isNextBuild ? createAuth() : await getAuth();

// One session lookup per request, shared by layouts, pages and actions
export const getSession = cache(async () => {
    const h = await headers();
    return (await getRequestAuth(h)).api.getSession({ headers: h });
});

// Server actions are public endpoints: never trust a userId sent from the client.
export const requireUserId = async () => {
    const session = await getSession();
    if (!session?.user) throw new Error("Unauthorized");
    return session.user.id;
}

export const requireAdmin = async () => {
    const session = await getSession();
    if (!session?.user || !hasActiveAuthentikAdminClaim(session.user.role, session.user.roleClaimExpiresAt)) {
        throw new Error('Forbidden');
    }
    return session.user.id;
}
