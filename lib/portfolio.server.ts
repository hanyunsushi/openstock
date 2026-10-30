import { Holding } from '@/database/models/holding.model';
import { BinanceConnection } from '@/database/models/binance-connection.model';
import { connectToDatabase } from '@/database/mongoose';
import { getLiveQuotes } from '@/lib/actions/finnhub.actions';
import { getBinancePortfolio } from '@/lib/binance';
import { valueManualHoldings, type ManualHolding, type PortfolioSnapshot, type HoldingPosition } from '@/lib/holdings';
import type {LiveQuote} from '@/hooks/useLiveQuotes';
import {getExchangeRates} from '@/lib/exchange-rates.server';
import {binanceEquitySymbol} from '@/lib/asset-identity';

export async function getPortfolioSnapshot(userId: string): Promise<PortfolioSnapshot> {
    await connectToDatabase();
    const [stored, connection] = await Promise.all([
        Holding.find({userId}).select('symbol company shares -_id').sort({symbol:1}).lean(),
        BinanceConnection.findOne({userId}).select('+ciphertext +iv +authTag version').lean(),
    ]);
    const holdings: ManualHolding[] = stored.map(({symbol,company,shares})=>({symbol,company,shares}));
    const warnings: string[]=[];
    const [rawQuotes, binance] = await Promise.all([
        getLiveQuotes(holdings.map(h=>h.symbol)),
        connection ? getBinancePortfolio(connection,userId).catch(()=>{warnings.push('Binance balances are unavailable. The total excludes them.');return null;}) : null,
    ]);
    const quotes=rawQuotes as Record<string,LiveQuote|null>;
    let rates: Record<string,number>={USD:1};
    let fxDate: string | null=null;
    if(holdings.some(h=>quotes[h.symbol]?.currency && quotes[h.symbol]?.currency!=='USD')) {
        try {
            const data=await getExchangeRates();rates=data.rates;fxDate=data.date;
        }catch {warnings.push('Exchange rates are unavailable. Unconverted holdings are excluded from the total and heatmap.');}
    }
    const manual=valueManualHoldings(holdings,quotes,rates);
    const crypto: HoldingPosition[]=(binance?.assets??[]).map(a=>({
        id:`binance:${a.id}`,source:'binance',symbol:a.asset,company:a.asset,quantity:a.total,
        available:a.account==='spot'||a.account==='funding'?a.free:undefined,locked:a.account?.endsWith('futures')?undefined:a.locked,account:a.account,borrowed:a.borrowed,interest:a.interest,pair:a.pair,
        currency:'USDT',price:a.priceUsdt,value:a.valueUsdt,valueUsd:a.valueUsdt,
        changePercent:a.changePercent,quoteTime:a.quoteTime,stale:false,delayed:false,
    }));
    // EQ_ balances have no Binance Spot ticker. Supplement only their underlying
    // stock's daily price change; Binance remains the source of quantity and value.
    const equitySymbol=(p:HoldingPosition)=>p.changePercent==null&&!p.account?.endsWith('futures')?binanceEquitySymbol(p.symbol):null;
    const equitySymbols=[...new Set(crypto.flatMap(p=>{const symbol=equitySymbol(p);return symbol?[symbol]:[];}))];
    const equityQuotes=equitySymbols.length?await getLiveQuotes(equitySymbols) as Record<string,LiveQuote|null>:{};
    const positions=[...manual,...crypto.map(p=>{
        const symbol=equitySymbol(p);const q=symbol?equityQuotes[symbol]:null;
        if(!q||q.c==null||!Number.isFinite(q.c)||q.c<=0||q.dp==null||!Number.isFinite(q.dp))return p;
        return {...p,changePercent:q.dp,quoteTime:q.t??null,stale:q.stale===true,delayed:q.delayed===true,changeSource:'underlying-stock' as const};
    })];
    warnings.push(...binance?.warnings??[]);
    return {holdings,positions,totalUsd:positions.reduce((sum,p)=>sum+(p.valueUsd??0),0),binanceConnected:!!connection,warnings,binanceAccounts:binance?.accounts??[],futuresPositions:binance?.futuresPositions??[],asOf:new Date().toISOString(),fxDate};
}
