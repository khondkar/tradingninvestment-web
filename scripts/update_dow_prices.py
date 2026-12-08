"""Refresh the Dow price-return article through the latest completed NYSE session."""

import csv
import fcntl
import json
import math
import os
import statistics
import subprocess
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

import pandas_market_calendars as calendars


ROOT = Path(__file__).resolve().parents[1]
NEW_YORK = ZoneInfo("America/New_York")
SOURCE = "Yahoo Finance (^DJI)"


def read_daily_closes(start, end, market_close):
    def epoch(day):
        return int(datetime.combine(day, time.min, NEW_YORK).timestamp())

    query = urlencode({"period1": epoch(start), "period2": epoch(end + timedelta(days=1)),
                       "interval": "1d"})
    url = "https://query1.finance.yahoo.com/v8/finance/chart/%5EDJI?" + query
    with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=30) as response:
        chart = json.load(response)["chart"]
    if chart["error"] or not chart["result"]:
        raise ValueError(f"Dow daily price feed unavailable: {chart['error']}")
    return parse_closes(chart["result"][0], market_close)


def parse_closes(series, market_close):
    meta = series["meta"]
    if meta["symbol"] != "^DJI" or meta["regularMarketTime"] < market_close.timestamp():
        raise ValueError("Dow feed has not confirmed the end of the requested session")
    dates = series["timestamp"]
    prices = series["indicators"]["quote"][0]["close"]
    return {datetime.fromtimestamp(stamp, NEW_YORK).date(): price
            for stamp, price in zip(dates, prices, strict=True)
            if price is not None and math.isfinite(price) and price > 0}


def summarize(rows):
    values = [row["value"] for row in rows]
    count = len(rows)
    positive = sum(value >= 0 for value in values)

    def extreme(select):
        row = select(rows, key=lambda item: item["value"])
        return {"year": row["year"], "return_pct": round(row["value"], 2)}

    return {"completed_years_analyzed": count, "start_year": rows[0]["year"],
            "end_year": rows[-1]["year"], "positive_years": positive,
            "negative_years": count - positive, "positive_year_pct": round(100 * positive / count, 2),
            "negative_year_pct": round(100 * (count - positive) / count, 2),
            "average_annual_return_pct": round(statistics.mean(values), 2),
            "median_annual_return_pct": round(statistics.median(values), 2),
            "best_year": extreme(max), "worst_year": extreme(min)}


def json_bytes(path, obj):
    text = json.dumps(obj, indent=2, ensure_ascii=True)
    return (text + ("\n" if path.read_bytes().endswith(b"\n") else "")).encode()


def refresh(root, now, fetch=read_daily_closes):
    charts = root / "src/data/charts"
    # The preview launcher and a manual refresh may share a checkout.
    descriptor = os.open(charts, os.O_RDONLY)
    try:
        fcntl.flock(descriptor, fcntl.LOCK_EX)
        return update_files(root, charts, now, fetch)
    finally:
        os.close(descriptor)


