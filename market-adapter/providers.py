"""One provider call per subprocess; stdout's final line is normalized JSON."""
from __future__ import annotations

import json
import math
import re
import sys
import time
import urllib.parse
import urllib.request
import csv
import io
from datetime import datetime
from zoneinfo import ZoneInfo
from instruments import CONTRACT, cn_exchange, is_etf, identify


def number(value):
    try:
        parsed = float(value)
        return parsed if math.isfinite(parsed) else None
    except (TypeError, ValueError):
        return None


def http_get(url, encoding="utf-8", timeout=3):
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Referer": "https://quote.eastmoney.com/"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read().decode(encoding)


def metadata(market, code):
    return {"code": code, "currency": {"US": "USD", "HK": "HKD", "CN": "CNY"}[market],
            "exchange": "US" if market == "US" else "HKEX" if market == "HK" else cn_exchange(code),
            "delayed": True, "fetchedAt": int(time.time()), "stale": False}


def ak_quote(market, code):
    # One symbol-specific source for shares/funds; never confuse a catalogue scan with a quote.
    if market in ('CN','HK','US'):
        market_id = ('1' if cn_exchange(code) == 'SSE' else '0') if market == 'CN' else '116' if market == 'HK' else None
        if market_id is None:
            candidates = search(code, '30')['result']
            row = next((r for r in candidates if r['symbol'] == code), None)
            if not row: raise ValueError('US listing not verified')
            market_id = next((key for key, name in CONTRACT['eastmoney']['usExchanges'].items() if name == row['exchange']), None)
            if not market_id: raise ValueError('Unsupported US exchange')
        params = urllib.parse.urlencode({"secid": f"{market_id}.{code}",
                                        "fltt": "2", "fields": "f43,f44,f45,f46,f57,f58,f60,f86,f116,f169,f170"})
        row = json.loads(http_get("https://push2.eastmoney.com/api/qt/stock/get?" + params)).get("data") or {}
        if row.get("f57") != code or not number(row.get("f43")) or number(row["f43"]) <= 0:
            raise ValueError("No quote")
        result = {**metadata(market, code), "name": row.get("f58") or code, "provider": "eastmoney",
                **{key: number(row.get(field)) for key, field in {
                    "c": "f43", "d": "f169", "dp": "f170", "h": "f44", "l": "f45", "o": "f46", "pc": "f60", "t": "f86", "marketCap":"f116"}.items()}}
        if market == 'HK':
            # HKEX counter ranges, confirmed by the source counter name. Reject ambiguity.
            name = result['name'].upper()
            if code.startswith('8') and not name.endswith(('-R', '—R')): raise ValueError('Unverified RMB counter')
            if code.startswith('09') and not name.endswith(('-U', '—U')): raise ValueError('Unverified USD counter')
            result['currency'] = 'CNY' if code.startswith('8') else 'USD' if code.startswith('09') else 'HKD'
        if market == 'CN' and is_etf(code) and ('ETF' not in result['name'].upper() or re.search(r'LOF|联接', result['name'], re.I)): raise ValueError('Unverified ETF quote')
        if market == 'US': result['exchange'] = CONTRACT['eastmoney']['usExchanges'][market_id]
        return result
    raise ValueError('Unsupported quote market')


def tencent_quote(market, code):
    prefix = {"US": "us", "HK": "hk"}.get(market) or ("sh" if cn_exchange(code) == "SSE" else "sz")
    response = http_get(f"https://qt.gtimg.cn/q={prefix}{code}", "gbk")
    return parse_tencent_quote(market, code, response)


