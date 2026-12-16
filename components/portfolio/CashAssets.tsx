'use client';
import {useState} from 'react';
import {useApiPrefix} from '@/components/ApplicationRuntime';
import {useLocale} from '@/components/LocaleProvider';
import {DISPLAY_CURRENCIES} from '@/lib/currency';
import {parseCashAsset,type CashAsset} from '@/lib/portfolio-history';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import Panel from '@/components/Panel';
import DataTableFrame from '@/components/DataTableFrame';
import Money from '@/components/Money';
import Notice from '@/components/Notice';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Plus,Settings2,Trash2} from '@/components/icons';
export default function CashAssets({assets,onSaved,disabled}:{assets:CashAsset[];onSaved:()=>void;disabled:boolean}){
    const {t}=useLocale(),api=useApiPrefix();
    const [editing,setEditing]=useState<CashAsset|null>(null),[removing,setRemoving]=useState<CashAsset|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
    const save=async(remove=false)=>{
        const item=remove?removing:editing;if(!item)return;setError('');setBusy(true);
        try{
            if(!remove)parseCashAsset(item);
            const response=await fetch(`${api}/portfolio/cash${remove?`?id=${encodeURIComponent(item.id)}`:''}`,{method:remove?'DELETE':'PUT',headers:{'Content-Type':'application/json'},...(!remove?{body:JSON.stringify(item)}:{})});
            if(!response.ok){const body=await response.json();throw Error(body.error||'Unable to save cash asset.');}
            setEditing(null);setRemoving(null);onSaved();
        }catch(e){setError(e instanceof Error?e.message:'Unable to save cash asset.');}finally{setBusy(false);}
    };
    return <Panel title={t('Cash assets')} sub={t('Cash and bank balances · included in total assets')} action={<button data-testid="cash-add" className="btn btn-primary" disabled={disabled} onClick={()=>{setError('');setEditing({id:`cash-${crypto.randomUUID()}`,name:'',currency:'CNY',amount:0});}}><Plus/>{t('Add cash')}</button>}>
        {assets.length?<DataTableFrame><table className="data-table"><thead><tr><th>{t('Account name')}</th><th>{t('Currency')}</th><th className="is-num">{t('Amount')}</th><th><span className="sr-only">{t('Actions')}</span></th></tr></thead><tbody>{assets.map(a=><tr key={a.id}><td>{a.name}</td><td className="mono">{a.currency}</td><td className="num is-num"><Money value={a.amount} currency={a.currency}/></td><td><div className="flex justify-end gap-1"><button data-testid={`cash-edit-${a.id}`} className="icon-btn" aria-label={`${t('Edit')} ${a.name}`} onClick={()=>{setError('');setEditing(a);}}><Settings2/></button><button data-testid={`cash-delete-${a.id}`} className="icon-btn is-danger" aria-label={`${t('Remove')} ${a.name}`} onClick={()=>{setError('');setRemoving(a);}}><Trash2/></button></div></td></tr>)}</tbody></table></DataTableFrame>:<p className="empty-state">{t('Add your cash or bank balances. Amounts are manually maintained.')}</p>}
        {(editing||removing)&&<Dialog open onOpenChange={open=>{if(!open&&!busy){setEditing(null);setRemoving(null);}}}><DialogContent className="confirmation-dialog"><DialogTitle>{t(removing?'Remove cash asset':'Cash asset')}</DialogTitle><DialogDescription>{t(removing?'This removes only your manual record. No bank transaction is made.':'Record a balance in its original currency. Updating it is an asset adjustment, not investment profit.')}</DialogDescription>
            {error&&<Notice kind="error">{t(error)}</Notice>}
            {editing?<form onSubmit={e=>{e.preventDefault();void save();}} className="cash-form">
                <label>{t('Account name')}<input data-testid="cash-name" className="input" value={editing.name} maxLength={80} required disabled={busy} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
                <div className="cash-form-fields"><label>{t('Currency')}
                    {/* 选择下拉菜单：保留现金账户币种及原禁用状态。 */}
                    <Select value={editing.currency} disabled={busy} onValueChange={currency=>setEditing({...editing,currency})}>
                        <SelectTrigger data-testid="cash-currency" aria-label={t('Currency')}><SelectValue/></SelectTrigger>
                        <SelectContent className="source-select-menu">{DISPLAY_CURRENCIES.map(c=><SelectItem key={c} data-testid={'cash-currency-'+c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                </label><label>{t('Amount')}<input data-testid="cash-amount" className="input num" type="number" min="0" max="1000000000000" step="any" required value={Number.isNaN(editing.amount)?'':editing.amount} disabled={busy} onChange={e=>setEditing({...editing,amount:e.target.value===''?NaN:Number(e.target.value)})}/></label></div>
                <div className="flex justify-end gap-2"><button data-testid="cash-cancel" className="btn" type="button" disabled={busy} onClick={()=>setEditing(null)}>{t('Cancel')}</button><button data-testid="cash-save" className="btn btn-primary" disabled={busy}>{t(busy?'Saving…':'Save')}</button></div>
            </form>:<div className="flex justify-end gap-2"><button data-testid="cash-remove-cancel" className="btn" disabled={busy} onClick={()=>setRemoving(null)}>{t('Cancel')}</button><button data-testid="cash-remove-confirm" className="btn btn-danger" disabled={busy} onClick={()=>void save(true)}>{t('Remove')}</button></div>}
        </DialogContent></Dialog>}
    </Panel>;
}
