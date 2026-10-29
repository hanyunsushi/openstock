'use client';

import { useState } from 'react';
import LoadingIndicator from '@/components/LoadingIndicator';
import { ShieldCheck } from '@/components/icons';
import { signInWithAuthentik } from '@/lib/actions/auth.actions';
import { useLocale } from '@/components/LocaleProvider';

export default function AuthentikSignInButton() {
    const { t } = useLocale();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');

    const startSignIn = async () => {
        setPending(true);
        setError('');
        try {
            const result = await signInWithAuthentik();
            if (!result.success) {
                setError(t(result.error));
                setPending(false);
                return;
            }
            window.location.assign(result.url);
        } catch {
            setError(t('Unable to start single sign-on. Try again or contact the administrator.'));
            setPending(false);
        }
    };

    return (
        <div className="flex flex-col gap-3">
            <button
                data-testid="authentik-sign-in"
                type="button"
                onClick={startSignIn}
                disabled={pending}
                className="btn btn-primary w-full"
            >
                {pending ? <LoadingIndicator small /> : <ShieldCheck />}
                {pending ? t('Redirecting to Authentik…') : t('Continue with Authentik')}
            </button>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        </div>
    );
}
