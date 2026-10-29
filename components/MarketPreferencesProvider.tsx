'use client';
import {createContext,useContext,useEffect,useState,useCallback,useMemo,useRef,type ReactNode,type CSSProperties} from 'react';
import {useApiPrefix,useApplicationRuntime} from '@/components/ApplicationRuntime';
import {MARKET_COLOR_COOKIE,marketPalette,parseMarketColors,type MarketColorScheme} from '@/lib/market-colors';
type Preferences={scheme:MarketColorScheme;save:(scheme:MarketColorScheme)=>Promise<void>};
const Context=createContext<Preferences>({scheme:'red-up',save:async()=>{throw new Error('Unable to save preferences.');}});
export function MarketPreferencesProvider({children,initialScheme='red-up'}:{children:ReactNode;initialScheme?:MarketColorScheme}){
    const [scheme,setScheme]=useState(initialScheme);const api=useApiPrefix();const runtime=useApplicationRuntime();
    const revision=useRef(0);
    useEffect(()=>{
        const controller=new AbortController();const current=revision.current;
        void fetch(`${api}/preferences`,{cache:'no-store',signal:controller.signal}).then(async response=>{if(response.ok){const body=await response.json();if(!controller.signal.aborted&&revision.current===current)setScheme(parseMarketColors(body.marketColors));}}).catch(()=>{});
        return()=>controller.abort();
    },[api]);
    const save=useCallback(async(next:MarketColorScheme)=>{
        revision.current++;
        const response=await fetch(`${api}/preferences`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({marketColors:next})});
        if(!response.ok)throw new Error('Unable to save preferences.');
        setScheme(next);document.cookie=`${MARKET_COLOR_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${location.protocol==='https:'?'; secure':''}`;
    },[api]);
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
    return <Context.Provider value={{scheme,save}}><div className="market-preferences" style={style}>{children}</div></Context.Provider>;
}
export const useMarketPreferences=()=>useContext(Context);
