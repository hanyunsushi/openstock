import { NextRequest,NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { MarketPreference } from '@/database/models/market-preference.model';
import { connectToDatabase } from '@/database/mongoose';
import { privateHeaders,requireSameOrigin } from '@/lib/microfrontend-http';
import { MARKET_COLOR_COOKIE,parseMarketColors } from '@/lib/market-colors';
export async function GET(){
    const session=await getSession();if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    try{await connectToDatabase();const preference=await MarketPreference.findOne({userId:session.user.id}).lean();return NextResponse.json({marketColors:parseMarketColors(preference?.marketColors)},{headers:privateHeaders});}
    catch{return NextResponse.json({error:'Unable to load preferences.'},{status:503,headers:privateHeaders});}
}
export async function PUT(request:NextRequest){
    const forbidden=await requireSameOrigin();if(forbidden)return forbidden;
    const session=await getSession();if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    const body=await request.json().catch(()=>null);
    if(!body||!['red-up','green-up'].includes(body.marketColors))return NextResponse.json({error:'Invalid market colors.'},{status:400,headers:privateHeaders});
    try{
        await connectToDatabase();await MarketPreference.findOneAndUpdate({userId:session.user.id},{$set:{marketColors:body.marketColors}},{upsert:true,runValidators:true});
        const response=NextResponse.json({marketColors:body.marketColors},{headers:privateHeaders});
        response.cookies.set(MARKET_COLOR_COOKIE,body.marketColors,{path:'/',maxAge:31536000,sameSite:'lax',secure:request.nextUrl.protocol==='https:'});return response;
    }catch{return NextResponse.json({error:'Unable to save preferences.'},{status:503,headers:privateHeaders});}
}
