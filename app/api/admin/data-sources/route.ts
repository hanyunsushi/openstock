import {NextRequest,NextResponse} from 'next/server';
import {getSession} from '@/lib/better-auth/auth';
import {hasActiveAuthentikAdminClaim} from '@/lib/authentik';
import {privateHeaders,requireSameOrigin} from '@/lib/microfrontend-http';
import {publicDataSourceSettings,saveDataSourceSettings} from '@/lib/data-source-settings.server';
async function admin(){const session=await getSession();return session?.user&&hasActiveAuthentikAdminClaim(session.user.role,session.user.roleClaimExpiresAt)?session.user:null;}
export async function GET(){
    if(!await admin())return NextResponse.json({error:'Forbidden'},{status:403,headers:privateHeaders});
    try{return NextResponse.json(await publicDataSourceSettings(),{headers:privateHeaders});}catch{return NextResponse.json({error:'Unable to load data source settings.'},{status:503,headers:privateHeaders});}
}
export async function PUT(request:NextRequest){
    const forbidden=await requireSameOrigin();if(forbidden)return forbidden;
    const user=await admin();if(!user)return NextResponse.json({error:'Forbidden'},{status:403,headers:privateHeaders});
    let input;try{const text=await request.text();if(text.length>24000)throw Error();input=JSON.parse(text);}catch{return NextResponse.json({error:'Invalid data source settings.'},{status:400,headers:privateHeaders});}
    try{await saveDataSourceSettings(input,user.id);return NextResponse.json({success:true},{headers:privateHeaders});}
    catch(e){const message=e instanceof Error?e.message:'';const safe=['Invalid data source settings.','Invalid settings revision.','Invalid API key format.','Invalid data source.','Data source encryption is not configured.','Settings changed. Reload before saving.'];return NextResponse.json({error:safe.includes(message)?message:'Unable to save data source settings.'},{status:message.startsWith('Settings changed')?409:safe.includes(message)?400:503,headers:privateHeaders});}
}
