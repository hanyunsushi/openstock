import { Schema,model,models,type Model } from 'mongoose';
import type { MarketColorScheme } from '@/lib/market-colors';
type Preference={userId:string;marketColors:MarketColorScheme};
const schema=new Schema<Preference>({userId:{type:String,required:true,unique:true},marketColors:{type:String,enum:['red-up','green-up'],default:'red-up'}},{timestamps:true});
export const MarketPreference:Model<Preference>=models.MarketPreference||model<Preference>('MarketPreference',schema);
