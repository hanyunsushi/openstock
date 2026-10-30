"""Internal market API: verified identities, source isolation and bounded degradation."""
from __future__ import annotations

import asyncio
import json
import logging
import os
import sys
import time
from datetime import date
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from instruments import CONTRACT, identify, is_etf, merge_search, search_query
from quality import validate_quote, quote_rank, needs_backup, validate_history

app = FastAPI(title="OpenStock Market Data Adapter", version="2.0.0")
CACHE_SECONDS = max(15, int(os.getenv("AKSHARE_CACHE_SECONDS", "60")))
FETCH_TIMEOUT_SECONDS = max(1, float(os.getenv("AKSHARE_FETCH_TIMEOUT_SECONDS", "4")))
FAILURE_SECONDS = 30
MAX_STALE_SECONDS = 600
MAX_CACHE_ENTRIES = 1000
_cache: dict[str, tuple[float, float, Any]] = {}
_failures: dict[str, float] = {}
_inflight: dict[str, asyncio.Task] = {}
_provider_health: dict[str, dict] = {}
_slots = asyncio.Semaphore(4)
_quote_pending = {}
_quote_batch_task = None
logger = logging.getLogger("uvicorn.error")


def market_and_code(symbol: str) -> tuple[str, str]:
    item = identify(symbol)
    if not item:
        raise HTTPException(400, "Use a supported US, Shanghai/Shenzhen or Hong Kong security symbol")
    return item['market'], item['code']


async def run_provider(action: str, args: list[str], timeout: float) -> Any:
    # A killed child closes blocked synchronous provider sockets too.
    process = await asyncio.create_subprocess_exec(
        sys.executable, str(Path(__file__).with_name("providers.py")), action, *args,
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
    )
    try:
        stdout, _ = await asyncio.wait_for(process.communicate(), timeout)
        if process.returncode:
            raise RuntimeError(f"{action} exited with status {process.returncode}")
        return json.loads(stdout.decode().strip().splitlines()[-1])
    finally:
        if process.returncode is None:
            process.kill()
            await process.communicate()


async def call_provider(action, args, timeout, validate=lambda value: value):
    # Single-symbol calls scope cooldown by market; coalesced quotes share one transport.
    scope = action + ':' + (args[0] if args and args[0] in ('CN','HK','US') else 'global')
    state = _provider_health.setdefault(scope, {'failures':0, 'calls':0, 'openUntil':0})
    if state['openUntil'] > time.time(): raise RuntimeError('Source cooling down')
    try:
        await asyncio.wait_for(_slots.acquire(), max(4, timeout))
    except TimeoutError:
        raise HTTPException(503, "Market data adapter is busy")
    started = time.monotonic()
    try:
        state['calls'] += 1
        raw = await run_provider(action, args, timeout)
        if isinstance(raw, dict) and raw.get('error'): raise ValueError('No eligible source result')
        result = validate(raw)
        if isinstance(raw, dict) and 'filteredTypeCounts' in raw: state['filteredTypeCounts'] = raw['filteredTypeCounts']
        state.update(failures=0, openUntil=0, lastSuccess=int(time.time()), status='available')
        return result
    except (ValueError, IndexError, KeyError, TypeError):
        state['rejectedResults'] = state.get('rejectedResults', 0) + 1
        raise
    except (RuntimeError, TimeoutError):
        state['failures'] += 1
        state.update(status='unavailable', lastFailure=int(time.time()))
        if state['failures'] >= 3: state['openUntil'] = time.time() + FAILURE_SECONDS
        logger.warning('Market source unavailable: %s', scope)
        raise
    finally:
        state['latencyMs'] = round((time.monotonic() - started) * 1000)
        _slots.release()


async def batched_tencent_quote(market, code, timeout):
    global _quote_batch_task
    if len(_quote_pending) >= MAX_CACHE_ENTRIES: raise HTTPException(503, 'Quote queue is full')
    key = market + ':' + code
    future = asyncio.get_running_loop().create_future()
    _quote_pending[key] = (market,code,timeout,future)
    if _quote_batch_task is None:
        _quote_batch_task = asyncio.create_task(dispatch_quote_batch())
    return await asyncio.shield(future)