def parse_tencent_quote(market, code, response):
    parts = response.split('"')[1].split("~")
    returned_code = parts[2].rsplit(".", 1)[0] if market == "US" and len(parts) > 2 else parts[2] if len(parts) > 2 else ""
    if len(parts) < 46 or returned_code != code or not number(parts[3]) or number(parts[3]) <= 0:
        raise ValueError("No quote")
    result = {**metadata(market, code), "name": parts[1], "provider": "tencent",
              **{key: number(parts[index]) for key, index in {
                  "c": 3, "pc": 4, "o": 5, "d": 31, "dp": 32, "h": 33, "l": 34}.items()}}
    cap = number(parts[45])
    result["marketCap"] = cap * 100_000_000 if cap is not None else None
    if market == "US":
        result["exchange"] = CONTRACT['tencent']['usExchanges'].get(parts[2].rsplit(".", 1)[-1])
        if not result['exchange'] or parts[35] != 'USD': raise ValueError('US quote metadata mismatch')
        result["name"] = parts[46] if len(parts) > 46 and parts[46] else parts[1]
    if market == 'HK':
        currency = parts[75] if len(parts) > 75 else None
        if len(parts) <= 63 or parts[63] not in ('GP','GP-FUND'): raise ValueError('Unsupported HK asset type')
        if currency not in CONTRACT['capabilities']['HK']['currency']: raise ValueError('Missing HK counter currency')
        result['currency'] = currency
        result['type'] = 'Listed Security'
    elif market == 'CN':
        kind = parts[61] if len(parts) > 61 else None
        if kind not in CONTRACT['tencent']['stockTypes'] + CONTRACT['tencent']['etfTypes']: raise ValueError('Unsupported quote asset type')
        result['type'] = 'ETF' if kind in CONTRACT['tencent']['etfTypes'] else 'Common Stock'
    try:
        fmt = "%Y-%m-%d %H:%M:%S" if market == "US" else "%Y/%m/%d %H:%M:%S" if market == "HK" else "%Y%m%d%H%M%S"
        result["t"] = int(datetime.strptime(parts[30], fmt).replace(tzinfo=ZoneInfo("America/New_York" if market == "US" else "Asia/Shanghai")).timestamp())
    except ValueError:
        pass
    return result


def tencent_quotes(requests):
    requested = json.loads(requests)
    if not isinstance(requested, list) or not 1 <= len(requested) <= 25: raise ValueError('Invalid quote batch')
    tokens = {}
    for market,code in requested:
        prefix = {'US':'us','HK':'hk'}.get(market) or ('sh' if cn_exchange(code) == 'SSE' else 'sz')
        tokens[prefix+code] = (market,code)
    response = http_get('https://qt.gtimg.cn/q='+','.join(tokens), 'gbk')
    quotes = {}
    for token,(market,code) in tokens.items():
        match = re.search(r'\bv_'+re.escape(token)+r'="[^"\r\n]*";', response, re.I)
        if not match: continue
        try: quotes[market+':'+code] = parse_tencent_quote(market,code,match[0])
        except (ValueError, IndexError, KeyError, TypeError): continue
    return {'quotes':quotes}


def search(query, limit):
    params = urllib.parse.urlencode({"input": query, "type": "14", "count": limit})
    payload = json.loads(http_get("https://searchapi.eastmoney.com/api/suggest/get?" + params, timeout=4))
    results = []
    filtered = {}
    if not isinstance(payload, dict) or not isinstance(payload.get('QuotationCodeTable'), dict) or 'Data' not in payload['QuotationCodeTable']: raise ValueError('Missing search table')
    raw_rows = payload['QuotationCodeTable']['Data']
    if not isinstance(raw_rows, (list, type(None))): raise ValueError('Invalid search payload')
    for raw in raw_rows or []:
        if not isinstance(raw, dict): continue
        code = raw.get("Code", "")
        kind = raw.get("Classify")
        if (kind == "HK" and code.isdigit() and len(code) <= 5
                and (int(code) < 10000 or 80000 <= int(code) < 90000)):
            symbol, exchange = f"{code.zfill(5)}.HK", "HKEX"
        elif (kind in CONTRACT['eastmoney']['stockTypes'] and re.fullmatch(r"[036]\d{5}", code)
              or kind == "Fund" and cn_exchange(code) and is_etf(code) and "ETF" in raw.get("Name", "").upper() and not re.search(r"LOF|联接", raw.get("Name", ""), re.I)):
            exchange = cn_exchange(code)
            if raw.get("MktNum") != ("1" if exchange == "SSE" else "0"):
                continue
            symbol = f"{code}.{'SS' if exchange == 'SSE' else 'SZ'}"
        elif kind == 'UsStock' and re.fullmatch(CONTRACT['usSymbolPattern'], code) and raw.get('MktNum') in CONTRACT['eastmoney']['usExchanges']:
            symbol, exchange = code, CONTRACT['eastmoney']['usExchanges'][raw['MktNum']]
        else:
            filtered[str(kind)] = filtered.get(str(kind), 0) + 1
            continue
        asset_type = 'ETF' if kind == 'Fund' or 'ETF' in raw.get('Name','').upper() else 'Listed Security' if kind in ('HK','UsStock') else 'Common Stock'
        results.append({"symbol": symbol, "description": raw.get("Name") or code,
                        "displaySymbol": symbol, "exchange": exchange, "type":asset_type, "source":"eastmoney", "sourceType":kind})
    return {"result": results[:int(limit)], "filteredTypeCounts":filtered}


