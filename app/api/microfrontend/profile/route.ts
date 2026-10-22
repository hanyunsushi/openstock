import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { updateProfile } from '@/lib/actions/profile.actions';
import { privateHeaders, requireSameOrigin } from '@/lib/microfrontend-http';
export async function POST(request:NextRequest) {
    const forbidden = await requireSameOrigin();
    if (forbidden) return forbidden;
    if (!(await getSession())?.user) return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    const body = await request.json().catch(() => null);
    if (!body || !['name','country','investmentGoals','riskTolerance','preferredIndustry'].every(key => typeof body[key] === 'string')) return NextResponse.json({error:'Invalid profile.'},{status:400,headers:privateHeaders});
    return NextResponse.json(await updateProfile(body), {headers:privateHeaders});
}
