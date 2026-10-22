import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { createAlert, deleteAlert } from '@/lib/actions/alert.actions';
import { privateHeaders, requireSameOrigin } from '@/lib/microfrontend-http';
export async function POST(request:NextRequest) {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    if (!(await getSession())?.user) return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    const body = await request.json().catch(() => null);
    if (!body) return NextResponse.json({error:'Invalid alert.'},{status:400,headers:privateHeaders});
    try { return NextResponse.json(await createAlert(body),{headers:privateHeaders}); }
    catch { return NextResponse.json({error:'Unable to create alert.'},{status:400,headers:privateHeaders}); }
}
export async function DELETE(request:NextRequest) {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    if (!(await getSession())?.user) return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    const id = request.nextUrl.searchParams.get('id') ?? '';
    if (!/^[a-f0-9]{24}$/i.test(id)) return NextResponse.json({error:'Invalid alert.'},{status:400,headers:privateHeaders});
    return NextResponse.json(await deleteAlert(id),{headers:privateHeaders});
}
