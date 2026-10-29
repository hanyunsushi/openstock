export const DISPLAY_CURRENCY_COOKIE = 'openstock-display-currency';
export const DISPLAY_CURRENCIES = ['USD','CNY','HKD','EUR','GBP','JPY','CHF','CAD','AUD','SGD','NZD','KRW','INR','SEK','NOK','DKK','PLN','CZK','HUF','RON','TRY','BRL','MXN','ZAR','ILS','IDR','MYR','PHP','THB','ISK'] as const;
export type DisplayCurrency = 'native' | typeof DISPLAY_CURRENCIES[number];
export type ExchangeRates = {base:'USD';date:string;rates:Record<string,number>};
export function isDisplayCurrency(value:unknown):value is DisplayCurrency {
    return value==='native'||DISPLAY_CURRENCIES.includes(value as typeof DISPLAY_CURRENCIES[number]);
}
export const parseDisplayCurrency=(value:unknown):DisplayCurrency=>isDisplayCurrency(value)?value:'native';
export function parseExchangeRates(value:unknown):ExchangeRates {
    if(!value||typeof value!=='object')throw new Error('Exchange rates unavailable.');
    const data=value as Record<string,unknown>;
    if(data.base!=='USD'||typeof data.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||!data.rates||typeof data.rates!=='object'||Array.isArray(data.rates))throw new Error('Exchange rates unavailable.');
    const rates:Record<string,number>={USD:1};
    for(const [code,rate]of Object.entries(data.rates))if(code!=='USD'&&/^[A-Z]{3}$/.test(code)&&typeof rate==='number'&&Number.isFinite(rate)&&rate>0)rates[code]=rate;
    return {base:'USD',date:data.date,rates};
}
// Match portfolio valuation: USDT is an approximate USD unit. Never peg unknown crypto assets.
export function convertCurrency(value:number,from:string,to:string,rates:Record<string,number>):number|null {
    if(!Number.isFinite(value)||!from||!to)return null;
    const source=from==='USDT'?'USD':from;const target=to==='USDT'?'USD':to;
    if(source===target)return value;
    const sourceRate=source==='USD'?1:rates[source],targetRate=target==='USD'?1:rates[target];
    if(!Number.isFinite(sourceRate)||sourceRate<=0||!Number.isFinite(targetRate)||targetRate<=0)return null;
    const result=value/sourceRate*targetRate;return Number.isFinite(result)?result:null;
}
export function displayAmount(value:number|null|undefined,source:string,target:DisplayCurrency,rates:Record<string,number>){
    if(value==null||!Number.isFinite(value))return {value:null,currency:source,converted:false,unavailable:false};
    if(target==='native'||source===target)return {value,currency:source,converted:false,unavailable:false};
    const converted=convertCurrency(value,source,target,rates);
    return converted==null?{value,currency:source,converted:false,unavailable:true}:{value:converted,currency:target,converted:true,unavailable:false};
}
