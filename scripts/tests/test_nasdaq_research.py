import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import update_nasdaq_research as research


class NasdaqResearchTest(unittest.TestCase):
    def test_verify_composite_weights_and_keep_verified_date_if_unavailable(self):
        header = "Nasdaq Composite\nTOP 10 COMPONENTS BY WEIGHT\n"
        rows = "".join(f"{ticker} COMPANY {weight:.2f}% Stocks 12.50%\n"
                       for ticker, weight in zip("ABCDEFGHIJ", range(10, 0, -1)))
        text = header + rows + "All Information as of 09/30/2026."
        as_of, stocks = research.weights(text)
        self.assertEqual(as_of, "2026-09-30")
        self.assertEqual([stock["weight"] for stock in stocks], list(range(10, 0, -1)))
        for bad in [text.replace("Composite", "100"), text.replace("J COMPANY", "A COMPANY"),
                    text.replace("10.00%", "0.10%"), text.replace("J COMPANY 1.00%", "")]:
            with self.assertRaises(ValueError):
                research.weights(bad)
        with patch.object(research, "fetch", side_effect=OSError):
            prior = {"asOf": as_of, "holdings": stocks}
            self.assertEqual(research.constituents("2026-12-16", prior), (as_of, stocks))
            with self.assertRaises(OSError):
                research.constituents("2026-12-16", {})

    def test_split_adjusted_prices_and_first_listing_returns(self):
        dates = ["2025-12-31", "2026-01-02", "2026-01-05"]
        stock = dict(ticker="ABC", name="Example", weight=5)
        ytd = research.stock_result(stock, dict(zip(dates, [100, 80, 60])), dates[0])
        self.assertEqual((ytd["gain"], ytd["dd"], ytd["ytd"]), (-20, -25, -40))
        new = research.stock_result(stock, dict(zip(dates[1:], [80, 60])), dates[0])
        self.assertIsNone(new["ytd"])
        self.assertEqual(new["since"], -25)

    def test_unconfirmed_market_close_is_rejected(self):
        raw = {"chart": {"result": [{"meta": {"symbol": "ABC", "currency": "USD",
               "dataGranularity": "1d", "regularMarketTime": 80}}]}}
        with patch.object(research, "fetch", return_value=json.dumps(raw).encode()):
            with self.assertRaisesRegex(RuntimeError, "Could not verify ABC"):
                research.yahoo("ABC", ["2026-01-02"], 100)

    def test_treasury_quotes_do_not_look_ahead_or_bridge_long_gaps(self):
        rates = {"1981-09-01": 12.5, "1981-09-03": 13.0}
        bills = {"1981-08-31": 12.0}
        actual = research.treasury(["1981-08-31", "1981-09-02"], rates, bills)
        self.assertAlmostEqual(actual["1981-08-31"], (100 / (100-12*91/360)-1)*365/91*100, places=6)
        self.assertEqual(actual["1981-09-02"], 12.5)
        with self.assertRaises(ValueError):
            research.treasury(["1981-09-15"], rates, bills)
