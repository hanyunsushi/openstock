import { NextRequest,NextResponse } from 'next/server';
import { getSession } from '@/lib/better-auth/auth';
import { MarketPreference } from '@/database/models/market-preference.model';
import { connectToDatabase } from '@/database/mongoose';
import { privateHeaders,requireSameOrigin } from '@/lib/microfrontend-http';
import { MARKET_COLOR_COOKIE,parseMarketColors } from '@/lib/market-colors';
import {DISPLAY_CURRENCY_COOKIE,isDisplayCurrency,parseDisplayCurrency} from '@/lib/currency';
export async function GET(){
    const session=await getSession();if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    try{await connectToDatabase();const preference=await MarketPreference.findOne({userId:session.user.id}).lean();return NextResponse.json({marketColors:parseMarketColors(preference?.marketColors),displayCurrency:parseDisplayCurrency(preference?.displayCurrency)},{headers:privateHeaders});}
    catch{return NextResponse.json({error:'Unable to load preferences.'},{status:503,headers:privateHeaders});}
}
export async function PUT(request:NextRequest){
    const forbidden=await requireSameOrigin();if(forbidden)return forbidden;
    const session=await getSession();if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    const body=await request.json().catch(()=>null);
    if(!body||typeof body!=='object'||Array.isArray(body)||(!Object.hasOwn(body,'marketColors')&&!Object.hasOwn(body,'displayCurrency')))return NextResponse.json({error:'Invalid preferences.'},{status:400,headers:privateHeaders});
    if(Object.hasOwn(body,'marketColors')&&!['red-up','green-up'].includes(body.marketColors))return NextResponse.json({error:'Invalid market colors.'},{status:400,headers:privateHeaders});
    if(Object.hasOwn(body,'displayCurrency')&&!isDisplayCurrency(body.displayCurrency))return NextResponse.json({error:'Invalid display currency.'},{status:400,headers:privateHeaders});
    const patch={...(Object.hasOwn(body,'marketColors')?{marketColors:body.marketColors}:{}),...(Object.hasOwn(body,'displayCurrency')?{displayCurrency:body.displayCurrency}:{})};
    try{
        await connectToDatabase();await MarketPreference.findOneAndUpdate({userId:session.user.id},{$set:patch},{upsert:true,runValidators:true});
        const response=NextResponse.json(patch,{headers:privateHeaders});
        const options={path:'/',maxAge:31536000,sameSite:'lax' as const,secure:request.nextUrl.protocol==='https:'};
        if(patch.marketColors)response.cookies.set(MARKET_COLOR_COOKIE,patch.marketColors,options);
        if(patch.displayCurrency)response.cookies.set(DISPLAY_CURRENCY_COOKIE,patch.displayCurrency,options);
        return response;
    }catch{return NextResponse.json({error:'Unable to save preferences.'},{status:503,headers:privateHeaders});}
}
