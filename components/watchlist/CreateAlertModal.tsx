"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createAlert } from "@/lib/actions/alert.actions";
import { alertsEnabled } from "@/lib/market-data";
import { formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useLocale } from '@/components/LocaleProvider';
import {useMoney} from '@/components/Money';
import LoadingIndicator from '@/components/LoadingIndicator';

interface CreateAlertModalProps {
    symbol: string;
    currentPrice?: number | null;
    currency?: string;
    children?: React.ReactNode;
    onAlertCreated?: () => void;
}

const CONDITIONS = [
    { value: 'ABOVE', label: 'Rises above' },
    { value: 'BELOW', label: 'Falls below' },
] as const;

export default function CreateAlertModal({ symbol, currentPrice, currency = 'USD', children, onAlertCreated }: CreateAlertModalProps) {
    const { locale, t } = useLocale();const {format:money,displayCurrency}=useMoney();
    const [open, setOpen] = useState(false);
    const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
    const [targetPrice, setTargetPrice] = useState('');
    const [loading, setLoading] = useState(false);

    const target = parseFloat(targetPrice);
    const hasPrice = !!currentPrice && currentPrice > 0;
    const distance = hasPrice && Number.isFinite(target) ? ((target - currentPrice!) / currentPrice!) * 100 : null;
    const alreadyMet = distance !== null && (condition === 'ABOVE' ? distance <= 0 : distance >= 0);

    const onOpenChange = (next: boolean) => {
        setOpen(next);
        if (next) setTargetPrice(hasPrice ? currentPrice!.toFixed(2) : '');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await createAlert({ symbol, targetPrice: target, condition });
            toast.success(`${t('Alert set:')} ${symbol} ${t(condition === 'ABOVE' ? 'above' : 'below')} ${formatPrice(target, currency, locale === 'zh-CN' ? 'zh-CN' : 'en-US')}`);
            setOpen(false);
            onAlertCreated?.();
        } catch (error) {
            console.error(error);
            toast.error(t("Couldn’t create the alert"));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            {children && <DialogTrigger asChild>{children}</DialogTrigger>}
            <DialogContent className="sm:max-w-[420px] gap-5">
                {alertsEnabled ? (
                    <>
                        <div>
                            <p className="kicker text-brand-ink">{t('Price alert')}</p>
                            <DialogTitle className="mt-1 text-xl font-bold tracking-tight mono">{symbol}</DialogTitle>
                            <DialogDescription className="mt-1 text-[13px] text-faint">
                                {t('We email you when the price crosses your target. Checked every 5 minutes, expires after 90 days.')}
                            </DialogDescription>
                        </div>

                        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                            <fieldset className="flex flex-wrap gap-2"><legend className="form-label mb-2">{t('Condition')}</legend>
                                {CONDITIONS.map(({ value, label }) => (
                                    <label key={value} className="choice-option">
                                        <input data-testid={`alert-condition-${value.toLowerCase()}`} type="radio" name="alert-condition" value={value} checked={condition === value} onChange={() => setCondition(value)} />
                                        {t(label)}
                                    </label>
                                ))}
                            </fieldset>

                            <label className="flex flex-col gap-2">
                                <span className="form-label">{t('Target price')}</span>
                                <span className="flex h-11 items-center gap-2 rounded-[18px] border border-line-strong bg-page px-3 focus-within:border-brand">
                                    <span className="mono text-faint">{currency}</span>
                                    <input
                                        data-testid="alert-target-price"
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        min="0.01"
                                        required
                                        autoFocus
                                        value={targetPrice}
                                        onChange={(e) => setTargetPrice(e.target.value)}
                                        className="num w-full bg-transparent text-lg font-semibold text-foreground outline-none"
                                    />
                                </span>
                                {displayCurrency!=='native'&&<span className="text-xs text-faint">{t('Enter the alert target in its original quote currency.')} ({currency})</span>}
                                <span className={cn('num text-[12.5px]', alreadyMet ? 'text-warn' : 'text-faint')}>
                                    {!hasPrice
                                        ? t('Current price unavailable')
                                        : alreadyMet
                                            ? t('Already {direction} this — it will fire on the next check', { direction: t(condition === 'ABOVE' ? 'above' : 'below') })
                                            : `${t('Now')} ${money(currentPrice!,currency)}${distance === null ? '' : ` · ${distance > 0 ? '+' : ''}${distance.toFixed(2)}% ${t('away')}`}`}
                                </span>
                            </label>

                            <button data-testid="alert-submit" type="submit" disabled={loading || !(target > 0)} aria-busy={loading} className="btn btn-primary">
                                {loading && <LoadingIndicator small />}{loading ? t('Setting alert') : t('Set alert')}
                            </button>
                        </form>
                    </>
                ) : (
                    <div>
                        <p className="kicker text-brand-ink">{t('Price alert')}</p>
                        <DialogTitle className="mt-1 text-xl font-bold tracking-tight">{t('Alerts are not configured')}</DialogTitle>
                        <DialogDescription className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
                            {t('Price alerts are unavailable on this self-hosted instance.')}
                        </DialogDescription>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
