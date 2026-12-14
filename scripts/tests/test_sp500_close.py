import importlib.util
import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

import pandas as pd


def load(name):
    file = Path(__file__).resolve().parents[1] / (name + ".py")
    spec = importlib.util.spec_from_file_location(name, file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


annual = load("generate-stock-annual-returns")
methods = load("update-sp500-total-return-data")


def levels(dates, values):
    return pd.DataFrame({"level": values}, index=pd.to_datetime(dates))


class SP500CloseTest(unittest.TestCase):
    def test_annual_job_uses_one_download_for_the_quote_and_yearly_return(self):
        year = pd.Timestamp.now().year
        quotes = pd.Series(
            [85, 100, 110, 105, None],
            index=pd.to_datetime([f"{year-2}-12-29", f"{year-1}-12-30",
                                  f"{year}-01-02", f"{year}-01-05", f"{year}-01-06"]),
        )
        history = pd.DataFrame({"Close": quotes, "Adj Close": quotes * 2})
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "annual.json"
            args = ["generator", "--ticker", "^GSPC", "--name", "S&P 500",
                    "--start", "1927-12-01", "--asset-slug", "sp500",
                    "--output", str(path), "--annual-only"]
            with patch.object(sys, "argv", args), patch.object(
                    annual.yf, "download", return_value=history) as fetch:
                annual.main()
                fetch.assert_called_once()
            result = json.loads(path.read_text())
        self.assertEqual(result["latest_close"], {
            "previous_date": f"{year}-01-02", "previous_close": 110,
            "date": f"{year}-01-05", "close": 105,
        })
        self.assertEqual(result["current_year"]["through_date"], result["latest_close"]["date"])
        self.assertEqual(result["current_year"]["return_pct"], 5.0)

    def test_holiday_gap_and_invalid_input(self):
        pair = pd.Series([91, 99], index=pd.to_datetime(["2027-01-04", "2026-12-31"]))
        self.assertEqual(annual.sp500_closes(pair)["previous_close"], 99)
        for values in [pair.iloc[:1], pair * 0, pair * float("inf"), pd.concat([pair, pair])]:
            with self.assertRaises(ValueError):
                annual.sp500_closes(values)

    def test_wait_for_december_cpi_without_blocking_the_after_close_job(self):
        data = levels(["2026-12-31", "2027-01-04"], [100, 101])
        cpi = pd.DataFrame({"date": pd.to_datetime(["2026-11-01", "2026-12-01"]), "cpi": [100, 102]})
        pending = methods.january_release_pending
        self.assertTrue(pending(data, data, cpi.iloc[:1], date(2027, 1, 5)))
        self.assertTrue(pending(data.iloc[:1], data.iloc[:1], cpi, date(2027, 1, 1)))
        self.assertFalse(pending(data, data, cpi, date(2027, 1, 15)))
        self.assertFalse(pending(data, data, cpi.iloc[:1], date(2027, 2, 2)))

    def test_total_return_lag_does_not_mix_market_dates(self):
        year = date.today().year
        price = levels([f"{year-1}-12-30", f"{year}-01-04", f"{year}-01-05"], [100, 105, 112])
        total = levels([f"{year-1}-12-30", f"{year}-01-04"], [100, 106])
        cpi = pd.DataFrame({"date": pd.to_datetime([f"{year-1}-12-01"]), "cpi": [100]})
        with patch.object(methods, "MODERN_START", year):
            row = methods.build_modern(price, total, cpi).iloc[-1]
        self.assertEqual(row.data_through, f"{year}-01-04")
        self.assertAlmostEqual(row.price_return, 5)
        self.assertAlmostEqual(row.total_return, 6)
        self.assertTrue(pd.isna(row.real_total_return))
