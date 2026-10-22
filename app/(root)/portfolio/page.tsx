import { redirect } from 'next/navigation';
import Panel from '@/components/Panel';
import BinancePortfolio from '@/components/portfolio/BinancePortfolio';
import { getBinanceConnectionSummary } from '@/lib/actions/binance.actions';
import { getSession } from '@/lib/better-auth/auth';
import { translate } from '@/lib/i18n';
import { getLocale } from '@/lib/locale.server';

export const metadata = { title: 'Crypto portfolio | OpenStock' };

export default async function PortfolioPage() {
    const session = await getSession();
    if (!session?.user) redirect('/sign-in');
    const [connection, locale] = await Promise.all([getBinanceConnectionSummary(), getLocale()]);
    const t = (source: string) => translate(locale, source);

    return (
        <>
            <header className="page-head">
                <div>
                    <h1 className="page-title">{t('Crypto portfolio')}</h1>
                    <p className="page-sub">{t('Private Binance spot balances for your account')}</p>
                </div>
            </header>
            <Panel title={t('Binance Spot')} sub={connection ? `${t('Connected')} · ${connection.maskedApiKey}` : t('Not connected')}>
                <BinancePortfolio connected={Boolean(connection)} />
            </Panel>
        </>
    );
}
