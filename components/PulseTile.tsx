'use client';

import Link from "next/link";
import { LineChart } from "lucide-react";
import ChangePill from "@/components/ChangePill";
import PriceFlash from "@/components/PriceFlash";
import { useLiveQuotes, type LiveQuote } from "@/hooks/useLiveQuotes";
import { formatPrice } from "@/lib/utils";
import { useLocale } from '@/components/LocaleProvider';

const formatAmount = (value: number, locale: string) =>
    value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: value < 1 ? 4 : 2 });

// A pulse tile priced from our own quote cache. In realtime mode it refreshes on screen,
// so the "Live · 15s" label is true; in cached mode it shows the server-rendered quote.
export default function PulseTile({ symbol, label, initial }: { symbol: string; label: string; initial: LiveQuote | null }) {
    const { locale, t } = useLocale();
    const live = useLiveQuotes([symbol]);
    const quote = live[symbol] ?? initial;
    const isCrypto = symbol.startsWith('BINANCE:');

    return (
        <Link data-testid={`pulse-${symbol}`} href={`/stocks/${encodeURIComponent(symbol)}`} className="bento-tile transition-colors hover:bg-hover/60">
            <div className="bento-head">
                <span className="bento-ico"><LineChart /></span>
                <span className="truncate">{label}</span>
                <span className="mono ml-auto text-xs text-faint">{symbol.replace('BINANCE:', '')}</span>
            </div>
            <PriceFlash value={quote?.c} className="bento-value self-start">
                {quote?.c ? (
                    isCrypto ? <>{formatAmount(quote.c, locale === 'zh-CN' ? 'zh-CN' : 'en-US')}<small> USDT</small></> : formatPrice(quote.c, quote.currency || 'USD', locale === 'zh-CN' ? 'zh-CN' : 'en-US')
                ) : '—'}
            </PriceFlash>
            <div className="bento-foot">
                {quote?.c ? (
                    <>
                        <ChangePill value={quote.dp} locale={locale === 'zh-CN' ? 'zh-CN' : 'en-US'} />
                        <span className="num truncate">{(quote.d ?? 0) > 0 ? '+' : ''}{formatAmount(quote.d ?? 0, locale === 'zh-CN' ? 'zh-CN' : 'en-US')} {t('vs prev close')}</span>
                    </>
                ) : (
                    <span>{t('Quote unavailable')}</span>
                )}
            </div>
        </Link>
    );
}
