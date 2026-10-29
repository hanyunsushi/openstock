'use client';
import {createContext,useContext,useEffect,useState,useCallback,useMemo,useRef,type ReactNode,type CSSProperties} from 'react';
import {useApiPrefix,useApplicationRuntime} from '@/components/ApplicationRuntime';
import {MARKET_COLOR_COOKIE,marketPalette,parseMarketColors,type MarketColorScheme} from '@/lib/market-colors';
import {DISPLAY_CURRENCY_COOKIE,parseDisplayCurrency,parseExchangeRates,type DisplayCurrency,type ExchangeRates} from '@/lib/currency';
type Preferences={scheme:MarketColorScheme;save:(scheme:MarketColorScheme)=>Promise<void>;displayCurrency:DisplayCurrency;saveCurrency:(currency:DisplayCurrency)=>Promise<void>;exchangeRates:ExchangeRates|null;fxStatus:'idle'|'loading'|'ready'|'error';ready:boolean};
const unavailable=async()=>{throw new Error('Unable to save preferences.');};
const Context=createContext<Preferences>({scheme:'red-up',save:unavailable,displayCurrency:'native',saveCurrency:unavailable,exchangeRates:null,fxStatus:'idle',ready:false});
export function MarketPreferencesProvider({children,initialScheme='red-up',initialCurrency='native'}:{children:ReactNode;initialScheme?:MarketColorScheme;initialCurrency?:DisplayCurrency}){
    const [scheme,setScheme]=useState(initialScheme);const api=useApiPrefix();const runtime=useApplicationRuntime();
    const [displayCurrency,setDisplayCurrency]=useState(initialCurrency);const [exchangeRates,setExchangeRates]=useState<ExchangeRates|null>(null);const [fxStatus,setFxStatus]=useState<Preferences['fxStatus']>('idle');const [ready,setReady]=useState(false);
    const revision=useRef({colors:0,currency:0});
    useEffect(()=>{
        const controller=new AbortController();const current={...revision.current};
        void fetch(`${api}/preferences`,{cache:'no-store',signal:controller.signal}).then(async response=>{if(response.ok){const body=await response.json();if(!controller.signal.aborted){if(revision.current.colors===current.colors)setScheme(parseMarketColors(body.marketColors));if(revision.current.currency===current.currency)setDisplayCurrency(parseDisplayCurrency(body.displayCurrency));}}}).catch(()=>{}).finally(()=>{if(!controller.signal.aborted)setReady(true);});
        return()=>controller.abort();
    },[api]);
    useEffect(()=>{
        if(displayCurrency==='native'){setFxStatus('idle');return;}
        const controller=new AbortController();let busy=false;
        const refresh=async()=>{
            if(busy)return;busy=true;setFxStatus('loading');
            try{const response=await fetch(`${api}/exchange-rates`,{cache:'no-store',signal:controller.signal});if(!response.ok)throw new Error();const next=parseExchangeRates(await response.json());if(!controller.signal.aborted){setExchangeRates(next);setFxStatus('ready');}}
            catch{if(!controller.signal.aborted)setFxStatus('error');}finally{busy=false;}
        };
        void refresh();const visible=()=>{if(document.visibilityState==='visible')void refresh();};const timer=setInterval(visible,3600000);document.addEventListener('visibilitychange',visible);
        return()=>{controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
    },[api,displayCurrency]);
    const writePreference=useCallback(async(patch:Record<string,string>)=>{
        const response=await fetch(`${api}/preferences`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(patch)});
        if(!response.ok)throw new Error('Unable to save preferences.');
    },[api]);
    const save=useCallback(async(next:MarketColorScheme)=>{
        revision.current.colors++;
        await writePreference({marketColors:next});
        setScheme(next);document.cookie=`${MARKET_COLOR_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${location.protocol==='https:'?'; secure':''}`;
    },[writePreference]);
    const saveCurrency=useCallback(async(next:DisplayCurrency)=>{
        revision.current.currency++;
        await writePreference({displayCurrency:next});
        setDisplayCurrency(next);document.cookie=`${DISPLAY_CURRENCY_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${location.protocol==='https:'?'; secure':''}`;
    },[writePreference]);
    const palette=useMemo(()=>marketPalette(scheme),[scheme]);
    useEffect(()=>{
        // Standalone portals inherit from html. Embedded portals own their variables;
        // never write the Console host's html or semantic success/error colors.
        const target=runtime?.portal??document.documentElement;
        const previous=target.getAttribute('data-market-colors');const oldStyles=Object.fromEntries(['up','down','up-soft','down-soft'].map(name=>[name,target.style.getPropertyValue(`--${name}`)]));target.setAttribute('data-market-colors',scheme);
        for(const [name,color] of Object.entries(palette))target.style.setProperty(`--${name}`,color);
        target.style.setProperty('--up-soft',`color-mix(in srgb, ${palette.up} 15%, white)`);
        target.style.setProperty('--down-soft',`color-mix(in srgb, ${palette.down} 15%, white)`);
        return()=>{if(previous==null)target.removeAttribute('data-market-colors');else target.setAttribute('data-market-colors',previous);for(const name of ['up','down','up-soft','down-soft'])if(oldStyles[name])target.style.setProperty(`--${name}`,oldStyles[name]);else target.style.removeProperty(`--${name}`);};
    },[runtime?.portal,scheme,palette]);
    const style={'--up':palette.up,'--down':palette.down,'--up-soft':`color-mix(in srgb, ${palette.up} 15%, white)`,'--down-soft':`color-mix(in srgb, ${palette.down} 15%, white)`} as CSSProperties;
    return <Context.Provider value={{scheme,save,displayCurrency,saveCurrency,exchangeRates,fxStatus,ready}}><div className="market-preferences" style={style}>{children}</div></Context.Provider>;
}
export const useMarketPreferences=()=>useContext(Context);
