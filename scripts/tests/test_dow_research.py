import io
import sys
import unittest
from pathlib import Path

from openpyxl import Workbook

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from update_dow_research import constituents, weight_stocks


class DowResearchTest(unittest.TestCase):
    def workbook(self, count=30, duplicate=False):
        book = Workbook()
        sheet = book.active
        sheet.append(["Fund Name:", "DIA"])
        sheet.append(["Ticker Symbol:", "DIA"])
        sheet.append(["Holdings:", "As of 16-Dec-2026"])
        sheet.append([])
        sheet.append(["Name", "Ticker", "", "", "Weight", "", "", "Local Currency"])
        for i in range(count):
            ticker = "A" + chr(65 + i // 26) + chr(65 + i % 26)
            sheet.append(["Example", "AAA" if duplicate else ticker, "", "", 99 / count, "", "", "USD"])
        sheet.append(["US DOLLAR", "-", "", "", 1.0, "", "", "USD"])
        data = io.BytesIO()
        book.save(data)
        return data.getvalue()

    def test_member_validation(self):
        self.assertEqual(len(constituents(self.workbook(), "2026-12-17")[1]), 30)
        for data, day in [(self.workbook(29), "2026-12-17"), (self.workbook(duplicate=True), "2026-12-17"),
                          (self.workbook(), "2026-12-15"), (self.workbook(), "2026-12-30")]:
            with self.assertRaises(ValueError):
                constituents(data, day)

    def test_weight_date_separate_from_member_date(self):
        as_of, members = constituents(self.workbook(), "2026-12-17")
        prices = {t: {"2025-12-31": 100, as_of: 110, "2026-12-17": 99} for t, _, _ in members}
        prices["AAA"]["2026-12-17"] = 198
        stocks = weight_stocks(members, prices, as_of, "2026-12-17", "2025-12-31")
        self.assertEqual(stocks[0]["ticker"], "AAA")
        self.assertAlmostEqual(stocks[0]["weight"], 200/31, places=5)
        self.assertEqual(stocks[0]["ytd"], 98)
        self.assertEqual(stocks[-1]["dd"], -10)
        prices["AAA"][as_of] = 999
        with self.assertRaisesRegex(ValueError, "disagrees"):
            weight_stocks(members, prices, as_of, "2026-12-17", "2025-12-31")
