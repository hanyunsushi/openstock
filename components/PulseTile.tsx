'use client';

import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import ChangePill from "@/components/ChangePill";
import PriceFlash from "@/components/PriceFlash";
import { useLiveQuotes, type LiveQuote } from "@/hooks/useLiveQuotes";
import Money,{useMoney} from "@/components/Money";
import { useLocale } from '@/components/LocaleProvider';
import AnimatedNumber from '@/components/motion/AnimatedNumber';

// A pulse tile priced from our own quote cache. In realtime mode it refreshes on screen,
// so the "Live · 15s" label is true; in cached mode it shows the server-rendered quote.
export default function PulseTile({ symbol, label, initial }: { symbol: string; label: string; initial: LiveQuote | null }) {
    const { locale, t } = useLocale();
    const live = useLiveQuotes([symbol]);
    const quote = live[symbol] ?? initial;
    const {format:money}=useMoney();
    const currency=quote?.currency||(symbol.startsWith('BINANCE:')?'USDT':'USD');

    return (
        <Link data-testid={`pulse-${symbol}`} href={`/stocks/${encodeURIComponent(symbol)}`} className="bento-tile">
            <div className="bento-head">
                <CompanyLogo symbol={symbol} name={label} className="pulse-logo"/>
                <span className="truncate">{label}</span>
                <span className="mono ml-auto text-xs text-faint">{symbol.replace('BINANCE:', '')}</span>
            </div>
            <PriceFlash value={quote?.c} className="bento-value self-start">
                {quote?.c ? (
                    <AnimatedNumber value={quote.c} format={value=>money(value,currency)}/>
                ) : '—'}
            </PriceFlash>
            <div className="bento-foot">
                {quote?.c ? (
                    <>
                        <ChangePill value={quote.dp} locale={locale === 'zh-CN' ? 'zh-CN' : 'en-US'} />
                        <span className="num truncate"><Money value={quote.d} currency={currency} signed/> {t('vs prev close')}</span>
                    </>
                ) : (
                    <span>{t('Quote unavailable')}</span>
                )}
            </div>
        </Link>
    );
}
