'use client';
import {useEffect,useState} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Command,CommandInput,CommandList,CommandItem} from '@/components/ui/command';
import {searchStocks} from '@/lib/actions/finnhub.actions';
import {normalizeHoldingSymbol,type ManualHolding} from '@/lib/holdings';
import {useApiPrefix} from '@/components/ApplicationRuntime';
import {useLocale} from '@/components/LocaleProvider';
import CompanyLogo from '@/components/CompanyLogo';
import LoadingIndicator from '@/components/LoadingIndicator';

type Choice={symbol:string;name:string};
export default function HoldingEditor({holding,onClose,onSaved}:{holding:ManualHolding|null;onClose:()=>void;onSaved:()=>void}){
    const {t}=useLocale();const api=useApiPrefix();const [query,setQuery]=useState('');const [choice,setChoice]=useState<Choice|null>(holding?{symbol:holding.symbol,name:holding.company}:null);
    const [results,setResults]=useState<Choice[]>([]);const [shares,setShares]=useState(holding?.shares.toString()??'');const [searching,setSearching]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
    useEffect(()=>{
        if(choice)return;let current=true;setSearching(true);
        const timer=setTimeout(()=>void searchStocks(query.trim()).then(stocks=>{if(current)setResults(stocks.flatMap(stock=>{try{return[{symbol:normalizeHoldingSymbol(stock.symbol),name:stock.name}];}catch{return[];}}));}).catch(()=>{if(current){setResults([]);setError(t('Search is unavailable. Please try again.'));}}).finally(()=>{if(current)setSearching(false);}),300);
        return()=>{current=false;clearTimeout(timer);};
    },[query,choice,t]);
    const save=async(event:React.FormEvent)=>{
        event.preventDefault();const quantity=Number(shares);if(!choice||!Number.isFinite(quantity)||quantity<=0){setError(t('Enter a positive number of shares.'));return;}
        setBusy(true);setError('');try{
            const response=await fetch(`${api}/portfolio`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({symbol:choice.symbol,company:choice.name,shares:quantity})});
            if(!response.ok){const body=await response.json();throw new Error(body.error||'Unable to save holding.');}onSaved();onClose();
        }catch(e){setError(t(e instanceof Error?e.message:'Unable to save holding.'));}finally{setBusy(false);}
    };
    return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}><DialogContent className="holding-editor" onEscapeKeyDown={e=>{if(busy)e.preventDefault();}} onPointerDownOutside={e=>{if(busy)e.preventDefault();}}>
        <div><DialogTitle>{t(holding?'Edit holding':'Add stock holding')}</DialogTitle><DialogDescription className="mt-2">{t('Choose a stock and enter the number of shares you own. Prices and values update automatically.')}</DialogDescription></div>
        <form onSubmit={event=>void save(event)} className="flex flex-col gap-4">
            <div className="holding-picker"><span className="form-label">{t('Stock')}</span>{choice?<div className="holding-chosen"><CompanyLogo symbol={choice.symbol} name={choice.name}/><span><strong>{choice.name}</strong><span className="mono block text-xs text-faint">{choice.symbol}</span></span>{!holding&&<button data-testid="holding-change-stock" type="button" className="btn btn-ghost ml-auto" onClick={()=>setChoice(null)}>{t('Choose a different stock')}</button>}</div>:<Command shouldFilter={false} className="holding-picker-command"><CommandInput data-testid="holding-stock-search" aria-label={t('Search stocks')} value={query} onValueChange={value=>{setQuery(value);setError('');}} placeholder={t('Search by company or symbol')}/><CommandList label={t('Results')}>
                {searching?<div role="status" className="holding-picker-status"><LoadingIndicator small/>{t('Searching')}</div>:results.length?results.map(stock=><CommandItem key={stock.symbol} data-testid={`holding-pick-${stock.symbol}`} value={stock.symbol} onSelect={()=>setChoice(stock)} className="holding-picker-item"><CompanyLogo symbol={stock.symbol} name={stock.name}/><span>{stock.name}<span className="mono block text-xs text-faint">{stock.symbol}</span></span></CommandItem>):<p role="status" className="holding-picker-status">{t('No stocks available')}</p>}
            </CommandList></Command>}</div>
            <label className="flex flex-col gap-2 form-label">{t('Shares')}<input data-testid="holding-shares" type="number" min="0.000000000001" max="1000000000000" step="any" required value={shares} onChange={e=>setShares(e.target.value)} className="form-input num" inputMode="decimal" placeholder="100" disabled={busy}/></label>
            {error&&<p role="alert" className="notice is-error">{error}</p>}
            <div className="flex justify-end gap-2"><button data-testid="holding-cancel" type="button" className="btn btn-ghost" disabled={busy} onClick={onClose}>{t('Cancel')}</button><button data-testid="holding-save" type="submit" className="btn btn-primary" disabled={busy||!choice||!shares} aria-busy={busy}>{busy&&<LoadingIndicator small/>}{t(busy?'Saving':'Save holding')}</button></div>
        </form>
    </DialogContent></Dialog>;
}
