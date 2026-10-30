import logos from '@/lib/asset-logos.json';
import { normalizeChinaSymbol } from '@/lib/china-symbols';

export type AssetKind = 'stock' | 'crypto';
export const binanceEquitySymbol=(value:string)=>/^EQ_([A-Z][A-Z0-9.-]{0,14})$/.exec(value.trim().toUpperCase())?.[1]??null;
const names:Record<string,string>={AAPL:'Apple',MSFT:'Microsoft',GOOGL:'Alphabet',GOOG:'Alphabet',NVDA:'NVIDIA',SPCX:'SpaceX',TSLA:'Tesla',AMZN:'Amazon',META:'Meta',BTC:'Bitcoin',ETH:'Ethereum',USDT:'Tether',USDC:'USD Coin',BNB:'BNB',SOL:'Solana',XRP:'XRP',DOGE:'Dogecoin',ADA:'Cardano','SSE:600519':'贵州茅台','SZSE:000001':'平安银行','SZSE:300750':'宁德时代','SSE:601318':'中国平安','HKEX:00700':'腾讯控股','HKEX:09988':'阿里巴巴','HKEX:03690':'美团','HKEX:01810':'小米集团'};
export function assetIdentity(raw:string,name?:string,kind:AssetKind='stock'){
    let symbol=raw.trim().toUpperCase();
    const equity=binanceEquitySymbol(symbol);
    if(equity){symbol=equity;kind='stock';}
    else if(symbol.startsWith('BINANCE:')){symbol=symbol.slice(8).replace(/^(.+?)(?:USDT|USDC|BUSD|BTC|ETH)$/,'$1');kind='crypto';}
    else {
        symbol=symbol.replace(/^(NASDAQ|NYSE|AMEX):/,'');
        symbol=normalizeChinaSymbol(symbol)??symbol;
        const hk=/^(?:HKEX:)?(\d{1,5})(?:\.HK)?$/.exec(symbol);if(hk)symbol=`HKEX:${hk[1].padStart(5,'0')}`;
    }
    const company=name&&name!==raw&&!/^EQ_/.test(name)?name:names[symbol]??symbol;
    const key=kind==='crypto'?`crypto:${symbol}`:symbol;
    const logo=(logos as Record<string,{src:string}>)[key]?.src;
    return {symbol,name:company,kind,logo};
}
