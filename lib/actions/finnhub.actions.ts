'use server';

import { getDateRange, validateArticle, formatArticle } from '@/lib/utils';
import { POPULAR_STOCKS } from '@/lib/constants';
import { cache } from 'react';
import { QUOTE_TTL_SECONDS } from '@/lib/market-data';
import { hasFinnhubQuotes } from '@/lib/markets';
import { getSession } from '@/lib/better-auth/auth';
import { getAdapterQuote, searchAdapterStocks, type AdapterQuote } from '@/lib/market-adapter';
import { hasAdapterQuotes } from '@/lib/markets';
import { getBinancePublicQuote } from '@/lib/binance';
import { identifyInstrument, rankSearchCandidates } from '@/lib/instruments';
import {getDataSourceRuntime} from '@/lib/data-source-settings.server';
import { validateQuote, needsQuoteBackup, bestQuote } from '@/lib/quote-quality';

const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
// Key pool: each free key has its own 60 req/min, so N keys = N x the quota. Rotated per request.
const getFinnhubKeys=async()=>(await getDataSourceRuntime()).keys.finnhub.split(',').map(k=>k.trim()).filter(Boolean);
let nextKeyIndex = 0;
const FETCH_TIMEOUT_MS = 5000;
// Finnhub stalls bursts of parallel requests from one key (measured: 4 at once -> most hang),
// so calls are queued. ponytail: per-instance limiter; a shared queue (Redis) if instances multiply.
const MAX_IN_FLIGHT_PER_KEY = 2;
const MAX_CACHE_ENTRIES = 1000;
const FAILURE_TTL_MS = 60_000;
// Quotes are shared across everyone looking at a symbol: Finnhub cost scales with symbols, not users
const LIVE_QUOTE_TTL = QUOTE_TTL_SECONDS;
// Long-lived responses also go to the Next data cache, which Vercel shares across all instances
const SHARED_CACHE_MIN_TTL = 60;

type FinnhubQuote = {
    c?: number;  // current
    d?: number;  // change
    dp?: number; // change %
    h?: number;  // day high
    l?: number;  // day low
    o?: number;  // open
    pc?: number; // previous close
    t?: number;  // unix time of the last trade
};

type FinnhubCompanyProfile = {
    currency?: string;
    exchange?: string;
    logo?: string;
    marketCapitalization?: number;
    name?: string;
    ticker?: string;
    finnhubIndustry?: string;
    weburl?: string;
};

type SearchStockCandidate = FinnhubSearchResult & {
    __exchange?: string;
    exchange?: string;
};

const FINNHUB_EXCHANGE_SUFFIXES = new Set([
    'AS', 'AT', 'AX', 'BA', 'BK', 'BO', 'BR', 'CO', 'DE', 'F', 'HE', 'HK',
    'IL', 'IS', 'JK', 'JO', 'KL', 'KQ', 'KS', 'L', 'LS', 'MC', 'MI', 'MX',
    'NS', 'NZ', 'OL', 'PA', 'PR', 'SA', 'SI', 'SS', 'ST', 'SW', 'SZ', 'T',
    'TA', 'TO', 'TW', 'TWO', 'V', 'VI', 'WA',
]);

// Thrown instead of calling Finnhub while an endpoint is in its failure cool-down; not worth logging again.
class RecentFailure extends Error {}
const logFailure = (what: string, symbol: string, e: unknown) => {
    if (!(e instanceof RecentFailure)) console.error(`Market source unavailable: Finnhub ${what}`, symbol);
};

let activeRequests = 0;
const waitingForSlot: (() => void)[] = [];
const inFlight = new Map<string, Promise<unknown>>();
const responseCache = new Map<string, { value: unknown; freshUntil: number; fetchedAt: number; failed?: boolean; stale?: boolean }>();

async function withSlot<T>(run: () => Promise<T>): Promise<T> {
    if (activeRequests >= MAX_IN_FLIGHT_PER_KEY * Math.max(1, (await getFinnhubKeys()).length)) await new Promise<void>((resolve) => waitingForSlot.push(resolve));
    activeRequests++;
    try {
        return await run();
    } finally {
        activeRequests--;
        waitingForSlot.shift()?.();
    }
}

