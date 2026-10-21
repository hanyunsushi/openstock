"""One provider call per subprocess; stdout's final line is normalized JSON."""
from __future__ import annotations

import json
import math
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo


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
    return {"code": code, "currency": "HKD" if market == "HK" else "CNY",
            "exchange": "HKEX" if market == "HK" else ("SSE" if code.startswith("6") else "SZSE"),
            "delayed": market == "HK", "fetchedAt": int(time.time()), "stale": False}


def ak_quote(market, code):
    import akshare as ak
    frame = ak.stock_bid_ask_em(symbol=code)
    row = dict(zip(frame["item"], frame["value"]))
    result = {**metadata(market, code), "name": code, "provider": "akshare/eastmoney",
              **{key: number(row.get(field)) for key, field in {
                  "c": "最新", "d": "涨跌", "dp": "涨幅", "h": "最高", "l": "最低", "o": "今开", "pc": "昨收"}.items()}}
    if result["c"] is None or result["c"] <= 0:
        raise ValueError("No quote")
    return result


def tencent_quote(market, code):
    prefix = "hk" if market == "HK" else ("sh" if code.startswith("6") else "sz")
    response = http_get(f"https://qt.gtimg.cn/q={prefix}{code}", "gbk")
    parts = response.split('"')[1].split("~")
    if len(parts) < 46 or parts[2] != code or not number(parts[3]):
        raise ValueError("No quote")
    result = {**metadata(market, code), "name": parts[1], "provider": "tencent",
              **{key: number(parts[index]) for key, index in {
                  "c": 3, "pc": 4, "o": 5, "d": 31, "dp": 32, "h": 33, "l": 34}.items()}}
    cap = number(parts[45])
    result["marketCap"] = cap * 100_000_000 if cap is not None else None
    try:
        fmt = "%Y/%m/%d %H:%M:%S" if market == "HK" else "%Y%m%d%H%M%S"
        result["t"] = int(datetime.strptime(parts[30], fmt).replace(tzinfo=ZoneInfo("Asia/Shanghai")).timestamp())
    except ValueError:
        pass
    return result


def search(query, limit):
    params = urllib.parse.urlencode({"input": query, "type": "14", "count": limit})
    payload = json.loads(http_get("https://searchapi.eastmoney.com/api/suggest/get?" + params, timeout=4))
    results = []
    for raw in payload.get("QuotationCodeTable", {}).get("Data") or []:
        code = raw.get("Code", "")
        kind = raw.get("Classify")
        if (kind == "HK" and code.isdigit() and len(code) <= 5
                and (int(code) < 10000 or 80000 <= int(code) < 90000)):
            symbol, exchange = f"{code.zfill(5)}.HK", "HKEX"
        elif kind == "AStock" and len(code) == 6 and code.startswith(("0", "3", "6")):
            exchange = "SSE" if code.startswith("6") else "SZSE"
            symbol = f"{code}.{'SS' if exchange == 'SSE' else 'SZ'}"
        else:
            continue
        results.append({"symbol": symbol, "description": raw.get("Name") or code,
                        "displaySymbol": symbol, "exchange": exchange, "type": "Common Stock"})
    return {"result": results[:int(limit)]}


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
        symbol = f"{'sh' if code.startswith('6') else 'sz'}.{code}"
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
    for candidate in data.split("^"):
        parts = candidate.split("~")
        if len(parts) < 5:
            continue
        market, code, name, _, kind = parts[:5]
        if market == "hk" and kind == "GP" and code.isdigit() and len(code) <= 5:
            symbol, exchange = f"{code.zfill(5)}.HK", "HKEX"
        elif market in ("sh", "sz") and kind == "GP-A" and len(code) == 6:
            symbol, exchange = f"{code}.{'SS' if market == 'sh' else 'SZ'}", "SSE" if market == "sh" else "SZSE"
        else:
            continue
        results.append({"symbol": symbol, "description": name, "displaySymbol": symbol,
                        "exchange": exchange, "type": "Common Stock"})
    return {"result": results[:int(limit)]}


def ak_history(code, start, end, adjust):
    import akshare as ak
    frame = ak.stock_zh_a_hist(symbol=code, period="daily", start_date=start.replace("-", ""),
                             end_date=end.replace("-", ""), adjust={"none": "", "forward": "qfq", "backward": "hfq"}[adjust])
    fields = {"open": "开盘", "high": "最高", "low": "最低", "close": "收盘", "volume": "成交量", "amount": "成交额"}
    rows = [{"date": str(raw["日期"]), **{key: number(raw.get(field)) for key, field in fields.items()}}
            for raw in frame.to_dict("records")]
    for row in rows:
        if row["volume"] is not None:
            row["volume"] *= 100
    return {"symbol": code, "provider": "akshare/eastmoney", "adjust": adjust, "interval": "1d", "data": rows}


def ak_history_tx(code, start, end, adjust):
    import akshare as ak
    frame = ak.stock_zh_a_hist_tx(symbol=f"{'sh' if code.startswith('6') else 'sz'}{code}",
                                start_date=start.replace("-", ""), end_date=end.replace("-", ""),
                                adjust={"none": "", "forward": "qfq", "backward": "hfq"}[adjust], timeout=3)
    rows = [{"date": str(raw["date"]), **{key: number(raw.get(key)) for key in
            ("open", "high", "low", "close", "volume", "amount")}} for raw in frame.to_dict("records")]
    return {"symbol": code, "provider": "akshare/tencent", "adjust": adjust, "interval": "1d", "data": rows}


if __name__ == "__main__":
    actions = {"ak_quote": ak_quote, "tencent_quote": tencent_quote, "search": search, "search_tx": search_tx,
               "baostock_history": baostock_history, "ak_history_tx": ak_history_tx, "ak_history": ak_history}
    print(json.dumps(actions[sys.argv[1]](*sys.argv[2:]), ensure_ascii=False, allow_nan=False))
