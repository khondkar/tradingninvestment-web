"""Print the August 2026 public aggregates from the private Individual Signals workbook.

Run locally with Python and openpyxl. The output contains no individual records.
"""
import json
import math
import sys
from collections import defaultdict
from datetime import date
from statistics import mean, median

from openpyxl import load_workbook


def summarize(batches, minimum_score):
    cash = [10000 / 15] * 15
    last_exit = [None] * 15
    returns, symbols = [], set()
    for index, (_, batch) in enumerate(sorted(batches.items())):
        selected = [row for row in batch if row["Live_Prob"] is not None
                    and minimum_score <= row["Live_Prob"] <= 1]
        if not selected:
            continue
        slot = index % 15
        gains = []
        for row in selected:
            if last_exit[slot] and row["Buy_Date"] <= last_exit[slot]:
                raise ValueError("A position would reuse invested cash before exit")
            if not row["15D_Date"] or row["15D_Date"].date() > date(2026, 8, 21):
                raise ValueError("Incomplete 15-session outcome in the reporting window")
            gain = row["15D_Close"] / row["Entry_Open"] - 1
            if not math.isclose(gain * 100, row["15D_Return_No_Stop_%"], abs_tol=1e-8):
                raise ValueError("Workbook return and prices disagree")
            gains.append(gain)
            symbols.add(row["Ticker"])
        cash[slot] *= 1 + mean(gains)
        last_exit[slot] = max(row["15D_Date"] for row in selected)
        returns.extend(gains)
    return {
        "minimumScore": minimum_score, "signals": len(returns), "tickers": len(symbols),
        "wins": sum(value > 0 for value in returns),
        "meanPct": round(mean(returns) * 100, 8), "medianPct": round(median(returns) * 100, 8),
        "endingValue": round(sum(cash), 6),
    }


def main(path):
    book = load_workbook(path, read_only=True, data_only=True)
    try:
        rows = book["Individual Signals"].values
        header = next(rows)
        batches = defaultdict(list)
        seen = set()
        for values in rows:
            row = dict(zip(header, values))
            day = row["Signal_Date"].date()
            if not date(2026, 1, 2) <= day <= date(2026, 7, 31):
                continue
            key = day, row["Ticker"]
            if key in seen:
                raise ValueError(f"Duplicate ticker and signal date: {key}")
            seen.add(key)
            batches[day].append(row)
        if len(batches) != 145:
            raise ValueError("Expected all 145 signal dates in the August 2026 snapshot")
        return {"eligible": summarize(batches, 0.50), "highScore": summarize(batches, 0.95)}
    finally:
        book.close()


if __name__ == "__main__":
    print(json.dumps(main(sys.argv[1]), indent=2))