// The token travels in a header, so cache keys are the same whichever key served them.
// On 429 the next key in the pool gets a turn.
async function fetchWithKeyPool(url: string, ttl: number) {
    const keys = await getFinnhubKeys();
    if (keys.length === 0) throw new Error('No Finnhub API key configured (FINNHUB_API_KEYS)');
    let res: Response | null = null;
    for (let attempt = 0; attempt < keys.length; attempt++) {
        const key = keys[nextKeyIndex++ % keys.length];
        res = await fetch(url, {
            headers: { 'X-Finnhub-Token': key },
            // Without a timeout a stalled Finnhub socket holds the page for Node's 300s default
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            ...(ttl >= SHARED_CACHE_MIN_TTL ? { next: { revalidate: ttl } } : { cache: 'no-store' as const }),
        });
        if (res.status !== 429) break;
    }
    return res!;
}

// One network call per URL at a time, however many pages ask for it
function request<T>(url: string, ttl = 0): Promise<T> {
    let pending = inFlight.get(url) as Promise<T> | undefined;
    if (!pending) {
        pending = withSlot(async () => {
            const res = await fetchWithKeyPool(url, ttl);
            if (!res.ok) {
                throw new Error(`Finnhub HTTP ${res.status}`);
            }
            return (await res.json()) as T;
        }).finally(() => inFlight.delete(url));
        inFlight.set(url, pending);
    }
    return pending;
}

// Bounded fallback: expired entries refresh before being served as explicitly stale.
async function fetchJSON<T>(url: string, revalidateSeconds = 0): Promise<T> {
    const revision=(await getDataSourceRuntime()).revision;
    const cacheKey=`${revision}:${url}`;
    if (!revalidateSeconds) return request<T>(url);

    const store = (entry: { value: unknown; freshUntil: number; fetchedAt: number; failed?: boolean; stale?: boolean }) => {
        if (responseCache.size >= MAX_CACHE_ENTRIES) responseCache.delete(responseCache.keys().next().value!);
        responseCache.set(cacheKey, entry);
    };
    const refresh = () => request<T>(url, revalidateSeconds).then(
        (value) => {
            store({ value, freshUntil: Date.now() + revalidateSeconds * 1000, fetchedAt:Date.now() });
            return (url.includes('/quote?') ? {...value as object, fetchedAt:Math.floor(Date.now()/1000)} : value) as T;
        },
        (error) => {
            // A stalling endpoint fails fast for a minute instead of costing every visitor the full timeout.
            // A stale value keeps being served, but its next refresh also waits out the cool-down.
            const existing = responseCache.get(cacheKey);
            store(existing && !existing.failed
                ? { value: existing.value, freshUntil: Date.now() + FAILURE_TTL_MS, fetchedAt:existing.fetchedAt, stale:true }
                : { value: null, freshUntil: Date.now() + FAILURE_TTL_MS, fetchedAt:Date.now(), failed: true });
            throw error;
        },
    );

    const hit = responseCache.get(cacheKey);
    const quoteRequest = url.includes('/quote?');
    if (!hit || hit.failed && hit.freshUntil < Date.now()) return refresh();
    if (hit.failed) throw new RecentFailure('Finnhub endpoint cooling down');
    if (hit.freshUntil < Date.now()) {
        try { return await refresh(); } catch { /* fallback retains the original fetch time */ }
    }
    const current = responseCache.get(cacheKey)!;
    const maxAge = quoteRequest ? 600_000 : 2*86400_000;
    if (current.stale && Date.now()-current.fetchedAt > maxAge) throw new RecentFailure('Cached source result expired');
    return (quoteRequest ? {...current.value as object, fetchedAt:Math.floor(current.fetchedAt/1000), stale:current.stale === true} : current.value) as T;
}

function getExchangeLabel(symbol: string, exchange?: string) {
    if (exchange?.trim()) {
        return exchange.trim();
    }

    const parts = symbol.split('.');
    const suffix = parts.length > 1 ? parts[parts.length - 1].toUpperCase() : '';

    if (!suffix) {
        return 'US';
    }

    return FINNHUB_EXCHANGE_SUFFIXES.has(suffix) ? suffix : 'US';
}

export async function getQuote(symbol: string, revalidateSeconds = 0) {
    const item = identifyInstrument(symbol);
    if (!item) return null;
    if (item.market === 'crypto') return getBinancePublicQuote(item.canonical, revalidateSeconds);
    if (item.market !== 'US') return getAdapterQuote(symbol);
    const policy=await getDataSourceRuntime();
    if(policy.usQuotes==='adapter')return getAdapterQuote(symbol);
    const listing = item.exchange !== 'US' ? await getAdapterQuote(symbol) : undefined;
    if (listing === null) return null;
    if ((await getFinnhubKeys()).length === 0) return policy.usQuotes==='finnhub'?null:listing || getAdapterQuote(symbol);
    try {
        const url = `${FINNHUB_BASE_URL}/quote?symbol=${encodeURIComponent(item.code)}`;
        const quote = validateQuote(await fetchJSON<FinnhubQuote>(url, revalidateSeconds), symbol, 'finnhub');
        if (quote) return policy.usQuotes!=='finnhub'&&needsQuoteBackup(quote) ? bestQuote(quote, listing || await getAdapterQuote(symbol)) : quote;
    } catch (e) {
        logFailure('quote', symbol, e);
    }
    return policy.usQuotes==='finnhub'?null:getAdapterQuote(symbol);
}

