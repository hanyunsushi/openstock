import contract from '@/market-adapter/instrument-contract.json';
import { identifyInstrument } from '@/lib/instruments';
import type { AdapterQuote } from '@/lib/market-adapter';

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

// Validate a complete source snapshot; never fill one provider's gaps with another session.
export function validateQuote(raw: unknown, symbol: string, provider: string): AdapterQuote | null {
    const item = identifyInstrument(symbol);
    if (!item || !raw || typeof raw !== 'object') return null;
    const q = { ...raw } as AdapterQuote & {code?:string};
    const now = Math.floor(Date.now()/1000);
    if (!finite(q.c) || q.c <= 0 || !finite(q.t) || q.t <= 0 || q.t > now + 300 || now-q.t > 14*86400) return null;
    if (provider === 'adapter') {
        if (q.code !== item.code || !q.provider || !q.currency || !q.exchange) return null;
        if (item.market === 'HK' ? !['HKD','CNY','USD'].includes(q.currency) || q.exchange !== 'HKEX' : q.currency !== item.currency) return null;
        if (item.market === 'CN' && q.exchange !== item.exchange) return null;
        const family = (e:string) => ['AMEX','NYSEARCA','ARCA'].includes(e) ? 'ARCA' : e;
        if (item.market === 'US' && (!['NASDAQ','NYSE','AMEX','NYSEARCA','BATS','IEX'].includes(q.exchange) || item.exchange !== 'US' && family(item.exchange) !== family(q.exchange))) return null;
    }
    for (const k of ['d','dp','o','h','l','pc','marketCap'] as const) {
        if (q[k] != null && !finite(q[k])) return null;
        if (['o','h','l','pc','marketCap'].includes(k) && q[k] != null && q[k]! <= 0) delete q[k];
    }
    if (q.pc) {
        const d = q.c-q.pc, dp = d/q.pc*100;
        if (q.d != null && Math.abs(q.d-d) > Math.max(.011,q.c*.0001) || q.dp != null && Math.abs(q.dp-dp) > .06) return null;
        q.d ??= d; q.dp ??= dp;
    }
    if (q.h && q.l && q.h < q.l || q.h && q.c > q.h*1.001 || q.l && q.c < q.l*.999) return null;
    return {...q, currency:q.currency || item.currency, provider:q.provider || provider,
        fetchedAt:q.fetchedAt || now, stale:q.stale === true, delayed:provider === 'finnhub' ? now-q.t > 20*60 : q.delayed};
}

export function needsQuoteBackup(q: AdapterQuote) {
    const session = contract.sessions.US;
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:session.timeZone,weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
    const minute=Number(parts.hour)*60+Number(parts.minute);
    const opened=!['Sat','Sun'].includes(parts.weekday) && session.hours.some(([start,end])=>minute>=start && minute<end);
    const age=Date.now()/1000-(q.t || 0);
    return q.stale || q.pc == null || q.d == null || q.dp == null || age>3*86400 || opened && age>20*60;
}

export function bestQuote(a: AdapterQuote, b: AdapterQuote | null) {
    if (!b) return a;
    const rank = (q:AdapterQuote) => [Math.floor((q.t || 0)/60), ['pc','d','dp','h','l','o'].filter(k=>q[k as keyof AdapterQuote]!=null).length];
    const ar=rank(a), br=rank(b);
    return br[0]>ar[0] || br[0]===ar[0] && br[1]>ar[1] ? b : a;
}
