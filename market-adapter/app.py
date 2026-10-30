"""Internal stock data API with bounded, isolated provider calls."""
from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import sys
import time
from datetime import date
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from providers import cn_exchange, is_etf

app = FastAPI(title="OpenStock Market Data Adapter", version="1.2.0")
CACHE_SECONDS = max(15, int(os.getenv("AKSHARE_CACHE_SECONDS", "60")))
FETCH_TIMEOUT_SECONDS = max(1, float(os.getenv("AKSHARE_FETCH_TIMEOUT_SECONDS", "4")))
FAILURE_SECONDS = 30
MAX_STALE_SECONDS = 600
MAX_CACHE_ENTRIES = 1000
_cache: dict[str, tuple[float, float, Any]] = {}
_failures: dict[str, float] = {}
_inflight: dict[str, asyncio.Task] = {}
_slots = asyncio.Semaphore(4)
logger = logging.getLogger("uvicorn.error")


def market_and_code(symbol: str) -> tuple[str, str]:
    value = symbol.strip().upper()
    match = re.fullmatch(r"(?:(?:NASDAQ|NYSE|AMEX):)?([A-Z][A-Z0-9]{0,9}(?:[.-][A-Z])?)", value)
    if match:
        return "US", match[1]
    match = re.fullmatch(r"(\d{1,5})\.HK|HKEX:(\d{1,5})", value)
    if match:
        return "HK", (match[1] or match[2]).zfill(5)
    match = re.fullmatch(r"(\d{6})\.(SS|SZ|SH|CN)|(SSE|SZSE):(\d{6})", value)
    if match:
        code = match[1] or match[4]
        if cn_exchange(code):
            exchange = match[2] or match[3]
            if exchange in ("SS", "SH", "SSE") and cn_exchange(code) != "SSE":
                raise HTTPException(400, "Symbol does not belong to Shanghai")
            if exchange in ("SZ", "SZSE") and cn_exchange(code) != "SZSE":
                raise HTTPException(400, "Symbol does not belong to Shenzhen")
            return "CN", code
    raise HTTPException(400, "Use a supported US, Shanghai/Shenzhen or Hong Kong stock symbol")


async def run_provider(action: str, args: list[str], timeout: float) -> Any:
    # A killed child closes blocked AKShare/BaoStock sockets too.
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


async def refresh(key: str, providers: list[str], args: list[str], ttl: int, timeout: float) -> Any:
    try:
        await asyncio.wait_for(_slots.acquire(), 2)
    except TimeoutError:
        raise HTTPException(503, "Market data adapter is busy")
    try:
        empty_search = None
        for provider in providers:
            try:
                result = await run_provider(provider, args, timeout)
                if key.startswith("search:") and not result.get("result"):
                    empty_search = result
                    continue
                break
            except (RuntimeError, TimeoutError, ValueError, IndexError):
                logger.warning("Market provider unavailable: %s", provider)
        else:
            if empty_search is None:
                if len(_failures) >= MAX_CACHE_ENTRIES:
                    _failures.pop(next(iter(_failures)))
                _failures[key] = time.time() + FAILURE_SECONDS
                raise HTTPException(503, "Market data providers temporarily unavailable")
            result = empty_search
            ttl = min(ttl, CACHE_SECONDS)
        if len(_cache) >= MAX_CACHE_ENTRIES:
            _cache.pop(next(iter(_cache)))
        _cache[key] = (time.time() + ttl, time.time(), result)
        _failures.pop(key, None)
        return result
    finally:
        _slots.release()


async def load(key: str, providers: list[str], args: list[str], ttl: int = CACHE_SECONDS,
               timeout: float = FETCH_TIMEOUT_SECONDS) -> Any:
    now = time.time()
    hit = _cache.get(key)
    if hit and hit[0] > now:
        return hit[2]
    if _failures.get(key, 0) > now:
        if hit and now - hit[1] <= MAX_STALE_SECONDS:
            return {**hit[2], "stale": True} if key.startswith("quote:") else hit[2]
        raise HTTPException(503, "Market data provider is cooling down")
    pending = _inflight.get(key)
    if pending is None:
        pending = asyncio.create_task(refresh(key, providers, args, ttl, timeout))
        _inflight[key] = pending
        pending.add_done_callback(lambda task: _inflight.pop(key, None))
    try:
        return await asyncio.shield(pending)
    except HTTPException:
        if hit and time.time() - hit[1] <= MAX_STALE_SECONDS:
            return {**hit[2], "stale": True} if key.startswith("quote:") else hit[2]
        raise


@app.get("/health")
def health() -> dict[str, Any]:
    return {"ok": True, "markets": ["US", "CN", "HK"], "cacheSeconds": CACHE_SECONDS,
            "providerTimeoutSeconds": FETCH_TIMEOUT_SECONDS,
            "providers": {"US": ["tencent"], "CN": ["tencent", "akshare/eastmoney"], "HK": ["tencent"],
                          "dailyHistory": ["baostock", "akshare/tencent", "akshare/eastmoney"]},
            "cachedRequests": len(_cache)}


@app.get("/quote")
async def quote(symbol: str = Query(min_length=1, max_length=20)) -> dict[str, Any]:
    market, code = market_and_code(symbol)
    providers = ["tencent_quote", "ak_quote"] if market == "CN" else ["tencent_quote"]
    return await load(f"quote:{market}:{code}", providers, [market, code])


@app.get("/search")
async def search(q: str = Query(default="", max_length=40),
                 limit: int = Query(default=15, ge=1, le=50)) -> dict[str, Any]:
    query = q.strip()
    if not query:
        return {"result": []}
    return await load(f"search:{query.upper()}:{limit}", ["search_tx", "search"], [query, str(limit)], ttl=86400, timeout=5)


@app.get("/history")
async def history(symbol: str = Query(min_length=1, max_length=20),
                  start: date = Query(), end: date = Query(),
                  adjust: str = Query(default="none", pattern="^(none|forward|backward)$")) -> dict[str, Any]:
    market, code = market_and_code(symbol)
    if market != "CN":
        raise HTTPException(400, "Daily history is available for Shanghai/Shenzhen stocks")
    if end < start or (end - start).days > 3660:
        raise HTTPException(400, "Use an ordered date range of at most ten years")
    providers = ["ak_history_tx", "ak_history"] if is_etf(code) else ["baostock_history", "ak_history_tx", "ak_history"]
    return await load(f"history:{code}:{start}:{end}:{adjust}", providers,
                      [code, str(start), str(end), adjust], ttl=3600, timeout=15)