def baostock_history(code, start, end, adjust):
    import socket
    import baostock as bs
    from baostock.common import contants
    # Fail quickly when the provider's proprietary TCP service is unreachable.
    with socket.create_connection((contants.BAOSTOCK_SERVER_IP, contants.BAOSTOCK_SERVER_PORT), timeout=3):
        pass
    session = bs.login()
    if session.error_code != "0":
        raise ValueError("BaoStock login failed")
    try:
        symbol = f"{'sh' if cn_exchange(code) == 'SSE' else 'sz'}.{code}"
        rs = bs.query_history_k_data_plus(symbol, "date,open,high,low,close,volume,amount",
                                         start_date=start, end_date=end, frequency="d",
                                         adjustflag={"none": "3", "forward": "2", "backward": "1"}[adjust])
        rows = []
        while rs.error_code == "0" and rs.next():
            raw = dict(zip(rs.fields, rs.get_row_data()))
            rows.append({"date": raw["date"], **{key: number(raw[key]) for key in rs.fields if key != "date"}})
        if rs.error_code != "0":
            raise ValueError("BaoStock history query failed")
        return {"symbol": code, "provider": "baostock", "adjust": adjust, "interval": "1d", "data": rows}
    finally:
        bs.logout()


def search_tx(query, limit):
    response = http_get("https://smartbox.gtimg.cn/s3/?" + urllib.parse.urlencode({"q": query, "t": "all"}), "gbk")
    data = json.loads('"' + response.split('"')[1] + '"')
    results = []
    filtered = {}
    for candidate in data.split("^"):
        parts = candidate.split("~")
        if len(parts) < 5:
            continue
        market, code, name, _, kind = parts[:5]
        etf = kind in CONTRACT['tencent']['etfTypes']
        if market == "hk" and kind == "GP" and code.isdigit() and len(code) <= 5 and identify(code+'.HK'):
            symbol, exchange = f"{code.zfill(5)}.HK", "HKEX"
        elif (market in ("sh", "sz") and cn_exchange(code) == ("SSE" if market == "sh" else "SZSE")
              and (kind in CONTRACT['tencent']['stockTypes'] and not is_etf(code) or etf and is_etf(code))):
            symbol, exchange = f"{code}.{'SS' if market == 'sh' else 'SZ'}", "SSE" if market == "sh" else "SZSE"
        elif market == 'us' and kind == 'GP':
            ticker, _, suffix = code.upper().rpartition('.')
            if not re.fullmatch(CONTRACT['usSymbolPattern'], ticker) or suffix not in CONTRACT['tencent']['usExchanges']: continue
            symbol, exchange = ticker, CONTRACT['tencent']['usExchanges'][suffix]
        else:
            filtered[str(kind)] = filtered.get(str(kind), 0) + 1
            continue
        asset_type = 'ETF' if etf or market == 'us' and 'ETF' in name.upper() else 'Listed Security' if market in ('hk','us') else 'Common Stock'
        results.append({"symbol": symbol, "description": name, "displaySymbol": symbol,
                        "exchange": exchange, "type":asset_type, "source":"tencent", "sourceType":kind})
    return {"result": results[:int(limit)], "filteredTypeCounts":filtered}


