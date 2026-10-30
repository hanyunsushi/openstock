'use client';
import {useState,type CSSProperties} from 'react';
import {useLocale} from '@/components/LocaleProvider';
import {useMarketPreferences} from '@/components/MarketPreferencesProvider';
import LoadingIndicator from '@/components/LoadingIndicator';
import type {MarketColorScheme} from '@/lib/market-colors';
export default function MarketColorSettings(){
    const {t}=useLocale();const {scheme,save}=useMarketPreferences();const [busy,setBusy]=useState(false);const [error,setError]=useState('');
    const change=async(next:MarketColorScheme)=>{setBusy(true);setError('');try{await save(next);}catch{setError(t('Unable to save preferences.'));}finally{setBusy(false);}};
    return <div className="form-body"><fieldset className="market-color-options" disabled={busy}><legend className="form-label">{t('Market colors')}</legend>
        {(['red-up','green-up'] as const).map(value=><label key={value} className="market-color-option"><input data-testid={`market-colors-${value}`} type="radio" name="market-colors" value={value} checked={scheme===value} onChange={()=>void change(value)}/><span>{t(value==='red-up'?'Red up, green down':'Green up, red down')}</span><span aria-hidden="true" className="market-color-sample"><i style={{'--sample-color':value==='red-up'?'#FF383C':'#34C759'} as CSSProperties}>↑</i><i style={{'--sample-color':value==='red-up'?'#34C759':'#FF383C'} as CSSProperties}>↓</i></span></label>)}
    </fieldset><p className="text-xs text-faint">{t('Applies to OpenStock price changes and your holdings heatmap. Third-party charts use supported color options.')}</p>{busy&&<LoadingIndicator small/>}{error&&<p role="alert" className="notice is-error">{error}</p>}</div>;
}
