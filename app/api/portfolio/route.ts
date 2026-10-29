import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { connectToDatabase } from '@/database/mongoose';
import { Holding } from '@/database/models/holding.model';
import { normalizeHoldingSymbol, parseHolding } from '@/lib/holdings';
import { getPortfolioSnapshot } from '@/lib/portfolio.server';
import { privateHeaders, requireSameOrigin } from '@/lib/microfrontend-http';
export async function GET() {
    const session=await getSession();
    if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    try {return NextResponse.json(await getPortfolioSnapshot(session.user.id),{headers:privateHeaders});}
    catch {return NextResponse.json({error:'Unable to load holdings.'},{status:503,headers:privateHeaders});}
}
export async function PUT(request:NextRequest) {
    const forbidden=await requireSameOrigin();if(forbidden)return forbidden;
    const session=await getSession();
    if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    let holding;
    try {holding=parseHolding(await request.json());}
    catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Invalid holding.'},{status:400,headers:privateHeaders});}
    try {
        await connectToDatabase();
        await Holding.findOneAndUpdate({userId:session.user.id,symbol:holding.symbol},{$set:holding},{upsert:true,runValidators:true});
        return NextResponse.json({success:true},{headers:privateHeaders});
    }catch{return NextResponse.json({error:'Unable to save holding.'},{status:503,headers:privateHeaders});}
}
export async function DELETE(request:NextRequest) {
    const forbidden=await requireSameOrigin();if(forbidden)return forbidden;
    const session=await getSession();
    if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    let symbol;
    try {symbol=normalizeHoldingSymbol(request.nextUrl.searchParams.get('symbol')??'');}
    catch {return NextResponse.json({error:'Invalid symbol.'},{status:400,headers:privateHeaders});}
    try {
        await connectToDatabase();await Holding.deleteOne({userId:session.user.id,symbol});
        return NextResponse.json({success:true},{headers:privateHeaders});
    }catch{return NextResponse.json({error:'Unable to remove holding.'},{status:503,headers:privateHeaders});}
}
