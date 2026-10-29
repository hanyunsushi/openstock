// Binance USER_DATA queries only. Funding's POST endpoint reads balances; it does not transfer funds.
export const BINANCE_ACCOUNT_ENDPOINTS = {
    spot: {host:'https://api.binance.com',path:'/api/v3/account',method:'GET'},
    funding: {host:'https://api.binance.com',path:'/sapi/v1/asset/get-funding-asset',method:'POST'},
    'earn-flexible': {host:'https://api.binance.com',path:'/sapi/v1/simple-earn/flexible/position',method:'GET'},
    'earn-locked': {host:'https://api.binance.com',path:'/sapi/v1/simple-earn/locked/position',method:'GET'},
    'cross-margin': {host:'https://api.binance.com',path:'/sapi/v1/margin/account',method:'GET'},
    'isolated-margin': {host:'https://api.binance.com',path:'/sapi/v1/margin/isolated/account',method:'GET'},
    'usd-m-futures': {host:'https://fapi.binance.com',path:'/fapi/v3/account',method:'GET'},
    'coin-m-futures': {host:'https://dapi.binance.com',path:'/dapi/v1/account',method:'GET'},
} as const;
export type BinanceAccountKind = keyof typeof BINANCE_ACCOUNT_ENDPOINTS;
export type BinanceAccountStatus = {account:BinanceAccountKind;status:'ok'|'unavailable';error?:'access'|'rate-limit'|'network'|'invalid-response'|'unavailable'};
export const BINANCE_ACCOUNT_LABELS:Record<BinanceAccountKind,string> = {
    spot:'Spot',funding:'Funding','earn-flexible':'Simple Earn Flexible','earn-locked':'Simple Earn Locked',
    'cross-margin':'Cross Margin','isolated-margin':'Isolated Margin','usd-m-futures':'USDⓈ-M Futures','coin-m-futures':'COIN-M Futures',
};
export type BinanceAccountBalance = {
    id:string;account:BinanceAccountKind;asset:string;free:number;locked:number;total:number;
    borrowed?:number;interest?:number;unrealizedProfit?:number;pair?:string;
    btcValuation?:number;
};
export type BinanceFuturesPosition = {
    account:'usd-m-futures'|'coin-m-futures';symbol:string;side:'LONG'|'SHORT';quantity:number;
    unrealizedProfit:number;initialMargin:number;settlementAsset:string;
};
export type BinanceAccountRead = (account:BinanceAccountKind,params?:Record<string,string>)=>Promise<unknown>;
export class BinanceAccountError extends Error {
    constructor(public reason:NonNullable<BinanceAccountStatus['error']>){super('Binance account query failed.');}
}
function record(value:unknown):Record<string,unknown>{
    if(!value||typeof value!=='object'||Array.isArray(value))throw new BinanceAccountError('invalid-response');
    return value as Record<string,unknown>;
}
function rows(value:unknown):Record<string,unknown>[]{
    if(!Array.isArray(value))throw new BinanceAccountError('invalid-response');
    return value.map(record);
}
function number(value:unknown){
    if((typeof value!=='string'&&typeof value!=='number')||value==='')throw new BinanceAccountError('invalid-response');
    const parsed=Number(value);if(!Number.isFinite(parsed))throw new BinanceAccountError('invalid-response');return parsed;
}
function asset(value:unknown){
    // Binance also returns equity IDs such as EQ_AAPL and Unicode token names.
    if(typeof value!=='string'||! /^[\p{L}\p{N}_]{1,64}$/u.test(value))throw new BinanceAccountError('invalid-response');return value;
}
function balance(account:BinanceAccountKind,row:Record<string,unknown>,pair?:string):BinanceAccountBalance{
    const coin=asset(row.asset);const free=number(row.free);const locked=number(row.locked);
    const borrowed=row.borrowed==null?undefined:number(row.borrowed);const interest=row.interest==null?undefined:number(row.interest);
    const total=free+locked-(borrowed??0)-(interest??0);
    if(!Number.isFinite(total))throw new BinanceAccountError('invalid-response');
    return {id:`${account}:${pair?pair+':':''}${coin}`,account,asset:coin,free,locked,total,borrowed,interest,pair};
}
async function earnRows(account:'earn-flexible'|'earn-locked',read:BinanceAccountRead){
    const collected:Record<string,unknown>[]=[];const ids=new Set<string>();
    for(let page=1;page<=100;page++){
        const data=record(await read(account,{current:String(page),size:'100'}));const batch=rows(data.rows);const total=number(data.total);
        if(!Number.isSafeInteger(total)||total<0)throw new BinanceAccountError('invalid-response');
        for(const row of batch){
            const id=String(row[account==='earn-flexible'?'productId':'positionId']??'');
            if(!id||ids.has(id))throw new BinanceAccountError('invalid-response');ids.add(id);collected.push(row);
        }
        if(collected.length>total)throw new BinanceAccountError('invalid-response');
        if(collected.length===total)return collected;
        if(!batch.length)throw new BinanceAccountError('invalid-response');
        // Simple Earn account endpoints allow at most three requests per second.
        await new Promise(resolve=>setTimeout(resolve,350));
    }
    throw new BinanceAccountError('invalid-response');
}
async function loadAccount(account:BinanceAccountKind,read:BinanceAccountRead){
    const balances:BinanceAccountBalance[]=[];const positions:BinanceFuturesPosition[]=[];
    if(account==='earn-flexible'||account==='earn-locked'){
        const data=await earnRows(account,read);
        for(const row of data){const amount=number(row[account==='earn-flexible'?'totalAmount':'amount']);balances.push(balance(account,{asset:row.asset,free:0,locked:amount}));}
    }else{
        const data=await read(account,account==='spot'?{omitZeroBalances:'true'}:account==='funding'?{needBtcValuation:'true'}:undefined);
        if(account==='spot')balances.push(...rows(record(data).balances).map(row=>balance(account,row)));
        if(account==='funding')for(const row of rows(data)){
            const value=balance(account,{...row,locked:number(row.locked)+number(row.freeze)+number(row.withdrawing)});
            if(row.btcValuation!=null){value.btcValuation=number(row.btcValuation);if(value.btcValuation<0)throw new BinanceAccountError('invalid-response');}
            balances.push(value);
        }
        if(account==='cross-margin'){
            const value=record(data);
            if(value.created!==false)balances.push(...rows(value.userAssets).map(row=>balance(account,row)));
        }
        if(account==='isolated-margin')for(const row of rows(record(data).assets)){
            const pair=asset(row.symbol);
            balances.push(balance(account,record(row.baseAsset),pair),balance(account,record(row.quoteAsset),pair));
        }
        if(account==='usd-m-futures'||account==='coin-m-futures'){
            const value=record(data);
            for(const row of rows(value.assets)){
                const coin=asset(row.asset);const wallet=number(row.walletBalance);const pnl=number(row.unrealizedProfit);
                // Equity includes open P/L exactly once. Leveraged position notional is never added.
                const equity=wallet+pnl;if(!Number.isFinite(equity))throw new BinanceAccountError('invalid-response');
                balances.push({id:`${account}:${coin}`,account,asset:coin,free:0,locked:wallet,total:equity,unrealizedProfit:pnl});
            }
            for(const row of rows(value.positions)){
                const quantity=number(row.positionAmt);if(quantity===0)continue;
                if(typeof row.symbol!=='string')throw new BinanceAccountError('invalid-response');
                const originalSymbol=row.symbol;asset(originalSymbol.replace(/_/g,''));
                const settlementAsset=account==='usd-m-futures'?(originalSymbol.split('_')[0].endsWith('USDC')?'USDC':'USDT'):originalSymbol.split('USD')[0];
                asset(settlementAsset);
                if(!['BOTH','LONG','SHORT'].includes(String(row.positionSide)))throw new BinanceAccountError('invalid-response');
                positions.push({account,symbol:originalSymbol,side:row.positionSide==='SHORT'||(row.positionSide==='BOTH'&&quantity<0)?'SHORT':'LONG',quantity:Math.abs(quantity),unrealizedProfit:number(row.unrealizedProfit),initialMargin:number(row.initialMargin),settlementAsset});
            }
        }
    }
    // Separate accounts/pairs stay separate; multiple Earn products in the same asset are combined once.
    const grouped=new Map<string,BinanceAccountBalance>();
    for(const row of balances){
        const prior=grouped.get(row.id);
        if(prior){prior.free+=row.free;prior.locked+=row.locked;prior.total+=row.total;}
        else grouped.set(row.id,{...row});
    }
    return {balances:[...grouped.values()].filter(row=>row.total!==0||row.borrowed||row.interest||row.unrealizedProfit),positions};
}
export async function loadBinanceAccounts(read:BinanceAccountRead){
    const results=await Promise.all((Object.keys(BINANCE_ACCOUNT_ENDPOINTS) as BinanceAccountKind[]).map(async account=>{
        try{return {account,status:'ok' as const,...await loadAccount(account,read)};}
        catch(error){return {account,status:'unavailable' as const,error:error instanceof BinanceAccountError?error.reason:'unavailable' as const,balances:[],positions:[]};}
    }));
    return {accounts:results.map(({account,status,...data}):BinanceAccountStatus=>({account,status,...('error' in data?{error:data.error}: {})})),balances:results.flatMap(r=>r.balances),futuresPositions:results.flatMap(r=>r.positions)};
}
