import {NextRequest,NextResponse} from 'next/server';
import {getSession} from '@/lib/better-auth/auth';
import {privateHeaders} from '@/lib/microfrontend-http';
import {HISTORY_RANGES,type HistoryRange} from '@/lib/portfolio-history';
import {getPortfolioHistory} from '@/lib/portfolio-history.server';
export async function GET(request:NextRequest){
    const session=await getSession();if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    const range=request.nextUrl.searchParams.get('range')??'month';
    if(!HISTORY_RANGES.includes(range as HistoryRange))return NextResponse.json({error:'Invalid time range.'},{status:400,headers:privateHeaders});
    try{return NextResponse.json(await getPortfolioHistory(session.user.id,range as HistoryRange),{headers:privateHeaders});}
    catch{return NextResponse.json({error:'Unable to load asset history.'},{status:503,headers:privateHeaders});}
}
