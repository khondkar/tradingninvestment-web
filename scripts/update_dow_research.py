"""Update all DJIA stocks and the optional dividend-reinvested DIA risk series."""
import io
import json
import math
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from tempfile import TemporaryDirectory
from pathlib import Path

from openpyxl import load_workbook
from update_nasdaq_research import MARKET, closes, fetch, stock_result, yahoo

ARCHIVE = MARKET / "dow"
SNAPSHOT = ARCHIVE / "holdings.json"
DIA = "https://www.ssga.com/us/en/individual/library-content/products/fund-data/etfs/us/holdings-daily-us-en-dia.xlsx"
NAMES = {
    "GS": "Goldman Sachs", "CAT": "Caterpillar", "AMGN": "Amgen", "MSFT": "Microsoft",
    "V": "Visa", "TRV": "Travelers", "UNH": "UnitedHealth Group", "SHW": "Sherwin-Williams",
    "HD": "Home Depot", "AAPL": "Apple", "JPM": "JPMorgan Chase", "AXP": "American Express",
    "MCD": "McDonald’s", "IBM": "IBM", "GOOGL": "Alphabet Class A", "JNJ": "Johnson & Johnson",
    "AMZN": "Amazon", "HON": "Honeywell", "CVX": "Chevron", "MMM": "3M", "PG": "Procter & Gamble",
    "CRM": "Salesforce", "BA": "Boeing", "MRK": "Merck", "DIS": "Walt Disney", "NVDA": "NVIDIA",
    "CSCO": "Cisco", "WMT": "Walmart", "KO": "Coca-Cola", "NKE": "Nike",
}


def constituents(data, through):
    book = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    try:
        rows = list(book.active.values)
    finally:
        book.close()
    if rows[1][1] != "DIA" or rows[4][1] != "Ticker" or rows[4][4] != "Weight":
        raise ValueError("Unrecognized State Street holdings file")
    as_of = datetime.strptime(rows[2][1], "As of %d-%b-%Y").date()
    if not timedelta(0) <= date.fromisoformat(through) - as_of <= timedelta(days=7):
        raise ValueError("Unexpected DIA holdings date")
    # The ETF also holds cash. Its equity weights are a cross-check, not the DJIA weights.
    stocks = [(row[1], NAMES.get(row[1], row[0]), float(row[4])) for row in rows[5:]
              if row[7] == "USD" and row[1] not in ("-", None)]
    if (len(stocks) != 30 or len({s[0] for s in stocks}) != 30 or
            not 97 < sum(s[2] for s in stocks) < 102 or
            any(not re.fullmatch("[A-Z.]{1,8}", t) or not name or w <= 0 for t, name, w in stocks)):
        raise ValueError("Expected 30 unique Dow components")
    return as_of.isoformat(), stocks


def weight_stocks(members, prices, as_of, through, baseline):
    def weights(day):
        levels = {t: round(prices[t][day], 2) for t, _, _ in members}
        if any(not math.isfinite(v) or v <= 0 for v in levels.values()):
            raise ValueError("Invalid closing price")
        return {t: 100 * v / sum(levels.values()) for t, v in levels.items()}

    check = weights(as_of)
    equity = sum(w for _, _, w in members)
    current = weights(through)
    result = []
    for ticker, name, weight in members:
        if abs(check[ticker] - 100 * weight / equity) > 0.05:
            raise ValueError(f"{ticker} disagrees with DIA on {as_of}")
        series = {d: v for d, v in prices[ticker].items() if baseline <= d <= through}
        if next(iter(series)) != baseline or next(reversed(series)) != through:
            raise ValueError("Missing calendar-year anchor")
        stock = dict(ticker=ticker, name=name, weight=round(current[ticker], 6))
        result.append(stock_result(stock, series, baseline))
    return sorted(result, key=lambda row: -row["weight"])


def refresh():
    import pandas_market_calendars as calendars
    dow = closes(ARCHIVE / "daily.csv")
    days = list(dow)
    through = days[-1]
    session = calendars.get_calendar("NYSE").schedule(start_date=through, end_date=through)
    close_time = session.market_close.iloc[0].timestamp()
    if close_time > datetime.now(timezone.utc).timestamp():
        raise ValueError("Session still open")
    previous = json.loads(SNAPSHOT.read_text()) if SNAPSHOT.exists() else {}
    members_as_of, members = constituents(fetch(DIA), through)
    if previous.get("through", "") > through or previous.get("membersAsOf", "") > members_as_of:
        raise ValueError("Refusing to move the Dow snapshot backwards")
    baseline = next(d for d in reversed(days) if d[:4] < through[:4])
    sessions = days[days.index(min(baseline, members_as_of)):]
    def history(member):
        ticker = member[0]
        return ticker, yahoo(ticker, sessions, close_time)
    with ThreadPoolExecutor(max_workers=4) as pool:
        prices = dict(pool.map(history, members))
    holdings = weight_stocks(members, prices, members_as_of, through, baseline)

    # The Nasdaq job publishes the matched historical panel separately. Supply
    # recent common dates here so the Dow refresh can run first on any given day.
    recent = days[-10:]
    nasdaq = yahoo("^IXIC", recent, close_time)
    sp = yahoo("^GSPC", recent, close_time)
    tail = [dict(date=d, dow=dow[d], nasdaq=round(nasdaq[d], 6), sp500=round(sp[d], 6)) for d in recent]
    snapshot = dict(asOf=through, membersAsOf=members_as_of, through=through, baseline=baseline,
                    recent=tail, holdings=holdings)
    # Re-fetch the full ETF history so adjustments for new distributions apply to all dates.
    dia = yahoo("DIA", days[days.index("1998-01-20"):], close_time, adjusted=True)
    with TemporaryDirectory(dir=ARCHIVE) as temp:
        path = Path(temp)
        (path / "dia.csv").write_text("Date,AdjustedClose\n" + "".join(
            f"{day},{value:.6f}\n" for day, value in dia.items()), encoding="utf-8", newline="\n")
        (path / SNAPSHOT.name).write_text(json.dumps(snapshot, indent=2)+"\n", encoding="utf-8", newline="\n")
        (path / "dia.csv").replace(ARCHIVE / "dia.csv")
        (path / SNAPSHOT.name).replace(SNAPSHOT)
    print("Verified 30 Dow constituents on", members_as_of, "and closing prices through", through)


if __name__ == "__main__":
    refresh()
