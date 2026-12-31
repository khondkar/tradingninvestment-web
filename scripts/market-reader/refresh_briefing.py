"""Keep the prerendered overview, heatmap and sectors on one verified quote feed."""
import json
from datetime import datetime, timedelta
from urllib.request import urlopen

import pandas_market_calendars as mcal

from daily_breadth import DATA, ET, require, save

FEED = 'https://quant-ai-agent.onrender.com/market/today'


def pair_updates(current, previous, pre=False):
    """Pair distinct observations without crossing dates or carrying nested history."""
    time_key = 'updated_at_et' if pre else 'generated_at_et'
    bar_key = 'bar_start_et' if pre else 'price_timestamp'
    end = current[time_key]
    candidates = [current.pop('previous_update', None), previous.get('previous_update')]
    if previous.get(time_key) and previous.get('market_status') != 'closed':
        candidates.append(dict(updated_at_et=previous[time_key], quotes=[
            dict(ticker=r['ticker'], price=r['price'], bar=r.get(bar_key)) for r in previous.get('constituents', [])]))
    latest = {r['ticker']: r.get(bar_key) for r in current.get('constituents', [])}
    def eligible(item):
        if not item or not item.get('quotes') or item['updated_at_et'][:10] != end[:10]:
            return False
        if datetime.fromisoformat(item['updated_at_et']) >= datetime.fromisoformat(end):
            return False
        for r in item['quotes']:
            bar = latest.get(r['ticker'])
            if bar and r.get('bar') and r['bar'][:10] == end[:10]:
                if current.get('market_status') == 'closed' or bar[11:19] > r['bar'][11:19]:
                    return True
        return False
    valid = [r for r in candidates if eligible(r)]
    if valid:
        current['previous_update'] = max(valid, key=lambda r: datetime.fromisoformat(r['updated_at_et']))


def validated_feed(feed, prior, now, session, previous):
    stamp = datetime.fromisoformat(feed['generated_at_et'])
    day = now.astimezone(ET).date().isoformat()
    require(stamp == datetime.fromisoformat(feed['generated_at_utc']) and
            stamp.astimezone(ET).date().isoformat() == day and
            session.market_open <= stamp <= now, 'Wrong quote session')
    if now >= session.market_close:
        require(stamp >= session.market_close and feed['market_status'] == 'closed',
                'Waiting for closing quotes')
    else:
        eastern = now.astimezone(ET)
        slot = eastern.replace(minute=(eastern.minute // 30) * 30, second=0, microsecond=0)
        require(feed['market_status'] == 'open' and stamp >= slot, 'Waiting for current half-hour quotes')
    require(stamp >= datetime.fromisoformat(prior['generated_at_et']), 'Out-of-order update')
    rows, sectors = feed['constituents'], feed['sectors']
    expected = feed['coverage']['expected']
    require(490 <= expected <= 520 and len(rows) == feed['coverage']['successful']
            and .95 * expected <= len(rows) <= expected, 'Insufficient coverage')
    require(len({s['ticker'] for s in rows}) == len(rows), 'Duplicate quote')
    require(all(r['price'] > 0 and r['previous_close'] > 0 and
                r['price_timestamp'][:10] == day and r['previous_close_date'][:10] == previous
                for r in rows), 'Mixed quote dates')
    require(len(sectors) == 11 and sum(s['stocks'] for s in sectors) == len(rows), 'Sector mismatch')
    for group in sectors:
        members = [s for s in rows if s['sector'] == group['sector']]
        require(len(members) == group['stocks'] and
                sum(s['change_pct'] > 0 for s in members) == group['advancing'] and
                sum(s['change_pct'] < 0 for s in members) == group['declining'] and
                sum(s['change_pct'] == 0 for s in members) == group['unchanged'], 'Breadth mismatch')
    horizons = feed['sector_horizons']
    for key in ('weekly', 'monthly', 'ytd'):
        h, old = horizons[key], prior['sector_horizons'][key]
        require(len(h['sectors']) == 11 and previous <= h['updated_at_et'][:10] <= day,
                'Missing or stale ' + key + ' sector data')
        if ('returns_by_sector' not in h and 'returns_by_sector' in old
                and h['updated_at_et'] == old['updated_at_et'] and h['sectors'] == old['sectors']):
            h['returns_by_sector'] = old['returns_by_sector']
        # A provider can publish sector averages without individual returns.
        # Keep the last complete listing set dated separately for the heatmap.
        if not h.get('returns_by_sector'):
            last = old if old.get('returns_by_sector') else old.get('listing_snapshot')
            if last and previous <= last['updated_at_et'][:10] <= day:
                h['listing_snapshot'] = {k: last[k] for k in ('updated_at_et','returns_by_sector')}
    pair_updates(feed, prior)
    pm = feed.pop('premarket', None) or prior.get('premarket')
    if pm and pm['updated_at_et'][:10] == day and datetime.fromisoformat(pm['updated_at_et']) < stamp:
        feed['premarket'] = dict(pm)
        pair_updates(feed['premarket'], prior.get('premarket') or {}, pre=True)
    return feed


def refresh(now):
    today = now.astimezone(ET).date()
    days = mcal.get_calendar('NYSE').schedule(today - timedelta(days=14), today)
    if days.index[-1].date() != today or now < days.market_open.iloc[-1]:
        print('No trading session to refresh.')
        return
    path = DATA / 'briefing.json'
    prior = json.loads(path.read_text(encoding='utf-8'))
    with urlopen(FEED, timeout=40) as r:
        feed = json.load(r)
    # The provider may finish a batch during the request.
    update = validated_feed(feed, prior, datetime.now(ET), days.iloc[-1], days.index[-2].date().isoformat())
    if update != prior:
        save(path, update)
        print('Refreshed', update['generated_at_et'], update['coverage'])


if __name__ == '__main__':
    refresh(datetime.now(ET))
