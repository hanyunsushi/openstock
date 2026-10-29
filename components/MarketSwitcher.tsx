'use client';

import Link from "next/link";
import { MARKETS, MARKET_COOKIE, type MarketId } from "@/lib/markets";
import { cn } from "@/lib/utils";
import { useLocale } from '@/components/LocaleProvider';
import FollowingSurface from '@/components/motion/FollowingSurface';

// Market chips for the dashboard. The choice is remembered in a cookie so the server renders it next time.
export default function MarketSwitcher({ active, openIds }: { active: MarketId; openIds: MarketId[] }) {
    const { t } = useLocale();
    const remember = (id: MarketId) => {
        document.cookie = `${MARKET_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
    };

    return (
        <FollowingSurface as="nav" label={t('Markets')} className="market-switch" selected={active}>
            {MARKETS.map((m) => {
                const selected = m.id === active;
                const open = openIds.includes(m.id);
                return (
                    <Link
                        data-testid={`market-${m.id}`}
                        key={m.id}
                        data-follow-key={m.id}
                        href={`/dashboard?market=${m.id}`}
                        onClick={() => remember(m.id)}
                        aria-current={selected ? 'page' : undefined}
                        className={cn('market-option', selected && 'is-active')}
                    >
                        <span className={cn('status-dot', open && 'is-open')} title={t(open ? 'Open now' : 'Closed now')} />
                        {t(m.name)}
                    </Link>
                );
            })}
        </FollowingSurface>
    );
}
