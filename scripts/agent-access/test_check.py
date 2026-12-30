"""Minimal builds exercise the same gate used at the end of npm run build."""
import json
import unittest
from tempfile import TemporaryDirectory
from pathlib import Path

from check import audit, BASE, ORIGIN, CATALOG, Page, check_displayed_return

URL = ORIGIN + "/test-study/"
HTML = """<!doctype html><html><head><title>Investment costs</title>
<meta content="One year of fee drag" name="description">
<link href="%s" rel="canonical">
<script type="application/ld+json">{"@graph":[{"@type":"Article","datePublished":"2025-10-01","dateModified":"2026-01-05","author":{"@type":"Person","name":"Test Author","url":"https://tradingninvestment.com/about/#test"}}]}</script></head>
<body><article data-tni-research="data" data-tni-calculators="fees">
<a href="/about/#test" rel="author">Test Author</a>
<h1>What did the fee cost?</h1>
<p data-tni-finding>For an unchanged $10,000 balance the fee cost $20 in one year.</p>
<time data-tni-cutoff datetime="2025-12-31">December 31, 2025</time>
<a href="https://example.org/prospectus" data-tni-source>Fund prospectus</a>
<p data-tni-method>Multiply the unchanged balance by the annual fee rate of 0.2 percent.</p>
<p data-tni-limitations>This example excludes price moves and trading fees.</p>
<table id="cost"><caption>Annual fee in USD</caption>
<tr><th>Year</th><th>Fee</th></tr><tr><td>2025</td><td>20</td></tr></table>
<a data-tni-example="fees" href="?amount=10000&amp;rate=0.002#cost">Try this amount</a>
<output data-tni-result="fees">$20.00</output>
<a href="/data/fees.json">Data and example</a>
</article></body></html>""" % URL


