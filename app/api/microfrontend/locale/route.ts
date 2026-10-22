import { NextRequest, NextResponse } from 'next/server';
import { LOCALE_COOKIE, type Locale } from '@/lib/i18n';
import { requireSameOrigin } from '@/lib/microfrontend-http';

export async function POST(request: NextRequest) {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    const body = await request.json().catch(() => null) as { locale?: string } | null;
    const locale: Locale = body?.locale === 'zh-CN' ? 'zh-CN' : 'en';
    const response = NextResponse.json({ locale });
    response.cookies.set(LOCALE_COOKIE, locale, {
        httpOnly: false,
        sameSite: 'lax',
        secure: request.nextUrl.protocol === 'https:',
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
    });
    return response;
}
