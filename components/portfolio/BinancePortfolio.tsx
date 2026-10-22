'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useLocale } from '@/components/LocaleProvider';
import { useApiPrefix } from '@/components/ApplicationRuntime';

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
    const [loading, setLoading] = useState(false);

    const refresh = useCallback(async () => {
        if (!connected) return;
        setLoading(true);
        setError('');
        try {
            const response = await fetch(`${apiPrefix}/binance/portfolio`, { cache: 'no-store' });
            const body = await response.json();
            if (!response.ok) throw new Error(body.error || 'Unable to load Binance assets.');
            setData(body as BinancePortfolioData);
        } catch (caught) {
            setError(t(caught instanceof Error ? caught.message : 'Unable to load Binance assets.'));
        } finally {
            setLoading(false);
        }
    }, [connected, t, apiPrefix]);

    useEffect(() => { void refresh(); }, [refresh]);

    if (!connected) {
        return <div className="empty-state py-14"><h2>{t('Connect Binance in Personal settings')}</h2><p>{t('Your spot balances will appear here after you connect a read-only API key.')}</p></div>;
    }

    return (
        <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
                <div>
                    <p className="kicker text-faint">{t('Estimated spot value')}</p>
                    <p className="num mt-1 text-3xl font-bold">{data ? `≈ ${data.totalEstimatedUsdt.toLocaleString(numberLocale, { maximumFractionDigits: 2 })} USDT` : '—'}</p>
                    <p className="mt-1 text-xs text-faint">{data ? `${t('Source: Binance Spot')} · ${new Date(data.asOf).toLocaleString(numberLocale)}` : t('Values use public Binance spot prices.')}</p>
                </div>
                <button data-testid="binance-portfolio-refresh" type="button" disabled={loading} onClick={() => void refresh()} className="icon-btn" title={t('Refresh balances')} aria-label={t('Refresh balances')}>
                    <RefreshCw className={loading ? 'animate-spin' : ''} />
                </button>
            </div>
            {error && <p role="alert" className="rounded-md border border-down/30 bg-down/5 p-3 text-sm text-down">{error}</p>}
            {!error && loading && !data && <p className="py-8 text-sm text-faint">{t('Loading Binance balances…')}</p>}
            {data && (
                data.assets.length === 0 ? <div className="empty-state py-12"><h2>{t('No spot balances')}</h2><p>{t('This account has no non-zero spot assets.')}</p></div> :
                    <div className="overflow-x-auto">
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
                    </div>
            )}
            <p className="text-xs leading-relaxed text-faint">{t('Spot account only. Approximate values use USDT market pairs; assets without a supported pair are shown as not priced. Cost basis and profit/loss are not estimated.')}</p>
        </section>
    );
}
