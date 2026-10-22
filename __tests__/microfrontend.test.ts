import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { authEntryForHost, isMutationOriginAllowed } from '@/lib/auth-origins';
import { scopeMicrofrontendCss } from '@/scripts/microfrontend-css-scope.mjs';

const standalone='https://stock.kreeper.cc';
const consoleUrl='https://console.kreeper.cc/openstock';
describe('OpenStock independent Console origin',()=>{
    it('selects only the two exact configured hosts',()=>{
        expect(authEntryForHost('stock.kreeper.cc',standalone,consoleUrl)).toBe('standalone');
        expect(authEntryForHost('console.kreeper.cc',standalone,consoleUrl)).toBe('console');
        for(const host of ['attacker.kreeper.cc','console.kreeper.cc.attacker.test','console.kreeper.cc:9999',null]) expect(()=>authEntryForHost(host,standalone,consoleUrl)).toThrow();
    });
    it('rejects cross-origin/sibling-site writes, even with spoofed forwarded headers',()=>{
        const good=new Headers({host:'console.kreeper.cc',origin:'https://console.kreeper.cc'});
        expect(isMutationOriginAllowed(good,standalone,consoleUrl)).toBe(true);
        for(const origin of ['https://evil.test','https://other.kreeper.cc','https://stock.kreeper.cc','null','']) {
            const bad=new Headers(good);bad.set('origin',origin);bad.set('x-forwarded-host','console.kreeper.cc');
            expect(isMutationOriginAllowed(bad,standalone,consoleUrl)).toBe(false);
        }
        const bad=new Headers({host:'evil.test',origin:'https://console.kreeper.cc','x-forwarded-host':'console.kreeper.cc'});
        expect(isMutationOriginAllowed(bad,standalone,consoleUrl)).toBe(false);
    });
    it('keeps business pages and controls shared, with server-only action bridges',()=>{
        const entry=readFileSync('microfrontend/entry.tsx','utf8');
        for(const view of ['DashboardView','WatchlistView','ProfileView','StockDetailsView','StockHeaderView']) expect(entry).toContain(`@/components/views/${view}`);
        expect(entry).not.toContain('https://stock.kreeper.cc');
        const auth=readFileSync('lib/better-auth/auth.ts','utf8');
        expect(auth).not.toContain('crossSubDomainCookies');
        expect(auth).toContain("'/api/openstock/auth'");
    });
    it('scopes root variables, reset selectors and keyframe-containing styles',()=>{
        const result=scopeMicrofrontendCss(':root{--card:black}body{margin:0}.card{color:white}@keyframes pulse{0%{opacity:0}100%{opacity:1}}','openstock');
        expect(result).toContain('@scope (.console-openstock-surface)');
        expect(result).toContain(':scope{--card:black}');
        expect(result).toContain('0%{opacity:0}');
    });
});
