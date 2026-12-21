"""Refresh the TQQQ article and its shared three-fund comparison after the close."""
import csv
from datetime import datetime, timedelta, timezone
import importlib.util
import json
from pathlib import Path
import tempfile
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

import numpy as np
import pandas as pd
import pandas_market_calendars as calendars

ROOT = Path(__file__).resolve().parents[1]
CHARTS = Path("src/data/charts")
MARKET = Path("src/data/market/tqqq")
EXPORTS = Path("public/data")
NEW_YORK = ZoneInfo("America/New_York")
FIRST = "2010-02-11"  # First common trading close, not the fund's registration date.
QQQ_FIRST = "1999-03-10"  # Keep the longer standalone benchmark series.
FUNDS = ("QQQ", "QLD", "TQQQ")


def load_script(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


shared = load_script("generate-leveraged-etf-annual-returns")


def sessions(now):
    today = now.astimezone(NEW_YORK).date()
    schedule = calendars.get_calendar("NASDAQ").schedule(QQQ_FIRST, today + timedelta(days=14))
    completed = schedule.loc[schedule.market_close <= now]
    return completed, schedule.index[len(completed)]


def download(symbol, start, end):
    params = urlencode({
        "period1": int(start.timestamp()),
        "period2": int((end + pd.Timedelta(days=1)).timestamp()),
        "interval": "1d",
    })
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?{params}"
    with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=45) as response:
        chart = json.load(response)["chart"]
    if chart["error"] or not chart["result"]:
        raise ValueError(f"{symbol} history unavailable: {chart['error']}")
    return chart["result"][0]


def prices(symbol, schedule, fetch):
    dates = schedule.index
    data = fetch(symbol, dates[0], dates[-1])
    meta = data["meta"]
    if (meta["symbol"] != symbol or meta["dataGranularity"] != "1d" or meta["currency"] != "USD"
            or meta["regularMarketTime"] < schedule.market_close.iloc[-1].timestamp()):
        raise ValueError(f"{symbol}: feed does not confirm the requested close")
    days = pd.to_datetime(data["timestamp"], unit="s", utc=True).tz_convert(NEW_YORK).tz_localize(None).normalize()
    if not days.equals(dates):
        raise ValueError(f"{symbol}: expected every session exactly once through {dates[-1].date()}")
    frame = pd.DataFrame({
        "close": data["indicators"]["quote"][0]["close"],
        "adjusted": data["indicators"]["adjclose"][0]["adjclose"],
    }, index=days, dtype=float)
    if not np.isfinite(frame.values).all() or (frame <= 0).any().any():
        raise ValueError(f"{symbol}: missing or invalid closing price")
    if symbol == "TQQQ":
        quote = data["indicators"]["quote"][0]
        if "volume" in quote:
            frame.attrs["quote"] = {field: quote[field][-1] for field in ("open", "high", "low", "volume")}
            frame.attrs["ranges"] = trading_ranges(days, quote)
    return frame


def trading_ranges(days, quote):
    """Keep the intraday ranges out of the initial article bundle."""
    fields = ("open", "high", "low", "close")
    if any(len(quote.get(key, [])) != len(days) for key in fields):
        raise ValueError("Incomplete TQQQ trading ranges")
    rows = ["Date,Open,High,Low,Close\n"]
    for i, day in enumerate(days):
        values = [quote[key][i] for key in fields]
        if not all(isinstance(p, (int, float)) and np.isfinite(p) and p > 0 for p in values):
            raise ValueError(f"Invalid TQQQ range on {day}")
        opening, high, low, close = values
        if low > min(opening, close) or high < max(opening, close):
            raise ValueError(f"Inconsistent TQQQ range on {day}")
        rows.append(day.strftime("%Y-%m-%d") + "," + ",".join(f"{p:.9f}" for p in values) + "\n")
    return "".join(rows)


