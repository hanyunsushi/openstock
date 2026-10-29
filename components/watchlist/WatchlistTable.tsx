"use client";

import DataTableFrame from '@/components/DataTableFrame';
import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Bell, Search, Star } from "@/components/icons";
import CreateAlertModal from "./CreateAlertModal";
import WatchlistButton from "@/components/WatchlistButton";
import ChangePill from "@/components/ChangePill";
import PriceFlash from "@/components/PriceFlash";
import { useLiveQuotes } from "@/hooks/useLiveQuotes";
import { SearchButton } from "@/components/SearchCommand";
import { formatNumber, formatPrice } from "@/lib/utils";
import { hasFinnhubQuotes } from "@/lib/markets";
import type { getWatchlistData } from "@/lib/actions/finnhub.actions";
import { useLocale } from '@/components/LocaleProvider';

type Row = Awaited<ReturnType<typeof getWatchlistData>>[number];
const SUGGESTIONS = ['AAPL', 'NVDA', 'MSFT', 'TSLA', 'AMZN'];

export default function WatchlistTable({ initialRows }: { initialRows: Row[] }) {
    const { locale, t } = useLocale();
    const numberLocale = locale === 'zh-CN' ? 'zh-CN' : 'en-US';
    const [baseRows, setBaseRows] = useState(initialRows);
    const live = useLiveQuotes(baseRows.map((r) => r.symbol));

    // Server re-renders (after add/remove) replace the local copy
    useEffect(() => setBaseRows(initialRows), [initialRows]);

    const rows = baseRows.map((r) => {
        const q = live[r.symbol];
        return q?.c ? { ...r, price: q.c, change: q.d ?? r.change, changePercent: q.dp ?? r.changePercent } : r;
    });

    if (rows.length === 0) {
        return (
            <div className="empty-state">
                <span className="empty-icon"><Star className="size-5" /></span>
                <h3>{t('Nothing on your watchlist yet')}</h3>
                <p className="max-w-sm">{t('Search for a company and star it to track its price here and set alerts.')}</p>
                <SearchButton className="btn btn-primary mt-3"><Search /> {t('Search stocks')}</SearchButton>
                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                    {SUGGESTIONS.map((s) => (
                        <Link data-testid={`watchlist-suggestion-${s}`} key={s} href={`/stocks/${s}`} className="pill mono h-7 px-3 hover:bg-hover hover:text-foreground">{s}</Link>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <DataTableFrame>
            <table className="data-table">
                <thead>
                    <tr>
                        <th>{t('Company')}</th>
                        <th className="is-num">{t('Price')}</th>
                        <th className="is-num">{t('Today')}</th>
                        <th className="is-num">{t('Change')}</th>
                        <th className="is-num">{t('Market cap')}</th>
                        <th className="w-[88px]"><span className="sr-only">{t('Actions')}</span></th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.symbol}>
                            <td className="max-w-[320px]">
                                <Link data-testid={`watchlist-stock-${row.symbol}`} href={`/stocks/${row.symbol}`} className="group flex items-center gap-3">
                                    {row.logo ? (
                                        <span className="logo-well"><Image src={row.logo} alt="" width={36} height={36} unoptimized className="size-full object-contain p-1" /></span>
                                    ) : (
                                        <span className="logo-well is-empty">{row.symbol[0]}</span>
                                    )}
                                    <span className="min-w-0">
                                        <span className="block truncate font-semibold text-foreground group-hover:text-brand-ink transition-colors" title={row.name}>{row.name}</span>
                                        <span className="mono block text-[12px] text-faint">{row.symbol}</span>
                                    </span>
                                </Link>
                            </td>
                            <td className="is-num font-semibold text-foreground">
                                <PriceFlash value={row.price} className="px-1">{row.price ? formatPrice(row.price, row.currency, numberLocale) : '—'}</PriceFlash>
                            </td>
                            <td className="is-num"><ChangePill value={row.price ? row.changePercent : null} locale={numberLocale} /></td>
                            <td className="is-num text-muted-foreground">{row.price ? `${row.change > 0 ? '+' : ''}${row.change.toLocaleString(numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}</td>
                            <td className="is-num text-muted-foreground">{row.marketCap ? formatNumber(row.marketCap, numberLocale) : '—'}</td>
                            <td>
                                <div className="flex items-center justify-end gap-1">
                                    {hasFinnhubQuotes(row.symbol) ? (
                                        <CreateAlertModal symbol={row.symbol} currentPrice={row.price} currency={row.currency}>
                                            <button data-testid={`watchlist-alert-${row.symbol}`} type="button" className="icon-btn" title={t('Set a price alert for {symbol}', { symbol: row.symbol })} aria-label={t('Set a price alert for {symbol}', { symbol: row.symbol })}>
                                                <Bell />
                                            </button>
                                        </CreateAlertModal>
                                    ) : (
                                        <span className="icon-btn opacity-40" title={t('Alerts are available for US stocks and crypto')}><Bell /></span>
                                    )}
                                    <WatchlistButton
                                        symbol={row.symbol}
                                        company={row.name}
                                        isInWatchlist
                                        variant="icon"
                                        onWatchlistChange={(sym, added) => {
                                            if (!added) setBaseRows((current) => current.filter((r) => r.symbol !== sym));
                                        }}
                                    />
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </DataTableFrame>
    );
}
