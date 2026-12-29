"""Maintain independent annual tables from the verified article quote batch.

Funds and stocks with full daily studies have dedicated refresh jobs. This
module covers the other annual pages. Do not retime historical case studies.
"""
import csv
import io
import json
import math
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SYMBOLS = "AMD MSFT BRK.B GOOGL IBM NKE JPM MS JNJ AMZN CRM TSLA IWM NVDL AMDL QLD UPRO TSLL".split()
PEERS = {"amdlBenchmark": "AMD", "qldBenchmark": "QQQ", "uproBenchmark": "SPY"}
CHARTS = "src/data/charts/"


def annual(quote, year):
    """Last session of the prior year to the final available session in year."""
    key = str(year)
    rows = quote["rows"]
    end = next(r for r in reversed(rows) if r[0].startswith(key))
    start = next(r for r in reversed(rows) if r[0] < key)
    if not start[0].startswith(str(year-1) + "-12-") or start[0][-2:] < "28":
        raise ValueError("Missing prior year-end close for " + quote["symbol"])

    def pct(a, b):
        if not all(math.isfinite(x) and x > 0 for x in (a, b)):
            raise ValueError("Invalid close")
        return round(100*(b/a-1), 4)

    result = dict(year=year, data_through=end[0], price_return=pct(start[1], end[1]))
    if not quote["symbol"].startswith("^"):
        adjusted = quote["annualAdjusted"]
        result["total_return"] = pct(adjusted[start[0]], adjusted[end[0]])
    return result


def price_point(r, partial):
    n = r["price_return"]
    return dict(year=r["year"], value=n, label=str(r["year"])+(" YTD" if partial else ""),
                status="positive" if n > 0 else "negative" if n < 0 else "neutral")


def advance(prices, methods, quote):
    through = quote["through"]
    year = int(through[:4])
    current = prices["current_year"]
    if (through != quote["rows"][-1][0] or through < current.get("through_date", "")
            or year < current["year"] or prices["summary"]["end_year"] != current["year"]-1):
        raise ValueError("Stale or incomplete annual data for " + quote["symbol"])
    history = [r for r in prices["data"] if r["year"] < current["year"]]
    inline = len(history) != len(prices["data"])
    updates = [annual(quote, y) for y in range(current["year"], year+1)]
    if methods:
        template = methods["data"][-1]
        if not template["is_ytd"] or template["year"] != current["year"] or template["data_through"] > through:
            raise ValueError("Unexpected return-method cutoff for " + quote["symbol"])
        methods["data"][-1:] = [{**template, **r, "is_ytd": r["year"] == year} for r in updates]
        if "end_year" in methods:
            methods["end_year"] += year-current["year"]
    if year > current["year"]:
        history.extend(price_point(r, False) for r in updates[:-1])
        values = [r["value"] for r in history]
        n = len(values)
        up, down = sum(x > 0 for x in values), sum(x < 0 for x in values)
        def extreme(fn):
            r = fn(history, key=lambda item: item["value"])
            return dict(year=r["year"], return_pct=round(r["value"], 2))
        prices["summary"].update(completed_years_analyzed=n, end_year=year-1, positive_years=up,
            negative_years=down, positive_year_pct=round(100*up/n, 2), negative_year_pct=round(100*down/n, 2),
            average_annual_return_pct=round(statistics.mean(values), 2),
            median_annual_return_pct=round(statistics.median(values), 2), best_year=extreme(max), worst_year=extreme(min))
    prices["data"] = history + ([price_point(updates[-1], True)] if inline else [])
    current.update(year=year, label=f"{year} YTD", return_pct=updates[-1]["price_return"], through_date=through)
    if "data_through" in prices:
        prices["data_through"] = through


def sync(root=ROOT, write=True):
    files = {}
    def read(p):
        return json.loads((root / p).read_text(encoding="utf-8"))
    def store(p, data):
        previous = (root / p).read_text(encoding="utf-8")
        style = dict(indent=2) if "\n" in previous.strip() else dict(separators=(",", ":"))
        files[p] = json.dumps(data, ensure_ascii=False, allow_nan=False, **style) + "\n"
    quotes = {s: read("src/data/article-prices/"+s.lstrip("^")+".json")
              for s in {*SYMBOLS, *PEERS.values(), "NVDA", "^IXIC", "^GSPC"}}
    through = quotes["AMD"]["through"]
    for symbol, q in quotes.items():
        if q["symbol"] != symbol or q["through"] != through or q["rows"][-1][0] != through:
            raise ValueError("Mismatched closing sessions for "+symbol)
    sources = {s.lower().replace(".", ""): s for s in SYMBOLS}
    for name, symbol in {**sources, **PEERS}.items():
        path = CHARTS + name + "AnnualReturns.json"
        methods_path = CHARTS + ("brk-b" if name == "brkb" else name) + "ReturnMethods.json"
        prices = read(path)
        methods = read(methods_path) if name in sources and name != "amd" else None
        advance(prices, methods, quotes[symbol])
        store(path, prices)
        if methods:
            store(methods_path, methods)
    # Preserve the established schemas of published, specialized downloads.
    for symbol in ("AMD", "AMDL", "IWM", "IBM", "MS"):
        name = "public/data/" + symbol.lower() + "-annual-returns.csv"
        rows = list(csv.reader((root/name).read_text(encoding="utf-8-sig").splitlines()))
        first = int(rows[-1][0].split()[0])
        rows.pop()
        if symbol == "AMD":
            comparison = read(CHARTS + "amdFourReturns.json")
            if comparison[-1][0] != first:
                raise ValueError("AMD chart and CSV start on different dates")
            comparison.pop()
        for year in range(first, int(through[:4])+1):
            r = annual(quotes[symbol], year)
            d, p = r["data_through"], r["price_return"]
            partial = d == through
            if symbol == "AMD":
                peers = [annual(quotes[s], year)["price_return"] for s in ("NVDA", "^IXIC", "^GSPC")]
                rows.append([year, d, p, *peers])
                comparison.append([year, p, *peers])
            elif symbol == "AMDL":
                rows.append([f"{year} YTD" if partial else year, p, annual(quotes["AMD"], year)["price_return"], "Through " + d])
            elif symbol == "IWM":
                rows.append([year, p, "YTD through " + d if partial else "Full year"])
            else:
                flag = str(partial).lower() if symbol == "MS" else ("YTD" if partial else "Full year")
                rows.append([year, p, r["total_return"], flag, d])
        if symbol == "AMD":
            store(CHARTS+"amdFourReturns.json", comparison)
        out = io.StringIO()
        csv.writer(out, lineterminator="\n").writerows(rows)
        files[name] = out.getvalue()
    for name, body in files.items():
        if write:
            (root/name).write_text(body, encoding="utf-8", newline="\n")
        elif (root/name).read_text(encoding="utf-8") != body:
            raise ValueError("Annual file is out of sync: " + name)
    return files


if __name__ == "__main__":
    if sys.argv[1:] == ["--files"]:
        print(*sync(write=False), sep="\n")
    else:
        sync(write="--check" not in sys.argv)
