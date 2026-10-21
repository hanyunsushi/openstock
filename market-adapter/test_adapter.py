import asyncio
import sys
import time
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

    async def test_deduplicates_parallel_requests(self):
        async def provider(*args):
            await asyncio.sleep(0.01)
            return {"c": 123}
        with patch.object(app, "run_provider", side_effect=provider) as mock:
            values = await asyncio.gather(*[app.load("quote:CN:600519", ["test"], []) for _ in range(8)])
            self.assertEqual(values, [{"c": 123}] * 8)
            self.assertEqual(mock.call_count, 1)

    async def test_fallback_failure_cooldown_and_stale_expiry(self):
        with patch.object(app, "run_provider", new=AsyncMock(side_effect=[TimeoutError(), {"c": 42}])) as mock:
            self.assertEqual(await app.load("quote:CN:600519", ["first", "backup"], []), {"c": 42})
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
        for symbol in ["AAPL", "700.SS", "070000.HK", "600519.SZ", "000001.SS"]:
            with self.assertRaises(HTTPException):
                app.market_and_code(symbol)

    def test_tencent_quote_units_and_trade_timestamp(self):
        fields = [""] * 46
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
        self.assertEqual([item["symbol"] for item in results], ["00700.HK"])
        self.assertEqual(results[0]["description"], "腾讯控股")


if __name__ == "__main__":
    unittest.main()