def update_files(root, charts, now, fetch):
    annual_file = charts / "dowAnnualReturns.json"
    annual = json.loads(annual_file.read_bytes())
    current = annual["current_year"]
    stored = date.fromisoformat(current["through_date"])
    start = date(stored.year - 1, 12, 1)
    today = now.astimezone(NEW_YORK).date()
    schedule = calendars.get_calendar("NYSE").schedule(start, today + timedelta(days=14))
    completed = schedule[schedule.market_close <= now]
    last = completed.index[-1].date()
    if last <= stored:
        print(f"Dow close through {stored}: {current['close']:,.2f} ({current['return_pct']:+.2f}% YTD).")
        return False

    month_ends = {}
    sessions = [timestamp.date() for timestamp in schedule.index]
    for day, following in zip(sessions, sessions[1:]):
        if following.month != day.month and day <= last:
            month_ends[day.year, day.month] = day

    first_month = stored.replace(day=1)
    endpoints = sorted(day for day in month_ends.values() if day >= first_month)
    if last not in endpoints:
        endpoints.append(last)
    previous_december = month_ends[stored.year - 1, 12]
    closes = fetch(previous_december, last, completed.market_close.iloc[-1])
    for day in [previous_december, *endpoints]:
        if day not in closes:
            raise ValueError(f"Missing Dow closing price for {day}; keeping existing files")

    # Keep all sessions for drawdowns, including the ones between the chart's monthly endpoints.
    daily_file = root / "src/data/market/dow/daily.csv"
    daily_lines = daily_file.read_bytes().splitlines(keepends=True)
    cutoff = stored.isoformat().encode()
    past = [line for line in daily_lines[1:] if line[:10] <= cutoff]
    if not past or past[-1][:10] != cutoff or abs(float(past[-1].split(b",")[1]) - current["close"]) > 0.011:
        raise ValueError("Daily Dow archive and article disagree on the previous close")
    for day in sessions:
        if stored < day <= last:
            if day not in closes:
                raise ValueError(f"Missing Dow closing price for {day}; keeping existing files")
            past.append(f"{day},{closes[day]:.2f}\n".encode())
    daily_data = daily_lines[0] + b"".join(past)
    risk_data = subprocess.run(
        ["node", str(ROOT / "scripts/generate-dow-risk.mjs")],
        input=daily_data, stdout=subprocess.PIPE, check=True,
    ).stdout

    history_file = charts / "dowHistoricalPrices.json"
    history = json.loads(history_file.read_bytes())
    history["data"] = [row for row in history["data"] if row["date"] < first_month.isoformat()]
    for day in endpoints:
        month_complete = month_ends.get((day.year, day.month)) == day
        label = day.replace(day=1) if month_complete else day
        history["data"].append({"date": label.isoformat(), "close": round(closes[day], 2),
                                "frequency": "monthly" if month_complete else "daily", "source": SOURCE})

    csv_file = root / "public/data/dow-annual-returns.csv"
    lines = csv_file.read_bytes().splitlines(keepends=True)
    newline = b"\r\n" if lines[-1].endswith(b"\r\n") else b"\n"
    csv_head = [lines[0], *(line for line in lines[1:] if int(line.split(b",", 1)[0]) < stored.year)]
    # Cross-check the previous December anchor against the published annual archive.
    prior_row = next(csv.reader([csv_head[-1].decode()]))
    if int(prior_row[0]) != stored.year - 1 or abs(closes[previous_december] - float(prior_row[2])) > 0.011:
        raise ValueError("Previous year-end close disagrees with the published Dow history")

    annual["data"] = [row for row in annual["data"] if row["year"] < stored.year]
    for year in range(stored.year, last.year + 1):
        ongoing = year == last.year
        day = last if ongoing else month_ends[year, 12]
        base = closes[month_ends[year - 1, 12]]
        price = closes[day]
        change = price - base
        pct = 100 * change / base
        label = f"{year} YTD" if ongoing else str(year)
        annual["data"].append({"year": year, "value": round(pct, 4), "label": label,
                               "status": "positive" if pct >= 0 else "negative"})
        source = f"{SOURCE} through {day}" if ongoing else SOURCE
        csv_head.append(f"{year},{base:.6f},{price:.6f},{change:.6f},{pct:.6f},{source}".encode() + newline)
        if ongoing:
            annual["current_year"] = {"year": year, "label": label, "return_pct": round(pct, 2),
                                      "through_date": day.isoformat(), "close": round(price, 2),
                                      "prior_year_close": round(base, 2)}
    if stored.year != last.year:
        annual["summary"] = summarize(annual["data"][:-1])

    # Assemble all outputs before replacing any. Advance the date marker last for safe retries.
    outputs = [(daily_file, daily_data), (charts / "dowRisk.json", risk_data),
               (history_file, json_bytes(history_file, history)), (csv_file, b"".join(csv_head)),
               (annual_file, json_bytes(annual_file, annual))]
    with TemporaryDirectory(dir=root) as staging:
        for path, data in outputs:
            (Path(staging) / path.name).write_bytes(data)
        for path, _ in outputs:
            (Path(staging) / path.name).replace(path)
    print(f"Updated Dow close through {last}: {price:,.2f} ({pct:+.2f}% YTD).")
    return True


if __name__ == "__main__":
    refresh(ROOT, datetime.now(timezone.utc))
