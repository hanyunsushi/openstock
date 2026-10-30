'use client';
import CompanyLogo from '@/components/CompanyLogo';
import {assetIdentity} from '@/lib/asset-identity';
import DataTableFrame from '@/components/DataTableFrame';
import ChangePill from '@/components/ChangePill';
import {useLocale} from '@/components/LocaleProvider';
import {BINANCE_ACCOUNT_LABELS,type BinanceAccountStatus,type BinanceFuturesPosition} from '@/lib/binance-accounts';
import type {HoldingPosition} from '@/lib/holdings';
import Money from '@/components/Money';

const ACCOUNT_ERRORS={access:'Read access denied or IP restricted',network:'Connection timed out or unavailable','rate-limit':'Rate limited','invalid-response':'Incomplete account response',unavailable:'Account unavailable or not enabled'};
export function BinanceAccountCoverage({accounts}:{accounts:BinanceAccountStatus[]}){
    const {t}=useLocale();
    return <div className="flex flex-col gap-3 mb-4">
        {/* 展示信息模块 / 区分-状态：读取失败不同于零余额；不引导开启交易或划转权限。 */}
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2" aria-label={t('Account coverage')} data-testid="binance-account-coverage">
            {accounts.map(a=><li key={a.account} className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs"><strong>{t(BINANCE_ACCOUNT_LABELS[a.account])}</strong><span className={a.status==='ok'?'text-faint':'text-warn'}>{t(a.status==='ok'?'Retrieved':ACCOUNT_ERRORS[a.error??'unavailable'])}</span></li>)}
        </ul>
        <p className="text-xs text-faint">{t('Only retrieved accounts are included. Restricted or unavailable accounts are not zero balances. Keep trading, transfers and withdrawals disabled.')}</p>
    </div>;
}
export function BinanceBalancesTable({positions}:{positions:HoldingPosition[]}){
    const {locale,t}=useLocale();const language=locale==='zh-CN'?'zh-CN':'en-US';
    const amount=(n:number|undefined)=>n==null?'—':n.toLocaleString(language,{maximumSignificantDigits:12});
    return <DataTableFrame><table className="data-table holdings-table"><thead><tr><th>{t('Asset / account')}</th><th className="is-num">{t('Available')}</th><th className="is-num">{t('Locked / invested')}</th><th className="is-num">{t('Debt incl. interest')}</th><th className="is-num">{t('Net quantity')}</th><th className="is-num">{t('Net value')}</th><th className="is-num">{t('Price change')}</th></tr></thead><tbody>{positions.map(p=>{const identity=assetIdentity(p.symbol,p.company,'crypto');return <tr key={p.id}><td><div className="holding-company"><CompanyLogo symbol={p.symbol} name={identity.name} kind={identity.kind}/><span><strong>{identity.name}</strong>{identity.name!==identity.symbol&&<span className="mono block text-xs text-faint">{identity.symbol}</span>}<small className="block text-xs text-faint">{t(BINANCE_ACCOUNT_LABELS[p.account??'spot'])}{p.pair&&` · ${p.pair}`}</small></span></div></td><td className="is-num num">{amount(p.available)}</td><td className="is-num num">{amount(p.locked)}</td><td className="is-num num">{amount(p.borrowed==null?undefined:p.borrowed+(p.interest??0))}</td><td className="is-num num">{amount(p.quantity)}</td><td className="is-num num">{p.value==null?t('Not priced'):<Money value={p.value} currency="USDT"/>}</td><td className="is-num"><ChangePill value={p.changePercent} locale={language}/>{p.changeSource==='underlying-stock'&&<small className="block text-xs text-faint">{t('Underlying stock today')}{(p.stale||p.delayed)&&` · ${t(p.stale?'Stale':'Delayed')}`}</small>}</td></tr>;})}</tbody></table></DataTableFrame>;
}
export function BinanceFuturesTable({positions,balances=[]}:{positions:BinanceFuturesPosition[];balances?:HoldingPosition[]}){
    const {locale,t}=useLocale();const language=locale==='zh-CN'?'zh-CN':'en-US';
    if(!positions.length)return null;
    return <div className="flex flex-col gap-3 mt-5"><h3>{t('Open futures positions')}</h3><p className="text-xs text-faint">{t('Futures equity is included once. Position sizes and margins below are details, not additional assets.')}</p><DataTableFrame><table className="data-table holdings-table"><thead><tr><th>{t('Contract / account')}</th><th>{t('Direction')}</th><th className="is-num">{t('Position quantity')}</th><th className="is-num">{t('Initial margin')}</th><th className="is-num">{t('Unrealized P/L')}</th></tr></thead><tbody>{positions.map(p=><tr key={`${p.account}:${p.symbol}:${p.side}`}><td><strong className="mono">{p.symbol}</strong><small className="block text-xs text-faint">{t(BINANCE_ACCOUNT_LABELS[p.account])}</small></td><td>{t(p.side==='LONG'?'Long':'Short')}</td><td className="num is-num">{p.quantity.toLocaleString(language,{maximumSignificantDigits:12})}</td><td className="num is-num">{<Money value={p.initialMargin} currency={p.settlementAsset} usdValue={p.initialMargin*(balances.find(b=>b.symbol===p.settlementAsset)?.price??NaN)}/>}</td><td className={`num is-num ${p.unrealizedProfit>0?'text-up':p.unrealizedProfit<0?'text-down':''}`}>{<Money value={p.unrealizedProfit} currency={p.settlementAsset} usdValue={p.unrealizedProfit*(balances.find(b=>b.symbol===p.settlementAsset)?.price??NaN)}/>}</td></tr>)}</tbody></table></DataTableFrame></div>;
}
