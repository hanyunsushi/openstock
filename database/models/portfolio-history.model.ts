import {Schema,model,models,type Model} from 'mongoose';
import type {HistoryPoint} from '@/lib/portfolio-history';
type StoredPoint={userId:string;bucket:string;capturedAt:Date;point:HistoryPoint};
const schema=new Schema<StoredPoint>({userId:{type:String,required:true},bucket:{type:String,required:true},capturedAt:{type:Date,required:true},point:{type:Schema.Types.Mixed,required:true}},{versionKey:false});
schema.index({userId:1,bucket:1},{unique:true});schema.index({userId:1,capturedAt:1});schema.index({capturedAt:1},{expireAfterSeconds:400*86400});
export const PortfolioHistoryModel:Model<StoredPoint>=models.PortfolioHistory||model<StoredPoint>('PortfolioHistory',schema);
