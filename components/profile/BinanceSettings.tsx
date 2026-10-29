'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import LoadingIndicator from '@/components/LoadingIndicator';
import { KeyRound, Link2Off } from '@/components/icons';
import { toast } from 'sonner';
import {
    disconnectBinance,
    saveBinanceConnection,
} from '@/lib/actions/binance.actions';
import { useLocale } from '@/components/LocaleProvider';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

type ConnectionSummary = {
    maskedApiKey: string;
    lastVerifiedAt: string;
} | null;

const PROVIDER_ERRORS: Record<string, string> = {
    'Enter a Binance API key and secret.':
        'Enter a Binance API key and secret.',
    'The Binance API key format is invalid.':
        'The Binance API key format is invalid.',
    'The Binance API secret format is invalid.':
        'The Binance API secret format is invalid.',
    'Binance credential encryption is not configured.':
        'The server administrator must configure BINANCE_CREDENTIALS_ENCRYPTION_KEY before Binance keys can be stored.',
    'Binance rejected this key. Check API permissions and IP restrictions.':
        'Binance rejected this key. Check API permissions and IP restrictions.',
    'Enable reading permission for this Binance API key.':
        'Enable reading permission for this Binance API key.',
    'This API key has trading, transfer, or withdrawal permissions. Create a read-only key with those permissions disabled.':
        'This API key has trading, transfer, or withdrawal permissions. Create a read-only key with those permissions disabled.',
    'This API key has write or unrecognized permissions. Create a read-only key with all trading, transfer, and withdrawal permissions disabled.':
        'This API key has write or unrecognized permissions. Create a read-only key with all trading, transfer, and withdrawal permissions disabled.',
    'Binance rate limit reached. Wait before retrying.':
        'Binance rate limit reached. Wait before retrying.',
    'Binance is temporarily unavailable.':
        'Binance is temporarily unavailable.',
    'Could not reach Binance. Check the server network and try again.':
        'Could not reach Binance. Check the server network and try again.',
    'Unsupported Binance credential format.':
        'Stored Binance credentials could not be decrypted.',
    'Stored Binance credentials could not be decrypted.':
        'Stored Binance credentials could not be decrypted.',
    'Binance could not verify this read-only API key.':
        'Binance could not verify this read-only API key.',
};

