'use client';

import React, {
    memo,
    useState,
    useEffect,
    useLayoutEffect,
    useRef,
} from 'react';
import useTradingViewWidget from '@/hooks/useTradingViewWidget';
import { cn } from '@/lib/utils';
import { Maximize2, Minimize2 } from '@/components/icons';
import { useLocale } from '@/components/LocaleProvider';
import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '@/components/motion/useReducedMotion';
import LoadingIndicator from '@/components/LoadingIndicator';
import RefreshButton from '@/components/RefreshButton';
import {useMarketPreferences} from '@/components/MarketPreferencesProvider';
import {marketPalette} from '@/lib/market-colors';

interface TradingViewWidgetProps {
    scriptUrl: string;
    config: Record<string, unknown>;
    height?: number;
    className?: string;
    allowExpand?: boolean;
}

// Fullscreen resizes the same element in place: moving or re-creating the embed would reset the chart.
const TradingViewWidget = ({
    scriptUrl,
    config,
    height = 600,
    className,
    allowExpand = false,
}: TradingViewWidgetProps) => {
    const { t } = useLocale();
    const {scheme}=useMarketPreferences();
    const palette=marketPalette(scheme);
    const [isExpanded, setIsExpanded] = useState(false);
    const frameRef = useRef<HTMLDivElement>(null);
    const expandRef = useRef<HTMLButtonElement>(null);
    const previousRect = useRef<DOMRect | null>(null);
    const animation = useRef<Animation | null>(null);
    const reduce = useReducedMotion();
    const expand = (next: boolean) => {
        animation.current?.cancel();
        previousRect.current =
            frameRef.current?.getBoundingClientRect() ?? null;
        setIsExpanded(next);
    };
    useLayoutEffect(() => {
        const element = frameRef.current,
            before = previousRect.current;
        if (!element || !before || reduce) return;
        const after = element.getBoundingClientRect();
        animation.current = element.animate(
            [
                {
                    transformOrigin: 'top left',
                    transform: `translate(${before.left - after.left}px,${before.top - after.top}px) scale(${before.width / after.width},${before.height / after.height})`,
                },
                { transformOrigin: 'top left', transform: 'none' },
            ],
            { duration: 240, easing: 'cubic-bezier(.215,.61,.355,1)' }
        );
        return () => animation.current?.cancel();
    }, [isExpanded, reduce]);

    useEffect(() => {
        if (!isExpanded) return;
        const previousFocus = document.activeElement as HTMLElement | null;
        expandRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                expand(false);
                return;
            }
            if (e.key !== 'Tab') return;
            const targets = Array.from(
                frameRef.current?.querySelectorAll<HTMLElement>(
                    'button:not(:disabled),iframe,a[href]'
                ) ?? []
            ).filter(
                (el) =>
                    el.getClientRects().length &&
                    getComputedStyle(el).visibility !== 'hidden'
            );
            const first = targets[0],
                last = targets.at(-1);
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last?.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first?.focus();
            }
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKey);
            previousFocus?.focus();
        };
    }, [isExpanded]);

    const { containerRef, status, retry } = useTradingViewWidget(scriptUrl, {
        ...config,
        // TradingView supports explicit candle/quote direction colors. Never
        // invert the whole iframe, which also recolors logos and neutral UI.
        colorPositive:palette.up,colorNegative:palette.down,
        ...(scriptUrl.endsWith('advanced-chart.js')?{overrides:{
            'mainSeriesProperties.candleStyle.upColor':palette.up,
            'mainSeriesProperties.candleStyle.downColor':palette.down,
            'mainSeriesProperties.candleStyle.borderUpColor':palette.up,
            'mainSeriesProperties.candleStyle.borderDownColor':palette.down,
            'mainSeriesProperties.candleStyle.wickUpColor':palette.up,
            'mainSeriesProperties.candleStyle.wickDownColor':palette.down,
        }}:{}),
        width: '100%',
        height: '100%',
        autosize: true,
    });

    return (
        <div className="tv-widget-slot" style={{ height }}>
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        data-testid="tradingview-backdrop"
                        className="fixed inset-0 z-50 bg-black/20 backdrop-blur-[3px]"
                        onClick={() => expand(false)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduce ? 0 : 0.2 }}
                    />
                )}
            </AnimatePresence>
            {/* Height lives on the frame: TradingView's autosize overwrites the container's own height with 100% */}
            <div
                ref={frameRef}
                className={cn('tv-frame group', isExpanded && 'is-expanded')}
                style={isExpanded ? undefined : { height }}
                aria-busy={status === 'loading'}
                role={isExpanded ? 'dialog' : undefined}
                aria-modal={isExpanded || undefined}
                aria-label={isExpanded ? 'TradingView' : undefined}
            >
                {allowExpand && (
                    <button
                        data-testid="tradingview-fullscreen"
                        ref={expandRef}
                        type="button"
                        onClick={() => expand(!isExpanded)}
                        className={cn(
                            'icon-btn absolute top-2 right-2 z-10 bg-card/80',
                            !isExpanded &&
                                'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                        )}
                        aria-label={t(
                            isExpanded ? 'Exit full screen' : 'Full screen'
                        )}
                        title={t(
                            isExpanded
                                ? 'Exit full screen (Esc)'
                                : 'Full screen'
                        )}
                        aria-expanded={isExpanded}
                    >
                        {isExpanded ? <Minimize2 selected /> : <Maximize2 />}
                    </button>
                )}

                <div
                    ref={containerRef}
                    className={cn('tradingview-widget-container', className)}
                    style={{ height: '100%', width: '100%' }}
                />
                <AnimatePresence>
                    {status !== 'ready' && (
                        <motion.div
                            key={status}
                            className="widget-feedback"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: reduce ? 0 : 0.2 }}
                        >
                            {status === 'loading' ? (
                                <span
                                    role="status"
                                    aria-label={t('Loading chart')}
                                >
                                    <LoadingIndicator />
                                </span>
                            ) : (
                                <div
                                    role="status"
                                    className="flex flex-col items-center gap-3 px-4 text-center text-xs text-faint"
                                >
                                    <p>{t('Chart unavailable. Try again.')}</p>
                                    <RefreshButton
                                        testId="tradingview-retry"
                                        label="Retry chart"
                                        loading={false}
                                        onRefresh={retry}
                                    />
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default memo(TradingViewWidget);
