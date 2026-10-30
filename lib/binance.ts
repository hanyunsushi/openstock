import { decryptBinanceCredentials, signBinanceQuery, type EncryptedBinanceCredentials } from '@/lib/binance-credentials';
import {BINANCE_ACCOUNT_ENDPOINTS,BinanceAccountError,loadBinanceAccounts,type BinanceAccountKind} from '@/lib/binance-accounts';
import { identifyInstrument } from '@/lib/instruments';
import type {BinancePortfolioData} from '@/lib/binance-portfolio-types';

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
    const item = identifyInstrument(symbol);
    return item?.market === 'crypto' ? item.code : null;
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
            symbol?:string; lastPrice?: string; priceChange?: string; priceChangePercent?: string;
            highPrice?: string; lowPrice?: string; openPrice?: string; prevClosePrice?: string; closeTime?: number;
        };
        const number = (value?: string) => {
            const parsed = value == null || value === '' ? NaN : Number(value);
            return Number.isFinite(parsed) ? parsed : undefined;
        };
        const now = Date.now();
        const current = number(row.lastPrice);
        if (row.symbol !== pair || !current || current <= 0 || !Number.isFinite(row.closeTime) || row.closeTime! > now+300_000 || now-row.closeTime! > 14*86400_000) return null;
        return {
            c: current, d: number(row.priceChange), dp: number(row.priceChangePercent),
            h: number(row.highPrice), l: number(row.lowPrice), o: number(row.openPrice),
            pc: number(row.prevClosePrice), t: row.closeTime ? Math.floor(row.closeTime / 1000) : undefined,
            currency: identifyInstrument(symbol)!.currency,
            exchange: 'BINANCE', provider: 'binance', delayed: false, fetchedAt: Math.floor(Date.now() / 1000), stale: false,
        };
    } catch {
        return null;
    }
}

function signedUrl(path: string, apiKey: string, apiSecret: string, host=BINANCE_API) {
    const [endpoint, initialQuery] = path.split('?', 2);
    const params = new URLSearchParams(initialQuery);
    params.set('timestamp', String(Date.now()));
    params.set('recvWindow', '5000');
    const query = params.toString();
    const signature = signBinanceQuery(query, apiSecret);
    return `${host}${endpoint}?${query}&signature=${signature}`;
}

async function readAccount(account:BinanceAccountKind,params:Record<string,string>|undefined,credentials:{apiKey:string;apiSecret:string},signal:AbortSignal){
    if(signal.aborted)throw new BinanceAccountError('network');
    const endpoint=BINANCE_ACCOUNT_ENDPOINTS[account];
    const url=signedUrl(endpoint.path+(params?'?'+new URLSearchParams(params):''),credentials.apiKey,credentials.apiSecret,endpoint.host);
    let response:Response;
    try{response=await fetch(url,{method:endpoint.method,headers:{'X-MBX-APIKEY':credentials.apiKey},cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(REQUEST_TIMEOUT_MS)])});}
    catch{throw new BinanceAccountError('network');}
    if(!response.ok){
        const error=await response.json().catch(()=>null) as {code?:number}|null;
        if(response.status===401||response.status===403||[-2014,-2015,-1002].includes(error?.code??0))throw new BinanceAccountError('access');
        if(response.status===429||response.status===418)throw new BinanceAccountError('rate-limit');
        throw new BinanceAccountError('unavailable');
    }
    try{return await response.json() as unknown;}catch{throw new BinanceAccountError('invalid-response');}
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