// Shared, short-lived quotes for anything shown live on screen (pages and /api/quotes)
export async function getLiveQuotes(symbols: string[]) {
    const quotes = await Promise.all(symbols.map(async (s) => {
        if (hasFinnhubQuotes(s) || hasAdapterQuotes(s) || s.toUpperCase().startsWith('BINANCE:')) return getQuote(s, LIVE_QUOTE_TTL);
        return null;
    }));
    return Object.fromEntries(symbols.map((s, i) => [s, quotes[i]?.c ? quotes[i] : null]));
}

export async function getCompanyProfile(symbol: string) {
    const item = identifyInstrument(symbol);
    if (!item) return null;
    if (item.market === 'crypto') return {currency:item.currency, exchange:'BINANCE', name:item.code, ticker:item.code};
    if (hasAdapterQuotes(symbol)) {
        const quote = await getAdapterQuote(symbol);
        return quote ? {
            currency: quote.currency,
            exchange: quote.exchange,
            name: quote.name,
            ticker: symbol,
            marketCapitalization: quote.marketCap ? quote.marketCap / 1_000_000 : undefined,
        } : null;
    }
    // Profiles exist for stocks Finnhub free covers; crypto pairs and non-US listings have none
    if (item.market !== 'US') return null;
    if ((await getFinnhubKeys()).length > 0) {
        try {
            const url = `${FINNHUB_BASE_URL}/stock/profile2?symbol=${encodeURIComponent(item.code)}`;
            // Cache profile for 24 hours
            const profile = await fetchJSON<FinnhubCompanyProfile>(url, 86400);
            if (profile?.name && profile.ticker?.toUpperCase() === item.code && profile.currency === 'USD') return profile;
        } catch (e) {
            logFailure('profile', symbol, e);
        }
    }
    const quote = await getAdapterQuote(symbol);
    return quote ? {currency:quote.currency,exchange:quote.exchange,name:quote.name,ticker:symbol,
        marketCapitalization:quote.marketCap?quote.marketCap/1_000_000:undefined} : null;
}

export async function getWatchlistData(symbols: string[]) {
    if (!symbols || symbols.length === 0) return [];

    // Fetch quotes and profiles in parallel
    const promises = symbols.map(async (sym) => {
        const covered = identifyInstrument(sym) !== null;
        const [quote, profile] = covered
            ? await Promise.all([getLiveQuotes([sym]).then((result) => result[sym] as AdapterQuote | null), getCompanyProfile(sym)])
            : [null, null];

        return {
            symbol: sym,
            price: quote?.c || 0,
            change: quote?.d ?? null,
            changePercent: quote?.dp ?? null,
            currency: quote?.currency || profile?.currency || (sym.startsWith('BINANCE:') ? 'USDT' : sym.startsWith('HKEX:') ? 'HKD' : /^(SSE|SZSE):/.test(sym) ? 'CNY' : 'USD'),
            name: profile?.name || sym,
            logo: profile?.logo,
            // Row contract uses millions, matching Finnhub profiles and the stock header.
            marketCap: profile?.marketCapitalization ?? (quote?.marketCap ? quote.marketCap / 1_000_000 : undefined),
            peRatio: 0 // Finnhub 'quote' and 'profile2' don't easily give real-time PE. Might need 'metric' endpoint, but skipping for now to save rate limits.
        };
    });

    return await Promise.all(promises);
}


