"""Publish the COMP weight snapshot, stock results and matched daily index data together."""
import csv
import io
import json
import math
import re
import subprocess
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
MARKET = ROOT / "src/data/market"
ARCHIVE = MARKET / "nasdaq"
HOLDINGS = ARCHIVE / "holdings.json"
STUDY = ARCHIVE / "study.csv"
FACTS = "https://indexes.nasdaq.com/docs/FS_COMP.pdf"
NAMES = {"NVDA": "NVIDIA", "AAPL": "Apple", "MSFT": "Microsoft", "AMZN": "Amazon",
         "GOOGL": "Alphabet Class A", "GOOG": "Alphabet Class C", "AVGO": "Broadcom",
         "META": "Meta Platforms", "TSLA": "Tesla", "SPCX": "SpaceX"}


def fetch(url):
    req = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; TNI Research)"})
    with urlopen(req, timeout=30) as response:
        return response.read()


def weights(text):
    if "Nasdaq Composite" not in text or "TOP 10 COMPONENTS BY WEIGHT" not in text:
        raise ValueError("Expected Nasdaq Composite fact sheet")
    stamp = re.search(r"All Information as of (\d{2}/\d{2}/\d{4})", text)
    as_of = datetime.strptime(stamp[1], "%m/%d/%Y").date().isoformat()
    found = re.findall(r"^([A-Z]{1,6}) +(.+?) +(\d+\.\d+)%", text.split("TOP 10 COMPONENTS BY WEIGHT")[1].split("All Information")[0], re.M)
    stocks = [dict(ticker=t, name=NAMES.get(t, name.strip()), weight=float(w)) for t, name, w in found]
    values = [r["weight"] for r in stocks]
    if (len(stocks) != 10 or len({r["ticker"] for r in stocks}) != 10 or
            sum(values) > 100 or min(values) <= 0 or sorted(values, reverse=True) != values):
        raise ValueError("Invalid COMP weights")
    return as_of, stocks


def constituents(through, previous):
    from pypdf import PdfReader
    try:
        as_of, stocks = weights(PdfReader(io.BytesIO(fetch(FACTS))).pages[0].extract_text())
        if as_of > through or as_of < previous.get("asOf", ""):
            raise ValueError("Unexpected COMP weight date")
        return as_of, stocks
    except Exception as exc:
        if not previous or len(previous["holdings"]) != 10:
            raise
        print(f"::warning::Keeping verified COMP weights dated {previous['asOf']} ({exc})")
        return previous["asOf"], [{key: s[key] for key in ("ticker", "name", "weight")} for s in previous["holdings"]]


def closes(path):
    with path.open(encoding="utf-8-sig") as f:
        return {r["Date"]: float(r["Close"]) for r in csv.DictReader(f)}


def yahoo(ticker, dates, close_time, allow_listing=False, *, adjusted=False):
    def midnight(iso):
        return int(datetime.fromisoformat(iso).replace(tzinfo=timezone.utc).timestamp())

    params = urlencode(dict(period1=midnight(dates[0]), period2=midnight(dates[-1])+86400, interval="1d"))
    error = None
    for host in ("query1", "query2"):
        try:
            url = f"https://{host}.finance.yahoo.com/v8/finance/chart/{quote(ticker)}?{params}"
            raw = json.loads(fetch(url))["chart"]["result"][0]
            meta = raw["meta"]
            if (meta["symbol"] != ticker or meta["currency"] != "USD" or meta["dataGranularity"] != "1d"
                    or meta["regularMarketTime"] < close_time):
                raise ValueError("Unconfirmed market close for " + ticker)
            values = (raw["indicators"]["adjclose"][0]["adjclose"] if adjusted
                      else raw["indicators"]["quote"][0]["close"])
            prices = dict(zip([datetime.fromtimestamp(t, timezone.utc).date().isoformat() for t in raw["timestamp"]],
                              values, strict=True))
            first = next(iter(prices))
            if first != dates[0]:
                listed = datetime.fromtimestamp(meta["firstTradeDate"], timezone.utc).date().isoformat()
                if not allow_listing or first != listed or first not in dates:
                    raise ValueError("Missing starting close for " + ticker)
            if (list(prices) != dates[dates.index(first):] or
                    any(not v or not math.isfinite(v) or v <= 0 for v in prices.values())):
                raise ValueError("Incomplete daily prices for " + ticker)
            return prices
        except Exception as exc:
            error = exc
    raise RuntimeError(f"Could not verify {ticker} through {dates[-1]}") from error


