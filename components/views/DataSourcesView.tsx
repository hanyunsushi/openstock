'use client';
import {useCallback,useEffect,useState} from 'react';
import {useApiPrefix} from '@/components/ApplicationRuntime';
import {useLocale} from '@/components/LocaleProvider';
import {SOURCE_CATALOG,type DataSourceSettings,type SecretSource} from '@/lib/data-source-settings';
import Panel from '@/components/Panel';
import Notice from '@/components/Notice';
import RefreshButton from '@/components/RefreshButton';
import LoadingIndicator from '@/components/LoadingIndicator';
export default function DataSourcesView(){
    const {t}=useLocale(),api=useApiPrefix();const [data,setData]=useState<DataSourceSettings|null>(null),[keys,setKeys]=useState<Partial<Record<SecretSource,string|null>>>({}),[error,setError]=useState(''),[saved,setSaved]=useState(false),[busy,setBusy]=useState(false);
    const load=useCallback(async(signal?:AbortSignal)=>{setError('');try{const r=await fetch(`${api}/admin/data-sources`,{cache:'no-store',signal});if(!r.ok)throw Error(r.status===403?'Administrator access required.':'Unable to load data source settings.');const value=await r.json();if(!signal?.aborted){setData(value);setKeys({});}}catch(e){if(!signal?.aborted)setError(e instanceof Error?e.message:'Unable to load data source settings.');}},[api]);
    useEffect(()=>{const controller=new AbortController();void load(controller.signal);return()=>controller.abort();},[load]);
    const save=async()=>{if(!data)return;setBusy(true);setError('');setSaved(false);try{const r=await fetch(`${api}/admin/data-sources`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:data.revision,usQuotes:data.usQuotes,sentiment:data.sentiment,aiProvider:data.aiProvider,secrets:keys})});if(!r.ok){const body=await r.json();throw Error(body.error||'Unable to save data source settings.');}setKeys({});await load();setSaved(true);}catch(e){setError(e instanceof Error?e.message:'Unable to save data source settings.');}finally{setBusy(false);}};
    return <><header className="page-head"><div><h1 className="page-title">{t('Data sources')}</h1><p className="page-sub">{t('Administrator settings · shared market data and provider credentials')}</p></div><RefreshButton testId="sources-refresh" loading={busy} label="Reload settings" onRefresh={()=>void load()}/></header>
        {error&&<Notice kind="error">{t(error)}</Notice>}{saved&&<Notice>{t('Settings saved. New requests use the configuration within 10 seconds.')}</Notice>}
        {!data&&!error&&<div className="empty-state" role="status"><LoadingIndicator/></div>}
        {data&&<form onSubmit={e=>{e.preventDefault();void save();}}>
            <Panel title={t('Source selection')} sub={t('Automatic mode retains validated fallback selection. Choosing a single US source disables automatic quote fallback.')}>
                <div className="source-policy"><label>{t('US quote source')}<select data-testid="sources-us-quotes" className="input" value={data.usQuotes} disabled={busy} onChange={e=>setData({...data,usQuotes:e.target.value as DataSourceSettings['usQuotes']})}><option value="auto">{t('Automatic · Finnhub with adapter fallback')}</option><option value="adapter">{t('Market adapter only')}</option><option value="finnhub">{t('Finnhub only · API key required')}</option></select></label>
                <label>{t('AI provider')}<select data-testid="sources-ai-provider" className="input" value={data.aiProvider} disabled={busy} onChange={e=>setData({...data,aiProvider:e.target.value as DataSourceSettings['aiProvider']})}>{['gemini','minimax','siray'].map(p=><option key={p} value={p}>{p}</option>)}</select></label>
                <label className="source-checkbox"><input data-testid="sources-sentiment" type="checkbox" checked={data.sentiment} disabled={busy} onChange={e=>setData({...data,sentiment:e.target.checked})}/>{t('Enable social sentiment')}</label></div>
                <p className="text-xs text-faint">{t('Market adapter')}: {t(data.adapterStatus==='available'?'Available':'Unavailable')} · {t('Quote refresh mode')}: {data.quoteMode} · {t('A-share and Hong Kong sources retain their validated automatic selection.')}</p>
            </Panel>
            {!data.encryptionConfigured&&<Notice kind="warning">{t('Server encryption is not configured. API keys cannot be stored until the server encryption key is configured.')}</Notice>}
            <div className="source-grid">{SOURCE_CATALOG.map(source=>{
                const secret=source.secret?data.secrets[source.id as SecretSource]:null;
                return <Panel key={source.id} title={source.name} sub={t(source.purpose)}><p className="source-endpoint mono">{source.url}</p>
                    {secret?<><p className="text-xs text-faint">{t(secret.configured?'Configured':'Not configured')}{secret.configured&&` · ${secret.count} · ${t(secret.source==='database'?'Encrypted database override':'Server environment')}`} · {t('Configured does not mean the provider has been verified.')}</p><label className="source-key-label">{t(source.id==='finnhub'?'API keys · comma separated':'API key')}<input data-testid={`source-key-${source.id}`} className="input" type="password" autoComplete="new-password" spellCheck={false} maxLength={4096} disabled={busy||!data.encryptionConfigured} placeholder={t('Leave blank to keep the current key')} value={keys[source.id as SecretSource]??''} onChange={e=>setKeys({...keys,[source.id]:e.target.value})}/></label><div className="source-key-actions"><button data-testid={`source-inherit-${source.id}`} type="button" className="btn" disabled={busy||secret.source!=='database'} onClick={()=>setKeys({...keys,[source.id]:null})}>{t('Use server environment')}</button>{keys[source.id as SecretSource]===null&&<span className="text-xs text-faint">{t('Override will be removed when saved.')}</span>}</div></>:<p className="text-xs text-faint">{t(source.id==='binance'?'Private Binance keys remain in each user’s Personal settings.':'Public or internal source · no API key required.')}</p>}
                </Panel>;
            })}</div>
            <div className="source-save"><Notice>{t('Keys are encrypted on the server and never returned to this page. Endpoints and identity validation remain fixed. This does not change permissions or user Binance credentials.')}</Notice><button data-testid="sources-save" className="btn btn-primary" disabled={busy}>{busy&&<LoadingIndicator small/>}{t('Save settings')}</button></div>
        </form>}
    </>;
}
