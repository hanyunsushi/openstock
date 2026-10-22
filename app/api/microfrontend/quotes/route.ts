import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { getLiveQuotes } from '@/lib/actions/finnhub.actions';

const MAX_SYMBOLS = 25;
const SYMBOL_PATTERN = /^[A-Z0-9.:\-]{1,20}$/;

export async function GET(request: NextRequest) {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
    const symbols = [...new Set((request.nextUrl.searchParams.get('symbols') ?? '')
        .split(',').map(symbol => symbol.trim().toUpperCase()).filter(symbol => SYMBOL_PATTERN.test(symbol)))].slice(0, MAX_SYMBOLS);
    return NextResponse.json(await getLiveQuotes(symbols), { headers: { 'Cache-Control': 'private, no-store' } });
}
