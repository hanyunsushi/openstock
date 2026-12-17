import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal, flushSync } from 'react-dom';
import { Toaster } from 'sonner';
import { LogIn } from '@/components/icons';
import { ApplicationRuntimeContext,useApiPrefix } from '@/components/ApplicationRuntime';
import { LocaleProvider, useLocale } from '@/components/LocaleProvider';
import { type Locale } from '@/lib/i18n';
import { getMarket, type Market } from '@/lib/markets';
import { singleQuoteConfig } from '@/lib/constants';
import DashboardView from '@/components/views/DashboardView';
import WatchlistView from '@/components/views/WatchlistView';
import ProfileView, { type ProfileUser } from '@/components/views/ProfileView';
import DataSourcesView from '@/components/views/DataSourcesView';
import StockDetailsView from '@/components/views/StockDetailsView';
import StockHeaderView from '@/components/views/StockHeaderView';
import WatchlistTable from '@/components/watchlist/WatchlistTable';
import NewsList from '@/components/watchlist/NewsList';
import StockSentimentCard from '@/components/stocks/StockSentimentCard';
import PortfolioView from '@/components/views/PortfolioView';
import {portfolioPage,PORTFOLIO_PAGES} from '@/lib/portfolio-navigation';
import PulseTile from '@/components/PulseTile';
import Panel from '@/components/Panel';
import LoadingIndicator from '@/components/LoadingIndicator';
import PageTransition from '@/components/motion/PageTransition';
import TradingViewWidget from '@/components/TradingViewWidget';
import WorkspaceActions from '@/components/shell/WorkspaceActions';
import SearchCommand from '@/components/SearchCommand';
import {MarketPreferencesProvider} from '@/components/MarketPreferencesProvider';
import AuthentikSignInButton from '@/components/forms/AuthentikSignInButton';
import AboutPage from '@/components/views/AboutPage';
import HelpPage from '@/components/views/HelpPage';
import TermsPage from '@/components/views/TermsPage';
import ArchitecturePage from '@/components/views/ArchitecturePage';
import type {NavigationItem} from '@/lib/navigation';
import {presentNavigation,hydrateNavigationLogos} from './navigation-presentation';
import {loadAssetLogo} from '@/lib/asset-logo.client';
import { request } from './actions';
import type { LiveQuote } from '@/hooks/useLiveQuotes';
import type { getWatchlistData, getCompanyProfile } from '@/lib/actions/finnhub.actions';
import type { getStockSentimentInsights } from '@/lib/actions/adanos.actions';
import type AlertsPanel from '@/components/watchlist/AlertsPanel';
import '@/app/globals.css';
import './style.css';

declare const __APP_VERSION__: string;
type Session = { authenticated:boolean; isAdmin:boolean; username:string; locale:Locale; navigation:NavigationItem[]; user?:ProfileUser; initialStocks?:StockWithWatchlistStatus[] };
type Context = {
    initialPath:string; topbarTarget?:HTMLElement;
    onSession?:(s:{authenticated:boolean;isAdmin:boolean;username:string})=>void;
    onNavigation?:(items:NavigationItem[])=>void;
    onHeader?:(header:{mounted:boolean;title:string;ready:boolean})=>void;
    beginPageLoading?: () => () => void;
    onPageLayout?:(layout:'page'|'content')=>void;
    onNavigate:(path:string)=>void;
    onTopbarActions:(actions:{key:string;label:string;icon?:'language'}[])=>void;
    onVersion?:(v:string)=>void;
};
type WatchData = {items:{symbol:string}[]; rows:Awaited<ReturnType<typeof getWatchlistData>>; alerts:React.ComponentProps<typeof AlertsPanel>['alerts'];news:MarketNewsArticle[]};
type ProfileData = { connection:{maskedApiKey:string;lastVerifiedAt:string}|null;watchlist:unknown[];alerts:{triggered?:boolean}[];encryptionConfigured:boolean };
type StockData = {symbol:string;isInWatchlist:boolean;quote:LiveQuote|null;profile:Awaited<ReturnType<typeof getCompanyProfile>>;sentiment:Awaited<ReturnType<typeof getStockSentimentInsights>>};

