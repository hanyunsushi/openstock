import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {BINANCE_ACCOUNT_ENDPOINTS,BinanceAccountError,loadBinanceAccounts,type BinanceAccountKind} from '@/lib/binance-accounts';
import {encryptBinanceCredentials,signBinanceQuery} from '@/lib/binance-credentials';
const key='a'.repeat(64);const credentials={apiKey:'k'.repeat(20),apiSecret:'s'.repeat(20)};
function fixtures():Record<BinanceAccountKind,unknown>{return {
    spot:{balances:[{asset:'USDT',free:'100',locked:'0'},{asset:'BTC',free:'.1',locked:'0'}]},
    funding:[{asset:'USDT',free:'20',locked:'3',freeze:'4',withdrawing:'5'}],
    'earn-flexible':{rows:[{productId:'flex-a',asset:'USDT',totalAmount:'200',collateralAmount:'50',cumulativeTotalRewards:'20'}],total:1},
    'earn-locked':{rows:[{positionId:1,asset:'BTC',amount:'.02',rewardAmt:'.001'},{positionId:2,asset:'BTC',amount:'.03'}],total:2},
    'cross-margin':{userAssets:[{asset:'BTC',free:'.01',locked:'0',borrowed:'0',interest:'0'},{asset:'USDT',free:'10',locked:'0',borrowed:'100',interest:'2'}]},
    'isolated-margin':{assets:[{symbol:'BTCUSDT',baseAsset:{asset:'BTC',free:'.02',locked:'.01',borrowed:'.01',interest:'0'},quoteAsset:{asset:'USDT',free:'40',locked:'0',borrowed:'5',interest:'1'}}]},
    'usd-m-futures':{assets:[{asset:'USDT',walletBalance:'1000',unrealizedProfit:'-200',marginBalance:'800'}],positions:[{symbol:'BTCUSDT',positionSide:'BOTH',positionAmt:'1',unrealizedProfit:'-200',initialMargin:'500',notional:'60000'}]},
    'coin-m-futures':{assets:[{asset:'BTC',walletBalance:'.05',unrealizedProfit:'.01',marginBalance:'.06'}],positions:[{symbol:'BTCUSD_PERP',positionSide:'SHORT',positionAmt:'-10',unrealizedProfit:'.01',initialMargin:'.02'}]},
};}
beforeEach(()=>{vi.resetModules();vi.stubEnv('BINANCE_CREDENTIALS_ENCRYPTION_KEY',key);});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
function mockBinance(data=fixtures()){
    const requests:{url:URL;init:RequestInit}[]=[];
    const fetch=vi.fn(async(input:string,init:RequestInit={})=>{
        const url=new URL(input);requests.push({url,init});
        if(url.pathname.endsWith('apiRestrictions'))return Response.json({enableReading:true,enableFutures:false,enableSpotAndMarginTrading:false,enableWithdrawals:false});
        if(url.pathname==='/api/v3/ticker/price')return Response.json([{symbol:'BTCUSDT',price:'60000'}]);
        if(url.pathname==='/api/v3/ticker/24hr')return Response.json([{symbol:'BTCUSDT',priceChangePercent:'3',closeTime:100000}]);
        const kind=(Object.keys(BINANCE_ACCOUNT_ENDPOINTS) as BinanceAccountKind[]).find(k=>BINANCE_ACCOUNT_ENDPOINTS[k].path===url.pathname);
        if(!kind)throw new Error('Unexpected endpoint');
        if(data[kind] instanceof Response)return (data[kind] as Response).clone();
        return Response.json(data[kind]);
    });vi.stubGlobal('fetch',fetch);return {requests,fetch};
}
async function getPortfolio(){const {getBinancePortfolio}=await import('@/lib/binance');return getBinancePortfolio(encryptBinanceCredentials(credentials,'owner',key),'owner');}

