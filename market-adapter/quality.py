"""Validate complete source snapshots before caching or selecting them."""
import math
import time
from datetime import date, datetime
from zoneinfo import ZoneInfo
from instruments import CONTRACT

MAX_TRADE_AGE = 14 * 86400


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def validate_quote(raw, market, code, now=None):
    now = time.time() if now is None else now
    if not isinstance(raw, dict) or raw.get('code') != code:
        raise ValueError('Quote identity mismatch')
    if raw.get('currency') not in CONTRACT['capabilities'][market]['currency']:
        raise ValueError('Quote currency mismatch')
    if market == 'CN':
        from instruments import cn_exchange
        if raw.get('exchange') != cn_exchange(code): raise ValueError('Quote exchange mismatch')
    if market == 'HK' and raw.get('exchange') != 'HKEX': raise ValueError('Quote exchange mismatch')
    if market == 'US' and raw.get('exchange') not in ('NASDAQ','NYSE','AMEX','NYSEARCA','BATS','IEX'): raise ValueError('Unverified US exchange')
    quote = {**raw}
    if not finite(quote.get('c')) or quote['c'] <= 0: raise ValueError('No positive price')
    for key in ('o','h','l','pc','d','dp','marketCap'):
        if quote.get(key) is not None and not finite(quote[key]): raise ValueError('Nonfinite quote field')
        if key in ('o','h','l','pc','marketCap') and quote.get(key) is not None and quote[key] <= 0: quote[key] = None
    if not finite(quote.get('t')) or quote['t'] <= 0 or quote['t'] > now + 300 or now - quote['t'] > MAX_TRADE_AGE:
        raise ValueError('Missing, future or expired trade time')
    if quote.get('pc'):
        change = quote['c'] - quote['pc']
        percent = change / quote['pc'] * 100
        if quote.get('d') is not None and abs(quote['d'] - change) > max(0.011, quote['c'] * 0.0001): raise ValueError('Inconsistent price change')
        if quote.get('dp') is not None and abs(quote['dp'] - percent) > 0.06: raise ValueError('Inconsistent percent change')
        quote['d'] = quote['d'] if quote.get('d') is not None else change
        quote['dp'] = quote['dp'] if quote.get('dp') is not None else percent
    if quote.get('h') and quote.get('l') and quote['h'] < quote['l']: raise ValueError('Invalid price range')
    if quote.get('h') and quote['c'] > quote['h'] * 1.001: raise ValueError('Price above range')
    if quote.get('l') and quote['c'] < quote['l'] * 0.999: raise ValueError('Price below range')
    quote.update({'fetchedAt':int(now),'tradeAgeSeconds':max(0,int(now - quote['t'])), 'quality':'validated'})
    return quote


def quote_rank(quote):
    # A newer complete snapshot wins; do not splice fields from different sessions/sources.
    complete = sum(quote.get(k) is not None for k in ('pc','d','dp','h','l','o'))
    return (int(quote.get('t') or 0) // 60, complete)


def needs_backup(quote, now=None):
    now = time.time() if now is None else now
    market = 'CN' if quote.get('exchange') in ('SSE','SZSE') else 'HK' if quote.get('exchange') == 'HKEX' else 'US'
    session = CONTRACT['sessions'][market]
    local = datetime.fromtimestamp(now, ZoneInfo(session['timeZone']))
    minute = local.hour * 60 + local.minute
    opened = local.weekday() < 5 and any(start <= minute < end for start,end in session['hours'])
    age = now - quote['t']
    return any(quote.get(key) is None for key in ('pc','d','dp')) or age > 3*86400 or opened and age > 20*60


def validate_history(raw, code, start, end, adjust):
    if not isinstance(raw, dict) or raw.get('symbol') != code or raw.get('adjust') != adjust or raw.get('interval') != '1d':
        raise ValueError('History identity or adjustment mismatch')
    rows = raw.get('data')
    if not isinstance(rows, list) or not rows: raise ValueError('No history')
    previous = None
    for row in rows:
        day = date.fromisoformat(row['date'])
        if not start <= day <= end or previous and day <= previous: raise ValueError('History dates invalid')
        previous = day
        if any(not finite(row.get(k)) or row[k] <= 0 for k in ('open','high','low','close')): raise ValueError('Invalid OHLC')
        if row['high'] < max(row['open'],row['close'],row['low']) or row['low'] > min(row['open'],row['close']): raise ValueError('Invalid OHLC range')
        for key in ('volume','amount'):
            if row.get(key) is not None and (not finite(row[key]) or row[key] < 0): raise ValueError('Invalid history units')
    return {**raw,'quality':'validated'}
