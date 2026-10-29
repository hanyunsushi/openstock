'use client';

import {BinanceAccountCoverage,BinanceBalancesTable,BinanceFuturesTable} from './BinanceAccountDetails';
import type {BinancePortfolioData} from '@/lib/binance-portfolio-types';
import type {HoldingPosition} from '@/lib/holdings';
import { useCallback, useEffect, useRef, useState } from 'react';
import { WalletCards } from '@/components/icons';
import Link from 'next/link';
import LoadingIndicator from '@/components/LoadingIndicator';
import { useLocale } from '@/components/LocaleProvider';
import { useApiPrefix } from '@/components/ApplicationRuntime';
import RefreshButton from '@/components/RefreshButton';
import {useMoney} from '@/components/Money';
import AnimatedNumber from '@/components/motion/AnimatedNumber';

export default function BinancePortfolio({ connected }: { connected: boolean }) {
    const apiPrefix = useApiPrefix();
    const { locale,t } = useLocale();
    const {format:money}=useMoney();
    const numberLocale=locale==='zh-CN'?'zh-CN':'en-US';
    const [data, setData] = useState<BinancePortfolioData | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(connected);
    const requestRef = useRef<AbortController | null>(null);

    const refresh = useCallback(async () => {
        if (!connected) return;
        requestRef.current?.abort();
        const controller = new AbortController();
        requestRef.current = controller;
        setLoading(true);
        setError('');
        try {
            const response = await fetch(`${apiPrefix}/binance/portfolio`, { cache: 'no-store', signal: controller.signal });
            const body = await response.json();
            if (!response.ok) throw new Error(body.error || 'Unable to load Binance assets.');
            if (!controller.signal.aborted) setData(body as BinancePortfolioData);
        } catch (caught) {
            if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : 'Unable to load Binance assets.');
        } finally {
            if (!controller.signal.aborted) setLoading(false);
        }
    }, [connected, apiPrefix]);

    useEffect(() => { void refresh(); return () => requestRef.current?.abort(); }, [refresh]);

    if (!connected) {
        return <div className="empty-state py-14"><span className="empty-icon"><WalletCards aria-hidden="true" /></span><h2>{t('Connect Binance in Personal settings')}</h2><p>{t('Your balances will appear here after you connect a read-only API key.')}</p><Link data-testid="portfolio-connect" href="/profile" className="btn btn-primary mt-2">{t('Go to settings')}</Link></div>;
    }

    const positions:HoldingPosition[]=(data?.assets??[]).map((a):HoldingPosition=>({id:a.id,source:'binance',symbol:a.asset,company:a.asset,quantity:a.total,currency:'USDT',price:a.priceUsdt,value:a.valueUsdt,valueUsd:a.valueUsdt,changePercent:a.changePercent,quoteTime:a.quoteTime,stale:false,delayed:false,account:a.account,available:a.account==='spot'||a.account==='funding'?a.free:undefined,locked:a.account.endsWith('futures')?undefined:a.locked,borrowed:a.borrowed,interest:a.interest,pair:a.pair}));
    return (
        <section className="portfolio-body flex flex-col gap-4" data-page-preparing={loading && !data} aria-busy={loading}>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
                <div>
                    <p className="kicker text-faint">{t('Estimated Binance net value')}</p>
                    <p className="num mt-1 text-3xl font-bold">{data ? <AnimatedNumber value={data.totalEstimatedUsdt} format={value=>money(value,'USDT')}/> : '—'}</p>
                    <p className="mt-1 text-xs text-faint">{data ? `${t('Balances across accessible Binance accounts')} · ${new Date(data.asOf).toLocaleString(numberLocale)}` : t('Values use public Binance spot prices.')}</p>
                </div>
                <RefreshButton testId="binance-portfolio-refresh" loading={loading} onRefresh={() => void refresh()} label="Refresh balances" />
            </div>
            {error && <p role="alert" className="notice is-error">{t(error)}</p>}
            {!error && loading && !data && <p role="status" className="flex items-center justify-center gap-3 py-8 text-sm text-faint"><LoadingIndicator />{t('Loading Binance balances…')}</p>}
            {data&&<><BinanceAccountCoverage accounts={data.accounts}/>{data.warnings.map(w=><p key={w} className="notice is-warning" role="status">{t(w)}</p>)}<BinanceBalancesTable positions={positions}/><BinanceFuturesTable positions={data.futuresPositions} balances={positions}/></>}
            <p className="text-xs leading-relaxed text-faint">{t('Unavailable accounts are excluded. Asset values use public spot prices; derivatives use account equity.')}</p>
        </section>
    );
}
