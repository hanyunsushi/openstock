'use client';

import { RefreshCw } from '@/components/icons';
import { useLocale } from '@/components/LocaleProvider';

export default function RefreshButton({
    loading,
    onRefresh,
    label,
    testId,
}: {
    loading: boolean;
    onRefresh: () => void;
    label: string;
    testId: string;
}) {
    const { t } = useLocale();
    return (
        <button
            type="button"
            data-testid={testId}
            className="icon-btn refresh-button"
            disabled={loading}
            aria-busy={loading}
            aria-label={t(label)}
            title={t(label)}
            onClick={onRefresh}
        >
            <RefreshCw selected={loading} aria-hidden="true" />
        </button>
    );
}
