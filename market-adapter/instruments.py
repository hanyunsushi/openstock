"""Canonical identity and source capabilities; shared JSON is also imported by Web."""
import json
import re
import unicodedata
from pathlib import Path

CONTRACT = json.loads(Path(__file__).with_name('instrument-contract.json').read_text())


def cn_exchange(code):
    return next((exchange for exchange, rule in CONTRACT['china'].items() if re.fullmatch(rule['pattern'], code)), None)


def is_etf(code):
    exchange = cn_exchange(code)
    return bool(exchange and not re.fullmatch(CONTRACT['china'][exchange]['stockPattern'], code))


def identify(value):
    value = unicodedata.normalize('NFKC', value).strip().upper()
    cn = re.fullmatch(r'(?:(\d{6})\.(SS|SH|SZ|CN)|(SSE|SZSE):(\d{6})|(\d{6}))', value)
    if cn:
        code = cn[1] or cn[4] or cn[5]
        exchange = cn_exchange(code)
        if not exchange:
            return None
        supplied = cn[3] or ('SZSE' if cn[2] == 'SZ' else 'SSE' if cn[2] in ('SS', 'SH') else exchange)
        if supplied != exchange:
            return None
        return {'market':'CN', 'code':code, 'exchange':exchange, 'canonical':f'{exchange}:{code}',
                'symbol':f"{code}.{CONTRACT['china'][exchange]['suffix']}"}
    hk = re.fullmatch(r'(\d{1,5})\.HK|HKEX:(\d{1,5})|(\d{1,5})', value)
    if hk:
        code = next(part for part in hk.groups() if part).zfill(5)
        if int(code) == 0 or not (int(code) < 10000 or 80000 <= int(code) < 90000):
            return None
        return {'market':'HK','code':code,'exchange':'HKEX','canonical':f'HKEX:{code}','symbol':f'{code}.HK'}
    us = re.fullmatch(r'(?:(NASDAQ|NYSE|AMEX|NYSEARCA|ARCA|BATS|IEX):)?(.+)', value)
    if us and re.fullmatch(CONTRACT['usSymbolPattern'], us[2]):
        code = re.sub(r'-([A-Z])$', r'.\1', us[2])
        if '.' in code and code.split('.')[-1] in CONTRACT['foreignSuffixes']:
            return None
        return {'market':'US','code':code,'exchange':us[1] or 'US','canonical':code,'symbol':code}
    return None


def search_query(query):
    normalized = unicodedata.normalize('NFKC', query).strip()
    instrument = identify(normalized)
    explicit = bool(re.search(r'[:.]', normalized) or re.fullmatch(r'\d{5,6}', normalized))
    return (instrument['code'] if instrument else normalized), instrument, explicit


def merge_search(query, groups, limit):
    _, exact, explicit = search_query(query)
    results = {}
    for group in groups:
        for raw in group:
            if not isinstance(raw, dict):
                continue
            item = identify(str(raw.get('symbol', '')))
            if not item or not raw.get('description') or raw.get('type') not in ('Common Stock','ETF','Listed Security'):
                continue
            if explicit and (not exact or item['canonical'] != exact['canonical']):
                continue
            exchange = raw.get('exchange', item['exchange'])
            if item['market'] == 'US' and exchange not in ('US','NASDAQ','NYSE','AMEX','NYSEARCA','BATS','IEX'): continue
            family = lambda e: 'ARCA' if e in ('AMEX','NYSEARCA','ARCA') else e
            if exact and explicit and exact['market'] == 'US' and exact['exchange'] != 'US' and family(exact['exchange']) != family(exchange): continue
            if item['market'] != 'US' and exchange != item['exchange']:
                continue
            key = item['canonical']
            previous = results.get(key)
            row = {**raw, 'symbol':item['symbol'], 'displaySymbol':item['symbol'], 'exchange':exchange}
            row['provenance'] = sorted(set((previous or {}).get('provenance', []) + [row.get('source','unknown')]))
            if previous and (previous.get('source') == 'nasdaq-directory' or previous['type'] != 'Listed Security' and row['type'] == 'Listed Security'):
                row = {**previous, 'provenance':row['provenance']}
            results[key] = row
    needle = ''.join(unicodedata.normalize('NFKC', query).upper().split())
    def score(row):
        item = identify(row['symbol'])
        name = ''.join(unicodedata.normalize('NFKC', row['description']).upper().split())
        if exact and exact['canonical'] == item['canonical']:
            return 1000
        if name == needle: return 900
        if item['code'].startswith(needle): return 800
        if name.startswith(needle): return 700
        if needle in name: return 600
        return 100
    return sorted(results.values(), key=lambda row:(-score(row),row['symbol']))[:int(limit)]