export async function getNews(symbols?: string[]): Promise<MarketNewsArticle[]> {
    try {
        const range = getDateRange(5);
        if ((await getFinnhubKeys()).length === 0) {
            throw new Error('FINNHUB API key is not configured');
        }
        const cleanSymbols = (symbols || [])
            .map((s) => s?.trim().toUpperCase())
            .filter((s): s is string => Boolean(s));

        const maxArticles = 6;

        // If we have symbols, try to fetch company news per symbol and round-robin select
        if (cleanSymbols.length > 0) {
            const perSymbolArticles: Record<string, RawNewsArticle[]> = {};

            await Promise.all(
                cleanSymbols.map(async (sym) => {
                    try {
                        const url = `${FINNHUB_BASE_URL}/company-news?symbol=${encodeURIComponent(sym)}&from=${range.from}&to=${range.to}`;
                        const articles = await fetchJSON<RawNewsArticle[]>(url, 300);
                        perSymbolArticles[sym] = (articles || []).filter(validateArticle);
                    } catch (e) {
                        console.error('Error fetching company news for', sym, e);
                        perSymbolArticles[sym] = [];
                    }
                })
            );

            const collected: MarketNewsArticle[] = [];
            // Round-robin up to 6 picks
            for (let round = 0; round < maxArticles; round++) {
                for (let i = 0; i < cleanSymbols.length; i++) {
                    const sym = cleanSymbols[i];
                    const list = perSymbolArticles[sym] || [];
                    if (list.length === 0) continue;
                    const article = list.shift();
                    if (!article || !validateArticle(article)) continue;
                    collected.push(formatArticle(article, true, sym, round));
                    if (collected.length >= maxArticles) break;
                }
                if (collected.length >= maxArticles) break;
            }

            if (collected.length > 0) {
                // Sort by datetime desc
                collected.sort((a, b) => (b.datetime || 0) - (a.datetime || 0));
                return collected.slice(0, maxArticles);
            }
            // If none collected, fall through to general news
        }

        // General market news fallback or when no symbols provided
        const generalUrl = `${FINNHUB_BASE_URL}/news?category=general`;
        const general = await fetchJSON<RawNewsArticle[]>(generalUrl, 300);

        const seen = new Set<string>();
        const unique: RawNewsArticle[] = [];
        for (const art of general || []) {
            if (!validateArticle(art)) continue;
            const key = `${art.id}-${art.url}-${art.headline}`;
            if (seen.has(key)) continue;
            seen.add(key);
            unique.push(art);
            if (unique.length >= 20) break; // cap early before final slicing
        }

        const formatted = unique.slice(0, maxArticles).map((a, idx) => formatArticle(a, false, undefined, idx));
        return formatted;
    } catch (err) {
        console.error('getNews error:', err);
        throw new Error('Failed to fetch news');
    }
}

export const searchStocks = cache(async (query?: string): Promise<StockWithWatchlistStatus[]> => {
    try {
        const trimmed = typeof query === 'string' ? query.trim() : '';

        let results: SearchStockCandidate[] = [];

        if (!trimmed) {
            // Shown in the palette on every page, so no API calls: Finnhub's free tier is 60 req/min
            results = POPULAR_STOCKS.map(({ symbol, name, exchange }) => ({
                symbol,
                description: name,
                displaySymbol: symbol,
                type: 'Common Stock',
                __exchange: exchange,
            }));
        } else {
            // A public server action: only signed-in users may spend provider quota on searches.
            if (!(await getSession())?.user) return [];
            const [finnhub, adapter] = await Promise.allSettled([
                (await getFinnhubKeys()).length > 0
                    ? fetchJSON<FinnhubSearchResponse>(`${FINNHUB_BASE_URL}/search?q=${encodeURIComponent(identifyInstrument(trimmed)?.code || trimmed)}`, 1800)
                    : Promise.resolve({ result: [] }),
                searchAdapterStocks(trimmed),
            ]);
            if (adapter.status === 'rejected' && ((await getFinnhubKeys()).length === 0 || finnhub.status === 'rejected')) throw new Error('Search sources unavailable');
            results = [
                ...(adapter.status === 'fulfilled' ? adapter.value : []),
                ...(finnhub.status === 'fulfilled' && Array.isArray(finnhub.value.result) ? finnhub.value.result : []),
            ].filter((candidate) => candidate && typeof candidate.symbol === 'string' && typeof candidate.description === 'string' && typeof candidate.type === 'string' && identifyInstrument(candidate.symbol)?.market !== 'crypto');
            results = rankSearchCandidates(trimmed, results.map(r => ({...r, type:r.type === 'ETP' ? 'ETF' : r.type})));
        }

        const mapped: StockWithWatchlistStatus[] = results
            .map((r) => {
                const upper = (r.symbol || '').toUpperCase();
                const name = r.description || upper;
                const exchangeFromProfile = r.__exchange || r.exchange;
                const exchange = getExchangeLabel(upper, exchangeFromProfile);
                const type = r.type || 'Stock';
                const item: StockWithWatchlistStatus = {
                    symbol: upper,
                    name,
                    exchange,
                    type,
                    isInWatchlist: false,
                };
                return item;
            })
            .slice(0, 15);

        return mapped;
    } catch {
        console.error('Stock search sources unavailable');
        throw new Error('Search is temporarily unavailable.');
    }
});
