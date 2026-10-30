import { validateQuote } from '@/lib/quote-quality';
export type AdapterQuote = {
    c?: number;
    d?: number;
    dp?: number;
    h?: number;
    l?: number;
    o?: number;
    pc?: number;
    t?: number;
    currency?: string;
    name?: string;
    exchange?: string;
    marketCap?: number;
    delayed?: boolean;
    provider?: string;
    fetchedAt?: number;
    stale?: boolean;
};

type AdapterSearchResult = {
    symbol: string;
    description: string;
    displaySymbol?: string;
    type: string;
    exchange?: string;
};

const ADAPTER_URL = (process.env.MARKET_DATA_ADAPTER_URL || 'http://market-adapter:8000').replace(/\/$/, '');
const FETCH_TIMEOUT_MS = Number(process.env.MARKET_DATA_ADAPTER_TIMEOUT_MS || 18_000);

async function adapterFetch<T>(path: string): Promise<T | null> {
    try {
        const response = await fetch(`${ADAPTER_URL}${path}`, {
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            cache: 'no-store',
        });
        if (!response.ok) return null;
        return await response.json() as T;
    } catch (error) {
        console.error('Market adapter request failed:', path, error);
        return null;
    }
}

export const getAdapterQuote = async (symbol: string) =>
    validateQuote(await adapterFetch<AdapterQuote>(`/quote?symbol=${encodeURIComponent(symbol)}`), symbol, 'adapter');

export const searchAdapterStocks = async (query: string) => {
    const data = await adapterFetch<{ result?: AdapterSearchResult[] }>(`/search?q=${encodeURIComponent(query)}`);
    if (!data || !Array.isArray(data.result)) throw new Error('Search directories unavailable');
    return data.result;
};
