import { Schema,model,models,type Model } from 'mongoose';
import type { MarketColorScheme } from '@/lib/market-colors';
import {DISPLAY_CURRENCIES,type DisplayCurrency} from '@/lib/currency';
type Preference={userId:string;marketColors:MarketColorScheme;displayCurrency:DisplayCurrency};
const schema=new Schema<Preference>({userId:{type:String,required:true,unique:true},marketColors:{type:String,enum:['red-up','green-up'],default:'red-up'},displayCurrency:{type:String,enum:['native',...DISPLAY_CURRENCIES],default:'native'}},{timestamps:true});
export const MarketPreference:Model<Preference>=models.MarketPreference||model<Preference>('MarketPreference',schema);