def annual(frame, previous):
    ends = frame.groupby(frame.index.year).tail(1)
    changes = ends.pct_change(fill_method=None).iloc[1:] * 100
    year = frame.index[-1].year
    payload = shared.build_annual_payload(
        previous["symbol"], previous["ticker"],
        pd.DataFrame({"year": changes.index.year, "return_pct": changes.close.values}),
        previous["asset_type"], as_of_year=year,
    )
    payload["current_year"]["through_date"] = frame.index[-1].date().isoformat()
    if payload["summary"]["start_year"] != previous["summary"]["start_year"]:
        raise ValueError("Annual coverage changed")
    return {**previous, **payload}, changes


def periods(adjusted, next_day, frequency):
    closes = adjusted
    partial = False
    if frequency:
        groups = adjusted.index.to_period(frequency)
        closes = adjusted.groupby(groups).tail(1)
        partial = groups[-1] == next_day.to_period(frequency)
    changes = closes.pct_change(fill_method=None).iloc[1:] * 100
    return [
        {"date": day.date().isoformat(), "asset_return": round(tqqq, 4),
         "benchmark_return": round(qqq, 4), "difference": round(tqqq - qqq, 4),
         "status": "partial" if partial and day == closes.index[-1] else "complete"}
        for day, qqq, tqqq in changes[["QQQ", "TQQQ"]].itertuples(name=None)
    ]


def write_csv(path, rows):
    with path.open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def comparison_csv(rows):
    keys = [symbol.lower() for symbol in FUNDS]
    peak = {key: rows[0][key] for key in keys}
    result = []
    for row in rows:
        record = {"date": row["date"]}
        for key in keys:
            peak[key] = max(peak[key], row[key])
            record[f"{key}_adjusted_close"] = row[key]
            record[f"{key}_growth_10000"] = 10000 * row[key] / rows[0][key]
            record[f"{key}_drawdown_pct"] = 100 * (row[key] / peak[key] - 1)
        result.append(record)
    return result


