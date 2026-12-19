import type { Metadata } from "next";
import { cookies } from 'next/headers';
import { LOCALE_COOKIE, type Locale } from '@/lib/i18n';
import { LocaleProvider } from '@/components/LocaleProvider';
import {MarketPreferencesProvider} from '@/components/MarketPreferencesProvider';
import {MARKET_COLOR_COOKIE,parseMarketColors} from '@/lib/market-colors';
import {DISPLAY_CURRENCY_COOKIE,parseDisplayCurrency} from '@/lib/currency';
import { Analytics } from '@vercel/analytics/next';
import {Toaster} from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenStock",
  description: "OpenStock is an open-source alternative to expensive market platforms. Track real-time prices, set personalized alerts, and explore detailed company insights — built openly, for everyone, forever free.",
};

export default async function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    const cookieStore=await cookies();
    const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
    const locale: Locale = localeCookie === 'zh-CN' ? 'zh-CN' : 'en';

    return (
        <html lang={locale}>
            <body className="font-sans antialiased">
                <LocaleProvider initialLocale={locale}>
                    <MarketPreferencesProvider initialScheme={parseMarketColors(cookieStore.get(MARKET_COLOR_COOKIE)?.value)} initialCurrency={parseDisplayCurrency(cookieStore.get(DISPLAY_CURRENCY_COOKIE)?.value)}>
                    {children}
                    <Toaster />
                    </MarketPreferencesProvider>
                </LocaleProvider>
                {process.env.VERCEL === "1" && <Analytics />}
            </body>
        </html>
    );
}
