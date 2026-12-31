"""Run with python -m unittest discover -s scripts/market-reader."""
from datetime import datetime
from types import SimpleNamespace
import json
import unittest

import pandas as pd

from daily_breadth import DATA, ET, FUNDS, BENCHMARK, ready_sessions, summarize
from refresh_briefing import pair_updates, validated_feed


class ComparisonTests(unittest.TestCase):
    def test_half_hour_rejects_the_previous_batch_even_when_under_45_minutes_old(self):
        session = SimpleNamespace(market_open=datetime(2026, 12, 31, 9, 30, tzinfo=ET),
                                  market_close=datetime(2026, 12, 31, 16, tzinfo=ET))
        now = datetime(2026, 12, 31, 11, 5, tzinfo=ET)
        stamp = '2026-12-31T10:31:00-05:00'
        feed = dict(generated_at_et=stamp, generated_at_utc='2026-12-31T15:31:00Z', market_status='open')
        with self.assertRaisesRegex(ValueError, 'current half-hour'):
            validated_feed(feed, feed, now, session, '2026-12-30')

    @staticmethod
    def quotes(day, clock, price=100, closed=False, pre=False):
        stamp = f'2026-12-{day}T{clock}:00-05:00'
        return {'updated_at_et' if pre else 'generated_at_et': stamp,
                'market_status': 'closed' if closed else 'open',
                'constituents': [{'ticker': 'TEST', 'price': price,
                                  'bar_start_et' if pre else 'price_timestamp': stamp}]}

    def test_paired_updates_repeat_overnight_and_closing_corrections(self):
        first, second = self.quotes(28,'10:00'), self.quotes(28,'10:30',102)
        pair_updates(second,first)
        self.assertEqual(second['previous_update']['quotes'][0]['price'],100)
        same=self.quotes(28,'10:30',102)
        pair_updates(same,second)
        self.assertEqual(same,second)
        close=self.quotes(28,'16:00',105,True)
        pair_updates(close,second)
        revised=self.quotes(28,'16:35',105,True)
        pair_updates(revised,close)
        self.assertEqual(revised['previous_update']['quotes'][0]['price'],102)
        tomorrow=self.quotes(29,'09:31')
        pair_updates(tomorrow,revised)
        self.assertNotIn('previous_update',tomorrow)

    def test_early_pair_rejects_repeated_bars(self):
        first,second = self.quotes(28,'07:00',pre=True), self.quotes(28,'07:30',pre=True)
        pair_updates(second,first,pre=True)
        self.assertEqual(second['previous_update']['updated_at_et'],first['updated_at_et'])
        same=self.quotes(28,'07:45',pre=True)
        same['constituents']=second['constituents']
        pair_updates(same,second,pre=True)
        self.assertEqual(same['previous_update'],second['previous_update'])


class ClosingDataTests(unittest.TestCase):
    def setUp(self):
        self.sessions = pd.bdate_range(end='2026-12-24', periods=300)
        self.symbols = [f'S{i}' for i in range(503)]
        self.frame = pd.DataFrame(100., index=self.sessions, columns=self.symbols + [BENCHMARK, *FUNDS])
        self.frame.iloc[-1, :300] = 102
        self.frame.iloc[-1, 300:500] = 97
        self.frame.iloc[-120, 0] = float('nan')

    def summary(self):
        return summarize(self.frame, self.symbols, self.sessions)

    def test_counts_and_missing_history(self):
        d = self.summary()
        self.assertEqual(d['days'][-1], dict(date='2026-12-24', n=503, up=300, down=200, flat=3))
        self.assertEqual(d['averages'][2]['above'], 300)
        self.assertEqual(d['averages'][3], dict(window=200, above=299, n=502, index=100.))
        self.assertEqual(d['extremes'], dict(n=502, highs=299, lows=200))

    def test_no_forward_fill(self):
        for label in [BENCHMARK, 'XLC']:
            self.frame.loc[self.sessions[-1], label] = float('nan')
            with self.assertRaises(ValueError):
                self.summary()
            self.frame.loc[self.sessions[-1], label] = 100
        self.frame.iloc[-1, :30] = float('nan')
        with self.assertRaises(ValueError):
            self.summary()

    def test_holidays_early_close_and_dst(self):
        for day in [25, 26, 27]:
            self.assertIsNone(ready_sessions(datetime(2026, 12, day, 16, 30, tzinfo=ET)))
        for month, day, close in [(7, 8, 16), (12, 24, 13), (12, 28, 16)]:
            self.assertIsNone(ready_sessions(datetime(2026, month, day, close, 10, tzinfo=ET)))
            self.assertIsNotNone(ready_sessions(datetime(2026, month, day, close, 30, tzinfo=ET)))

    def test_public_artifact(self):
        data = json.loads((DATA / 'breadth.json').read_text(encoding='utf-8'))
        self.assertEqual(data['asof'], data['days'][-1]['date'])
        self.assertEqual(data['asof'], data['bands'][-1][0])
        self.assertEqual(len(data['bands']), 60)
        self.assertEqual([a['window'] for a in data['averages']], [20, 50, 100, 200])
        self.assertEqual(sorted(s[0] for s in data['funds']), FUNDS)
        for day in data['days']:
            self.assertEqual(day['n'], day['up'] + day['down'] + day['flat'])

    def test_feed_rejects_prior_session(self):
        feed = json.loads((DATA / 'briefing.json').read_text(encoding='utf-8'))
        with self.assertRaisesRegex(ValueError, 'Wrong quote session'):
            validated_feed(feed, feed, datetime(2050, 1, 4, 16, 30, tzinfo=ET), None, '2050-01-03')


if __name__ == '__main__':
    unittest.main()