async def dispatch_quote_batch():
    global _quote_batch_task
    # Coalesce one dashboard/portfolio burst; each child still owns one bounded source call.
    await asyncio.sleep(.02)
    pending = list(_quote_pending.values())
    _quote_pending.clear()
    _quote_batch_task = None
    async def fetch_group(group):
        try:
            def validate(raw):
                if not isinstance(raw,dict) or not isinstance(raw.get('quotes'),dict): raise ValueError('Invalid batch quote schema')
                return raw['quotes']
            quotes = await call_provider('tencent_quotes', [json.dumps([[m,c] for m,c,_,_ in group])],
                                         min(t for _,_,t,_ in group), validate)
            for market,code,_,future in group:
                if future.done(): continue
                try: future.set_result(validate_quote(quotes.get(market+':'+code),market,code))
                except (ValueError,KeyError,TypeError) as error:
                    state=_provider_health['tencent_quotes:global']
                    state['rejectedResults']=state.get('rejectedResults',0)+1
                    future.set_exception(error)
        except ERRORS as error:
            for _,_,_,future in group:
                if not future.done(): future.set_exception(error)
    await asyncio.gather(*[fetch_group(pending[i:i+25]) for i in range(0,len(pending),25)])


ERRORS = (RuntimeError, TimeoutError, ValueError, IndexError, KeyError, TypeError, HTTPException)


def search_payload(raw):
    if not isinstance(raw, dict) or not isinstance(raw.get('result'), list):
        raise ValueError('Invalid search schema')
    if any(not isinstance(row, dict) or not all(isinstance(row.get(key), str) and row[key].strip() for key in ('symbol','description','type')) for row in raw['result']):
        raise ValueError('Invalid search row schema')
    return raw


async def refresh_search(query, limit, timeout):
    normalized, identity, explicit = search_query(query)
    if explicit and not identity:
        return {'result':[], 'sources':[], 'partial':False}, CACHE_SECONDS
    names = ['search_tx','search']
    tasks = [call_provider(name, [normalized, '50'], timeout, search_payload) for name in names]
    use_us = not (identity and identity['market'] in ('CN','HK'))
    if use_us:
        names.append('nasdaq-directory')
        tasks.append(load('directory:US', ['us_directory'], [], ttl=86400, timeout=10))
    responses = await asyncio.gather(*tasks, return_exceptions=True)
    groups, statuses = [], []
    directory = next((r for name,r in zip(names,responses) if name == 'nasdaq-directory' and not isinstance(r, BaseException)), None)
    approved = {r['symbol'] for r in directory['result']} if directory else None
    portal_codes = {row.get('symbol') for response in responses[:2] if not isinstance(response, BaseException) for row in response['result']}
    for name, response in zip(names, responses):
        success = not isinstance(response, BaseException)
        statuses.append({'source':name, 'status':('stale' if response.get('stale') else 'available') if success else 'unavailable'})
        if success:
            rows = response['result']
            if name == 'nasdaq-directory':
                needle = normalized.upper()
                rows = [r for r in rows if r['symbol'] in portal_codes or needle in r['symbol'].upper() or needle in r['description'].upper()]
            elif approved is not None:
                rows = [r for r in rows if not (identify(str(r.get('symbol',''))) or {}).get('market') == 'US' or r['symbol'] in approved]
            groups.append(rows)
    if not groups: raise HTTPException(503, 'Search directories temporarily unavailable')
    rows = merge_search(query, groups, limit)
    partial = any(s['status'] != 'available' for s in statuses)
    return {'result':rows,'sources':statuses,'partial':partial}, CACHE_SECONDS if partial or not rows else 86400


