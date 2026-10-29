'use client';
import {useMarketPreferences} from '@/components/MarketPreferencesProvider';
import {useLocale} from '@/components/LocaleProvider';
import {displayAmount} from '@/lib/currency';

type Options={compact?:boolean;signed?:boolean};
export function useMoney(){
    const {displayCurrency,exchangeRates,fxStatus}=useMarketPreferences();const {locale,t}=useLocale();
    const language=locale==='zh-CN'?'zh-CN':'en-US';
    const resolve=(value:number|null|undefined,currency='USD')=>displayAmount(value,currency,displayCurrency,exchangeRates?.rates??{USD:1});
    const native=(value:number,currency:string,options:Options={})=>{
        const digits=Math.abs(value)>0&&Math.abs(value)<.01?8:2;
        const number=new Intl.NumberFormat(language,{...(/^[A-Z]{3}$/.test(currency)?{style:'currency' as const,currency}:{style:'decimal' as const}),...(options.compact?{notation:'compact' as const}:{}),minimumFractionDigits:options.compact?0:2,maximumFractionDigits:options.compact?2:digits,...(options.signed?{signDisplay:'exceptZero' as const}:{})}).format(value);
        return /^[A-Z]{3}$/.test(currency)?number:`${number} ${currency||t('Currency unavailable')}`;
    };
    const format=(value:number|null|undefined,currency='USD',options:Options={})=>{
        const amount=resolve(value,currency);if(amount.value==null)return '—';
        return `${amount.converted?'≈ ':''}${native(amount.value,amount.currency,options)}${amount.unavailable?` · ${t('FX unavailable')}`:''}`;
    };
    return {format,resolve,native,displayCurrency,fxDate:exchangeRates?.date??null,fxStatus};
}
// 数字展示：币种换算仅影响显示；原始金额与币种在说明中保留。
export default function Money({value,currency='USD',compact=false,signed=false,usdValue}:{value:number|null|undefined;currency?:string;compact?:boolean;signed?:boolean;usdValue?:number}){
    const money=useMoney();const {t}=useLocale();const nativeAmount=money.resolve(value,currency);
    const useUsd=nativeAmount.unavailable&&usdValue!=null&&Number.isFinite(usdValue);
    const amount=useUsd?money.resolve(usdValue,'USD'):nativeAmount;
    const title=value!=null&&Number.isFinite(value)?`${t('Original currency')}: ${money.native(value,currency)}${amount.converted&&money.fxDate?` · ${t('FX date')}: ${money.fxDate}`:''}`:undefined;
    return <span data-currency={amount.currency} title={title}>{money.format(useUsd?usdValue:value,useUsd?'USD':currency,{compact,signed})}</span>;
}