def stock_result(stock, prices, baseline):
    start = next(iter(prices))
    base, end = prices[start], prices[next(reversed(prices))]
    peak = max((d for d in prices if d > baseline), key=prices.get)
    def change(a, b):
        return round(100 * (b / a - 1), 2)
    return dict(**stock, start=start, base=round(base, 2), date=peak, peak=round(prices[peak], 2),
                end=round(end, 2), gain=change(base, prices[peak]), dd=change(prices[peak], end),
                ytd=change(base, end) if start == baseline else None, since=change(base, end))


def fred(symbol):
    # Use the same HTTP client and timeout as the ETF refresh for FRED.
    data = subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import {fetchText} from './scripts/refresh-stock-returns.mjs';"
        "process.stdout.write(await fetchText(new URL(process.argv[1])))",
        "https://fred.stlouisfed.org/graph/fredgraph.csv?id=" + symbol,
    ], cwd=ROOT, timeout=40).decode("utf-8-sig")
    rows = csv.DictReader(io.StringIO(data))
    return {r["observation_date"]: float(r[symbol]) for r in rows if r[symbol] not in ("", ".")}


def treasury(dates, yields, bills):
    # Convert the pre-DGS3MO 91-day bill discount quote to a simple investment yield.
    rates = {d: q * 365 / (360 - 91*q/100) for d, q in bills.items() if d < "1981-09-01"}
    rates.update(yields)
    result = {}
    for day in dates:
        for age in range(8):
            prior = (date.fromisoformat(day)-timedelta(days=age)).isoformat()
            if prior in rates and -5 <= rates[prior] <= 50:
                result[day] = round(rates[prior], 7)
                break
        else:
            raise ValueError("No recent Treasury yield for " + day)
    return result


def benchmark(name, ticker, dates, close_time):
    peer = closes(MARKET / name / "daily.csv")
    if name == "sp500":
        for day, value in closes(MARKET / "stock-sp500-tail.csv").items():
            peer.setdefault(day, value)
    # Other daily jobs can run later. Complete any missing tail independently.
    missing = [d for d in dates if d not in peer]
    if missing:
        peer.update(yahoo(ticker, dates[dates.index(missing[0]):], close_time))
    return peer


def refresh(expected):
    import pandas_market_calendars as calendars
    nasdaq = closes(ARCHIVE / "daily.csv")
    days = list(nasdaq)
    if days[0] != "1971-02-05" or days[-1] != expected or days != sorted(days):
        raise ValueError("Unexpected Nasdaq Composite archive")
    session = calendars.get_calendar("NASDAQ").schedule(start_date=expected, end_date=expected)
    close_time = session.market_close.iloc[0].timestamp()
    if close_time > datetime.now(timezone.utc).timestamp():
        raise ValueError("Session still open")
    prior = json.loads(HOLDINGS.read_text()) if HOLDINGS.exists() else {}
    if prior.get("through", "") > expected:
        raise ValueError("Refusing to move the Nasdaq study backwards")
    as_of, stocks = constituents(expected, prior)
    baseline = next(d for d in reversed(days) if d[:4] < expected[:4])
    recent = days[days.index(baseline):]
    holdings = [stock_result(s, yahoo(s["ticker"], recent, close_time, True), baseline) for s in stocks]
    dow = benchmark("dow", "^DJI", days, close_time)
    sp = benchmark("sp500", "^GSPC", days, close_time)
    yields = fred("DGS3MO")
    cash = treasury(days, yields, fred("DTB3"))
    total = fred("NASDAQXCMP")
    last_total = max(d for d in total if d <= expected)
    if (last_total < prior.get("totalThrough", "") or
            (date.fromisoformat(expected)-date.fromisoformat(last_total)).days > 7):
        raise ValueError("Stale Nasdaq total return series")
    lines = ["Date,Nasdaq,Dow,SP500,Treasury,XCMP"]
    for d in days:
        values = [nasdaq[d], dow[d], sp[d]]
        tr = total[d] if "2003-09-25" <= d <= last_total else None
        if any(not math.isfinite(v) or v <= 0 for v in (values if tr is None else [*values, tr])):
            raise ValueError("Invalid index level on " + d)
        lines.append(",".join([d, *(str(round(v, 6)) for v in values), str(cash[d]), "" if tr is None else str(tr)]))
    snapshot = dict(asOf=as_of, through=expected, baseline=baseline, totalThrough=last_total,
                    treasuryThrough=max(d for d in yields if d <= expected), holdings=holdings)
    STUDY.write_text("\n".join(lines)+"\n", encoding="utf-8", newline="\n")
    HOLDINGS.write_text(json.dumps(snapshot, indent=2)+"\n", encoding="utf-8", newline="\n")
    print("Verified COMP weights", as_of, "and", len(days), "common daily closes through", expected)


if __name__ == "__main__":
    refresh(sys.argv[1])
