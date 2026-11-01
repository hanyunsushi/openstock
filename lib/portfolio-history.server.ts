import {PortfolioHistoryModel} from '@/database/models/portfolio-history.model';
import {connectToDatabase} from '@/database/mongoose';
import {historyPoint,rangeStart,sampleHistory,type HistoryRange,type PortfolioHistory} from '@/lib/portfolio-history';
import type {PortfolioSnapshot} from '@/lib/holdings';

export async function recordPortfolioSnapshot(userId:string,snapshot:PortfolioSnapshot,event=false){
    await connectToDatabase();
    const point=historyPoint(snapshot),bucket=event?`event:${snapshot.asOf}`:snapshot.asOf.slice(0,13);
    const previous=await PortfolioHistoryModel.findOne({userId,bucket}).select('point -_id').lean();
    if(previous?.point.composition!==undefined&&previous.point.composition!==point.composition){
        await PortfolioHistoryModel.updateOne({userId,bucket:`event:${previous.point.at}`},{$setOnInsert:{capturedAt:new Date(previous.point.at),point:previous.point}},{upsert:true});
        await PortfolioHistoryModel.updateOne({userId,bucket:`event:${point.at}`},{$setOnInsert:{capturedAt:new Date(point.at),point}},{upsert:true});
    }
    // A partial provider response never replaces a complete observation in the same hour.
    if(point.complete)await PortfolioHistoryModel.updateOne({userId,bucket},{$set:{capturedAt:new Date(snapshot.asOf),point}},{upsert:true});
    else {await PortfolioHistoryModel.updateOne({userId,bucket,'point.complete':{$ne:true}},{$set:{capturedAt:new Date(snapshot.asOf),point}});await PortfolioHistoryModel.updateOne({userId,bucket},{$setOnInsert:{capturedAt:new Date(snapshot.asOf),point}},{upsert:true});}
}
export async function getPortfolioHistory(userId:string,range:HistoryRange,now=new Date()):Promise<PortfolioHistory>{
    await connectToDatabase();
    const [rows,first]=await Promise.all([
        PortfolioHistoryModel.find({userId,capturedAt:{$gte:rangeStart(range,now),$lte:now}}).select('point -_id').sort({capturedAt:-1}).limit(12000).lean(),
        PortfolioHistoryModel.findOne({userId}).select('capturedAt -_id').sort({capturedAt:1}).lean(),
    ]);
    return {range,points:sampleHistory([...new Map(rows.reverse().map(r=>[r.point.at,r.point] as const)).values()]),startedAt:first?.capturedAt?.toISOString()??null,asOf:now.toISOString()};
}