export async function getBinancePortfolio(encrypted: EncryptedBinanceCredentials, ownerId: string):Promise<BinancePortfolioData> {
    const credentials = decryptBinanceCredentials(encrypted, ownerId);
    const restrictions = await signedGet<BinanceApiRestrictions>('/sapi/v1/account/apiRestrictions', credentials);
    assertBinanceReadOnly(restrictions);
    const deadline=AbortSignal.timeout(25000);
    const warnings:string[]=[];
    const [snapshot, priceData] = await Promise.all([
        loadBinanceAccounts((account,params)=>readAccount(account,params,credentials,deadline)),
        publicPrices().catch(()=>{warnings.push('Binance prices are unavailable. Unpriced assets are excluded from the total.');return {prices:new Map<string,number>()};}),
    ]);
    let usesFundingValuation=false;
    const valued=snapshot.balances.map(balance=>{
        const priced=valueBinanceBalances([{asset:balance.asset,free:'1',locked:'0'}],priceData.prices).assets[0];
        let priceUsdt=priced?.priceUsdt??null;
        const btcPrice=priceData.prices.get('BTCUSDT');
        if(priceUsdt==null&&balance.account==='funding'&&balance.total>0&&(balance.btcValuation??0)>0&&btcPrice){
            priceUsdt=balance.btcValuation!*btcPrice/balance.total;
            usesFundingValuation=true;
        }
        return {...balance,priceUsdt,valueUsdt:priceUsdt==null?null:balance.total*priceUsdt};
    }).sort((a,b)=>(b.valueUsdt??0)-(a.valueUsdt??0));
    const portfolio={assets:valued,totalEstimatedUsdt:valued.reduce((sum,a)=>sum+(a.valueUsdt??0),0)};
    if(usesFundingValuation)warnings.push('Funding assets without Spot pairs use Binance BTC valuation converted to USDT. These are estimates; unavailable price changes stay gray.');
    // Public 24h change only; never derive P/L without cost basis. An unavailable
    // ticker keeps a priced balance with unknown change, rather than a fake 0%.
    const pairs = [...new Set(portfolio.assets.flatMap(a => PRICE_BRIDGES.flatMap(bridge => {
        const pair = `${a.asset}${bridge}`;
        return priceData.prices.has(pair) ? [pair, ...(bridge === 'USDT' ? [] : [`${bridge}USDT`])] : [];
    })))];
    const changes = new Map<string, { percent: number; time: number }>();
    for (let i=0;i<pairs.length;i+=100) {
        try {
            const response=await fetch(`${BINANCE_API}/api/v3/ticker/24hr?symbols=${encodeURIComponent(JSON.stringify(pairs.slice(i,i+100)))}`,{next:{revalidate:15},signal:AbortSignal.timeout(REQUEST_TIMEOUT_MS)});
            if(!response.ok)continue;
            const rows=await response.json() as {symbol:string;priceChangePercent:string;closeTime:number}[];
            for(const row of rows)if(row.priceChangePercent!=null&&Number.isFinite(Number(row.priceChangePercent))&&Number(row.priceChangePercent)>-100&&Number.isFinite(row.closeTime))changes.set(row.symbol,{percent:Number(row.priceChangePercent),time:Math.floor(row.closeTime/1000)});
        }catch { /* Balances remain usable when the public 24h feed fails. */ }
    }
    const assets=portfolio.assets.map(a=>{
        if(a.account==='usd-m-futures'||a.account==='coin-m-futures')return {...a,changePercent:null,quoteTime:null};
        if(a.asset==='USDT')return {...a,changePercent:0,quoteTime:null};
        for(const bridge of PRICE_BRIDGES){
            const change=changes.get(`${a.asset}${bridge}`);
            const conversion=bridge==='USDT'?{percent:0,time:change?.time??0}:changes.get(`${bridge}USDT`);
            if(change&&conversion)return {...a,changePercent:((1+change.percent/100)*(1+conversion.percent/100)-1)*100,quoteTime:Math.min(change.time,conversion.time)};
        }
        return {...a,changePercent:null,quoteTime:null};
    });
    const partial=snapshot.accounts.some(a=>a.status!=='ok');
    if(partial)warnings.push('Some Binance accounts could not be read. The total includes retrieved accounts only.');
    return { ...portfolio,assets,accounts:snapshot.accounts,futuresPositions:snapshot.futuresPositions,partial,warnings,asOf:new Date().toISOString(),source:'Binance' };
}
