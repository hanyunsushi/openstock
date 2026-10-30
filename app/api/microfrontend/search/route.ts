import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { searchStocks } from '@/lib/actions/finnhub.actions';

export async function GET(request: NextRequest) {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
    const query = (request.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 80);
    try {
        const results = await searchStocks(query);
        return NextResponse.json(results.slice(0, 20), { headers: { 'Cache-Control': 'private, no-store' } });
    } catch {
        return NextResponse.json({error:'Search temporarily unavailable'}, {status:503, headers:{'Cache-Control':'private, no-store'}});
    }
}