class CutoffTests(unittest.TestCase):
    def test_displayed_ytd_must_match_the_data_link(self):
        html = """<body><section class="ap" data-symbol="X"><time datetime="2026-12-29">Dec 29</time>
            <button><b>YTD</b><span>−1.25%</span></button></section><nav>2026-12-29</nav></body>"""
        snapshot = dict(symbol="X", as_of="2026-12-29", price_return_pct=-1.2533)
        check_displayed_return(Page(html), snapshot)
        for wrong in (html.replace("-29", "-28", 1), html.replace("−", "+"), html.replace("YTD", "1Y")):
            with self.assertRaises(ValueError):
                check_displayed_return(Page(wrong), snapshot)


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.write("/test-study/index.html", HTML)
        self.home = f'<link rel="canonical" href="{ORIGIN}/research/"><main><details><summary>All studies</summary><a href="/test-study/">Fees</a></details><a href="/research/etfs/">ETFs</a></main>'
        self.hub = f'<link rel="canonical" href="{ORIGIN}/research/etfs/"><main><a href="/test-study/">Fees</a></main>'
        self.home = '<link rel="alternate" type="application/json" href="/data/research/index.json">' + self.home
        self.write("/research/index.html", self.home)
        self.entry = dict(url=URL, symbol="EX", kind="article", categories=["etf"], topics=["cost"], related=[])
        self.write("/data/research/topics.json", [self.entry])
        self.write("/research/etfs/index.html", self.hub)
        self.write("/robots.txt", "User-agent: *\nAllow: /\n")
        self.write("/sitemap.xml", "<urlset><url><loc>" + URL + "</loc></url></urlset>")
        for name in ("llms.txt", "llms-full.txt"):
            self.write("/" + name, "[Example](" + URL + ")\n" + CATALOG)
        self.write(BASE + "articles.json", [{"url": URL, "annual_growth": None}])
        self.write(BASE + "index.json", {"annual_returns_csv": ORIGIN + BASE + "annual.csv", "series": []})
        self.write(BASE + "annual.csv", "series_id,calendar_year\n")
        self.write("/data/fees.json", {"as_of": "2025-12-31", "rows": [{"year": 2025, "fee": 20}],
                                       "examples": {"fees": {"inputs": {"amount": "10000", "rate": "0.002"},
                                                              "result": "$20.00"}}})

    def write(self, path, value):
        file = self.root / path.lstrip("/")
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(value if isinstance(value, str) else json.dumps(value), encoding="utf-8")

    def test_new_research(self):
        self.assertIn("1 under the new release rules", audit(self.root, {}, publish=True))
        catalog = json.loads((self.root / "data/research/index.json").read_text(encoding="utf-8"))
        self.assertEqual(catalog["schema_version"], 1)
        article, = catalog["articles"]
        self.assertEqual(article["author"]["name"], "Test Author")
        self.assertEqual(article["observation_dates"], ["2025-12-31"])
        self.assertEqual(article["topics"], ["cost"])
        self.assertIn("amount=10000", article["examples"]["fees"])

    def test_recommendation_and_short_discovery_inputs(self):
        for change in (dict(topics=[]), dict(related=[URL]), dict(related=[ORIGIN+"/missing/"])):
            self.write("/data/research/topics.json", [{**self.entry, **change}])
            with self.assertRaisesRegex(ValueError, "topics|related"):
                audit(self.root, {})
        self.write("/data/research/topics.json", [self.entry])
        self.write("/llms.txt", CATALOG)
        with self.assertRaisesRegex(ValueError, "missing from llms.txt"):
            audit(self.root, {})

    def test_research_requires_a_visible_link_and_a_separate_category_path(self):
        for replacement in ['<a hidden href', '<a aria-hidden="true" href', '<span data-href']:
            self.write("/research/index.html", self.home.replace("<a href", replacement, 1))
            with self.assertRaisesRegex(ValueError, "missing direct Research links"):
                audit(self.root, {})
        self.write("/research/index.html", self.home)
        self.write("/research/etfs/index.html", self.hub.replace("main", "footer"))
        with self.assertRaisesRegex(ValueError, "unreachable through Research categories"):
            audit(self.root, {})
        self.write("/research/etfs/index.html", '<meta name="robots" content="noindex">' + self.hub)
        with self.assertRaisesRegex(ValueError, "invalid Research hub"):
            audit(self.root, {})

    def test_commentary_without_calculator(self):
        page = HTML.split("<table")[0].replace('"data"', '"commentary"').replace('"fees"', '"none"')
        self.write("/test-study/index.html", page + "</article></body></html>")
        self.assertIn("1 under the new release rules", audit(self.root, {}))

    def test_broken_publications(self):
        for old, new, reason in [
            ('rel="author"', 'hidden rel="author"', 'byline'),
            ('>Test Author</a>', '>Someone Else</a>', 'byline'),
            ('href="/about/#test"', 'href="/about/#other"', 'byline'),
            ('datePublished', 'missingDate', 'datePublished'),
            ('2026-01-05', '2025-01-01', 'precedes publication'),
            ('data-tni-research="data"', "", "declare data-tni-research"),
            ("data-tni-calculators", "old", "list calculators"),
            ('<h1>', '<h1 hidden>', "H1"),
            ('<h1>', '<h1>Duplicate heading</h1><h1>', "H1"),
            ('<h1>', '<h1 style="display:none">', "H1"),
            ('rel="canonical"', 'rel="other"', "canonical"),
            ('<head>', '<head><meta name="robots" content="noindex">', "indexing"),
            ('<p data-tni-method>', '<p hidden data-tni-method>', "method"),
            ('data-tni-limitations', 'style="display:none" data-tni-limitations', "limitations"),
            ('data-tni-finding', 'old', "finding"),
            ('data-tni-source', 'old', "source"),
            ('data-tni-cutoff', 'old', "cutoff"),
            ('December 31, 2025', 'December 30, 2025', "cutoff dates"),
            ('2025-12-31">December 31', '2025-12-30">December 30', "unmatched data cutoff"),
            ('<table ', '<table hidden ', "table"),
            ('<table ', '<template><table ', "table"),
            ('<caption>', '<span>', "table"),
            ('href="/data/fees.json"', 'href="/data/gone.csv"', "missing download"),
            ('href="/data/fees.json"', 'href="https://example.org/data.json"', "CSV or JSON"),
            ('#cost', '#lost', "deep link"),
            ('amount=10000', 'amount=25000', "matching"),
            ('rate=0.002', 'amount=5', "unique named inputs"),
            ('data-tni-example', 'old', "linked scenario"),
            ('$20.00', '$999', "matching"),
            ('datetime="2025-12-31"', 'datetime="2025-12-30"', "cutoff dates"),
            ('data-tni-calculators="fees"', 'data-tni-calculators="none"><input type="number"', "numeric controls"),
        ]:
            with self.subTest(old=old, new=new):
                self.write("/test-study/index.html", HTML.replace(old, new))
                with self.assertRaisesRegex(ValueError, reason):
                    audit(self.root, {})

    def test_wrong_annual_results_block_publication(self):
        guide = ORIGIN + BASE + "example/"
        record = {"guide": guide, "article": URL, "id": "example", "symbol": "EX",
                  "observations": guide+"annual.json", "periods": guide+"periods.csv",
                  "measures": ["price"], "first_year": 2025, "last_year": 2025}
        self.write(BASE + "articles.json", [{"url": URL, "annual_growth": guide}])
        self.write(BASE + "index.json", {"annual_returns_csv": ORIGIN + BASE + "annual.csv", "series": [record]})
        self.write(BASE + "annual.csv",
                   "series_id,symbol,calendar_year,price_return_pct,total_return_pct,real_total_return_pct,article_url\n"
                   "example,EX,2025,10,,," + URL + "\n")
        self.write("/llms-full.txt", URL + "\n" + guide + "\n" + CATALOG)
        self.write(BASE + "example/annual.json", {**record, "rows": [{"year": 2025, "price": 10}]})
        periods = "first_year,last_year,price_factor,total_factor,real_total_factor\n2025,2025,1.1,,\n"
        self.write(BASE + "example/periods.csv", periods)
        article = HTML.replace('calculators="fees"', 'calculators="growth fees"')
        links = "".join(f'<a href="{guide}{s}">Download</a>' for s in ("", "annual.json", "periods.csv"))
        self.write("/test-study/index.html", article.replace("</article>", links + "</article>"))
        example = (f'<link rel="canonical" href="{guide}"><body><a href="{URL}">Article</a>'
                   '<a href="annual.json">JSON</a><a href="periods.csv">CSV</a>'
                   '$10,000 invested for 2025–2025 <strong>$11,000.00</strong>'
                   '<table><tr><td>100</td></tr><tr><td>110</td></tr></table></body>')
        self.write(BASE + "example/index.html", example)
        self.assertIn("1 annual guides", audit(self.root, {}))
        for original, replacement, message in [("11,000", "11,500", "guide balance"), ("110", "115", "HTML growth index")]:
            with self.subTest(message=message):
                self.write(BASE + "example/index.html", example.replace(original, replacement))
                with self.assertRaisesRegex(ValueError, message):
                    audit(self.root, {})
        self.write(BASE + "example/index.html", example)
        self.write(BASE + "example/periods.csv", periods.replace("1.1", "1.15"))
        with self.assertRaisesRegex(ValueError, "incorrect price factor"):
            audit(self.root, {})

    def test_discovery_and_crawling(self):
        self.write("/robots.txt", "User-agent: OAI-SearchBot\nDisallow: /data/\n")
        with self.assertRaisesRegex(ValueError, "robots.txt blocks"):
            audit(self.root, {})
        self.write("/robots.txt", "User-agent: *\nAllow: /\n")
        self.write("/llms-full.txt", URL + "nested/\n" + CATALOG)
        with self.assertRaisesRegex(ValueError, "llms-full"):
            audit(self.root, {})
        self.write("/llms-full.txt", URL + "\n" + CATALOG)
        self.write("/another/index.html", HTML)
        with self.assertRaisesRegex(ValueError, "absent from research registry"):
            audit(self.root, {})

    def test_existing_pages_cannot_lose_coverage_or_publish_invalid_data(self):
        with self.assertRaisesRegex(ValueError, "lost existing annual"):
            audit(self.root, {"/test-study/": "growth"})
        self.write("/data/fees.json", "<html>Missing</html>")
        with self.assertRaisesRegex(ValueError, "Expecting value"):
            audit(self.root, {"/test-study/": "article"})
        self.write("/test-study/index.html", HTML.replace("fees.json", "fees.csv"))
        for value in ("year,fees\n", "year,fees\n2024,10,broken\n", "<!doctype html>"):
            self.write("/data/fees.csv", value)
            with self.assertRaisesRegex(ValueError, "CSV"):
                audit(self.root, {})


if __name__ == "__main__":
    unittest.main()
