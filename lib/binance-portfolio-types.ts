import type {BinanceAccountBalance,BinanceAccountStatus,BinanceFuturesPosition} from '@/lib/binance-accounts';
export type BinanceAsset=BinanceAccountBalance&{priceUsdt:number|null;valueUsdt:number|null;changePercent:number|null;quoteTime:number|null};
export type BinancePortfolioData={
    assets:BinanceAsset[];accounts:BinanceAccountStatus[];futuresPositions:BinanceFuturesPosition[];
    totalEstimatedUsdt:number;partial:boolean;warnings:string[];asOf:string;source:string;
};
