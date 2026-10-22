'use client';

import { useEffect, useState } from "react";
import { isRealtime } from "@/lib/market-data";
import { useLocale } from '@/components/LocaleProvider';

// Honest label for how old a number is: "Live" in realtime mode, otherwise the time of the last trade.
// The time is formatted after mount, in the viewer's own time zone, so server and browser never disagree.
const DataFreshness = ({ tradeTime, delayed, fetchedAt, stale }: { tradeTime?: number; delayed?: boolean; fetchedAt?: number; stale?: boolean }) => {
    const { locale, t } = useLocale();
    const [asOf, setAsOf] = useState<string | null>(null);

    useEffect(() => {
        const timestamp = tradeTime || fetchedAt;
        setAsOf(timestamp
            ? new Date(timestamp * 1000).toLocaleString(locale === 'zh-CN' ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
            : null);
    }, [tradeTime, fetchedAt, locale]);

    if (fetchedAt || delayed) {
        return <span className="text-[12px] text-faint">{t(stale ? 'Stale' : delayed ? 'Delayed' : 'Snapshot')}{asOf ? ` · ${asOf}` : ''}</span>;
    }
    if (isRealtime) {
        return <span className="inline-flex items-center gap-1.5 text-[12px] text-faint"><span className="live-dot" /> {t('Live')} · {locale === 'zh-CN' ? '15 秒' : '15s'}</span>;
    }
    return <span className="text-[12px] text-faint">{asOf ? `${t('As of')} ${asOf}` : t('Delayed')} · {t('refreshed hourly')}</span>;
};

export default DataFreshness;
