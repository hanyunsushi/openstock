'use client';

import Link from "next/link";
import { LineChart } from "@/components/icons";
import ChangePill from "@/components/ChangePill";
import PriceFlash from "@/components/PriceFlash";
import { useLiveQuotes, type LiveQuote } from "@/hooks/useLiveQuotes";
import { formatPrice } from "@/lib/utils";
import { useLocale } from '@/components/LocaleProvider';
import AnimatedNumber from '@/components/motion/AnimatedNumber';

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
        <Link data-testid={`pulse-${symbol}`} href={`/stocks/${encodeURIComponent(symbol)}`} className="bento-tile">
            <div className="bento-head">
                <span className="bento-ico"><LineChart /></span>
                <span className="truncate">{label}</span>
                <span className="mono ml-auto text-xs text-faint">{symbol.replace('BINANCE:', '')}</span>
            </div>
            <PriceFlash value={quote?.c} className="bento-value self-start">
                {quote?.c ? (
                    isCrypto ? <><AnimatedNumber value={quote.c} format={value => formatAmount(value, locale === 'zh-CN' ? 'zh-CN' : 'en-US')} /><small> USDT</small></> : <AnimatedNumber value={quote.c} format={value => formatPrice(value, quote.currency || 'USD', locale === 'zh-CN' ? 'zh-CN' : 'en-US')} />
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
