import {NextRequest,NextResponse} from 'next/server';
import {getSession} from '@/lib/better-auth/auth';
import {logoInstrument} from '@/lib/asset-logo';
import {resolveAssetLogo} from '@/lib/asset-logo.server';
import {privateHeaders} from '@/lib/microfrontend-http';
export const runtime='nodejs';
export async function GET(req:NextRequest){
    const session=await getSession();
    if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    const symbol=req.nextUrl.searchParams.get('symbol')??'';
    if(!logoInstrument(symbol))return NextResponse.json({error:'Unsupported listing'},{status:400,headers:privateHeaders});
    const logo=await resolveAssetLogo(symbol,req.nextUrl.searchParams.get('source')??undefined);
    return NextResponse.json(logo??{error:'Logo unavailable'},{status:logo?200:404,headers:privateHeaders});
}
