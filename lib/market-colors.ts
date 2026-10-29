export type MarketColorScheme = 'red-up' | 'green-up';
export const MARKET_COLOR_COOKIE='openstock-market-colors';
export const marketPalette=(scheme:MarketColorScheme)=>scheme==='green-up'?{up:'#34C759',down:'#FF383C'}:{up:'#FF383C',down:'#34C759'};
export const parseMarketColors=(value:unknown):MarketColorScheme=>value==='green-up'?'green-up':'red-up';
