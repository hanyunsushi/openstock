import { decryptBinanceCredentials, signBinanceQuery, type EncryptedBinanceCredentials } from '@/lib/binance-credentials';

const BINANCE_API = 'https://api.binance.com';
const REQUEST_TIMEOUT_MS = 8000;
const PRICE_CACHE_MS = 10_000;
const STABLE_ASSETS = new Set(['USDT', 'USDC', 'FDUSD', 'TUSD', 'BUSD', 'USDP', 'DAI']);
const PRICE_BRIDGES = ['USDT', 'BTC', 'ETH', 'BNB'] as const;

type BinanceBalance = { asset: string; free: string; locked: string };
type BinanceTicker = { symbol: string; price: string };
type BinanceApiRestrictions = Record<string, unknown> & { enableReading?: unknown };

let priceCache: { fetchedAt: number; prices: Map<string, number> } | null = null;

function parsePair(symbol: string) {
    const value = symbol.trim().toUpperCase();
    const match = /^BINANCE:([A-Z0-9]{2,20})$/.exec(value);
    if (!match) return null;
    return match[1];
}

async function publicPrices() {
    if (priceCache && Date.now() - priceCache.fetchedAt < PRICE_CACHE_MS) return priceCache;
    let response: Response;
    try {
        response = await fetch(`${BINANCE_API}/api/v3/ticker/price`, {
            cache: 'no-store',
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
    } catch {
        throw new Error('Binance public market data is temporarily unavailable.');
    }
    if (!response.ok) throw new Error(`Binance public market data returned ${response.status}.`);
    const data = await response.json() as BinanceTicker[];
    const prices = new Map<string, number>();
    for (const row of data) {
        const price = Number(row.price);
        if (Number.isFinite(price) && price > 0) prices.set(row.symbol, price);
    }
    priceCache = { fetchedAt: Date.now(), prices };
    return priceCache;
}

export async function getBinancePublicQuote(symbol: string, ttlSeconds = 15) {
    const pair = parsePair(symbol);
    if (!pair) return null;
    try {
        const response = await fetch(`${BINANCE_API}/api/v3/ticker/24hr?symbol=${encodeURIComponent(pair)}`, {
            ...(ttlSeconds > 0 ? { next: { revalidate: ttlSeconds } } : { cache: 'no-store' as const }),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (!response.ok) return null;
        const row = await response.json() as {
            lastPrice?: string; priceChange?: string; priceChangePercent?: string;
            highPrice?: string; lowPrice?: string; openPrice?: string; prevClosePrice?: string; closeTime?: number;
        };
        const number = (value?: string) => {
            const parsed = Number(value);
            return Number.isFinite(parsed) ? parsed : undefined;
        };
        return {
            c: number(row.lastPrice), d: number(row.priceChange), dp: number(row.priceChangePercent),
            h: number(row.highPrice), l: number(row.lowPrice), o: number(row.openPrice),
            pc: number(row.prevClosePrice), t: row.closeTime ? Math.floor(row.closeTime / 1000) : undefined,
            currency: pair.endsWith('USDT') ? 'USDT' : pair.endsWith('BTC') ? 'BTC' : pair.endsWith('ETH') ? 'ETH' : 'BNB',
            exchange: 'BINANCE', provider: 'binance', delayed: false, fetchedAt: Math.floor(Date.now() / 1000), stale: false,
        };
    } catch {
        return null;
    }
}

function signedUrl(path: string, apiKey: string, apiSecret: string) {
    const [endpoint, initialQuery] = path.split('?', 2);
    const params = new URLSearchParams(initialQuery);
    params.set('timestamp', String(Date.now()));
    params.set('recvWindow', '5000');
    const query = params.toString();
    const signature = signBinanceQuery(query, apiSecret);
    return `${BINANCE_API}${endpoint}?${query}&signature=${signature}`;
}

async function signedGet<T>(path: string, credentials: { apiKey: string; apiSecret: string }): Promise<T> {
    let response: Response;
    try {
        response = await fetch(signedUrl(path, credentials.apiKey, credentials.apiSecret), {
            headers: { 'X-MBX-APIKEY': credentials.apiKey },
            cache: 'no-store',
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
    } catch {
        throw new Error('Could not reach Binance. Check the server network and try again.');
    }
    if (!response.ok) {
        if (response.status === 401 || response.status === 403) throw new Error('Binance rejected this key. Check API permissions and IP restrictions.');
        if (response.status === 429 || response.status === 418) throw new Error('Binance rate limit reached. Wait before retrying.');
        if (response.status >= 500) throw new Error('Binance is temporarily unavailable.');
        throw new Error('Binance could not verify this read-only API key.');
    }
    return response.json() as Promise<T>;
}

export function assertBinanceReadOnly(restrictions: BinanceApiRestrictions) {
    if (restrictions.enableReading !== true) throw new Error('Enable reading permission for this Binance API key.');
    for (const [name, value] of Object.entries(restrictions)) {
        if (name === 'enableReading' || name === 'ipRestrict' || name === 'createTime') continue;
        if (/^(?:enable|permit)/i.test(name) && value === false) continue;
        throw new Error('This API key has write or unrecognized permissions. Create a read-only key with all trading, transfer, and withdrawal permissions disabled.');
    }
}

export function valueBinanceBalances(balances: BinanceBalance[], prices: Map<string, number>) {
    const assets = balances.flatMap((balance) => {
        const free = Number(balance.free);
        const locked = Number(balance.locked);
        const total = free + locked;
        if (!Number.isFinite(total) || total <= 0) return [];
        const asset = balance.asset.toUpperCase();
        let priceUsdt: number | null = STABLE_ASSETS.has(asset) ? 1 : null;
        for (const quote of PRICE_BRIDGES) {
            if (priceUsdt != null) break;
            const direct = prices.get(`${asset}${quote}`);
            if (direct != null) {
                priceUsdt = quote === 'USDT' ? direct : direct * (quote === 'BTC' ? prices.get('BTCUSDT') ?? 0 : quote === 'ETH' ? prices.get('ETHUSDT') ?? 0 : prices.get('BNBUSDT') ?? 0);
                if (priceUsdt <= 0) priceUsdt = null;
            }
        }
        return [{ asset, free, locked, total, priceUsdt, valueUsdt: priceUsdt == null ? null : total * priceUsdt }];
    }).sort((a, b) => (b.valueUsdt ?? 0) - (a.valueUsdt ?? 0));

    const totalEstimatedUsdt = assets.reduce((sum, asset) => sum + (asset.valueUsdt ?? 0), 0);
    return { assets, totalEstimatedUsdt };
}

export async function verifyBinanceReadOnlyCredentials(encrypted: EncryptedBinanceCredentials, ownerId: string) {
    const credentials = decryptBinanceCredentials(encrypted, ownerId);
    const restrictions = await signedGet<BinanceApiRestrictions>('/sapi/v1/account/apiRestrictions', credentials);
    assertBinanceReadOnly(restrictions);
    await signedGet('/api/v3/account?omitZeroBalances=true', credentials);
    return true;
}

export async function getBinancePortfolio(encrypted: EncryptedBinanceCredentials, ownerId: string) {
    const credentials = decryptBinanceCredentials(encrypted, ownerId);
    const restrictions = await signedGet<BinanceApiRestrictions>('/sapi/v1/account/apiRestrictions', credentials);
    assertBinanceReadOnly(restrictions);
    const [account, priceData] = await Promise.all([
        signedGet<{ balances?: BinanceBalance[] }>('/api/v3/account?omitZeroBalances=true', credentials),
        publicPrices(),
    ]);
    const portfolio = valueBinanceBalances(account.balances ?? [], priceData.prices);
    return { ...portfolio, asOf: new Date().toISOString(), source: 'Binance Spot' };
}
