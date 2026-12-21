from datetime import date
import csv
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from newsletter_report import build_report, episodes, page_offer


class RecoveryReport(unittest.TestCase):
    def test_high_water_mark_and_unfinished_decline(self):
        levels = [100, 100, 80, 70, 95, 75, 100, 101, 80]
        self.assertEqual(episodes(list(enumerate(levels))), [(1, 3, 6), (7, 8, None)])
        self.assertEqual(episodes(list(enumerate([100, 80.01, 100]))), [])

    def test_report_is_consistent_with_offer_and_export(self):
        with tempfile.TemporaryDirectory() as folder:
            dist = Path(folder)
            (dist / 'data').mkdir()
            records = build_report(dist, Path('src/components/subscription'))
            html = (dist / 'data/tni-recovery-report.html').read_text(encoding='utf-8')
            self.assertEqual(json.loads(html.split('const data=')[1].split('\n')[0]), records)
            with (dist / 'data/tni-drawdowns.csv').open(encoding='utf-8') as stream:
                exported = list(csv.DictReader(stream))
            self.assertEqual(len(exported), sum(len(r['rows']) for r in records.values()))
            self.assertEqual(len(records), 10)
            for key, info in records.items():
                offer = page_offer(info['url'], records)
                self.assertEqual(offer['key'], key)
                self.assertEqual(int(offer['count']), len(exported))
                for entry in info['rows']:
                    self.assertTrue(0 < entry['ratio'] <= .8)
                    self.assertLess(entry['start'], entry['trough'])
                    if entry['end'] is not None:
                        self.assertLess(entry['trough'], entry['end'])
                        days = date.fromisoformat(entry['end']) - date.fromisoformat(entry['start'])
                        self.assertEqual(entry['days'], days.days)
                    else:
                        self.assertIsNone(entry['days'])
            cat = page_offer(records['cat']['url'], records)
            self.assertEqual((cat['amount'], cat['decline']), ('$2,549', '74.5%'))
            self.assertEqual(page_offer('/tqqq-returns/', records)['amount'], '$1,825')
            self.assertEqual(page_offer('/other/', records)['asset'], 'S&amp;P 500')


if __name__ == '__main__':
    unittest.main()
