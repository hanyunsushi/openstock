'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    CommandDialog,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { ArrowUpRight, X } from '@/components/icons';
import { DialogClose } from '@/components/ui/dialog';
import { searchStocks } from '@/lib/actions/finnhub.actions';
import { useLocale } from '@/components/LocaleProvider';
import LoadingIndicator from '@/components/LoadingIndicator';

const OPEN_SEARCH_EVENT = 'open-search';
export const openSearch = () =>
    window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
export const SearchButton = ({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) => (
    <button
        data-testid="open-stock-search"
        type="button"
        onClick={openSearch}
        className={className}
    >
        {children}
    </button>
);

export default function SearchCommand({
    initialStocks,
}: {
    initialStocks: StockWithWatchlistStatus[];
}) {
    const { t } = useLocale();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const [stocks, setStocks] = useState(initialStocks);
    const previousFocus = useRef<HTMLElement | null>(null);
    const changeOpen = useCallback((next: boolean) => {
        setOpen(next);
        if (!next) setSearchTerm('');
    }, []);
    useEffect(() => setMounted(true), []);
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                if (!open) previousFocus.current = document.activeElement as HTMLElement | null;
                changeOpen(!open);
            }
        };
        const onOpen = () => {
            if (!open) previousFocus.current = document.activeElement as HTMLElement | null;
            changeOpen(true);
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
        };
    }, [open, changeOpen]);
    useEffect(() => {
        let active = true;
        const query = searchTerm.trim();
        if (!query || !open) {
            setStocks(initialStocks);
            setLoading(false);
            setFailed(false);
            return;
        }
        setLoading(true);
        setFailed(false);
        const timer = setTimeout(() => {
            void searchStocks(query)
                .then((result) => {
                    if (active) setStocks(result);
                })
                .catch(() => {
                    if (active) {
                        setFailed(true);
                        setStocks([]);
                    }
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
        }, 300);
        return () => {
            clearTimeout(timer);
            active = false;
        };
    }, [searchTerm, initialStocks, open]);
    const displayStocks = searchTerm.trim() ? stocks : stocks.slice(0, 10);
    if (!mounted) return null;
    return (
        <CommandDialog
            title={t('Search stocks')}
            description={t('Search by company or symbol')}
            open={open}
            onOpenChange={changeOpen}
            className="search-dialog"
            showCloseButton={false}
            onCloseAutoFocus={(event) => {
                const trigger = previousFocus.current;
                if (trigger?.isConnected && trigger.getClientRects().length) {
                    event.preventDefault();
                    trigger.focus();
                }
            }}
        >
            {/* 填写框 / 普通按钮：内缩圆角输入与独立关闭命中区；焦点线由完整填写框承载。 */}
            <div className="search-field">
                <CommandInput
                    data-testid="stock-search-input"
                    aria-label={t('Search stocks')}
                    aria-busy={loading}
                    value={searchTerm}
                    onValueChange={setSearchTerm}
                    placeholder={t('Search by company or symbol')}
                    className="search-input"
                />
                {loading && (
                    <LoadingIndicator small className="search-loader" />
                )}
                <DialogClose data-testid="stock-search-close" className="icon-btn search-close" aria-label={t('Close')}>
                    <X />
                </DialogClose>
            </div>
            {/* 下拉选择菜单：单一键盘/鼠标待选态；完整代码与市场类型按信息层级换行。 */}
            <CommandList className="search-list" label={t('Results')} aria-busy={loading}>
                {loading ? (
                    <p role="status" className="search-list-indicator">
                        {t('Searching')}
                    </p>
                ) : failed ? (
                    <p role="alert" className="notice is-error">
                        {t('Search is unavailable. Please try again.')}
                    </p>
                ) : displayStocks.length === 0 ? (
                    <p role="status" className="search-list-indicator">
                        {searchTerm.trim()
                            ? t('Nothing matches “{query}”', {
                                  query: searchTerm.trim(),
                              })
                            : t('No stocks available')}
                    </p>
                ) : (
                    <>
                        <p className="search-count">
                            {t(searchTerm.trim() ? 'Results' : 'Popular')}{' '}
                            <span className="num">
                                · {displayStocks.length}
                            </span>
                        </p>
                        {displayStocks.map((stock) => (
                            <CommandItem
                                unstyled
                                key={stock.symbol}
                                data-testid={`stock-search-result-${stock.symbol}`}
                                value={stock.symbol}
                                onSelect={() => {
                                    changeOpen(false);
                                    router.push(
                                        `/stocks/${encodeURIComponent(stock.symbol)}`
                                    );
                                }}
                                className="search-item-link"
                            >
                                <span className="search-item-copy">
                                    <span className="search-item-name">{stock.name}</span>
                                    <span className="search-item-details">
                                        <span className="search-item-symbol mono">{stock.symbol}</span>
                                        {(stock.exchange || stock.type) && <span className="search-item-market">
                                            {[stock.exchange, stock.type && t(stock.type)].filter(Boolean).join(' · ')}
                                        </span>}
                                    </span>
                                </span>
                                <ArrowUpRight
                                    className="search-item-arrow"
                                    aria-hidden="true"
                                />
                            </CommandItem>
                        ))}
                    </>
                )}
            </CommandList>
        </CommandDialog>
    );
}