export default function BinanceSettings({
    connection,
    encryptionConfigured,
}: {
    connection: ConnectionSummary;
    encryptionConfigured: boolean;
}) {
    const router = useRouter();
    const { locale, t } = useLocale();
    const localizeError = (error: string) =>
        t(
            PROVIDER_ERRORS[error] ??
                'Binance could not verify this read-only API key.'
        );
    const [apiKey, setApiKey] = useState('');
    const [apiSecret, setApiSecret] = useState('');
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const [confirmDisconnect, setConfirmDisconnect] = useState(false);
    const disconnectRef = useRef<HTMLButtonElement>(null);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setPending(true);
        setError('');
        try {
            const result = await saveBinanceConnection({ apiKey, apiSecret });
            if (!result.success) {
                setError(localizeError(result.error));
                return;
            }
            setApiKey('');
            setApiSecret('');
            toast.success(
                t(
                    connection
                        ? 'Binance key updated'
                        : 'Binance account connected'
                )
            );
            router.refresh();
        } catch {
            setError(t('Unable to verify the Binance read-only key.'));
        } finally {
            setPending(false);
        }
    };

    const onDisconnect = async () => {
        setPending(true);
        setError('');
        try {
            const result = await disconnectBinance();
            if (!result.success) {
                setError(t(result.error));
                return;
            }
            toast.success(t('Binance account disconnected'));
            setConfirmDisconnect(false);
            router.refresh();
        } catch {
            setError(t('Could not disconnect this Binance account.'));
        } finally {
            setPending(false);
        }
    };

    return (
        <div className="flex flex-col gap-4 form-body">
            {connection && (
                <div className="flex min-w-0 items-center gap-3 rounded-xl bg-side p-3">
                    <span className="bento-ico">
                        <KeyRound />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">
                            {connection.maskedApiKey}
                        </p>
                        <p className="text-xs text-faint">
                            {t('Read-only key verified')}{' '}
                            {new Date(connection.lastVerifiedAt).toLocaleString(
                                locale === 'zh-CN' ? 'zh-CN' : 'en-US'
                            )}
                        </p>
                    </div>
                    <button
                        ref={disconnectRef}
                        data-testid="binance-disconnect"
                        type="button"
                        disabled={pending}
                        aria-busy={pending}
                        onClick={() => setConfirmDisconnect(true)}
                        className="icon-btn"
                        title={t('Disconnect Binance')}
                        aria-label={t('Disconnect Binance')}
                    >
                        <Link2Off />
                    </button>
                </div>
            )}
            <Dialog
                open={confirmDisconnect}
                onOpenChange={(next) => {
                    if (!pending) setConfirmDisconnect(next);
                }}
            >
                <DialogContent
                    className="confirmation-dialog"
                    showCloseButton={!pending}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        disconnectRef.current?.focus();
                    }}
                >
                    <DialogTitle>{t('Disconnect Binance')}</DialogTitle>
                    <DialogDescription>
                        {t('Disconnect Binance and remove the stored API key?')}
                    </DialogDescription>
                    {error && (
                        <p role="alert" className="notice is-error">
                            {t(error)}
                        </p>
                    )}
                    <div className="flex justify-end gap-3">
                        <button
                            data-testid="binance-disconnect-cancel"
                            type="button"
                            disabled={pending}
                            className="btn btn-ghost"
                            onClick={() => setConfirmDisconnect(false)}
                        >
                            {t('Cancel')}
                        </button>
                        <button
                            data-testid="binance-disconnect-confirm"
                            type="button"
                            disabled={pending}
                            aria-busy={pending}
                            className="btn btn-primary"
                            onClick={() => void onDisconnect()}
                        >
                            {pending && <LoadingIndicator small />}
                            {t('Disconnect Binance')}
                        </button>
                    </div>
                </DialogContent>
            </Dialog>

            {!encryptionConfigured ? (
                <p className="notice is-warning">
                    {t(
                        'The server administrator must configure BINANCE_CREDENTIALS_ENCRYPTION_KEY before Binance keys can be stored.'
                    )}
                </p>
            ) : (
                <form
                    data-testid="binance-credentials-form"
                    onSubmit={onSubmit}
                    className="flex flex-col gap-3"
                >
                    <label
                        className="flex flex-col gap-1.5 text-sm font-semibold"
                        htmlFor="binance-api-key"
                    >
                        {t('API key')}
                        <input
                            data-testid="binance-api-key"
                            id="binance-api-key"
                            autoComplete="off"
                            spellCheck={false}
                            type="password"
                            value={apiKey}
                            onChange={(event) => setApiKey(event.target.value)}
                            required
                            minLength={16}
                            maxLength={256}
                            className="form-input mono"
                        />
                    </label>
                    <label
                        className="flex flex-col gap-1.5 text-sm font-semibold"
                        htmlFor="binance-api-secret"
                    >
                        {t('API secret')}
                        <input
                            data-testid="binance-api-secret"
                            id="binance-api-secret"
                            autoComplete="new-password"
                            spellCheck={false}
                            type="password"
                            value={apiSecret}
                            onChange={(event) =>
                                setApiSecret(event.target.value)
                            }
                            required
                            minLength={16}
                            maxLength={256}
                            className="form-input mono"
                        />
                    </label>
                    {error && (
                        <p role="alert" className="notice is-error">
                            {t(error)}
                        </p>
                    )}
                    <button
                        data-testid="binance-connect"
                        type="submit"
                        disabled={pending || !apiKey || !apiSecret}
                        aria-busy={pending}
                        className="btn btn-primary self-start"
                    >
                        {pending && <LoadingIndicator small />}
                        {pending
                            ? t('Verifying…')
                            : t(
                                  connection
                                      ? 'Verify and update key'
                                      : 'Verify and connect'
                              )}
                    </button>
                </form>
            )}

            <p className="text-[13px] leading-relaxed text-faint">
                {t(
                    'Use a dedicated Binance API key with read permission only. Disable spot/futures trading, transfers and withdrawals, and restrict the key to this server’s IP. The secret is encrypted on the server, never shown again, and is removed when disconnected.'
                )}
            </p>
        </div>
    );
}
