import type { Metadata } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import { cookies } from 'next/headers';
import { LOCALE_COOKIE, type Locale } from '@/lib/i18n';
import { LocaleProvider } from '@/components/LocaleProvider';
import { Analytics } from '@vercel/analytics/next';
import {Toaster} from "@/components/ui/sonner";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "OpenStock",
  description: "OpenStock is an open-source alternative to expensive market platforms. Track real-time prices, set personalized alerts, and explore detailed company insights — built openly, for everyone, forever free.",
};

export default async function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    const localeCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
    const locale: Locale = localeCookie === 'zh-CN' ? 'zh-CN' : 'en';

    return (
        <html lang={locale} className="dark">
            <body
                className={`${jakarta.variable} ${plexMono.variable} font-sans antialiased`}
            >
                <LocaleProvider initialLocale={locale}>
                    {children}
                    <Toaster />
                </LocaleProvider>
                <Analytics />
            </body>
        </html>
    );
}
