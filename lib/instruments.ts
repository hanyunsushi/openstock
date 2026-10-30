import contract from '@/market-adapter/instrument-contract.json';

export type Instrument = {
    market: 'CN' | 'HK' | 'US' | 'crypto'; code: string; canonical: string;
    providerSymbol: string; exchange: string; currency?: string;
};

// Identity is independent from listing eligibility. Provider metadata must verify asset type.
export function identifyInstrument(input: string): Instrument | null {
    const value = input.normalize('NFKC').trim().toUpperCase();
    const crypto = /^BINANCE:([A-Z0-9]{5,24})$/.exec(value);
    if (crypto) {
        const currency = ['FDUSD','USDT','USDC','TUSD','USDP','BUSD','USTC','BTC','ETH','BNB','EUR','TRY','BRL','AUD','GBP','JPY','DAI'].find(asset => crypto[1].endsWith(asset) && crypto[1].length > asset.length);
        return currency ? {market:'crypto',code:crypto[1],canonical:value,providerSymbol:crypto[1],exchange:'BINANCE',currency} : null;
    }
    const cn = /^(?:(\d{6})\.(SS|SH|SZ|CN)|(SSE|SZSE):(\d{6})|(\d{6}))$/.exec(value);
    if (cn) {
        const code = cn[1] || cn[4] || cn[5];
        const entry = Object.entries(contract.china).find(([, rule]) => new RegExp(rule.pattern).test(code));
        if (!entry) return null;
        const [exchange, rule] = entry;
        const supplied = cn[3] || (cn[2] === 'SZ' ? 'SZSE' : ['SS','SH'].includes(cn[2]) ? 'SSE' : exchange);
        return supplied === exchange ? {market:'CN',code,exchange,canonical:`${exchange}:${code}`,providerSymbol:`${code}.${rule.suffix}`,currency:'CNY'} : null;
    }
    const hk = /^(?:(\d{1,5})\.HK|HKEX:(\d{1,5})|(\d{1,5}))$/.exec(value);
    if (hk) {
        const code = (hk[1] || hk[2] || hk[3]).padStart(5,'0');
        if (Number(code) === 0 || !(Number(code) < 10000 || Number(code) >= 80000 && Number(code) < 90000)) return null;
        return {market:'HK',code,canonical:`HKEX:${code}`,providerSymbol:`${code}.HK`,exchange:'HKEX'};
    }
    const us = /^(?:(NASDAQ|NYSE|AMEX|NYSEARCA|ARCA|BATS|IEX):)?(.+)$/.exec(value);
    if (!us || !new RegExp(contract.usSymbolPattern).test(us[2])) return null;
    us[2] = us[2].replace(/-([A-Z])$/, '.$1');
    const suffix = us[2].split('.')[1];
    if (suffix && contract.foreignSuffixes.includes(suffix)) return null;
    return {market:'US',code:us[2],canonical:us[2],providerSymbol:us[2],exchange:us[1] || 'US',currency:'USD'};
}

export type SearchCandidate = {symbol:string;description:string;type:string;exchange?:string;source?:string;provenance?:string[];[key:string]:unknown};

export function rankSearchCandidates(query: string, candidates: SearchCandidate[], limit = 15) {
    const identity = identifyInstrument(query);
    const explicit = /[:.]|^\d{5,6}$/.test(query.normalize('NFKC').trim());
    const needle = query.normalize('NFKC').toUpperCase().replace(/\s+/g,'');
    const unique = new Map<string, SearchCandidate>();
    for (const candidate of candidates) {
        const item = identifyInstrument(candidate.symbol);
        if (!item || item.market === 'crypto' || !candidate.description?.trim()) continue;
        if (explicit && (!identity || item.canonical !== identity.canonical)) continue;
        if (!['Common Stock','ETF','Listed Security'].includes(candidate.type)) continue;
        const family = (e:string) => ['AMEX','NYSEARCA','ARCA'].includes(e) ? 'ARCA' : e;
        if (explicit && identity?.market === 'US' && identity.exchange !== 'US' && family(identity.exchange) !== family(candidate.exchange || 'US')) continue;
        if (item.market !== 'US' && candidate.exchange && candidate.exchange !== item.exchange) continue;
        const old = unique.get(item.canonical);
        const next = {...candidate,symbol:item.providerSymbol,exchange:candidate.exchange || item.exchange};
        if (!old || old.type === 'Listed Security' && next.type !== 'Listed Security') unique.set(item.canonical,next);
    }
    const score = (row: SearchCandidate) => {
        const item = identifyInstrument(row.symbol)!;
        if (identity?.canonical === item.canonical) return 1000;
        const name = row.description.normalize('NFKC').toUpperCase().replace(/\s+/g,'');
        return name === needle ? 900 : item.code.startsWith(needle) ? 800 : name.startsWith(needle) ? 700 : name.includes(needle) ? 600 : 100;
    };
    return [...unique.values()].sort((a,b)=>score(b)-score(a)||a.symbol.localeCompare(b.symbol)).slice(0,limit);
}
