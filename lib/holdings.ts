import type { LiveQuote } from '@/hooks/useLiveQuotes';
import type {BinanceAccountKind,BinanceAccountStatus,BinanceFuturesPosition} from '@/lib/binance-accounts';

export type ManualHolding = { symbol: string; company: string; shares: number };
export type HoldingPosition = {
    id: string; source: 'manual' | 'binance'; symbol: string; company: string; quantity: number;
    currency: string; price: number | null; value: number | null; valueUsd: number | null;
    changePercent: number | null; quoteTime: number | null; stale: boolean; delayed: boolean;
    available?: number; locked?: number; account?:BinanceAccountKind; borrowed?:number;interest?:number;pair?:string;
};
export type PortfolioSnapshot = {
    holdings: ManualHolding[]; positions: HoldingPosition[]; totalUsd: number;
    binanceConnected: boolean; warnings: string[]; asOf: string; fxDate: string | null;
    binanceAccounts?:BinanceAccountStatus[];futuresPositions?:BinanceFuturesPosition[];
};
export function normalizeHoldingSymbol(input: string) {
    let symbol = input.trim().toUpperCase().replace(/^(NASDAQ|NYSE|AMEX):/, '');
    const hk = /^(?:HKEX:)?(\d{1,5})(?:\.HK)?$/.exec(symbol);
    if (hk) return `HKEX:${hk[1].padStart(5, '0')}`;
    const cn = /^([036]\d{5})\.(SS|SZ|SH|CN)$/.exec(symbol);
    if (cn) symbol = `${cn[2] === 'SZ' || (cn[2] === 'CN' && cn[1][0] !== '6') ? 'SZSE' : 'SSE'}:${cn[1]}`;
    if (/^(?:SSE:6\d{5}|SZSE:[03]\d{5}|[A-Z][A-Z0-9.-]{0,14})$/.test(symbol)) return symbol;
    throw new Error('Choose a supported US, China A-share or Hong Kong stock.');
}
export function parseHolding(input: unknown): ManualHolding {
    if (!input || typeof input !== 'object') throw new Error('Invalid holding.');
    const body = input as Record<string, unknown>;
    if (typeof body.symbol !== 'string' || typeof body.company !== 'string') throw new Error('Choose a stock first.');
    const symbol = normalizeHoldingSymbol(body.symbol);
    const company = body.company.trim();
    if (!company || company.length > 160) throw new Error('Choose a stock first.');
    if (typeof body.shares !== 'number' || !Number.isFinite(body.shares) || body.shares <= 0 || body.shares > 1e12) throw new Error('Enter a positive number of shares.');
    return { symbol, company, shares: body.shares };
}
export function valueManualHoldings(holdings: ManualHolding[], quotes: Record<string, LiveQuote | null>, rates: Record<string, number>): HoldingPosition[] {
    return holdings.map(holding => {
        const q = quotes[holding.symbol];
        const price = q?.c != null && Number.isFinite(q.c) && q.c > 0 ? q.c : null;
        // US provider quotes use USD. Non-US quotes must carry their real currency.
        const currency = q?.currency || (/^[A-Z][A-Z0-9.-]*$/.test(holding.symbol) ? 'USD' : '');
        const amount = price == null ? null : price * holding.shares;
        const value = amount!=null&&Number.isFinite(amount)?amount:null;
        const rate = currency === 'USD' ? 1 : rates[currency];
        const converted = value != null && Number.isFinite(rate) && rate > 0 ? value / rate : null;
        return {
            id: `manual:${holding.symbol}`, source: 'manual', symbol: holding.symbol, company: holding.company, quantity: holding.shares,
            currency, price, value, valueUsd: converted != null && Number.isFinite(converted) ? converted : null,
            changePercent: price != null && q?.dp != null && Number.isFinite(q.dp) ? q.dp : null,
            quoteTime: q?.t ?? null, stale: q?.stale === true, delayed: q?.delayed === true,
        };
    });
}

// 金额面积：按真实权重递归二分；不为小持仓设最小面积，避免扭曲占比。
export type TreemapTile = { id: string; x: number; y: number; width: number; height: number };
export function layoutHoldings(items: { id: string; valueUsd: number | null }[], width: number, height: number): TreemapTile[] {
    const sorted = items.filter((i): i is { id: string; valueUsd: number } => i.valueUsd != null && Number.isFinite(i.valueUsd) && i.valueUsd > 0).sort((a,b) => b.valueUsd-a.valueUsd);
    const output: TreemapTile[] = [];
    function split(rows: typeof sorted, x: number, y: number, w: number, h: number) {
        if (!rows.length) return;
        if (rows.length === 1) { output.push({id:rows[0].id,x,y,width:w,height:h}); return; }
        const total = rows.reduce((sum,row)=>sum+row.valueUsd,0);
        let count=1, partial=rows[0].valueUsd;
        while (count<rows.length-1 && Math.abs(partial+rows[count].valueUsd-total/2)<Math.abs(partial-total/2)) partial+=rows[count++].valueUsd;
        const ratio=partial/total;
        if (w>=h) {split(rows.slice(0,count),x,y,w*ratio,h);split(rows.slice(count),x+w*ratio,y,w*(1-ratio),h);}
        else {split(rows.slice(0,count),x,y,w,h*ratio);split(rows.slice(count),x,y+h*ratio,w,h*(1-ratio));}
    }
    if(width>0&&height>0)split(sorted,0,0,width,height);
    return output;
}