async def refresh(key: str, providers: list[str], args: list[str], ttl: int, timeout: float) -> Any:
    try:
        if key.startswith('search:'):
            result, ttl = await refresh_search(args[0], int(args[1]), timeout)
        else:
            valid = []
            for provider in providers:
                try:
                    def validate(raw):
                        if key.startswith('quote:'): return validate_quote(raw, args[0], args[1])
                        if key.startswith('history:'): return validate_history(raw, args[0], date.fromisoformat(args[1]), date.fromisoformat(args[2]), args[3])
                        if key.startswith('directory:'): return search_payload(raw)
                        return raw
                    result = await batched_tencent_quote(args[0], args[1], timeout) if provider == 'tencent_quote' and key.startswith('quote:') else await call_provider(provider, args, timeout, validate)
                    valid.append(result)
                    if not key.startswith('quote:') or not needs_backup(result): break
                except ERRORS:
                    continue
            if not valid: raise HTTPException(503, 'Market data providers temporarily unavailable')
            result = max(valid, key=quote_rank) if key.startswith('quote:') else valid[0]
        if len(_cache) >= MAX_CACHE_ENTRIES: _cache.pop(next(iter(_cache)))
        _cache[key] = (time.time() + ttl, time.time(), result)
        _failures.pop(key, None)
        return result
    except HTTPException:
        if len(_failures) >= MAX_CACHE_ENTRIES: _failures.pop(next(iter(_failures)))
        _failures[key] = time.time() + FAILURE_SECONDS
        raise


async def load(key: str, providers: list[str], args: list[str], ttl: int = CACHE_SECONDS,
               timeout: float = FETCH_TIMEOUT_SECONDS) -> Any:
    now = time.time()
    hit = _cache.get(key)
    if hit and hit[0] > now: return hit[2]
    def stale():
        return {**hit[2], 'stale':True} if key.startswith(('quote:','directory:')) else hit[2]
    # Listings may survive one additional day; price snapshots only ten minutes since fetch.
    stale_limit = 86400 * 2 if key.startswith('directory:') else MAX_STALE_SECONDS
    if _failures.get(key, 0) > now:
        if hit and now - hit[1] <= stale_limit: return stale()
        raise HTTPException(503, 'Market data provider is cooling down')
    pending = _inflight.get(key)
    if pending is None:
        pending = asyncio.create_task(refresh(key, providers, args, ttl, timeout))
        _inflight[key] = pending
        pending.add_done_callback(lambda task: _inflight.pop(key, None))
    try:
        return await asyncio.shield(pending)
    except HTTPException:
        if hit and time.time() - hit[1] <= stale_limit: return stale()
        raise


@app.get('/capabilities')
def capabilities():
    return CONTRACT


@app.get('/health')
def health():
    return {'ok':True, 'version':'2.0.0', 'contractVersion':CONTRACT['version'],
            'cacheSeconds':CACHE_SECONDS, 'providerTimeoutSeconds':FETCH_TIMEOUT_SECONDS,
            'cachedRequests':len(_cache), 'sources':_provider_health}


@app.get('/quote')
async def quote(symbol: str = Query(min_length=1, max_length=30)):
    market, code = market_and_code(symbol)
    result = await load(f'quote:{market}:{code}', ['tencent_quote','ak_quote'], [market, code])
    requested = identify(symbol)
    # Explicit exchange aliases must match the verified source listing.
    if market == 'US' and requested['exchange'] != 'US':
        family = lambda e: 'ARCA' if e in ('ARCA','NYSEARCA','AMEX') else e
        if family(requested['exchange']) != family(result['exchange']): raise HTTPException(400, 'Listing exchange mismatch')
    return result


@app.get('/search')
async def search(q: str = Query(default='', max_length=80), limit: int = Query(default=15, ge=1, le=50)):
    query = q.strip()
    if not query: return {'result':[]}
    return await load(f'search:{query.upper()}:{limit}', [], [query,str(limit)], ttl=86400, timeout=5)


@app.get('/history')
async def history(symbol: str = Query(min_length=1, max_length=30), start: date = Query(), end: date = Query(),
                  adjust: str = Query(default='none', pattern='^(none|forward|backward)$')):
    market, code = market_and_code(symbol)
    if market != 'CN': raise HTTPException(400, 'Native daily history is available for Shanghai/Shenzhen securities')
    if end < start or (end-start).days > 3660: raise HTTPException(400, 'Use an ordered date range of at most ten years')
    providers = ['ak_history_tx','ak_history'] if is_etf(code) else ['ak_history_tx','ak_history','baostock_history']
    return await load(f'history:{code}:{start}:{end}:{adjust}', providers, [code,str(start),str(end),adjust], ttl=3600, timeout=15)
