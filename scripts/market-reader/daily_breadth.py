"""Closing-price statistics only. No weekly survey or model inputs are needed."""
import json
from datetime import datetime, timedelta
from io import StringIO
from pathlib import Path
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'src/data/market-today'
ET = ZoneInfo('America/New_York')
FUNDS = 'XLB XLC XLE XLF XLI XLK XLP XLRE XLU XLV XLY'.split()
BENCHMARK = '^GSPC'
SOURCE = 'https://en.wikipedia.org/wiki/List_of_S%26P_500_companies'


def require(test, message):
    if not test:
        raise ValueError(message)


def save(path, value):
    # Serialize before touching the last good file. NaN and infinity are errors.
    layout = dict(indent=2) if path.name == 'breadth.json' else dict(separators=(',', ':'))
    payload = json.dumps(value, allow_nan=False, ensure_ascii=False, **layout) + '\n'
    temp = path.with_suffix('.tmp')
    temp.write_text(payload, encoding='utf-8')
    temp.replace(path)


def summarize(prices, symbols, sessions):
    """sessions contains NYSE trading dates through the requested closing session."""
    require(len(symbols) == len(set(symbols)) and len(symbols) >= 490, 'Invalid listing universe')
    require(len(sessions) >= 253 and sessions.is_unique and sessions.is_monotonic_increasing,
            'Missing session calendar')
    require(prices.index.is_unique and prices.columns.is_unique, 'Duplicate prices')
    frame = prices.reindex(index=sessions, columns=[*symbols, BENCHMARK, *FUNDS])
    frame = frame.where((frame > 0) & (frame < float('inf')))
    index, stocks = frame[BENCHMARK], frame[symbols]
    require(index.tail(200).notna().all(), 'Index history incomplete')
    n = len(symbols)

    def count(changes):
        total = int(changes.notna().sum())
        require(total >= .95 * n, 'Insufficient coverage')
        return dict(n=total, up=int((changes > 0).sum()), down=int((changes < 0).sum()),
                    flat=int((changes == 0).sum()))

    days = [dict(date=sessions[i].date().isoformat(), **count(stocks.iloc[i] - stocks.iloc[i-1]))
            for i in range(-5, 0)]
    averages = []
    for window in (20, 50, 100, 200):
        average = stocks.tail(window).mean(skipna=False)
        result = count(stocks.iloc[-1] - average)
        averages.append(dict(window=window, n=result['n'], above=result['up'],
                             index=round(float(index.tail(window).mean()), 6)))
    # Strict new closing extremes, compared with the 252 sessions BEFORE this close.
    prior = stocks.iloc[-253:-1]
    eligible = prior.notna().all() & stocks.iloc[-1].notna()
    require(eligible.sum() >= .90 * n, 'Insufficient history for closing extremes')
    extremes = dict(n=int(eligible.sum()), highs=int(((stocks.iloc[-1] > prior.max()) & eligible).sum()),
                    lows=int(((stocks.iloc[-1] < prior.min()) & eligible).sum()))
    ytd = sessions[sessions.year < sessions[-1].year][-1]
    funds = []
    for ticker in FUNDS:
        s = frame[ticker]
        anchors = [sessions[-2], sessions[-6], sessions[-22], ytd]
        require(s.loc[[*anchors, sessions[-1]]].notna().all(), 'Missing ETF close for ' + ticker)
        funds.append([ticker, *[round(float((s.iloc[-1] / s.loc[d] - 1) * 100), 5) for d in anchors]])
    mid = index.rolling(20).mean()
    spread = index.rolling(20).std(ddof=0) * 2
    bands = [[d.date().isoformat(), *[round(float(v.loc[d]), 6)
              for v in (index, mid - spread, mid, mid + spread)]] for d in sessions[-60:]]
    return dict(asof=days[-1]['date'], universe=n, days=days, averages=averages,
                extremes=extremes, funds=funds, bands=bands)


def current_symbols():
    request = Request(SOURCE, headers={'User-Agent': 'TradingNInvestment/1.0 (https://tradingninvestment.com/)'})
    with urlopen(request, timeout=25) as r:
        table = pd.read_html(StringIO(r.read().decode()), attrs={'id': 'constituents'})[0]
    symbols = sorted(t.replace('.', '-') for t in table.Symbol.str.strip())
    require(500 <= len(symbols) <= 515 and len(set(symbols)) == len(symbols),
            'Unexpected S&P 500 membership')
    return symbols


def closing_prices(symbols, sessions):
    import yfinance as yf
    names = [BENCHMARK, *FUNDS, *symbols]
    def fetch(group, threads):
        data = yf.download(group, start=sessions[0].date().isoformat(),
                           end=(sessions[-1].date() + timedelta(days=1)).isoformat(),
                           interval='1d', threads=threads, progress=False, auto_adjust=False,
                           actions=False, ignore_tz=True, timeout=15)
        return data['Close'].reindex(index=sessions, columns=group)
    # Initialize the provider cache in a single thread before parallel requests.
    parts = [fetch(names[:12], False)]
    for i in range(12, len(names), 40):
        parts.append(fetch(names[i:i+40], 4))
    result = pd.concat(parts, axis=1)
    missing = result.columns[result.tail(2).isna().any()].tolist()
    if 0 < len(missing) <= 30:
        result.update(fetch(missing, False))
    return result


def ready_sessions(now):
    import pandas_market_calendars as mcal
    today = now.astimezone(ET).date()
    calendar = mcal.get_calendar('NYSE').schedule(today - timedelta(days=420), today)
    if calendar.index[-1].date() != today or now < calendar.market_close.iloc[-1] + timedelta(minutes=20):
        return None
    return calendar.index


def refresh(now):
    sessions = ready_sessions(now)
    if sessions is None:
        print('No new completed NYSE session.')
        return
    path = DATA / 'breadth.json'
    old = json.loads(path.read_text(encoding='utf-8'))
    target = sessions[-1].date().isoformat()
    if old['asof'] >= target:
        print('Already published through', old['asof'])
        return
    symbols = current_symbols()
    prices = closing_prices(symbols, sessions)
    result = summarize(prices, symbols, sessions)
    require(result['asof'] == target, 'Unexpected date')
    save(path, result)
    print(target, result['days'][-1], result['averages'][-1])


if __name__ == '__main__':
    refresh(datetime.now(ET))
