import { NextRequest, NextResponse } from 'next/server';
import { requireSameOrigin } from '@/lib/microfrontend-http';
import { getSession } from '@/lib/better-auth/auth';
import { addToWatchlist, getUserWatchlist, removeFromWatchlist } from '@/lib/actions/watchlist.actions';
import { getWatchlistData } from '@/lib/actions/finnhub.actions';

const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0' };

export async function GET() {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders });
    const items = await getUserWatchlist();
    const rows = await getWatchlistData(items.map((item: { symbol: string }) => item.symbol));
    return NextResponse.json({ items, rows }, { headers: privateHeaders });
}

export async function POST(request: NextRequest) {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders });
    const input = await request.json().catch(() => null) as { symbol?: unknown; company?: unknown } | null;
    if (typeof input?.symbol !== 'string' || !/^[A-Z0-9.:\-]{1,20}$/i.test(input.symbol)
        || typeof input.company !== 'string' || input.company.length > 120) {
        return NextResponse.json({ error: 'Invalid watchlist item.' }, { status: 400, headers: privateHeaders });
    }
    await addToWatchlist(input.symbol, input.company);
    return NextResponse.json({ success: true }, { headers: privateHeaders });
}

export async function DELETE(request: NextRequest) {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders });
    const symbol = request.nextUrl.searchParams.get('symbol') ?? '';
    if (!/^[A-Z0-9.:\-]{1,20}$/i.test(symbol)) return NextResponse.json({ error: 'Invalid symbol.' }, { status: 400, headers: privateHeaders });
    await removeFromWatchlist(symbol);
    return NextResponse.json({ success: true }, { headers: privateHeaders });
}
