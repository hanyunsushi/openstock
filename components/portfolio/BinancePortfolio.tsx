'use client';

import DataTableFrame from '@/components/DataTableFrame';
import { useCallback, useEffect, useRef, useState } from 'react';
import { WalletCards } from '@/components/icons';
import Link from 'next/link';
import LoadingIndicator from '@/components/LoadingIndicator';
import { useLocale } from '@/components/LocaleProvider';
import { useApiPrefix } from '@/components/ApplicationRuntime';
import RefreshButton from '@/components/RefreshButton';
import AnimatedNumber from '@/components/motion/AnimatedNumber';

type BinancePortfolioData = {
    assets: { asset: string; free: number; locked: number; total: number; priceUsdt: number | null; valueUsdt: number | null }[];
    totalEstimatedUsdt: number;
    asOf: string;
    source: string;
};

export default function BinancePortfolio({ connected }: { connected: boolean }) {
    const apiPrefix = useApiPrefix();
    const { locale, t } = useLocale();
    const numberLocale = locale === 'zh-CN' ? 'zh-CN' : 'en-US';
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
        return <div className="empty-state py-14"><span className="empty-icon"><WalletCards aria-hidden="true" /></span><h2>{t('Connect Binance in Personal settings')}</h2><p>{t('Your spot balances will appear here after you connect a read-only API key.')}</p><Link data-testid="portfolio-connect" href="/profile" className="btn btn-primary mt-2">{t('Go to settings')}</Link></div>;
    }

    return (
        <section className="portfolio-body flex flex-col gap-4" data-page-preparing={loading && !data} aria-busy={loading}>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
                <div>
                    <p className="kicker text-faint">{t('Estimated spot value')}</p>
                    <p className="num mt-1 text-3xl font-bold">{data ? <>≈ <AnimatedNumber value={data.totalEstimatedUsdt} format={value => value.toLocaleString(numberLocale, { maximumFractionDigits: 2 })} /> USDT</> : '—'}</p>
                    <p className="mt-1 text-xs text-faint">{data ? `${t('Source: Binance Spot')} · ${new Date(data.asOf).toLocaleString(numberLocale)}` : t('Values use public Binance spot prices.')}</p>
                </div>
                <RefreshButton testId="binance-portfolio-refresh" loading={loading} onRefresh={() => void refresh()} label="Refresh balances" />
            </div>
            {error && <p role="alert" className="notice is-error">{t(error)}</p>}
            {!error && loading && !data && <p role="status" className="flex items-center justify-center gap-3 py-8 text-sm text-faint"><LoadingIndicator />{t('Loading Binance balances…')}</p>}
            {data && (
                data.assets.length === 0 ? <div className="empty-state py-12"><h2>{t('No spot balances')}</h2><p>{t('This account has no non-zero spot assets.')}</p></div> :
                    <DataTableFrame>
                        <table className="data-table min-w-[620px]">
                            <thead><tr><th>{t('Asset')}</th><th className="text-right">{t('Available')}</th><th className="text-right">{t('In orders')}</th><th className="text-right">{t('Total')}</th><th className="text-right">{t('Est. value (USDT)')}</th></tr></thead>
                            <tbody>
                                {data.assets.map((asset) => (
                                    <tr key={asset.asset}>
                                        <td className="font-semibold">{asset.asset}</td>
                                        <td className="num text-right">{asset.free.toLocaleString(numberLocale, { maximumSignificantDigits: 12 })}</td>
                                        <td className="num text-right">{asset.locked.toLocaleString(numberLocale, { maximumSignificantDigits: 12 })}</td>
                                        <td className="num text-right">{asset.total.toLocaleString(numberLocale, { maximumSignificantDigits: 12 })}</td>
                                        <td className="num text-right">{asset.valueUsdt == null ? t('Not priced') : asset.valueUsdt.toLocaleString(numberLocale, { maximumFractionDigits: 2 })}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </DataTableFrame>
            )}
            <p className="text-xs leading-relaxed text-faint">{t('Spot account only. Approximate values use USDT market pairs; assets without a supported pair are shown as not priced. Cost basis and profit/loss are not estimated.')}</p>
        </section>
    );
}
