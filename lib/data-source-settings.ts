export const SECRET_SOURCES=['finnhub','adanos','gemini','minimax','siray'] as const;
export type SecretSource=typeof SECRET_SOURCES[number];
export type DataSourcePolicy={usQuotes:'auto'|'adapter'|'finnhub';sentiment:boolean;aiProvider:'gemini'|'minimax'|'siray'};
export type DataSourceSettings=DataSourcePolicy&{revision:number;secrets:Record<SecretSource,{configured:boolean;source:'database'|'environment'|'none';count:number}>;encryptionConfigured:boolean;adapterStatus:string;quoteMode:string};
export const SOURCE_CATALOG=[
    {id:'finnhub',name:'Finnhub',purpose:'US quotes, profiles and news',url:'https://finnhub.io/api/v1',secret:true},
    {id:'adapter',name:'Market adapter',purpose:'A-share, Hong Kong and US fallback quotes; security search',url:'Tencent / Eastmoney / Nasdaq Trader',secret:false},
    {id:'binance',name:'Binance',purpose:'Public crypto prices; personal balances use your own credentials',url:'https://api.binance.com',secret:false},
    {id:'fx',name:'Frankfurter / ECB',purpose:'Daily reference exchange rates',url:'https://api.frankfurter.dev',secret:false},
    {id:'tradingview',name:'TradingView',purpose:'Embedded charts and verified brand graphics',url:'https://www.tradingview.com',secret:false},
    {id:'adanos',name:'Adanos',purpose:'Social sentiment',url:'https://api.adanos.org',secret:true},
    {id:'gemini',name:'Google Gemini',purpose:'AI summaries',url:'https://generativelanguage.googleapis.com',secret:true},
    {id:'minimax',name:'MiniMax',purpose:'AI summaries',url:'https://api.minimax.io',secret:true},
    {id:'siray',name:'Siray',purpose:'AI summaries',url:'https://api.siray.ai',secret:true},
] as const;
export function parseDataSourcePolicy(input:unknown):DataSourcePolicy{
    if(!input||typeof input!=='object')throw Error('Invalid data source settings.');
    const p=input as Record<string,unknown>;
    if(!['auto','adapter','finnhub'].includes(String(p.usQuotes))||typeof p.sentiment!=='boolean'||!['gemini','minimax','siray'].includes(String(p.aiProvider)))throw Error('Invalid data source settings.');
    return {usQuotes:p.usQuotes as DataSourcePolicy['usQuotes'],sentiment:p.sentiment,aiProvider:p.aiProvider as DataSourcePolicy['aiProvider']};
}
export function parseSourceSecret(source:SecretSource,value:unknown){
    if(typeof value!=='string'||value.length>4096)throw Error('Invalid API key format.');
    const keys=value.trim().split(source==='finnhub'?/[\s,]+/:/\n/).filter(Boolean);
    if(!keys.length||keys.length>(source==='finnhub'?20:1)||keys.some(k=>k.length<8||k.length>256||/\s/.test(k)))throw Error('Invalid API key format.');
    return keys.join(',');
}
