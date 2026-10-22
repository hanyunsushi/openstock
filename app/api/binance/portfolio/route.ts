import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/database/mongoose';
import { BinanceConnection } from '@/database/models/binance-connection.model';
import { getBinancePortfolio } from '@/lib/binance';
import { getSession } from '@/lib/better-auth/auth';

const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0' };

export async function GET() {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders });

    try {
        await connectToDatabase();
        const connection = await BinanceConnection.findOne({ userId: session.user.id })
            .select('+ciphertext +iv +authTag version')
            .lean();
        if (!connection) return NextResponse.json({ error: 'Binance is not connected.' }, { status: 404, headers: privateHeaders });

        const portfolio = await getBinancePortfolio(connection, session.user.id);
        return NextResponse.json(portfolio, { headers: privateHeaders });
    } catch (error) {
        const message = error instanceof Error && /^(Binance|Could not reach|Stored Binance|Unsupported Binance|This API key|Enable reading permission)/.test(error.message)
            ? error.message
            : 'Binance portfolio is temporarily unavailable.';
        return NextResponse.json({ error: message }, { status: 502, headers: privateHeaders });
    }
}