def refresh(root, now, fetch=download):
    def read(name):
        return json.loads((root / CHARTS / f"{name}.json").read_text())

    schedule, next_day = sessions(now)
    through = schedule.index[-1].date().isoformat()
    previous = read("tqqqQldQqqComparison")
    asset = read("tqqqAnnualReturns")
    benchmark = read("tqqqBenchmarkAnnualReturns")
    methods = read("tqqqReturnMethods")
    pair = read("tqqqVsQqqPeriodReturns")
    drawdowns = read("tqqqVsQqqDrawdowns")
    cutoffs = {previous["through"], asset["current_year"]["through_date"],
               benchmark["current_year"]["through_date"], methods["data"][-1]["data_through"],
               pair["range"]["last_date"], drawdowns["range"]["last_date"]}
    if max(cutoffs) > through:
        raise ValueError("Refusing to roll back a published close")
    session = {"through": through, "closeTime": int(schedule.market_close.iloc[-1].timestamp())}
    saved = root / MARKET / "session.json"
    last_session = json.loads(saved.read_text()) if saved.is_file() else {}
    if (cutoffs == {through} and "latest_close" in previous and "next_session" in previous
            and (root / MARKET / "daily.csv").is_file() and last_session.get("volume")
            and (root / MARKET / "ranges.csv").is_file()
            and session.items() <= last_session.items()):
        print(f"Already current through {through}")
        return False

    common = schedule.loc[FIRST:]
    frames = {symbol: prices(symbol, schedule if symbol == "QQQ" else common, fetch) for symbol in FUNDS}
    session.update(frames["TQQQ"].attrs["quote"])
    session.update(close=float(frames["TQQQ"].close.iloc[-1]), previous=float(frames["TQQQ"].close.iloc[-2]))
    if (not all(isinstance(v, (int, float)) and np.isfinite(v) and v > 0
                for k, v in session.items() if k != "through")
            or not session["low"] <= min(session["open"], session["close"])
            or not max(session["open"], session["close"]) <= session["high"]):
        raise ValueError("Invalid TQQQ session range or volume")
    asset, changes = annual(frames["TQQQ"], asset)
    benchmark, _ = annual(frames["QQQ"], benchmark)
    methods.update(end_year=changes.index[-1].year, current_year_is_ytd=True, data=[
        {"year": day.year, "price_return": round(price, 4), "total_return": round(total, 4),
         "is_ytd": day.year == changes.index[-1].year, "data_through": day.date().isoformat(),
         "price_source": "Yahoo Finance TQQQ Close", "total_return_source": "Yahoo Finance TQQQ Adjusted Close",
         "methodology": "yahoo_close_and_adjusted_close"}
        for day, price, total in changes.itertuples(name=None)
    ])

    # Rebuild the full adjusted history together so splits and distributions
    # cannot create a jump between an old history and a new observation.
    adj = pd.DataFrame({s: frames[s].loc[FIRST:, "adjusted"] for s in FUNDS})
    dates = adj.index.strftime("%Y-%m-%d").tolist()
    if dates[:len(previous["data"])] != [row["date"] for row in previous["data"]]:
        raise ValueError("Published comparison dates would be lost")
    span = {"first_date": FIRST, "last_date": through, "daily_observations": len(adj)}
    pair.update(range=span, daily=periods(adj, next_day, None),
                weekly=periods(adj, next_day, "W-FRI"), monthly=periods(adj, next_day, "M"))
    drawdowns["range"] = span
    dd = pd.DataFrame({"date": dates})
    for role, ticker in (("asset", "TQQQ"), ("benchmark", "QQQ")):
        series = shared.calculate_drawdown_series(adj[ticker])
        drawdowns[role + "_summary"] = shared.summarize_drawdown(series)
        dd[role + "_adjusted_close"] = series.adjusted_close.to_numpy()
        dd[role + "_drawdown_pct"] = series.drawdown_pct.round(6).to_numpy()
    drawdowns["data"] = dd.to_dict("records")

    comparison = {
        "first_date": FIRST, "through": through, "daily_observations": len(adj),
        "next_session": next_day.date().isoformat(),
        "latest_close": {s.lower(): round(float(frames[s].close.iloc[-1]), 2) for s in FUNDS},
        "price_basis": previous["price_basis"], "source": "Yahoo Finance",
        "methodology": previous["methodology"],
        "data": [{"date": date, "qqq": qqq, "qld": qld, "tqqq": tqqq}
                 for date, (qqq, qld, tqqq) in zip(dates, adj.itertuples(index=False, name=None), strict=True)],
    }
    outputs = {"tqqqAnnualReturns": asset, "tqqqBenchmarkAnnualReturns": benchmark,
               "tqqqReturnMethods": methods, "tqqqVsQqqDrawdowns": drawdowns,
               "tqqqVsQqqPeriodReturns": pair, "tqqqQldQqqComparison": comparison}
    # Stage all outputs including the downloadable card before publishing any.
    with tempfile.TemporaryDirectory(dir=root) as temp:
        stage = Path(temp)
        (stage / CHARTS).mkdir(parents=True)
        (stage / EXPORTS).mkdir(parents=True)
        for name, payload in outputs.items():
            compact = name == "tqqqQldQqqComparison"
            text = json.dumps(payload, indent=None if compact else 2,
                              separators=(",", ":") if compact else None, allow_nan=False)
            (stage / CHARTS / f"{name}.json").write_text(text + "\n")
        (stage / MARKET).mkdir(parents=True)
        (stage / MARKET / "session.json").write_text(json.dumps(session) + "\n")
        (stage / MARKET / "ranges.csv").write_text(frames["TQQQ"].attrs["ranges"], newline="\n")
        (stage / MARKET / "daily.csv").write_text("Date,Close\n" + "".join(
            f"{d},{float(p):.9f}\n" for d, p in zip(dates, frames["TQQQ"].close, strict=True)))
        write_csv(stage / EXPORTS / "tqqq-annual-returns.csv", asset["data"])
        write_csv(stage / EXPORTS / "tqqq-qld-qqq-comparison.csv", comparison_csv(comparison["data"]))
        load_script("generate-tqqq-qld-qqq-card").generate(stage)
        for path in stage.rglob("*"):
            if path.is_file():
                destination = root / path.relative_to(stage)
                destination.parent.mkdir(parents=True, exist_ok=True)
                path.replace(destination)
    print(f"Verified {len(adj)} matching QQQ, QLD and TQQQ sessions through {through}")
    return True


if __name__ == "__main__":
    refresh(ROOT, datetime.now(timezone.utc))
