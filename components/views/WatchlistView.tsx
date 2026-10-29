'use client';

import React from 'react';
import { useLocale } from '@/components/LocaleProvider';
import { Plus } from '@/components/icons';
import AlertsPanel from '@/components/watchlist/AlertsPanel';
import Panel from '@/components/Panel';
import DataFreshness from '@/components/DataFreshness';
import { SearchButton } from '@/components/SearchCommand';
import { alertsEnabled } from '@/lib/market-data';
export default function WatchlistView({ symbols, alerts, symbolsContent, newsContent }: { symbols: string[]; alerts: React.ComponentProps<typeof AlertsPanel>['alerts']; symbolsContent: React.ReactNode; newsContent: React.ReactNode }) {
    const { t } = useLocale();
    const activeAlerts = alerts.filter(a => !a.triggered).length;
    return (
        <>
            <header className="page-head">
                <div>
                    <h1 className="page-title">{t('Watchlist')}</h1>
                    <p className="page-sub num flex flex-wrap items-center gap-x-2">
                        {symbols.length} {t(symbols.length === 1 ? 'symbol' : 'symbols')} <span aria-hidden>·</span> <DataFreshness />
                    </p>
                </div>
                <SearchButton className="btn btn-primary"><Plus /> {t('Add symbol')}</SearchButton>
            </header>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
                <div className="flex min-w-0 flex-col gap-5">
                    <Panel title={t('Symbols')} sub={t('Click a row for charts, technicals and financials')}>
                        {symbolsContent}
                    </Panel>
                    <Panel title={t('News')} sub={t(symbols.length ? 'Latest stories for the symbols you watch' : 'General market news')}>
                        {newsContent}
                    </Panel>
                </div>

                <Panel title={t('Alerts')} sub={alertsEnabled ? `${activeAlerts} ${t('active · checked every 5 minutes')}` : t('Alerts are not configured')} className="self-start">
                    <AlertsPanel alerts={alerts} />
                </Panel>
            </div>
        </>
    );
}
