import { NextRequest, NextResponse } from 'next/server';
import { requireSameOrigin } from '@/lib/microfrontend-http';
import { getSession } from '@/lib/better-auth/auth';
import { getBinanceConnectionSummary, saveBinanceConnection, disconnectBinance } from '@/lib/actions/binance.actions';

const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0' };

export async function GET() {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders });
    return NextResponse.json({
        connection: await getBinanceConnectionSummary(),
        encryptionConfigured: /^[a-f0-9]{64}$/i.test(process.env.BINANCE_CREDENTIALS_ENCRYPTION_KEY ?? ''),
    }, { headers: privateHeaders });
}

export async function POST(request: NextRequest) {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders });
    const result = await saveBinanceConnection(await request.json().catch(() => null));
    return NextResponse.json(result, { status: result.success ? 200 : 400, headers: privateHeaders });
}

export async function DELETE() {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders });
    const result = await disconnectBinance();
    return NextResponse.json(result, { status: result.success ? 200 : 500, headers: privateHeaders });
}
