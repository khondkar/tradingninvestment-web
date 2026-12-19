from datetime import datetime, timezone
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import unittest

spec = spec_from_file_location("quotes", Path(__file__).resolve().parents[1] / "refresh-article-prices.py")
quotes = module_from_spec(spec)
spec.loader.exec_module(quotes)


class ArticlePrices(unittest.TestCase):
    def setUp(self):
        self.days = ["2025-12-24", "2025-12-26"]
        self.close = int(datetime(2025, 12, 26, 21, tzinfo=timezone.utc).timestamp())
        self.data = dict(open=[10, 11], high=[11, 13], low=[8, 10], volume=[20, 30], close=[10, 12])
        self.result = dict(meta=dict(symbol="BRK-B", currency="USD", dataGranularity="1d",
                                     regularMarketTime=self.close),
                           timestamp=[self.close-2*86400, self.close],
                           indicators=dict(quote=[self.data], adjclose=[dict(adjclose=[8, 10])]))

    def read(self):
        return quotes.extract("BRK.B", self.result, self.days, self.close)

    def test_uses_only_closed_sessions_and_accounts_for_early_close(self):
        days, _ = quotes.completed(datetime(2025, 12, 26, 19, tzinfo=timezone.utc))
        self.assertEqual(days[-1], "2025-12-24")
        days, _ = quotes.completed(datetime(2025, 12, 24, 18, 1, tzinfo=timezone.utc))
        self.assertEqual(days[-1], "2025-12-24")

    def test_uses_close_not_adjusted(self):
        self.assertEqual(self.read()["rows"], [["2025-12-24", 10], ["2025-12-26", 12]])

    def test_rejects_unconfirmed_and_bad_quotes(self):
        self.result["meta"]["regularMarketTime"] -= 1
        with self.assertRaises(ValueError):
            self.read()
        self.result["meta"]["regularMarketTime"] = self.close
        for value in [None, float("nan"), 0, 14]:
            self.data["close"][-1] = value
            with self.assertRaises(ValueError):
                self.read()
        self.data["close"][-1] = 12
        self.result["timestamp"][0] = self.close
        with self.assertRaises(ValueError):
            self.read()
