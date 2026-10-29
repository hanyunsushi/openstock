"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import LoadingIndicator from '@/components/LoadingIndicator';
import { Star } from "@/components/icons";
import { toast } from "sonner";
import { addToWatchlist, removeFromWatchlist } from "@/lib/actions/watchlist.actions";
import { cn } from "@/lib/utils";
import { useLocale } from '@/components/LocaleProvider';

interface WatchlistButtonProps {
    symbol: string;
    company: string;
    isInWatchlist: boolean;
    variant?: "button" | "icon";
    onWatchlistChange?: (symbol: string, added: boolean) => void;
}

const WatchlistButton = ({ symbol, company, isInWatchlist, variant = "button", onWatchlistChange }: WatchlistButtonProps) => {
    const router = useRouter();
    const { t } = useLocale();
    const [added, setAdded] = useState(isInWatchlist);
    const [loading, setLoading] = useState(false);

    const handleClick = async (e: React.MouseEvent) => {
        e.preventDefault(); // may sit inside a link

        const next = !added;
        setAdded(next); // optimistic
        setLoading(true);
        try {
            if (next) await addToWatchlist(symbol, company);
            else await removeFromWatchlist(symbol);
            toast.success(t(next ? '{symbol} added to watchlist' : '{symbol} removed from watchlist', { symbol }));
            onWatchlistChange?.(symbol, next);
            router.refresh(); // sidebar lists the watchlist from the layout
        } catch (error) {
            console.error("Watchlist action failed:", error);
            setAdded(!next);
            toast.error(t("Couldn’t update your watchlist"));
        } finally {
            setLoading(false);
        }
    };

    const label = t(added ? 'Remove {symbol} from watchlist' : 'Add {symbol} to watchlist', { symbol });

    if (variant === "icon") {
        return (
            <button data-testid={`watchlist-toggle-${symbol}`} type="button" onClick={handleClick} disabled={loading} aria-busy={loading} className={cn('icon-btn watch-toggle', added && 'is-on')} title={label} aria-label={label} aria-pressed={added}>
                {loading ? <LoadingIndicator small /> : <Star selected={added} />}
            </button>
        );
    }

    return (
        <button data-testid={`watchlist-toggle-${symbol}`} type="button" onClick={handleClick} disabled={loading} aria-busy={loading} className={cn('btn btn-ghost watch-toggle', added && 'is-on')} aria-pressed={added}>
            {loading ? <LoadingIndicator small /> : <Star selected={added} />}
            {t(added ? 'Watching' : 'Watch')}
        </button>
    );
};

export default WatchlistButton;
