import {Schema,model,models,type Model} from 'mongoose';
import type {DataSourcePolicy,SecretSource} from '@/lib/data-source-settings';
type StoredSource={key:string;revision:number;policy:DataSourcePolicy;secrets:Partial<Record<SecretSource,{ciphertext:string;iv:string;authTag:string}>>;updatedBy:string};
const schema=new Schema<StoredSource>({key:{type:String,required:true,unique:true},revision:{type:Number,required:true,default:0},policy:{type:Schema.Types.Mixed,required:true},secrets:{type:Schema.Types.Mixed,select:false,default:{}},updatedBy:{type:String,required:true}},{timestamps:true});
export const DataSourceSetting:Model<StoredSource>=models.DataSourceSetting||model<StoredSource>('DataSourceSetting',schema);