describe('multi-account Binance assets',()=>{
    it('values Funding equities using the provider BTC estimate without inventing a 24h change',async()=>{
        const data=fixtures();
        (data.funding as unknown[]).push({asset:'EQ_AAPL',free:'2',locked:'0',freeze:'0',withdrawing:'0',btcValuation:'.001'});
        mockBinance(data);
        const p=await getPortfolio();
        expect(p.assets.find(a=>a.asset==='EQ_AAPL')).toMatchObject({total:2,priceUsdt:30,valueUsdt:60,changePercent:null});
        expect(p.warnings).toContain('Funding assets without Spot pairs use Binance BTC valuation converted to USDT. These are estimates; unavailable price changes stay gray.');
    });
    it('accepts Binance equity and Unicode token IDs without discarding other wallet balances',async()=>{
        const data=fixtures();
        (data.funding as unknown[]).push({asset:'EQ_AAPL',free:'0',locked:'0',freeze:'0',withdrawing:'0'});
        (data['cross-margin'] as {userAssets:unknown[]}).userAssets.push({asset:'币安人生',free:'2',locked:'0',borrowed:'0',interest:'0'});
        mockBinance(data);
        const p=await getPortfolio();
        expect(p.accounts.filter(a=>['funding','cross-margin'].includes(a.account))).toEqual([
            {account:'funding',status:'ok'},{account:'cross-margin',status:'ok'},
        ]);
        expect(p.assets.find(a=>a.account==='funding'&&a.asset==='USDT')).toMatchObject({valueUsdt:32});
        expect(p.assets.find(a=>a.asset==='币安人生')).toMatchObject({total:2,valueUsdt:null});
    });
    it('adds separate wallets, frozen Funding funds, paginated Earn and signed margin equity without duplicating futures notional',async()=>{
        const data=fixtures();const {requests,fetch}=mockBinance(data);const ordinary=fetch.getMockImplementation()!;
        fetch.mockImplementation(async(input,init)=>{
            const u=new URL(input);
            if(u.pathname===BINANCE_ACCOUNT_ENDPOINTS['earn-flexible'].path){
                requests.push({url:u,init:init??{}});
                return Response.json(u.searchParams.get('current')==='1'?{rows:[{productId:'flex-a',asset:'USDT',totalAmount:'200',collateralAmount:'50'}],total:2}:{rows:[{productId:'flex-b',asset:'BTC',totalAmount:'.01'}],total:2});
            }
            return ordinary(input,init);
        });
        const p=await getPortfolio();
        expect(p.partial).toBe(false);expect(p.accounts).toHaveLength(8);expect(p.totalEstimatedUsdt).toBeCloseTo(16074);
        expect(p.assets.find(a=>a.account==='funding')).toMatchObject({total:32,free:20,locked:12});
        expect(p.assets.find(a=>a.account==='earn-locked')).toMatchObject({asset:'BTC',total:.05,valueUsdt:3000});
        expect(p.assets.find(a=>a.account==='cross-margin'&&a.asset==='USDT')).toMatchObject({total:-92,valueUsdt:-92,borrowed:100,interest:2});
        expect(p.assets.find(a=>a.account==='usd-m-futures')).toMatchObject({total:800,valueUsdt:800,changePercent:null});
        const cm=p.assets.find(a=>a.account==='coin-m-futures')!;
        expect(cm.total).toBeCloseTo(.06);expect(cm.valueUsdt).toBeCloseTo(3600);expect(cm.changePercent).toBeNull();
        expect(p.futuresPositions).toEqual(expect.arrayContaining([expect.objectContaining({symbol:'BTCUSDT',side:'LONG',unrealizedProfit:-200,quantity:1}),expect.objectContaining({symbol:'BTCUSD_PERP',side:'SHORT',quantity:10,settlementAsset:'BTC'})]));
        expect(new Set(p.assets.map(a=>a.id)).size).toBe(p.assets.length);
        for(const {url,init}of requests.filter(r=>!r.url.pathname.includes('ticker'))){
            const sig=url.searchParams.get('signature');url.searchParams.delete('signature');expect(sig).toBe(signBinanceQuery(url.searchParams.toString(),credentials.apiSecret));
            expect(init.cache).toBe('no-store');expect(init.headers).toEqual({'X-MBX-APIKEY':credentials.apiKey});
            if(url.pathname===BINANCE_ACCOUNT_ENDPOINTS.funding.path){expect(init.method).toBe('POST');expect(url.searchParams.get('needBtcValuation')).toBe('true');}
            else expect(init.method??'GET').toBe('GET');
            if(url.pathname.startsWith('/fapi'))expect(url.origin).toBe('https://fapi.binance.com');
            if(url.pathname.startsWith('/dapi'))expect(url.origin).toBe('https://dapi.binance.com');
        }
    });
    it('retains other accounts and reports denied permissions instead of an empty successful account',async()=>{
        const data=fixtures();data['usd-m-futures']=Response.json({code:-2015,msg:'PRIVATE PROVIDER ERROR'},{status:400});data.funding=Response.json({msg:'private'},{status:429});mockBinance(data);
        const p=await getPortfolio();expect(p.partial).toBe(true);expect(p.accounts).toContainEqual({account:'usd-m-futures',status:'unavailable',error:'access'});expect(p.accounts).toContainEqual({account:'funding',status:'unavailable',error:'rate-limit'});
        expect(p.assets.some(a=>a.account==='spot')).toBe(true);expect(JSON.stringify(p)).not.toContain('PRIVATE');expect(p.warnings).toContain('Some Binance accounts could not be read. The total includes retrieved accounts only.');
    });
    it('keeps negative futures equity in total and never uses abs/notional as value',async()=>{
        const data=fixtures();data['usd-m-futures']={assets:[{asset:'USDT',walletBalance:'100',unrealizedProfit:'-150'}],positions:[]};mockBinance(data);
        const p=await getPortfolio();expect(p.assets.find(a=>a.account==='usd-m-futures')).toMatchObject({total:-50,valueUsdt:-50});
    });
    it('rejects a partial/malformed account rather than silently counting its valid rows',async()=>{
        const data=fixtures();data.funding=[{asset:'USDT',free:'20',locked:'0',freeze:'0',withdrawing:'0'},{asset:'BTC',free:'NaN',locked:'0',freeze:'0',withdrawing:'0'}];mockBinance(data);
        const p=await getPortfolio();expect(p.accounts).toContainEqual({account:'funding',status:'unavailable',error:'invalid-response'});expect(p.assets.some(a=>a.account==='funding')).toBe(false);
    });
    it('does not send account requests when key permissions violate the existing read-only policy',async()=>{
        const {fetch,requests}=mockBinance();fetch.mockImplementation(async()=>Response.json({enableReading:true,enableFutures:true}));
        await expect(getPortfolio()).rejects.toThrow(/read-only/);expect(requests).toHaveLength(0);
    });
});
describe('Earn completeness and independent accounts',()=>{
    it('discards an Earn account if a later page fails, without discarding Spot',async()=>{
        const data=fixtures();const read=vi.fn(async(account:BinanceAccountKind,params?:Record<string,string>)=>{
            if(account==='earn-flexible'){
                if(params?.current==='2')throw new BinanceAccountError('network');
                return {rows:[{productId:'first',asset:'USDT',totalAmount:'100'}],total:101};
            }
            return data[account];
        });
        const p=await loadBinanceAccounts(read);expect(p.accounts).toContainEqual({account:'earn-flexible',status:'unavailable',error:'network'});expect(p.balances.some(a=>a.account==='earn-flexible')).toBe(false);expect(p.balances.some(a=>a.account==='spot')).toBe(true);
    });
    it('detects a provider repeating page one instead of double-counting it',async()=>{
        const data=fixtures();data['earn-flexible']={rows:[{productId:'repeat',asset:'USDT',totalAmount:'100'}],total:101};
        const p=await loadBinanceAccounts(async a=>data[a]);expect(p.accounts).toContainEqual({account:'earn-flexible',status:'unavailable',error:'invalid-response'});
    });
    it('keeps isolated pairs separate so debts are not hidden in positive asset allocations',async()=>{
        const data=fixtures();const iso=data['isolated-margin'] as {assets:Record<string,unknown>[]};iso.assets.push({symbol:'ETHUSDT',baseAsset:{asset:'ETH',free:'1',locked:'0',borrowed:'0',interest:'0'},quoteAsset:{asset:'USDT',free:'0',locked:'0',borrowed:'100',interest:'0'}});
        const p=await loadBinanceAccounts(async a=>data[a]);expect(p.balances.filter(a=>a.account==='isolated-margin'&&a.asset==='USDT').map(a=>a.total)).toEqual([34,-100]);
    });
});
