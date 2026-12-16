import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { config, middleware } from '../middleware';

const origin = 'https://stock.kreeper.cc';
const matches = (path: string) => unstable_doesMiddlewareMatch({
    config, nextConfig: {}, url: `${origin}${path}`,
});

describe('public design assets and protected business routes', () => {
    it.each([
        '/brand/kreeper-logo.png',
        '/fonts/ibm-plex-sans-sc/IBMPlexSansSC-Regular.woff2',
        '/icon.svg',
        '/icon.svg?version=1',
    ])('serves %s without requiring a session', (path) => {
        expect(matches(path)).toBe(false);
    });

    it.each(['/dashboard', '/portfolio', '/settings', '/stocks/SSE:600519', '/brand-private']) (
        'still redirects anonymous requests to %s', async (path) => {
            expect(matches(path)).toBe(true);
            const response = await middleware(new NextRequest(`${origin}${path}`));
            expect(response.status).toBe(307);
            expect(response.headers.get('location')).toBe(`${origin}/sign-in`);
        },
    );

    it('keeps the public homepage accessible', async () => {
        const response = await middleware(new NextRequest(origin));
        expect(response.headers.get('x-middleware-next')).toBe('1');
    });
});
