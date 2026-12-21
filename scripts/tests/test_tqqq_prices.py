import importlib.util
from datetime import datetime
from pathlib import Path
import unittest
from unittest.mock import Mock

import pandas as pd

spec = importlib.util.spec_from_file_location(
    "tqqq", Path(__file__).resolve().parents[1] / "generate-tqqq-three-fund-comparison.py")
tqqq = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tqqq)


class TestTqqqPrices(unittest.TestCase):
    def test_early_close_holiday_and_weekend(self):
        for clock, expected, following in (
            ("2026-11-26T17:00", "2026-11-25", "2026-11-27"),
            ("2026-11-27T12:59", "2026-11-25", "2026-11-27"),
            ("2026-11-27T13:05", "2026-11-27", "2026-11-30"),
            ("2026-11-29T19:00", "2026-11-27", "2026-11-30"),
        ):
            completed, next_day = tqqq.sessions(datetime.fromisoformat(clock).replace(tzinfo=tqqq.NEW_YORK))
            self.assertEqual(str(completed.index[-1].date()), expected)
            self.assertEqual(str(next_day.date()), following)

    def test_invalid_feed_is_rejected_before_publication(self):
        days = pd.to_datetime(["2026-11-25", "2026-11-27"])
        sessions = pd.DataFrame({"market_close": pd.to_datetime(
            ["2026-11-25T21:00Z", "2026-11-27T18:00Z"])}, index=days)
        end = int(sessions.market_close.iloc[-1].timestamp())
        times = [int((day + pd.Timedelta(hours=14, minutes=30)).timestamp()) for day in days]

        def feed(stamps=times, close=50, adj=49, symbol="TQQQ", stamp=end):
            return Mock(return_value={
                "meta": {"symbol": symbol, "regularMarketTime": stamp, "currency": "USD", "dataGranularity": "1d"},
                "timestamp": stamps,
                "indicators": {"quote": [{"close": [40, close]}], "adjclose": [{"adjclose": [39, adj]}]},
            })

        result = tqqq.prices("TQQQ", sessions, feed())
        self.assertEqual(result.iloc[-1].tolist(), [50, 49])
        for invalid in (feed(times[:1]), feed(times[::-1]), feed([times[0]] * 2),
                        feed(close=0), feed(adj=None), feed(adj=float("inf")),
                        feed(symbol="QLD"), feed(stamp=end - 1)):
            with self.assertRaises(ValueError):
                tqqq.prices("TQQQ", sessions, invalid)

    def test_trading_ranges_require_complete_consistent_prices(self):
        days = pd.to_datetime(["2026-11-25", "2026-11-27"])
        quote = dict(open=[43, 46], high=[44, 50], low=[41, 45], close=[42, 49])
        rows = tqqq.trading_ranges(days, quote).splitlines()
        self.assertEqual(rows[0], "Date,Open,High,Low,Close")
        self.assertEqual(rows[2], "2026-11-27,46.000000000,50.000000000,45.000000000,49.000000000")
        for invalid in (dict(low=[41]), dict(open=[None, 46]), dict(high=[42, 50]),
                        dict(low=[43, 45]), dict(high=[float("inf"), 50])):
            with self.assertRaises(ValueError):
                tqqq.trading_ranges(days, {**quote, **invalid})

    def test_year_rollover_and_price_vs_total_return(self):
        values = pd.DataFrame({"close": [100., 80., 88.], "adjusted": [90., 81., 90.]},
                              index=pd.to_datetime(["2024-12-31", "2025-12-31", "2026-01-02"]))
        history = {"symbol": "TQQQ", "ticker": "TQQQ", "asset_type": "leveraged_etf",
                   "summary": {"start_year": 2025}}
        payload, changes = tqqq.annual(values, history)
        self.assertEqual(payload["current_year"]["return_pct"], 10)
        self.assertEqual(payload["current_year"]["through_date"], "2026-01-02")
        self.assertEqual(payload["summary"]["completed_years_analyzed"], 1)
        self.assertEqual(payload["data"][-1]["value"], -20)
        self.assertAlmostEqual(changes.adjusted.iloc[-1], 100 / 9)

    def test_friday_holiday_ends_the_week_on_thursday(self):
        adjusted = pd.DataFrame({"QQQ": [100, 110], "TQQQ": [50, 60]},
                                index=pd.to_datetime(["2026-03-27", "2026-04-02"]))
        next_day = pd.Timestamp("2026-04-06")
        week = tqqq.periods(adjusted, next_day, "W-FRI")[-1]
        self.assertEqual((week["date"], week["status"], week["asset_return"]), ("2026-04-02", "complete", 20))
        self.assertEqual(tqqq.periods(adjusted, next_day, "M")[-1]["status"], "partial")


if __name__ == "__main__":
    unittest.main()
