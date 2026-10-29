import { ShieldAlert } from '@/components/icons';
import AuthentikSignInButton from '@/components/forms/AuthentikSignInButton';
import { isAuthentikConfigured } from '@/lib/better-auth/auth';
import { translate } from '@/lib/i18n';
import { getLocale } from '@/lib/locale.server';

export default async function SignInPage() {
    const locale = await getLocale();
    const t = (source: string) => translate(locale, source);

    if (!isAuthentikConfigured) {
        return (
            <section className="flex flex-col gap-4">
                <h1 className="form-title">{t('Single sign-on is not configured')}</h1>
                <div className="notice is-warning">
                    <ShieldAlert selected className="mt-0.5 size-5 flex-none text-warn" />
                    <p>{t('Configure the Authentik OIDC discovery URL, client ID and client secret on the server. Local password and social sign-in are disabled.')}</p>
                </div>
            </section>
        );
    }

    return (
        <section className="flex flex-col gap-4">
            <h1 className="form-title">{t('Sign in to OpenStock')}</h1>
            <p className="mb-3 text-faint">{t('Continue with your Authentik account.')}</p>
            <AuthentikSignInButton />
        </section>
    );
}
