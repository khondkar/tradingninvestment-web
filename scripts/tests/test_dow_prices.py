import json
import sys
import subprocess
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path
from unittest.mock import Mock

import pandas_market_calendars as calendars

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from update_dow_prices import NEW_YORK, parse_closes, refresh


class DowPriceTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        charts = self.root / "src/data/charts"
        charts.mkdir(parents=True)
        self.annual = charts / "dowAnnualReturns.json"
        self.history = charts / "dowHistoricalPrices.json"
        self.csv = self.root / "public/data/dow-annual-returns.csv"
        self.csv.parent.mkdir(parents=True)
        self.csv.write_text("year,open_price,close_price,price_change,annual_return_pct,source\n"
                            "2025,99,100,1,1.010101,archive\n2026,100,110,10,10,pending\n")
        self.legacy = {"date": "1921-12-31", "close": 80.80, "frequency": "annual"}
        self.history.write_text(json.dumps({"data": [self.legacy,
            {"date": "2026-11-25", "close": 110, "frequency": "daily"}]}))
        self.annual.write_text(json.dumps({"current_year": {"year": 2026, "through_date": "2026-11-25",
            "close": 110, "return_pct": 10}, "summary": {},
            "data": [{"year": 2025, "value": 1.0101}, {"year": 2026, "value": 10}]}))
        self.daily = self.root / "src/data/market/dow/daily.csv"
        self.daily.parent.mkdir(parents=True)
        self.daily.write_text("Date,Close\n2025-12-30,125.00\n2025-12-31,100.00\n2026-11-25,110.00\n")
        self.risk = charts / "dowRisk.json"
        self.risk.write_text("{}")
        schedule = calendars.get_calendar("NYSE").schedule("2026-11-27", "2027-01-04")
        self.closes = {stamp.date(): 113.0 for stamp in schedule.index}
        self.closes.update({date.fromisoformat(day): price for day, price in [
            ("2025-12-31", 100), ("2026-11-27", 111), ("2026-11-30", 112),
            ("2026-12-31", 120), ("2027-01-04", 114)]})

    def run_at(self, local, fetch=None):
        now = datetime.fromisoformat(local).replace(tzinfo=NEW_YORK)
        return refresh(self.root, now, fetch if fetch is not None else lambda *_: self.closes)

    def files(self):
        return [p.read_bytes() for p in (self.annual, self.history, self.csv, self.daily, self.risk)]

    def test_holiday_early_close_and_idempotence(self):
        before = self.files()
        unused = Mock(side_effect=AssertionError)
        for minute in ("2026-11-26T17:00", "2026-11-27T12:59"):
            self.assertFalse(self.run_at(minute, unused))
        self.assertEqual(before, self.files())
        self.assertTrue(self.run_at("2026-11-27T13:10"))
        current = json.loads(self.annual.read_bytes())["current_year"]
        self.assertEqual((current["through_date"], current["close"], current["return_pct"]),
                         ("2026-11-27", 111, 11.0))
        files = self.files()
        self.assertFalse(self.run_at("2026-11-29T17:00", unused))
        self.assertEqual(files, self.files())

    def test_month_and_year_rollover_and_gap(self):
        self.run_at("2026-11-30T17:00")
        points = json.loads(self.history.read_bytes())["data"]
        self.assertEqual([row["frequency"] for row in points], ["annual", "monthly"])
        self.run_at("2027-01-04T17:00")
        points = json.loads(self.history.read_bytes())["data"]
        self.assertEqual(points[0], self.legacy)
        self.assertEqual([(row["date"], row["close"]) for row in points[1:]],
                         [("2026-11-01", 112), ("2026-12-01", 120), ("2027-01-04", 114)])
        annual = json.loads(self.annual.read_bytes())
        self.assertEqual(annual["current_year"]["return_pct"], -5.0)
        self.assertEqual(annual["data"][-2]["label"], "2026")
        self.assertEqual(annual["summary"]["end_year"], 2026)
        self.assertEqual(annual["summary"]["completed_years_analyzed"], 2)
        self.assertIn("2025,99,100,1,1.010101,archive\n", self.csv.read_text())
        risk = json.loads(self.risk.read_bytes())
        self.assertEqual(risk["through"], "2027-01-04")
        self.assertEqual(risk["currentClose"], 114)
        self.assertAlmostEqual(risk["currentDrawdown"], -8.8)
        self.assertIsNone(risk["events"][-1]["recovery"])
        self.assertEqual(self.daily.read_text().splitlines()[-1], "2027-01-04,114.00")
        self.assertIn("2027,120.000000,114.000000,-6.000000,-5.000000", self.csv.read_text())

    def test_missing_latest_or_month_end_leaves_all_files_intact(self):
        before = self.files()
        for missing in ("2026-11-30", "2026-12-09", "2027-01-04"):
            closes = self.closes.copy()
            del closes[date.fromisoformat(missing)]
            with self.assertRaisesRegex(ValueError, "Missing Dow closing price"):
                self.run_at("2027-01-04T17:00", lambda *_: closes)
            self.assertEqual(before, self.files())

    def test_recovery_at_equal_close_and_exact_ten_percent_decline(self):
        data = "Date,Close\n2025-01-02,100.00\n2025-01-03,90.00\n2025-01-06,100.00\n2025-01-07,98.00\n"
        script = Path(__file__).resolve().parents[1] / "generate-dow-risk.mjs"
        result = subprocess.run(["node", str(script)], input=data, capture_output=True, text=True, check=True)
        risk = json.loads(result.stdout)
        closed, ongoing = risk["events"]
        self.assertEqual((closed["loss"], closed["recovery"]), (-10.0, "2025-01-06"))
        self.assertEqual((ongoing["peak"], ongoing["loss"], ongoing["recovery"]), ("2025-01-06", -2.0, None))

    def test_chart_window_starts_at_first_session_on_or_after_anniversary(self):
        archive = ("Date,Close\n2004-03-01,98.00\n2014-02-28,100.00\n2014-03-03,99.00\n"
                   "2021-02-26,110.00\n2021-03-01,109.00\n2022-02-28,110.00\n"
                   "2023-02-28,111.00\n2024-02-29,115.00\n")
        script = Path(__file__).resolve().parents[1] / "generate-dow-risk.mjs"
        output = subprocess.check_output(["node", str(script)], input=archive, text=True)
        windows = {row["years"]: row["firstDate"] for row in json.loads(output)["windows"]}
        self.assertEqual(windows, {1: "2023-02-28", 2: "2022-02-28", 3: "2021-03-01",
                                   5: "2021-02-26", 10: "2014-02-28", 20: "2004-03-01"})

    def test_feed_rejects_intraday_timestamp_and_wrong_symbol(self):
        close = datetime(2026, 11, 27, 13, tzinfo=NEW_YORK)
        stamp = int(close.timestamp())
        series = {"meta": {"regularMarketTime": stamp, "symbol": "^DJI"},
                  "timestamp": [stamp], "indicators": {"quote": [{"close": [111]}]}}
        self.assertEqual(parse_closes(series, close), {close.date(): 111})
        series["meta"]["regularMarketTime"] = stamp - 1
        with self.assertRaises(ValueError):
            parse_closes(series, close)
        series["meta"].update(regularMarketTime=stamp, symbol="DIA")
        with self.assertRaises(ValueError):
            parse_closes(series, close)
