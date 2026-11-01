import {NextRequest,NextResponse} from 'next/server';
import {getSession} from '@/lib/better-auth/auth';
import {privateHeaders,requireSameOrigin} from '@/lib/microfrontend-http';
import {connectToDatabase} from '@/database/mongoose';
import {CashAssetModel} from '@/database/models/cash-asset.model';
import {parseCashAsset} from '@/lib/portfolio-history';
export async function PUT(request:NextRequest){
    const forbidden=await requireSameOrigin();if(forbidden)return forbidden;
    const session=await getSession();if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    let cash;try{cash=parseCashAsset(await request.json());}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Invalid cash asset.'},{status:400,headers:privateHeaders});}
    try{
        await connectToDatabase();
        if(await CashAssetModel.countDocuments({userId:session.user.id})>=100&&!await CashAssetModel.exists({userId:session.user.id,id:cash.id}))return NextResponse.json({error:'Cash account limit reached.'},{status:422,headers:privateHeaders});
        await CashAssetModel.findOneAndUpdate({userId:session.user.id,id:cash.id},{$set:cash},{upsert:true,runValidators:true});
        return NextResponse.json({success:true},{headers:privateHeaders});
    }catch{return NextResponse.json({error:'Unable to save cash asset.'},{status:503,headers:privateHeaders});}
}
export async function DELETE(request:NextRequest){
    const forbidden=await requireSameOrigin();if(forbidden)return forbidden;
    const session=await getSession();if(!session?.user)return NextResponse.json({error:'Unauthorized'},{status:401,headers:privateHeaders});
    const id=request.nextUrl.searchParams.get('id')??'';
    if(!/^cash-[a-f0-9-]{36}$/.test(id))return NextResponse.json({error:'Invalid cash asset.'},{status:400,headers:privateHeaders});
    try{await connectToDatabase();await CashAssetModel.deleteOne({userId:session.user.id,id});return NextResponse.json({success:true},{headers:privateHeaders});}
    catch{return NextResponse.json({error:'Unable to remove cash asset.'},{status:503,headers:privateHeaders});}
}