export function normalizePath(path:string) {
    if (!path.startsWith('/') || path.startsWith('//') || /[\\\r\n]/.test(path)) throw new Error('Expected application-relative route.');
    return path === '/' ? '/dashboard' : path;
}
function Data<T>({query,children}:{query:string;children:(value:T)=>React.ReactNode}) {
    const {t}=useLocale();
    const [state,setState] = useState<{query:string;data?:T;error?:string}>({query});
    useEffect(() => {
        const abort = new AbortController();
        void request<T>(query,{signal:abort.signal}).then(data=>setState({query,data})).catch(error=>{if(!abort.signal.aborted)setState({query,error:error.message});});
        return ()=>abort.abort();
    },[query]);
    if(state.query!==query || (!state.data&&!state.error)) return <div className="empty-state" role="status" aria-label={t('Loading')} aria-busy="true" data-page-preparing="true"><LoadingIndicator /></div>;
    return state.error ? <p role="alert" className="notice is-error">{state.error}</p> : children(state.data!);
}
function Pulse({market}:{market:Market}) {
    const {locale}=useLocale();
    const symbols=market.pulse.flatMap(tile=>tile.finnhub?[tile.finnhub]:[]);
    return <Data<Record<string,LiveQuote|null>> query={`/quotes?symbols=${encodeURIComponent(symbols.join(','))}`}>
        {quotes=><div className="bento">{market.pulse.map(tile=>tile.finnhub
            ? <PulseTile key={tile.symbol} symbol={tile.finnhub} label={tile.label} initial={quotes[tile.finnhub]??null}/>
            : <div key={tile.symbol} className="bento-tile p-1.5"><TradingViewWidget scriptUrl="https://s3.tradingview.com/external-embedding/embed-widget-single-quote.js" config={singleQuoteConfig(tile.symbol,locale==='zh-CN'?'zh_CN':'en')} height={112}/></div>)}</div>}
    </Data>;
}
const resourcePages:Record<string,React.ComponentType>={'/about':AboutPage,'/help':HelpPage,'/terms':TermsPage,'/api-docs':ArchitecturePage};
function Page({path,session}:{path:string;session:Session}) {
    const {locale,t}=useLocale();
    const url=new URL(path,'https://openstock.invalid');
    const Resource=resourcePages[url.pathname];
    if(Resource) return <Resource/>;
    if(!session.authenticated) return <div className="empty-state" data-testid="openstock-sign-in-state"><h1>{t('Sign in to OpenStock')}</h1><p>{t('Continue with your Authentik account.')}</p><AuthentikSignInButton/></div>;
    if(url.pathname==='/dashboard') {
        const market=getMarket(url.searchParams.get('market')??undefined);
        return <DashboardView market={market} pulse={<Pulse key={market.id} market={market}/>}/>;
    }
    if(url.pathname==='/watchlist') return <Data<WatchData> query="/page?page=watchlist">{data=><WatchlistView symbols={data.items.map(item=>item.symbol)} alerts={data.alerts} symbolsContent={<WatchlistTable initialRows={data.rows}/>} newsContent={<NewsList news={data.news} locale={locale}/>}/>}</Data>;
    if(url.pathname==='/profile'||portfolioPage(url.pathname)==='settings') return <Data<ProfileData> query="/page?page=profile">{data=><PortfolioView page="settings" connection={data.connection} settings={<ProfileView embedded user={session.user!} {...data}/>}/>}</Data>;
    if(url.pathname==='/admin/data-sources')return session.isAdmin?<DataSourcesView/>:<div className="empty-state">{t('Administrator access required.')}</div>;
    const assetPage=portfolioPage(url.pathname);
    if(assetPage) return <PortfolioView page={assetPage} connection={null} name={session.user?.name||session.username}/>;
    if(url.pathname.startsWith('/stocks/')) return <Data<StockData> query={`/page?page=stock&symbol=${encodeURIComponent(decodeURIComponent(url.pathname.slice(8)))}`}>{data=><StockDetailsView symbol={data.symbol} header={<StockHeaderView {...data}/>} sentiment={data.sentiment?<Panel title={t('Sentiment')} sub={t('Reddit, X.com, news and Polymarket')}><StockSentimentCard insight={data.sentiment}/></Panel>:null}/>}</Data>;
    return <p role="alert">{t('Page not found')}</p>;
}
function App({session,context,path,register}:{session:Session;context:Context;path:string;register:(handler:(key:string)=>void)=>void}) {
    const {locale,t,setLocale}=useLocale();
    const apiPrefix=useApiPrefix();
    const signInRequired=!session.authenticated&&!resourcePages[path.split(/[?#]/)[0]];
    const title=path.startsWith('/stocks/')?decodeURIComponent(path.split('/')[2]):t(PORTFOLIO_PAGES.find(page=>page.path===path.split('?')[0])?.label??({'/dashboard':'Markets','/watchlist':'Watchlist','/profile':'Profile','/admin/data-sources':'System settings','/portfolio':'My assets'} as Record<string,string>)[path.split('?')[0]]??'OpenStock');
    useEffect(()=>{
        context.onSession?.({authenticated:session.authenticated,isAdmin:session.isAdmin,username:session.username});
        context.onHeader?.({mounted:true,title,ready:true});
        context.onTopbarActions(context.topbarTarget ? [] : [{key:'locale',label:locale==='en'?'简体中文':'English',icon:'language'}]);
        register(key=>{if(key==='locale')setLocale(locale==='en'?'zh-CN':'en');});
    },[context,locale,session,title,t,setLocale,register]);
    useEffect(()=>{
        let cancelled=false;
        const navigation=presentNavigation(session.navigation,t);
        context.onNavigation?.(navigation);
        if(session.authenticated)void hydrateNavigationLogos(navigation,symbol=>loadAssetLogo(symbol,apiPrefix)).then(items=>{if(!cancelled)context.onNavigation?.(items);});
        return()=>{cancelled=true;};
    },[context,session.navigation,session.authenticated,t,apiPrefix]);
    const signIn=async()=>{const value=await request<{url:string}>('/sign-in',{method:'POST'});window.location.assign(value.url);};
    return <>
        {context.topbarTarget&&createPortal(<div className="console-openstock-surface openstock-topbar-actions">
            {session.authenticated?<WorkspaceActions user={{name:session.user?.name || session.username,email:session.user?.email}} isAdmin={session.isAdmin} onSignOut={()=>{window.dispatchEvent(new CustomEvent('console-session-action',{detail:{project:'openstock',key:'logout'}}));}}/>:<button data-testid="openstock-topbar-sign-in" className="console-topbar-action" onClick={()=>void signIn()}><LogIn size={17}/><span>{t('Sign in with Authentik')}</span></button>}
        </div>,context.topbarTarget)}
        <div className={`openstock-content${signInRequired?' openstock-sign-in':''}`} lang={locale}><PageTransition routeKey={path.split('?')[0]}><Page path={path} session={session}/></PageTransition></div>
        {session.authenticated&&<SearchCommand initialStocks={session.initialStocks??[]}/>}
        <Toaster theme="light"/>
    </>;
}
export async function mount(container:HTMLElement,context:Context) {
    let path=normalizePath(context.initialPath||'/dashboard');
    let session=await request<Session>('/bootstrap');
    const root=createRoot(container);
    const portal=document.createElement('div');
    portal.className='console-openstock-surface openstock-portals';document.body.append(portal);
    container.classList.add('console-openstock-surface');
    let disposed=false,revision=0;
    let dispatch:(key:string)=>void=()=>{};
    const register=(handler:(key:string)=>void)=>{dispatch=handler;};
    const navigate=(next:string)=>{path=normalizePath(next);render();context.onNavigate(path);};
    const refresh=async()=>{const next=await request<Session>('/bootstrap');if(!disposed){session=next;revision++;render();}};
    const logout=async()=>{await request('/logout',{method:'POST'});await refresh();navigate('/dashboard');};
    const render=()=>{
        if(disposed)return;
        const runtime={path,beginPageLoading:context.beginPageLoading,apiPrefix:'/api/openstock',navigate,refresh:()=>{void refresh();},portal};
        flushSync(()=>root.render(<ApplicationRuntimeContext.Provider value={runtime}><LocaleProvider initialLocale={session.locale}><MarketPreferencesProvider><App key={revision} session={session} path={path} context={context} register={register}/></MarketPreferencesProvider></LocaleProvider></ApplicationRuntimeContext.Provider>));
    };
    const onClick=(event:MouseEvent)=>{
        const a=event.target instanceof Element?event.target.closest('a'):null;
        if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||a.target==='_blank')return;
        const url=new URL(a.href,location.href);
        if(url.origin!==location.origin||!/^\/(dashboard|stocks|watchlist|portfolio|profile|admin|help|about|terms|api-docs)(\/|$)/.test(url.pathname))return;
        event.preventDefault();navigate(url.pathname+url.search+url.hash);
    };
    container.addEventListener('click',onClick);
    try { context.onVersion?.(__APP_VERSION__);context.onPageLayout?.('page');render(); }
    catch(error){root.unmount();portal.remove();container.removeEventListener('click',onClick);container.classList.remove('console-openstock-surface');throw error;}
    return {
        navigate:async(next:string)=>{path=normalizePath(next);render();},logout,
        dispatchTopbarAction:(key:string)=>dispatch(key),
        unmount:()=>{if(disposed)return;disposed=true;flushSync(()=>root.unmount());portal.remove();container.removeEventListener('click',onClick);container.classList.remove('console-openstock-surface');context.onTopbarActions([]);},
    };
}
