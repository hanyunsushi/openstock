import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {connectToDatabase} from '@/database/mongoose';
import {DataSourceSetting} from '@/database/models/data-source-setting.model';
import {SECRET_SOURCES,parseDataSourcePolicy,parseSourceSecret,type SecretSource,type DataSourcePolicy,type DataSourceSettings} from '@/lib/data-source-settings';
const envNames:Record<SecretSource,string>={finnhub:'FINNHUB_API_KEYS',adanos:'ADANOS_API_KEY',gemini:'GEMINI_API_KEY',minimax:'MINIMAX_API_KEY',siray:'SIRAY_API_KEY'};
type RuntimeSettings=DataSourcePolicy&{revision:number;keys:Record<SecretSource,string>;databaseSecrets:SecretSource[]};
let cached:{expires:number;value:RuntimeSettings}|null=null;
const defaults=():RuntimeSettings=>({revision:0,usQuotes:'auto',sentiment:true,aiProvider:['gemini','minimax','siray'].includes(process.env.AI_PROVIDER??'')?process.env.AI_PROVIDER as DataSourcePolicy['aiProvider']:'gemini',keys:Object.fromEntries(SECRET_SOURCES.map(s=>[s,process.env[envNames[s]]??''])) as Record<SecretSource,string>,databaseSecrets:[]});
const encryptionKey=()=>{const key=process.env.DATA_SOURCE_ENCRYPTION_KEY??process.env.BINANCE_CREDENTIALS_ENCRYPTION_KEY;if(!/^[a-f0-9]{64}$/i.test(key??''))throw Error('Data source encryption is not configured.');return Buffer.from(key!,'hex');};
export function encryptSourceSecret(source:SecretSource,value:string){
    const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',encryptionKey(),iv);cipher.setAAD(Buffer.from(`openstock:data-sources:v1:${source}`));
    return {ciphertext:Buffer.concat([cipher.update(value,'utf8'),cipher.final()]).toString('base64'),iv:iv.toString('base64'),authTag:cipher.getAuthTag().toString('base64')};
}
export function decryptSourceSecret(source:SecretSource,encrypted:{ciphertext:string;iv:string;authTag:string}){
    const cipher=createDecipheriv('aes-256-gcm',encryptionKey(),Buffer.from(encrypted.iv,'base64'));cipher.setAAD(Buffer.from(`openstock:data-sources:v1:${source}`));cipher.setAuthTag(Buffer.from(encrypted.authTag,'base64'));
    return Buffer.concat([cipher.update(Buffer.from(encrypted.ciphertext,'base64')),cipher.final()]).toString('utf8');
}
export async function getDataSourceRuntime(force=false):Promise<RuntimeSettings>{
    if(!process.env.MONGODB_URI)return defaults();
    if(!force&&cached&&cached.expires>Date.now())return cached.value;
    let row;
    try {await connectToDatabase();row=await DataSourceSetting.findOne({key:'global'}).select('+secrets').lean();}
    catch {if(!force&&cached){cached.expires=Date.now()+10000;return cached.value;}throw Error('Data source settings unavailable.');}
    const value=defaults();
    if(row){Object.assign(value,parseDataSourcePolicy(row.policy),{revision:row.revision});for(const source of SECRET_SOURCES)if(row.secrets?.[source]){value.keys[source]=decryptSourceSecret(source,row.secrets[source]!);value.databaseSecrets.push(source);}}
    cached={expires:Date.now()+10000,value};return value;
}
export async function publicDataSourceSettings():Promise<DataSourceSettings>{
    const value=await getDataSourceRuntime(true);let encryptionConfigured=false;try{encryptionKey();encryptionConfigured=true;}catch{}
    let adapterStatus='unavailable';
    try{const response=await fetch(`${(process.env.MARKET_DATA_ADAPTER_URL||'http://market-adapter:8000').replace(/\/$/,'')}/health`,{cache:'no-store',signal:AbortSignal.timeout(3000)});if(response.ok&&(await response.json()).ok)adapterStatus='available';}catch{}
    return {revision:value.revision,usQuotes:value.usQuotes,sentiment:value.sentiment,aiProvider:value.aiProvider,encryptionConfigured,adapterStatus,quoteMode:process.env.NEXT_PUBLIC_OPENSTOCK_DATA_MODE??'cached',secrets:Object.fromEntries(SECRET_SOURCES.map(s=>[s,{configured:!!value.keys[s],source:value.databaseSecrets.includes(s)?'database':value.keys[s]?'environment':'none',count:value.keys[s]?s==='finnhub'?value.keys[s].split(',').filter(Boolean).length:1:0}])) as DataSourceSettings['secrets']};
}
export async function saveDataSourceSettings(input:unknown,userId:string){
    const policy=parseDataSourcePolicy(input),body=input as Record<string,unknown>;
    if(!Number.isSafeInteger(body.revision)||Number(body.revision)<0)throw Error('Invalid settings revision.');
    const updates:Record<string,unknown>={'policy':policy,updatedBy:userId},unsets:Record<string,1>={};
    if(body.secrets!=null&&(typeof body.secrets!=='object'||Array.isArray(body.secrets)))throw Error('Invalid API key format.');
    for(const [source,value] of Object.entries((body.secrets??{}) as Record<string,unknown>)){
        if(!SECRET_SOURCES.includes(source as SecretSource))throw Error('Invalid data source.');
        if(value===null)unsets[`secrets.${source}`]=1;
        else if(value!=='')updates[`secrets.${source}`]=encryptSourceSecret(source as SecretSource,parseSourceSecret(source as SecretSource,value));
    }
    await connectToDatabase();
    if(body.revision===0&&!await DataSourceSetting.exists({key:'global'})){
        try{await DataSourceSetting.create({key:'global',revision:0,policy,secrets:{},updatedBy:userId});}catch(e){if((e as {code?:number}).code!==11000)throw e;}
    }
    const row=await DataSourceSetting.findOneAndUpdate({key:'global',revision:body.revision},{$set:updates,$inc:{revision:1},...(Object.keys(unsets).length?{$unset:unsets}:{})},{new:true,runValidators:true});
    if(!row)throw Error('Settings changed. Reload before saving.');cached=null;
}
