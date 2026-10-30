"""Read-only acceptance matrix. Nonzero exit means missing coverage, never a fake pass.
Run inside the adapter network: python check_live.py --base http://market-adapter:8000.
No user accounts, credentials, holdings or preferences are read or modified.
"""
import argparse
import json
import sys
import time
import urllib.parse
import urllib.request
from datetime import date, timedelta

SAMPLES = [
    ('600519','600519.SS','CNY','Common Stock'), ('688981','688981.SS','CNY','Common Stock'),
    ('300750','300750.SZ','CNY','Common Stock'), ('301269','301269.SZ','CNY','Common Stock'),
    ('510300','510300.SS','CNY','ETF'), ('159915','159915.SZ','CNY','ETF'),
    ('159632','159632.SZ','CNY','ETF'), ('513500','513500.SS','CNY','ETF'),
    ('HKEX:00700','00700.HK','HKD',None), ('HKEX:02800','02800.HK','HKD',None),
    ('HKEX:82800','82800.HK','CNY',None), ('AAPL','AAPL','USD','Common Stock'),
    ('SPY','SPY','USD','ETF'), ('QQQ','QQQ','USD','ETF'), ('BRK-B','BRK.B','USD','Common Stock'),
]


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://market-adapter:8000')
    parser.add_argument('--report')
    parser.add_argument('--history',action='store_true')
    args=parser.parse_args()
    checks=[]
    def get(path,**params):
        with urllib.request.urlopen(args.base.rstrip('/')+path+'?'+urllib.parse.urlencode(params),timeout=55) as r:return json.load(r)
    def check(label,fn):
        started=time.monotonic()
        try:
            detail=fn();checks.append(dict(check=label,ok=True,seconds=round(time.monotonic()-started,2),**(detail or {})))
        except Exception as error:
            checks.append(dict(check=label,ok=False,error=type(error).__name__+': '+str(error)[:160]))
        print(json.dumps(checks[-1],ensure_ascii=False),flush=True)
    def search(query,expected,kind=None):
        data=get('/search',q=query)
        row=next((r for r in data['result'] if r['symbol']==expected),None)
        assert row, 'Expected listing missing: '+expected
        assert not kind or row['type']==kind, 'Wrong asset type'
        return dict(symbol=row['symbol'],type=row['type'],sources=data.get('sources'),partial=data.get('partial'))
    def quote(symbol,currency):
        q=get('/quote',symbol=symbol)
        assert q.get('quality')=='validated' and q['c']>0 and q['currency']==currency
        assert 0<q['t']<=time.time()+300 and time.time()-q['t']<14*86400
        assert q.get('dp') is not None, 'Missing daily change'
        return dict(provider=q['provider'],currency=q['currency'],exchange=q['exchange'],tradeTime=q['t'],stale=q.get('stale',False))
    for query,symbol,currency,kind in SAMPLES:
        check('search:'+query,lambda:search(query,symbol,kind))
        check('quote:'+query,lambda:quote(query,currency))
    for query,symbol in [('纳斯达克ETF华安','159632.SZ'),('标普500ETF博时','513500.SS'),('中芯国际','688981.SS'),('SSE:513500','513500.SS'),('NYSE:BRK.B','BRK.B')]:
        check('alias:'+query,lambda:search(query,symbol))
    if args.history:
        end=date.today();start=end-timedelta(days=14)
        for symbol in ['600519.SS','159632.SZ']:
            for adjust in ['none','forward','backward']:
                def history():
                    q=get('/history',symbol=symbol,start=start,end=end,adjust=adjust)
                    assert q.get('quality')=='validated' and q['data'] and q['adjust']==adjust
                    return dict(provider=q['provider'],rows=len(q['data']),units='shares/currency units')
                check('history:'+symbol+':'+adjust,history)
    report=dict(asOf=int(time.time()),ok=all(r['ok'] for r in checks),checks=checks,health=get('/health'),capabilities=get('/capabilities'))
    if args.report:
        with open(args.report,'w') as file:json.dump(report,file,ensure_ascii=False,indent=2)
    print(json.dumps(dict(ok=report['ok'],passed=sum(r['ok'] for r in checks),total=len(checks))))
    return 0 if report['ok'] else 1

if __name__=='__main__':sys.exit(main())
