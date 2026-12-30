"""Build a complete matched close window for SPY tools. Retain the previous window on any missing price."""
from datetime import datetime, timezone
from pathlib import Path
import json
import math
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent / 'data/index-funds'
BASE = '2026-12-23'
SYMBOLS = 'SPY QQQ DIA IWM VOO IVV SPYM VGT XLK RSP VTI'.split()


def session(t):
    return datetime.fromtimestamp(t, timezone.utc).date().isoformat()


def extract(symbol, r, days, closing_time):
    meta = r['meta']
    if (meta['symbol'] != symbol or meta['currency'] != 'USD' or meta['dataGranularity'] != '1d'
            or meta['regularMarketTime'] < closing_time):
        raise ValueError('Unconfirmed close for ' + symbol)
    dates = [session(t) for t in r['timestamp']]
    positions = [i for i, day in enumerate(dates) if days[0] <= day <= days[-1]]
    if [dates[i] for i in positions] != days:
        raise ValueError('Unmatched trading dates for ' + symbol)
    q = r['indicators']['quote'][0]
    adjusted = r['indicators']['adjclose'][0]['adjclose']
    rows = []
    for i in positions:
        row = [q['close'][i], adjusted[i]]
        if symbol in ('SPY', 'QQQ'):
            row += [q[k][i] for k in ('open', 'high', 'low', 'volume')]
            close, _, opening, high, low, _ = row
            if not low <= min(close, opening) <= max(close, opening) <= high:
                raise ValueError('Invalid range for ' + symbol)
        if not all(isinstance(x, (int, float)) and x > 0 and math.isfinite(x) for x in row):
            raise ValueError('Missing market data for ' + symbol)
        rows.append([round(x, 8) for x in row])
    return rows


def write_window(days, next_session, close, fetch):
    if days[0] != BASE or days[-1] >= next_session or days != sorted(set(days)):
        raise ValueError('Invalid calendar')
    destination = ROOT / 'spy-sessions.json'
    if destination.is_file() and json.loads(destination.read_text())['days'][-1] > days[-1]:
        raise ValueError('Refusing a stale update')
    instant = datetime.fromtimestamp(close, timezone.utc).isoformat().replace('+00:00', 'Z')
    window = dict(days=days, nextSession=next_session, closedAt=instant, prices={})
    for symbol in SYMBOLS:
        result = fetch(symbol)
        window['prices'][symbol] = extract(symbol, result, days, close)
        if symbol in ('SPY', 'QQQ'):
            divs = result.get('events', {}).get('dividends', {}).values()
            window['payouts' if symbol == 'SPY' else 'qqqPayouts'] = sorted([session(d['date']), d['amount']] for d in divs
                                       if BASE < session(d['date']) <= days[-1])
    destination.write_text(json.dumps(window, separators=(',', ':')) + '\n')


def main():
    import pandas_market_calendars as calendars
    from datetime import timedelta
    now = datetime.now(timezone.utc)
    sessions = calendars.get_calendar('NYSE').schedule(BASE, (now + timedelta(days=12)).date())
    done = sessions[sessions.market_close <= now]
    days = done.index.strftime('%Y-%m-%d').tolist()
    if not days:
        return
    cutoff = int(done.market_close.iloc[-1].timestamp())
    query = urlencode(dict(period1=int(datetime.fromisoformat(BASE).replace(tzinfo=timezone.utc).timestamp()),
                           period2=cutoff + 3600, interval='1d', events='div,splits'))

    def fetch(symbol):
        for host in ('query1', 'query2'):
            url = f'https://{host}.finance.yahoo.com/v8/finance/chart/{symbol}?{query}'
            try:
                with urlopen(Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20) as res:
                    return json.load(res)['chart']['result'][0]
            except Exception:
                if host == 'query2':
                    raise

    write_window(days, sessions.index[len(days)].date().isoformat(), cutoff, fetch)


if __name__ == '__main__':
    main()
