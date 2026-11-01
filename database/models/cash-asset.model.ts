import {Schema,model,models,type Model} from 'mongoose';
import type {CashAsset} from '@/lib/portfolio-history';
type StoredCash=CashAsset&{userId:string};
const schema=new Schema<StoredCash>({userId:{type:String,required:true,index:true},id:{type:String,required:true},name:{type:String,required:true,maxlength:80},currency:{type:String,required:true},amount:{type:Number,required:true,min:0,max:1e12,validate:Number.isFinite}},{timestamps:true});
schema.index({userId:1,id:1},{unique:true});
export const CashAssetModel:Model<StoredCash>=models.CashAsset||model<StoredCash>('CashAsset',schema);