def us_directory():
    rows = []
    for filename in ('nasdaqlisted', 'otherlisted'):
        text = http_get(f'https://www.nasdaqtrader.com/dynamic/SymDir/{filename}.txt', timeout=4)
        records = csv.DictReader(io.StringIO(text), delimiter='|')
        expected = {'Security Name','Test Issue','ETF','Symbol' if filename == 'nasdaqlisted' else 'ACT Symbol'}
        if not expected.issubset(records.fieldnames or []): raise ValueError('US directory schema changed')
        before = len(rows)
        for raw in records:
            if raw.get('Test Issue') != 'N' or raw.get('ETF') not in ('Y','N'): continue
            symbol = raw.get('Symbol') or raw.get('ACT Symbol') or ''
            # Preferred shares, warrants, rights and units are outside native stock coverage.
            name = raw.get('Security Name') or ''
            if raw.get('ETF') != 'Y' and re.search(r'\b(warrant|warrants|rights|units|preferred|preference|notes|bonds|debentures)\b', name, re.I): continue
            if not re.fullmatch(CONTRACT['usSymbolPattern'], symbol): continue
            exchange = 'NASDAQ' if filename == 'nasdaqlisted' else {'N':'NYSE','A':'AMEX','P':'NYSEARCA','Z':'BATS','V':'IEX'}.get(raw.get('Exchange'))
            if not exchange: continue
            rows.append({'symbol':symbol,'description':raw.get('Security Name') or symbol,'exchange':exchange,
                         'type':'ETF' if raw.get('ETF') == 'Y' else 'Common Stock', 'source':'nasdaq-directory'})
        if len(rows) - before < 500: raise ValueError('Incomplete exchange directory')
    if len(rows) < 1000: raise ValueError('Incomplete US listing directory')
    return {'result':rows, 'fetchedAt':int(time.time()), 'source':'nasdaq-directory'}


def ak_history(code, start, end, adjust):
    import akshare as ak
    fetch = ak.fund_etf_hist_em if is_etf(code) else ak.stock_zh_a_hist
    frame = fetch(symbol=code, period="daily", start_date=start.replace("-", ""),
                             end_date=end.replace("-", ""), adjust={"none": "", "forward": "qfq", "backward": "hfq"}[adjust])
    if frame.empty:
        raise ValueError("No history")
    fields = {"open": "开盘", "high": "最高", "low": "最低", "close": "收盘", "volume": "成交量", "amount": "成交额"}
    rows = [{"date": str(raw["日期"]), **{key: number(raw.get(field)) for key, field in fields.items()}}
            for raw in frame.to_dict("records")]
    for row in rows:
        if row["volume"] is not None:
            row["volume"] *= 100
    return {"symbol": code, "provider": "akshare/eastmoney", "adjust": adjust, "interval": "1d", "data": rows}


def ak_history_tx(code, start, end, adjust):
    import akshare as ak
    frame = ak.stock_zh_a_hist_tx(symbol=f"{'sh' if cn_exchange(code) == 'SSE' else 'sz'}{code}",
                                start_date=start.replace("-", ""), end_date=end.replace("-", ""),
                                adjust={"none": "", "forward": "qfq", "backward": "hfq"}[adjust], timeout=3)
    if frame.empty:
        raise ValueError("No history")
    rows = [{"date": str(raw["date"]), **{key: number(raw.get(key)) for key in
            ("open", "high", "low", "close", "volume", "amount")}} for raw in frame.to_dict("records")]
    return {"symbol": code, "provider": "akshare/tencent", "adjust": adjust, "interval": "1d", "data": rows}


if __name__ == "__main__":
    actions = {"ak_quote": ak_quote, "tencent_quote": tencent_quote, "tencent_quotes":tencent_quotes, "search": search, "search_tx": search_tx,
               "baostock_history": baostock_history, "ak_history_tx": ak_history_tx, "ak_history": ak_history, "us_directory":us_directory}
    try:
        result = actions[sys.argv[1]](*sys.argv[2:])
    except (ValueError, IndexError, KeyError, TypeError):
        # Ineligible instruments and schema rejection must not trip the transport circuit.
        result = {'error':'no-eligible-result'}
    print(json.dumps(result, ensure_ascii=False, allow_nan=False))
