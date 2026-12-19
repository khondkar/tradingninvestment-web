"""Refresh the dated quote strip without changing the historical study periods."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode, quote
from urllib.request import urlopen, Request
import json
import math
import time

import pandas_market_calendars as calendars

ROOT = Path(__file__).resolve().parents[1] / "src/data/article-prices"
# TQQQ uses the independent, matched three-fund close archive.
SYMBOLS = ("^GSPC ^DJI ^IXIC AMD NVDA MSFT AAPL BRK.B GS GOOGL IBM NKE JPM MS "
           "JNJ AMZN CRM TSLA QQQM QQQ IWM NVDL AMDL SPY SQQQ QLD UPRO TSLL SOXL").split()


def completed(now):
    sessions = calendars.get_calendar("NYSE").schedule(
        (now - timedelta(days=1870)).date(), now.date())
    sessions = sessions.loc[sessions.market_close <= now]
    return sessions.index.strftime("%Y-%m-%d").tolist(), int(sessions.market_close.iloc[-1].timestamp())


def extract(symbol, result, days, cutoff):
    meta = result["meta"]
    if (meta["symbol"] != symbol.replace(".", "-") or meta["currency"] != "USD"
            or meta["dataGranularity"] != "1d" or meta["regularMarketTime"] < cutoff):
        raise ValueError("Unconfirmed closing session")
    dates = [datetime.fromtimestamp(t, timezone.utc).date().isoformat() for t in result["timestamp"]]
    if len(dates) < 2 or dates != days[-len(dates):]:
        raise ValueError("Missing or duplicate trading date")
    data = result["indicators"]["quote"][0]
    values = {k: data[k][-1] for k in ("open", "high", "low", "volume")}
    closes = data["close"]
    if (len(closes) != len(dates) or not all(isinstance(n, (int, float)) and math.isfinite(n)
            and n > 0 for n in [*closes, *values.values()])
            or not values["low"] <= min(values["open"], closes[-1])
            or not values["high"] >= max(values["open"], closes[-1])):
        raise ValueError("Invalid closing price or trading range")
    return {"symbol": symbol, "through": dates[-1], **values,
            "rows": [[day, round(px, 6)] for day, px in zip(dates, closes, strict=True)]}


def fetch(symbol, days, cutoff):
    start = int(datetime.fromisoformat(days[0]).replace(tzinfo=timezone.utc).timestamp())
    query = urlencode({"period1": start, "period2": cutoff + 3600, "interval": "1d"})
    for host in ("query1", "query2"):
        try:
            url = f"https://{host}.finance.yahoo.com/v8/finance/chart/{quote(symbol.replace('.', '-'))}?{query}"
            with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=25) as response:
                result = json.load(response)["chart"]["result"][0]
            return extract(symbol, result, days, cutoff)
        except Exception as exc:
            if host == "query2":
                raise
            print(symbol, str(exc)[:90], flush=True)
            time.sleep(0.5)


def main():
    days, cutoff = completed(datetime.now(timezone.utc))
    ROOT.mkdir(parents=True, exist_ok=True)
    failed = []
    for symbol in SYMBOLS:
        path = ROOT / (symbol.replace("^", "") + ".json")
        try:
            old = json.loads(path.read_text()) if path.exists() else {}
            if old.get("through", "") >= days[-1]:
                continue
            payload = fetch(symbol, days, cutoff)
            if old and len(payload["rows"]) + 6 < len(old["rows"]):
                raise ValueError("Unexpected loss of history")
            temp = path.with_suffix(".tmp")
            temp.write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8", newline="\n")
            temp.replace(path)
            print(symbol, payload["through"], len(payload["rows"]), flush=True)
            time.sleep(0.25)
        except Exception as exc:
            failed.append(symbol)
            print(symbol, "kept prior quote", str(exc)[:120], flush=True)
    if failed:
        raise SystemExit("Prices unavailable for " + ", ".join(failed))


if __name__ == "__main__":
    main()
