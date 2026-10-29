'use client';
import {useState} from 'react';
import {useLocale} from '@/components/LocaleProvider';
import {useMarketPreferences} from '@/components/MarketPreferencesProvider';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import {DISPLAY_CURRENCIES,isDisplayCurrency} from '@/lib/currency';
import LoadingIndicator from '@/components/LoadingIndicator';
import Money from '@/components/Money';
export default function CurrencySettings(){
    const {locale,t}=useLocale();const {displayCurrency,saveCurrency,exchangeRates,fxStatus,ready}=useMarketPreferences();const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
    const names=new Intl.DisplayNames([locale==='zh-CN'?'zh-CN':'en'],{type:'currency'});
    const change=async(next:string)=>{if(!isDisplayCurrency(next))return;setBusy(true);setMessage('');try{await saveCurrency(next);setMessage(t('Display currency saved.'));}catch{setMessage(t('Unable to save preferences.'));}finally{setBusy(false);}};
    return <div className="form-body currency-settings flex flex-col gap-3">
        {/* 选择下拉菜单 / 数字展示：选择参考显示币种，保留账户持久化、失败和原币说明。 */}
        <label id="display-currency-label" className="form-label">{t('Display currency')}</label>
        <Select value={displayCurrency} onValueChange={next=>void change(next)} disabled={busy||!ready}><SelectTrigger data-testid="display-currency" aria-labelledby="display-currency-label" className="w-full sm:max-w-sm"><SelectValue/></SelectTrigger><SelectContent><SelectItem data-testid="display-currency-native" value="native">{t('Original currency (default)')}</SelectItem>{DISPLAY_CURRENCIES.map(code=><SelectItem data-testid={`display-currency-${code}`} key={code} value={code}>{code} · {names.of(code)}</SelectItem>)}</SelectContent></Select>
        <p className="text-xs text-faint">{t('Applies to asset values, stock prices, price changes and market caps. Quantities and percentages stay unchanged.')}</p>
        <p className="num text-sm">{t('Preview')}: <Money value={100} currency="USD"/></p>
        <p className="text-xs text-faint">{t('Conversions use daily reference rates. Original currencies remain available on hover; third-party charts and alert inputs keep their quote currency.')}{exchangeRates&&displayCurrency!=='native'&&` · ${t('FX date')}: ${exchangeRates.date} (Frankfurter / ECB)`}</p>
        {fxStatus==='error'&&<p role="status" className="notice is-warning">{t(exchangeRates?'Exchange rate refresh failed. Showing the dated reference rates.':'Exchange rates unavailable. Amounts remain in their original currencies.')}</p>}
        {(busy||fxStatus==='loading')&&<LoadingIndicator small/>}<p role="status" className="text-xs text-faint">{message}</p>
    </div>;
}
