import {NextResponse} from 'next/server';
import {getSession} from '@/lib/better-auth/auth';
import {getExchangeRates} from '@/lib/exchange-rates.server';
import {privateHeaders} from '@/lib/microfrontend-http';
export async function GET(){
    const session=await getSession();
    if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    try{return NextResponse.json(await getExchangeRates(),{headers:privateHeaders});}
    catch{return NextResponse.json({error:'Exchange rates unavailable.'},{status:503,headers:privateHeaders});}
}
