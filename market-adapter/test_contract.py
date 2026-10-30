import asyncio
import json
import time
import unittest
from pathlib import Path
from datetime import date
from unittest.mock import patch, AsyncMock
import app
import instruments
import providers
from quality import validate_quote, validate_history, needs_backup


def snapshot(**fields):
    return dict(code='600519', c=100, pc=98, d=2, dp=2/98*100, h=101,l=97,o=98,t=int(time.time()),currency='CNY',exchange='SSE',provider='tencent', **fields)


class IdentityTests(unittest.TestCase):
    def test_shared_identity_cases(self):
        for case in json.loads(Path(__file__).with_name('instrument-cases.json').read_text()):
            with self.subTest(symbol=case['input']):
                item=instruments.identify(case['input'])
                self.assertEqual(item and item['canonical'],case['canonical'])
                self.assertEqual(item and item['market'],case['market'])

    def test_quote_validation_identity_time_currency_and_consistency(self):
        good=snapshot()
        for change in [dict(code='000001'),dict(currency='USD'),dict(exchange='SZSE'),dict(c=float('nan')),dict(t=0),dict(t=time.time()+1000),dict(t=time.time()-15*86400),dict(dp=99),dict(h=90),dict(d=-2)]:
            with self.subTest(change=change), self.assertRaises(ValueError): validate_quote({**good,**change},'CN','600519')
        valid=validate_quote({**good,'d':None,'dp':None},'CN','600519')
        self.assertAlmostEqual(valid['dp'],2/98*100)
        self.assertEqual(valid['t'],good['t'])

    def test_search_star_us_share_class_and_unknown_types(self):
        text='v_hint="sh~688981~中芯国际~zxgj~GP-A-KCB^sz~301269~华大九天~hdjt~GP-A-CYB^us~brk.b.n~伯克希尔~bk~GP^sh~600519~茅台~mt~NEW-UNVERIFIED^sz~399001~深证~sz~ZS";'
        with patch.object(providers,'http_get',return_value=text): rows=providers.search_tx('test','50')['result']
        self.assertEqual([r['symbol'] for r in rows],['688981.SS','301269.SZ','BRK.B'])
        records=[dict(Code='688981',Name='中芯国际',Classify='23',MktNum='1'),dict(Code='AAPL',Name='苹果',Classify='UsStock',MktNum='105'),dict(Code='AAPL',Name='OTC',Classify='UsStock',MktNum='153')]
        with patch.object(providers,'http_get',return_value=json.dumps({'QuotationCodeTable':{'Data':records}})):
            self.assertEqual([r['symbol'] for r in providers.search('test','50')['result']],['688981.SS','AAPL'])
        with patch.object(providers,'http_get',return_value='{}'), self.assertRaises(ValueError): providers.search('test','50')

    def test_official_etf_flag_overrides_underlying_asset_words(self):
        nasdaq='Symbol|Security Name|Test Issue|ETF\n'+'\n'.join(f'T{i}|Company Common Stock|N|N' for i in range(500))+'\nPFF|iShares Preferred and Income Securities ETF|N|Y\nPREF|Issuer Preferred Stock|N|N\n'
        other='ACT Symbol|Security Name|Exchange|Test Issue|ETF\n'+'\n'.join(f'X{i}|Company Common Stock|N|N|N' for i in range(500))
        with patch.object(providers,'http_get',side_effect=[nasdaq,other]):rows=providers.us_directory()['result']
        self.assertEqual(next(row for row in rows if row['symbol']=='PFF')['type'],'ETF')
        self.assertFalse(any(row['symbol']=='PREF' for row in rows))

    def test_batch_parser_matches_each_identity_independent_of_response_order(self):
        cn=['']*83;us=['']*47
        for i,v in {1:'ETF',2:'159632',3:'2.434',4:'2.502',30:'20261030155845',61:'ETF'}.items():cn[i]=v
        for i,v in {1:'Berkshire',2:'BRK.B.N',3:'541.96',4:'540.34',30:'2026-10-29 16:04:51',35:'USD'}.items():us[i]=v
        body='v_usBRK.B="'+'~'.join(us)+'";\nv_sz159632="'+'~'.join(cn)+'";'
        with patch.object(providers,'http_get',return_value=body) as mock:
            result=providers.tencent_quotes(json.dumps([['CN','159632'],['US','BRK.B'],['CN','600000']]))
        self.assertIn('q=sz159632,usBRK.B,sh600000',mock.call_args.args[0])
        self.assertEqual(set(result['quotes']),{'CN:159632','US:BRK.B'})
        self.assertEqual(result['quotes']['US:BRK.B']['code'],'BRK.B')

    def test_hk_counter_currency_is_not_assumed_hkd(self):
        parts=['']*76
        parts[63]='GP-FUND'
        for key,value in {1:'盈富基金-R',2:'82800',3:'19.85',4:'19.556',30:'2026/10/30 16:00:00',75:'CNY'}.items():parts[key]=value
        with patch.object(providers,'http_get',return_value='v="'+'~'.join(parts)+'";'):
            self.assertEqual(providers.tencent_quote('HK','82800')['currency'],'CNY')
        parts[75]=''
        with patch.object(providers,'http_get',return_value='v="'+'~'.join(parts)+'";'), self.assertRaises(ValueError):providers.tencent_quote('HK','82800')

    def test_complete_last_session_quote_does_not_probe_closed_market(self):
        from datetime import datetime, timezone
        closed=datetime(2026,10,30,8,0,tzinfo=timezone.utc).timestamp()
        q={**snapshot(),'exchange':'NYSE','currency':'USD','t':closed-12*3600}
        self.assertFalse(needs_backup(q,closed))
        opened=datetime(2026,10,30,15,0,tzinfo=timezone.utc).timestamp()
        self.assertTrue(needs_backup(q,opened))
        self.assertTrue(needs_backup({**q,'pc':None},closed))

    def test_history_rejects_wrong_adjustment_empty_dates_and_ranges(self):
        history={'symbol':'159632','adjust':'none','interval':'1d','data':[dict(date='2026-10-29',open=2,close=2.1,high=2.2,low=1.9,volume=100,amount=205)]}
        self.assertEqual(validate_history(history,'159632',date(2026,10,20),date(2026,10,30),'none')['quality'],'validated')
        for change in [dict(data=[]),dict(adjust='forward'),dict(symbol='513500'),dict(data=[dict(history['data'][0],high=1)])]:
            with self.assertRaises(ValueError):validate_history({**history,**change},'159632',date(2026,10,20),date(2026,10,30),'none')


class SelectionTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        app._cache.clear();app._failures.clear();app._inflight.clear();app._provider_health.clear();app._slots=asyncio.Semaphore(4);app._quote_pending.clear();app._quote_batch_task=None

    async def test_invalid_primary_falls_back_before_cache(self):
        good=snapshot()
        with patch.object(app,'run_provider',new=AsyncMock(side_effect=[{**good,'code':'000001'},good])) as mock:
            result=await app.quote('600519.SS')
        self.assertEqual(mock.call_count,2);self.assertEqual(result['quality'],'validated')
        self.assertEqual(app._provider_health['tencent_quotes:global']['rejectedResults'],1)

    async def test_complete_primary_fast_path_and_partial_snapshot_selection(self):
        with patch.object(app,'run_provider',new=AsyncMock(return_value={'quotes':{'CN:600519':snapshot()}})) as mock: await app.quote('600519')
        self.assertEqual(mock.call_count,1)
        app._cache.clear()
        primary={**snapshot(),'pc':None,'dp':None,'d':None}
        with patch.object(app,'run_provider',new=AsyncMock(side_effect=[{'quotes':{'CN:600519':primary}},{**snapshot(),'provider':'eastmoney'}])):
            self.assertEqual((await app.quote('600519'))['provider'],'eastmoney')

    async def test_search_merges_partial_primary_and_ranks_exact_alias(self):
        tx={'result':[dict(symbol='513500.SS',description='标普500ETF博时',type='ETF',exchange='SSE',source='tencent')]}
        em={'result':[dict(symbol='159632.SZ',description='纳斯达克ETF华安',type='ETF',exchange='SZSE',source='eastmoney')]}
        with patch.object(app,'run_provider',new=AsyncMock(side_effect=[tx,em])) as mock:
            result=await app.search('ETF基金',15)
        self.assertEqual(mock.call_count,3)
        self.assertEqual({r['symbol'] for r in result['result']},{'513500.SS','159632.SZ'})
        self.assertTrue(result['partial']) # US directory unavailable in this fixture, not silently complete.
        exact=instruments.merge_search('SZSE:159632',[tx['result'],em['result']],15)
        self.assertEqual([r['symbol'] for r in exact],['159632.SZ'])

    async def test_malformed_directory_does_not_hide_valid_backup(self):
        valid={'result':[dict(symbol='159632.SZ',description='纳斯达克ETF华安',type='ETF',exchange='SZSE')]}
        with patch.object(app,'run_provider',new=AsyncMock(side_effect=[{'result':['broken-row']},valid])):
            result=await app.search('159632',15)
        self.assertEqual(result['result'][0]['symbol'],'159632.SZ')
        self.assertTrue(result['partial'])

    async def test_source_circuit_is_scoped_and_recovers(self):
        with patch.object(app,'run_provider',new=AsyncMock(side_effect=TimeoutError())) as mock:
            for _ in range(4):
                with self.assertRaises((RuntimeError,TimeoutError)):await app.call_provider('tencent_quote',['CN','600519'],1)
        self.assertEqual(mock.call_count,3)
        with patch.object(app,'run_provider',new=AsyncMock(return_value={'ok':True})) as mock:
            await app.call_provider('tencent_quote',['HK','00700'],1)
            app._provider_health['tencent_quote:CN']['openUntil']=0
            await app.call_provider('tencent_quote',['CN','600519'],1)
        self.assertEqual(app._provider_health['tencent_quote:CN']['failures'],0)

    async def test_one_invalid_batch_record_falls_back_without_poisoning_other_quotes(self):
        async def provider(action,args,timeout):
            if action == 'tencent_quotes':return {'quotes':{'CN:600519':snapshot(),'CN:600000':{**snapshot(),'code':'wrong'}}}
            return {**snapshot(),'code':args[1],'provider':'eastmoney'}
        with patch.object(app,'run_provider',side_effect=provider) as mock:
            values=await asyncio.gather(app.quote('600519'),app.quote('600000'))
        self.assertEqual([v['provider'] for v in values],['tencent','eastmoney'])
        self.assertEqual(mock.call_count,2)

    async def test_default_page_burst_keeps_primary_capacity(self):
        async def provider(action,args,timeout):
            await asyncio.sleep(.35)
            return {'quotes':{m+':'+c:{**snapshot(),'code':c} for m,c in json.loads(args[0])}}
        with patch.object(app,'run_provider',side_effect=provider) as mock:
            values=await asyncio.gather(*[app.quote(str(600000+i)) for i in range(25)])
        self.assertTrue(all(v['quality']=='validated' for v in values))
        self.assertEqual(mock.call_count,1)

    async def test_global_provider_concurrency_bound(self):
        active=peak=0
        async def provider(*args):
            nonlocal active,peak
            active+=1;peak=max(peak,active);await asyncio.sleep(.01);active-=1
            return {'ok':True}
        with patch.object(app,'run_provider',side_effect=provider):await asyncio.gather(*[app.load(f'generic:{i}',['test'],[]) for i in range(16)])
        self.assertEqual(peak,4)
