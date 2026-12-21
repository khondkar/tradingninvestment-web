"""Prepare the subscriber recovery report from the same closes as TNI research."""
import csv
import json
import math
from datetime import date
from html import escape
from pathlib import Path

MARKETS = {
    'sp500': ('S&P 500', '/sp-500-returns/'),
    'dow': ('Dow Jones', '/stock-market-historical-returns/'),
    'nasdaq': ('Nasdaq Composite', '/nasdaq-historical-annual-returns/'),
    'cat': ('CAT', '/cat-stock-price-returns-risk-backtests/'),
    'nvda': ('NVDA', '/nvda-returns/'),
    'aapl': ('AAPL', '/aapl-stock-yearly-return/'),
    'gs': ('GS', '/gs-stock-returns/'),
    'tqqq': ('TQQQ', '/tqqq-returns/'),
    'soxl': ('SOXL', '/soxl-etf/'),
    'qqqm': ('QQQM', '/qqqm-stock/'),
}


def episodes(closes):
    """One episode per closing high, ending at the first close back at that level."""
    results = []
    peak = low = 0
    for i, (_, price) in enumerate(closes):
        if price >= closes[peak][1]:
            if closes[low][1] <= closes[peak][1] * .8:
                results.append((peak, low, i))
            peak = low = i
        elif price < closes[low][1]:
            low = i
    if closes[low][1] <= closes[peak][1] * .8:
        results.append((peak, low, None))
    return results


def market(key, name, url):
    with Path(f'src/data/market/{key}/daily.csv').open(encoding='utf-8-sig') as data:
        prices = [(row['Date'], float(row['Close'])) for row in csv.DictReader(data)]
    previous = ''
    for day, price in prices:
        if day <= previous or not math.isfinite(price) or price <= 0:
            raise ValueError(f'Invalid {key} close on {day}')
        previous = day
    entries = []
    for peak, low, recovery in episodes(prices):
        start, base = prices[peak]
        trough, bottom = prices[low]
        end = prices[recovery][0] if recovery is not None else None
        days = (date.fromisoformat(end) - date.fromisoformat(start)).days if end else None
        entries.append(dict(start=start, trough=trough, ratio=bottom/base, end=end, days=days))
    if not entries:
        raise ValueError(f'No drawdowns for {key}')
    return dict(name=name, url=url, first=prices[0][0], last=prices[-1][0], rows=entries)


def build_report(dist, source):
    records = {key: market(key, *value) for key, value in MARKETS.items()}
    html = (source / 'recovery-report.html').read_text(encoding='utf-8')
    data = json.dumps(records, separators=(',', ':'), allow_nan=False).replace('<', r'\u003c')
    (dist / 'data/tni-recovery-report.html').write_text(html.replace('{{markets}}', data), encoding='utf-8')
    with (dist / 'data/tni-drawdowns.csv').open('w', encoding='utf-8', newline='') as out:
        writer = csv.writer(out)
        writer.writerow(['Asset', 'Peak date', 'Low date', 'Price decline (%)', 'Value at low per $10000',
                         'First close back at peak', 'Days from peak to recovery', 'History begins',
                         'Through', 'Basis', 'TNI research'])
        for rec in records.values():
            for r in rec['rows']:
                writer.writerow([rec['name'], r['start'], r['trough'], round(100*(r['ratio']-1), 4),
                                 round(10000*r['ratio'], 2), r['end'] or 'Not recovered', r['days'],
                                 rec['first'], rec['last'], 'Close, excludes dividends',
                                 'https://tradingninvestment.com'+rec['url']])
    return records


def page_offer(path, records):
    key = next((k for k, v in records.items() if path == v['url']), None)
    if key is None:
        key = next((part for part in path.replace('/', '-').split('-') if part in records), 'sp500')
    rec = records[key]
    # For the general market example use the modern 2007–09 decline.
    example = next((r for r in rec['rows'] if key == 'sp500' and r['start'].startswith('2007-')),
                   min(rec['rows'], key=lambda r: r['ratio']))
    def month(day):
        return date.fromisoformat(day).strftime('%b %Y')
    return {
        'key': key, 'asset': escape(rec['name']), 'amount': f"${10000*example['ratio']:,.0f}",
        'decline': f"{100*(1-example['ratio']):.1f}%", 'peak': month(example['start']),
        'low': month(example['trough']), 'count': str(sum(len(r['rows']) for r in records.values())),
        'markets': str(len(records)),
    }
