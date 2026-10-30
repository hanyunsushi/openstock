import asyncio
import sys
import time
import json
import types
from datetime import date, datetime, timezone
import unittest
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException
import app
import providers


class AdapterTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        app._cache.clear()
        app._failures.clear()
        app._inflight.clear()
        app._slots = asyncio.Semaphore(4)
        app._quote_pending.clear()
        app._quote_batch_task = None
        app._provider_health.clear()

    async def test_deduplicates_parallel_requests(self):
        async def provider(*args):
            await asyncio.sleep(0.01)
            return {"c": 123}
        with patch.object(app, "run_provider", side_effect=provider) as mock:
            values = await asyncio.gather(*[app.load("generic:test", ["test"], []) for _ in range(8)])
            self.assertEqual(values, [{"c": 123}] * 8)
            self.assertEqual(mock.call_count, 1)

    async def test_fallback_failure_cooldown_and_stale_expiry(self):
        with patch.object(app, "run_provider", new=AsyncMock(side_effect=[TimeoutError(), {"c": 42}])) as mock:
            self.assertEqual(await app.load("generic:fallback", ["first", "backup"], []), {"c": 42})
            self.assertEqual(mock.call_count, 2)
        app._cache["quote:CN:600519"] = (0, time.time(), {"c": 42})
        with patch.object(app, "run_provider", new=AsyncMock(side_effect=TimeoutError())) as mock:
            self.assertEqual(await app.load("quote:CN:600519", ["first"], []), {"c": 42, "stale": True})
            await app.load("quote:CN:600519", ["first"], [])
            self.assertEqual(mock.call_count, 1)
            app._cache["quote:CN:600519"] = (0, time.time() - 601, {"c": 42})
            with self.assertRaises(HTTPException) as caught:
                await app.load("quote:CN:600519", ["first"], [])
            self.assertEqual(caught.exception.status_code, 503)

    async def test_provider_timeout_kills_the_process(self):
        create = asyncio.create_subprocess_exec
        processes = []
        async def slow(*args, **kwargs):
            p = await create(sys.executable, "-c", "import time; time.sleep(30)", **kwargs)
            processes.append(p)
            return p
        with patch.object(app.asyncio, "create_subprocess_exec", side_effect=slow):
            with self.assertRaises(TimeoutError):
                await app.run_provider("test", [], 0.05)
        self.assertIsNotNone(processes[0].returncode)

    def test_symbol_validation(self):
        self.assertEqual(app.market_and_code("0700.HK"), ("HK", "00700"))
        self.assertEqual(app.market_and_code("600519.SH"), ("CN", "600519"))
        self.assertEqual(app.market_and_code("AAPL"), ("US", "AAPL"))
        self.assertEqual(app.market_and_code("NASDAQ:SPCX"), ("US", "SPCX"))
        self.assertEqual(app.market_and_code("BRK.B"), ("US", "BRK.B"))
        for symbol in ["510300.SS", "SSE:518880", "588000.CN", "159915.SZ", "SZSE:159934"]:
            self.assertEqual(app.market_and_code(symbol), ("CN", symbol.split(":")[-1].split(".")[0]))
        for symbol in ["AAPL.HK", "../../AAPL", "BINANCE:BTCUSDT", "700.SS", "070000.HK", "600519.SZ", "000001.SS", "510300.SZ", "159915.SS", "SSE:159915", "SZSE:588000", "161725.SZ"]:
            with self.assertRaises(HTTPException):
                app.market_and_code(symbol)

    def test_us_quote_identity_currency_cap_and_new_york_daylight_saving(self):
        fields = [""] * 47
        fields[35] = "USD"
        for i, value in {1: "苹果", 2: "AAPL.OQ", 3: "348.91", 4: "343.83", 5: "348.00", 31: "5.08", 32: "1.48", 45: "50920.55344", 46: "Apple Inc."}.items():
            fields[i] = value
        for day, utc_hour in [("2026-10-29", 20), ("2026-12-01", 21)]:
            fields[30] = day + " 16:00:01"
            with patch.object(providers, "http_get", return_value='v_usAAPL="' + "~".join(fields) + '";') as mock:
                q = providers.tencent_quote("US", "AAPL")
            self.assertEqual(mock.call_args.args[0], "https://qt.gtimg.cn/q=usAAPL")
            self.assertEqual((q["c"], q["dp"], q["currency"], q["exchange"]), (348.91, 1.48, "USD", "NASDAQ"))
            self.assertEqual(q["name"], "Apple Inc.")
            self.assertAlmostEqual(q["marketCap"], 5092055344000)
            self.assertEqual(q["t"], int(datetime.fromisoformat(day).replace(hour=utc_hour, second=1, tzinfo=timezone.utc).timestamp()))
            self.assertTrue(q["delayed"])
        with patch.object(providers, "http_get", return_value='v_usAAPL="' + "~".join(fields) + '";'):
            with self.assertRaises(ValueError):
                providers.tencent_quote("US", "NVDA")

    async def test_us_uses_only_public_stock_quote_provider(self):
        with patch.object(app, "load", new=AsyncMock(return_value={"c": 348.91})) as mock:
            await app.quote("AAPL")
        self.assertEqual(mock.call_args.args[:3], ("quote:US:AAPL", ["tencent_quote", "ak_quote"], ["US", "AAPL"]))

    def test_etf_search_on_both_providers_excludes_other_funds_and_bad_markets(self):
        response = 'v_hint="sh~510300~沪深300ETF~hs300~ETF^sz~159915~创业板ETF~cyb~ETF^sz~159632~纳斯达克ETF华安~nsdketfha~QDII-ETF^sh~513500~标普500ETF博时~bp500etfbs~QDII-ETF^sz~161725~白酒LOF~bj~LOF^sz~161130~纳斯达克LOF~nsdklof~QDII-LOF^sh~159915~错市场ETF~bad~ETF"'
        with patch.object(providers, "http_get", return_value=response):
            rows = providers.search_tx("ETF", "15")["result"]
        self.assertEqual([(r["symbol"], r["type"]) for r in rows], [("510300.SS", "ETF"), ("159915.SZ", "ETF"), ("159632.SZ", "ETF"), ("513500.SS", "ETF")])
        data = [{"Code": c, "Name": n, "Classify": k, "MktNum": m} for c, n, k, m in [
            ("510300", "沪深300ETF", "Fund", "1"), ("159915", "创业板ETF", "Fund", "0"),
            ("161725", "白酒LOF", "Fund", "0"), ("501225", "海外ETF联接LOF", "Fund", "1"), ("510300", "场外ETF联接", "OTCFUND", "150"),
            ("518880", "黄金ETF", "Fund", "0"), ("600519", "贵州茅台", "AStock", "1")]]
        with patch.object(providers, "http_get", return_value=json.dumps({"QuotationCodeTable": {"Data": data}})):
            rows = providers.search("ETF", "15")["result"]
        self.assertEqual([(r["symbol"], r["type"]) for r in rows], [("510300.SS", "ETF"), ("159915.SZ", "ETF"), ("600519.SS", "Common Stock")])

    async def test_empty_search_uses_backup_and_caches_nonempty_result(self):
        result = {"result": [{"symbol": "159632.SZ", "type": "ETF", "description": "纳斯达克ETF华安"}]}
        with patch.object(app, "run_provider", new=AsyncMock(side_effect=[{"result": []}, result])) as mock:
            self.assertEqual((await app.search("159632", 15))["result"][0]["symbol"], "159632.SZ")
            self.assertEqual((await app.search("159632", 15))["result"][0]["symbol"], "159632.SZ")
        self.assertEqual([call.args[0] for call in mock.call_args_list], ["search_tx", "search"])
        self.assertGreater(app._cache["search:159632:15"][0], time.time() + 86000)

    async def test_both_empty_searches_return_empty_with_short_cache(self):
        with patch.object(app, "run_provider", new=AsyncMock(return_value={"result": []})) as mock:
            self.assertEqual((await app.search("159999", 15))["result"], [])
            self.assertEqual((await app.search("159999", 15))["result"], [])
        self.assertEqual(mock.call_count, 2)
        self.assertLessEqual(app._cache["search:159999:15"][0], time.time() + app.CACHE_SECONDS)
        self.assertNotIn("search:159999:15", app._failures)

    async def test_empty_search_survives_backup_failure(self):
        with patch.object(app, "run_provider", new=AsyncMock(side_effect=[{"result": []}, TimeoutError()])):
            self.assertEqual((await app.search("159999", 15))["result"], [])
        self.assertLessEqual(app._cache["search:159999:15"][0], time.time() + app.CACHE_SECONDS)

    async def test_search_failures_remain_errors(self):
        with patch.object(app, "run_provider", new=AsyncMock(side_effect=TimeoutError())):
            with self.assertRaises(HTTPException) as caught:
                await app.search("159632", 15)
        self.assertEqual(caught.exception.status_code, 503)
        self.assertNotIn("search:159632:15", app._cache)

    def test_etf_quotes_use_actual_exchange_and_preserve_decimal_prices(self):
        fields = [""] * 62
        fields[61] = "ETF"
        for code, prefix in [("510300", "sh"), ("159915", "sz")]:
            fields[1:6] = ["ETF", code, "4.217", "4.2", "4.21"]
            with patch.object(providers, "http_get", return_value='v_quote="' + "~".join(fields) + '";') as mock:
                q = providers.tencent_quote("CN", code)
            self.assertEqual(mock.call_args.args[0], f"https://qt.gtimg.cn/q={prefix}{code}")
            self.assertEqual(q["c"], 4.217)
            self.assertEqual(q["exchange"], "SSE" if prefix == "sh" else "SZSE")
        data = {"f57": "518880", "f58": "黄金ETF", "f43": 8.321, "f170": 1.2}
        with patch.object(providers, "http_get", return_value=json.dumps({"data": data})) as mock:
            q = providers.ak_quote("CN", "518880")
        self.assertIn("secid=1.518880", mock.call_args.args[0])
        self.assertEqual((q["c"], q["currency"]), (8.321, "CNY"))

    async def test_etf_history_uses_fund_aware_providers(self):
        with patch.object(app, "load", new=AsyncMock(return_value={"data": []})) as mock:
            await app.history("510300.SS", date(2026, 10, 20), date(2026, 10, 29), "none")
        self.assertEqual(mock.call_args.args[1], ["ak_history_tx", "ak_history"])
        frame = types.SimpleNamespace(empty=False, to_dict=lambda _: [{"日期": "2026-10-29", "收盘": 4.2, "成交量": 12}])
        fetch = unittest.mock.Mock(return_value=frame)
        with patch.dict(sys.modules, {"akshare": types.SimpleNamespace(fund_etf_hist_em=fetch)}):
            result = providers.ak_history("510300", "2026-10-20", "2026-10-29", "forward")
        self.assertEqual(fetch.call_args.kwargs["adjust"], "qfq")
        self.assertEqual(result["data"][0]["volume"], 1200)

    def test_tencent_quote_units_and_trade_timestamp(self):
        fields = [""] * 76
        fields[75] = "HKD"
        fields[63] = "GP"
        for index, value in {1: "腾讯控股", 2: "00700", 3: "425.8", 4: "424.8", 5: "428.4",
                             30: "2026/10/12 16:08:24", 31: "1", 32: "0.24", 33: "430.4", 34: "423.4", 45: "38716.3433"}.items():
            fields[index] = value
        with patch.object(providers, "http_get", return_value='v_hk00700="' + "~".join(fields) + '";'):
            quote = providers.tencent_quote("HK", "00700")
        self.assertEqual(quote["c"], 425.8)
        self.assertEqual(quote["currency"], "HKD")
        self.assertAlmostEqual(quote["marketCap"], 3871634330000)
        self.assertEqual(quote["t"], 1791792504)
        self.assertTrue(quote["delayed"])

    def test_rejects_nonfinite_numbers(self):
        for value in ["nan", "inf", "-", None]:
            self.assertIsNone(providers.number(value))

    def test_search_filters_warrants_indexes_and_us(self):
        response = 'v_hint="sh~000847~指数~zs~ZS^hk~00700~\\u817e\\u8baf\\u63a7\\u80a1~txkg~GP^hk~13005~认购证~qz~QZ^us~tme.n~腾讯音乐~tme~GP"'
        with patch.object(providers, "http_get", return_value=response):
            results = providers.search_tx("腾讯", "15")["result"]
        self.assertEqual([item["symbol"] for item in results], ["00700.HK", "TME"])
        self.assertEqual(results[0]["description"], "腾讯控股")


if __name__ == "__main__":
    unittest.main()
