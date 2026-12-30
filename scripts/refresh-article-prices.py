"""Refresh dated quotes and the annual tables that use the same closes."""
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
SYMBOLS = ("^GSPC ^DJI ^IXIC ANT AMD CAT NVDA MSFT AAPL BRK.B GS GOOGL IBM NKE JPM MS "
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
    # Retain recent bars so a slower study can render the chart at a real
    # common session without borrowing today's volume, open or daily range.
    extra = {"recentBars": {d: [data[k][i] for k in ("open","high","low","volume")]
             for i,d in enumerate(dates) if i >= len(dates)-31 and all(
             isinstance(data[k][i], (int,float)) and math.isfinite(data[k][i]) and data[k][i]>0
             for k in ("open","high","low","volume"))}}
    # Keep adjusted endpoints only. The price chart uses unadjusted closes.
    if symbol != "ANT" and not symbol.startswith("^"):
        adjusted = result["indicators"]["adjclose"][0]["adjclose"]
        anchors = [i for i, d in enumerate(dates) if i == len(dates)-1 or dates[i+1][:4] != d[:4]]
        if len(adjusted) != len(dates) or any(not isinstance(adjusted[i], (float, int))
                or not math.isfinite(adjusted[i]) or adjusted[i] <= 0 for i in anchors):
            raise ValueError("Invalid adjusted annual close")
        extra["annualAdjusted"] = {dates[i]: adjusted[i] for i in anchors}
    if symbol == "ANT":
        if (meta.get("exchangeName") != "NMS" or meta.get("instrumentType") != "EQUITY"
                or dates[0] != "2026-11-19" or abs(closes[0] - 97.17) > .005):
            raise ValueError("Unexpected Anthropic listing or missing IPO session")
        adjusted = result["indicators"]["adjclose"][0]["adjclose"]
        if len(adjusted) != len(dates) or not all(math.isfinite(x) and x > 0 for x in adjusted):
            raise ValueError("Invalid ANT adjusted close series")
        extra["adjusted"] = [round(x, 6) for x in adjusted]
    return {"symbol": symbol, "through": dates[-1], **values, **extra,
            "rows": [[day, round(px, 6)] for day, px in zip(dates, closes, strict=True)]}


ANT_PEERS = {"XLK": "ETF", "^NYFANG": "INDEX"}
RISK_PEERS = ("QQQ", "SPY")


def peer_closes(symbol, result, days, cutoff, adjusted=False):
    meta = result["meta"]
    if (meta["symbol"] != symbol or meta["currency"] != "USD"
            or meta["instrumentType"] != ("ETF" if adjusted else ANT_PEERS[symbol]) or meta["dataGranularity"] != "1d"
            or meta["regularMarketTime"] < cutoff):
        raise ValueError(f"Unconfirmed comparison symbol or close: {symbol}")
    dates = [datetime.fromtimestamp(t, timezone.utc).date().isoformat() for t in result["timestamp"]]
    closes = (result["indicators"]["adjclose"][0]["adjclose"] if adjusted
              else result["indicators"]["quote"][0]["close"])
    if dates != days or len(closes) != len(days) or not all(
            isinstance(v, (float, int)) and math.isfinite(v) and v > 0 for v in closes):
        raise ValueError(f"Missing or invalid comparison session: {symbol}")
    return [round(v, 6) for v in closes]


def fetch(symbol, days, cutoff, *, adjusted=False):
    if symbol == "ANT" or symbol in ANT_PEERS:
        days = [d for d in days if d >= "2026-11-19"]
    start = int(datetime.fromisoformat(days[0]).replace(tzinfo=timezone.utc).timestamp())
    query = urlencode({"period1": start, "period2": cutoff + 3600, "interval": "1d"})
    for host in ("query1", "query2"):
        try:
            url = f"https://{host}.finance.yahoo.com/v8/finance/chart/{quote(symbol.replace('.', '-'))}?{query}"
            with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=25) as response:
                result = json.load(response)["chart"]["result"][0]
            if symbol in ANT_PEERS or adjusted:
                return peer_closes(symbol, result, days, cutoff, adjusted)
            return extract(symbol, result, days, cutoff)
        except Exception as exc:
            if host == "query2":
                raise
            print(symbol, str(exc)[:90], flush=True)
            time.sleep(0.5)


def main():
    days, cutoff = completed(datetime.now(timezone.utc))
    if days[0] > "2026-11-19":
        # Preserve the IPO anchor when the rolling five-year window moves forward.
        sessions = calendars.get_calendar("NYSE").schedule("2026-11-19", days[0])
        ipo_days = sessions.index.strftime("%Y-%m-%d").tolist()[:-1] + days
    else:
        ipo_days = days
    ROOT.mkdir(parents=True, exist_ok=True)
    failed = []
    for symbol in SYMBOLS:
        path = ROOT / (symbol.replace("^", "") + ".json")
        try:
            old = json.loads(path.read_text()) if path.exists() else {}
            if old.get("through", "") > days[-1]:
                raise ValueError("Refusing a stale update")
            if old.get("through") == days[-1] and old.get("recentBars") and (symbol.startswith("^") or symbol == "ANT" or old.get("annualAdjusted")) and (symbol != "ANT" or (
                    set(old.get("peers", {})) == ANT_PEERS.keys()
                    and set(old.get("adjustedPeers", {})) == set(RISK_PEERS))):
                continue
            payload = fetch(symbol, ipo_days if symbol == "ANT" else days, cutoff)
            if symbol == "ANT":
                # Match every benchmark to ANT before replacing the prior snapshot.
                dates = [row[0] for row in payload["rows"]]
                payload["peers"] = {ticker: fetch(ticker, dates, cutoff) for ticker in ANT_PEERS}
                payload["adjustedPeers"] = {
                    ticker: fetch(ticker, dates, cutoff, adjusted=True) for ticker in RISK_PEERS
                }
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
    from sync_annual_quotes import sync
    sync(ROOT.parents[2])


if __name__ == "__main__":
    main()
