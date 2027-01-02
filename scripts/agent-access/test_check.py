"""Minimal builds exercise the same gate used at the end of npm run build."""
import json
import unittest
from contextlib import redirect_stdout
from io import StringIO
from unittest.mock import patch
import hashlib
from publication_gate import CHECKS, PublicationGate, decision, release_id, unique
from copy import deepcopy
from research_api import check_partial, check_report
from research_mcp import Library, Server, VERSION_KEY
from tempfile import TemporaryDirectory
from pathlib import Path

from check import audit, BASE, ORIGIN, CATALOG, Page, PublisherApprovalPending, check_displayed_return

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
    def test_study_table_verifies_the_symbol_date_and_both_returns(self):
        for symbol in ("SPY", "NVDA"):
            html = f"""<body><details><table><caption>{symbol} annual returns</caption>
                <tr><th>2026 YTD</th><td>−1.25%</td><td>+0.55%</td></tr></table>
                <p>YTD price and total through Dec 29, 2026.</p></details></body>"""
            snapshot = dict(symbol=symbol, as_of="2026-12-29", price_return_pct=-1.2533, total_return_pct=.551)
            check_displayed_return(Page(html), snapshot)
            for wrong in (html.replace(symbol, "X"), html.replace("29,", "28,"),
                          html.replace("−", "+"), html.replace("0.55", "0.58")):
                with self.assertRaises(ValueError):
                    check_displayed_return(Page(wrong), snapshot)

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
        self.home = f'<head><link rel="canonical" href="{ORIGIN}/research/"></head><main><details><summary>All studies</summary><a href="/test-study/">Fees</a></details><a href="/research/etfs/">ETFs</a></main>'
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


    def test_pending_review_validates_delivery_without_writing_to_the_site(self):
        gate = PublicationGate()
        gate.support.update(("/research/", "/research/etfs/"))
        gate.reviews = {}
        def snapshot():
            return {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}
        before = snapshot()
        output = StringIO()
        with redirect_stdout(output), self.assertRaisesRegex(PublisherApprovalPending, "Publisher review missing"):
            audit(self.root, {}, publish=True, gate=gate)
        self.assertRegex(output.getvalue(), r"TNI review ready \| " + URL + r" \| [a-f0-9]{64}\n")
        self.assertEqual(before, snapshot())
        with patch("check.verify_delivery", side_effect=ValueError("invalid MCP data")):
            output = StringIO()
            with redirect_stdout(output), self.assertRaisesRegex(ValueError, "invalid MCP data"):
                audit(self.root, {}, publish=True, gate=gate)
            self.assertNotIn("TNI review ready", output.getvalue())
        self.assertEqual(before, snapshot())

    def test_pending_or_stale_review_does_not_hide_evidence_errors(self):
        gate = PublicationGate()
        gate.support.update(("/research/", "/research/etfs/"))
        self.write("/test-study/index.html", HTML.replace("data-tni-method", "class"))
        for reviews in ({}, {URL: {"release":"old", "waived":{"03":"previous decision"}}}):
            gate.reviews = reviews
            output = StringIO()
            with redirect_stdout(output), self.assertRaisesRegex(ValueError, "missing visible data-tni-method"):
                audit(self.root, {}, publish=True, gate=gate)
            self.assertNotIn("TNI review ready", output.getvalue())
            self.assertFalse((self.root / "api/v1").exists())

    @patch("sys.stdout", new=StringIO())  # Keep test release IDs out of build logs.
    def test_new_release_requires_publisher_record_and_rejects_stale_decisions(self):
        gate = PublicationGate()
        gate.support.update(("/research/", "/research/etfs/"))
        gate.reviews = {}
        # Even a fully marked, valid study must pass the human review.
        with self.assertRaisesRegex(ValueError, "Publisher review missing"):
            audit(self.root, {"/test-study/": "article"}, publish=True, gate=gate)
        def approve(markup, waived=None):
            files = {ORIGIN+"/data/fees.json": hashlib.sha256((self.root/"data/fees.json").read_bytes()).hexdigest()}
            gate.reviews[URL] = dict(publisher="Publisher", reviewer="Editor", date="2025-01-01",
                release=release_id(URL, markup, files), passed=sorted(CHECKS-set(waived or {})), waived=waived or {})
        approve(HTML)
        self.assertIn("1 under the new", audit(self.root, {}, publish=True, gate=gate))
        self.write("/test-study/index.html", HTML.replace("What did", "How much did"))
        with self.assertRaisesRegex(ValueError, "stale"):
            audit(self.root, {}, publish=True, gate=gate)
        self.write("/test-study/index.html", HTML)
        data = self.root/"data/fees.json"
        data.write_text(data.read_text()+"\n")
        with self.assertRaisesRegex(ValueError, "stale"):
            audit(self.root, {}, publish=True, gate=gate)
        missing = HTML.replace("data-tni-method", "class")
        self.write("/test-study/index.html", missing)
        approve(missing, {"07":"Independent review deferred"})
        with self.assertRaisesRegex(ValueError, "missing visible data-tni-method"):
            audit(self.root, {}, publish=True, gate=gate)
        approve(missing, {"03":"Method described in an unmarked paragraph"})
        self.assertIn("0 under the new", audit(self.root, {}, publish=True, gate=gate))
        catalog = (self.root/"data/research/index.json").read_text(encoding="utf-8")
        self.assertFalse(json.loads(catalog)["articles"][0]["evidence_checked"])
        self.assertNotIn("unmarked paragraph", catalog)
        self.assertNotIn("Publisher", catalog)
        self.write("/robots.txt", "User-agent: *\nDisallow: /\n")
        with self.assertRaisesRegex(ValueError, "robots"):
            audit(self.root, {}, publish=True, gate=gate)

    def test_unlisted_dashboard_and_html_file_fail_closed(self):
        gate = PublicationGate()
        gate.support.update(("/research/", "/research/etfs/"))
        for name in ("/stock-market-today/new/index.html", "/outside/research.html", "/standalone.HTM"):
            with self.subTest(name=name):
                self.write(name, "<html><main>Dashboard</main></html>")
                with self.assertRaisesRegex(ValueError, "Unregistered pages"):
                    gate.check_routes(self.root, {URL}, {})
                (self.root / name.lstrip("/")).unlink()
        self.write("/stock-market-today/heatmap/index.html", "<main>Updated quote</main>")
        gate.check_routes(self.root, {URL}, {})
        self.write("/stock-market-today/heatmap/index.html", '<main data-tni-revision="new-study">New study</main>')
        with self.assertRaisesRegex(ValueError, "Unregistered pages"):
            gate.check_routes(self.root, {URL}, {})

    def test_no_global_bypass_or_incomplete_waivers(self):
        good = dict(publisher="Publisher", reviewer="Editor", date="2025-01-01", release="v",
                    passed=sorted(CHECKS), waived={})
        for invalid in [dict(passed=[]), dict(publisher=" "), dict(reviewer=""), dict(date="2999-01-01"),
                        dict(passed=sorted(CHECKS)+["01"]), dict(passed=sorted(CHECKS-{"09"}), waived={"09":" "}),
                        dict(waived={"03":"override"}), dict(waived={"*":"everything"}), dict(skip=True)]:
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                decision({URL:{**good, **invalid}}, URL, "v")
        with self.assertRaisesRegex(ValueError, "missing"):
            decision({ORIGIN+"/other/":good}, URL, "v")
        with self.assertRaises(ValueError):
            json.loads('{"waived":{},"waived":{"07":"later"}}',object_pairs_hook=unique)

    def test_api_mcp_and_discovery_are_repeatable(self):
        for _ in range(2):
            audit(self.root, {}, publish=True)
        folder = self.root / "api/v1"
        article = json.loads((folder/"articles/test-study.json").read_text(encoding="utf-8"))
        self.assertEqual(article["article"]["url"], URL)
        self.assertIsNone(article["annual"])
        self.assertIsNone(article["partial_year"])
        self.assertEqual(article["tables"][0]["rows"][1], ["2025", "20"])
        self.assertIn("fee cost $20",article["evidence"]["finding"])
        self.assertEqual((self.root/"llms.txt").read_text(encoding="utf-8").count("/api/v1/openapi.json"),1)
        lib = Library(folder)
        self.assertEqual(lib.call("search_articles",{"symbol":"ex"})["count"],1)
        self.assertEqual(lib.call("get_table",{"id":URL,"table":0,"limit":1})["next_offset"],1)
        for args in ({"id":"../private"},{"id":URL,"limit":True},{"id":URL,"extra":123},{"id":URL,"limit":51}):
            with self.assertRaises(ValueError):
                lib.call("get_article",args)
        server = Server(lib)
        def rpc(method, **params):
            return server.reply(dict(jsonrpc="2.0",id=5,method=method,params=params))
        init = rpc("initialize",protocolVersion="2025-11-25")["result"]
        self.assertEqual(init["protocolVersion"],"2025-11-25")
        self.assertIsNone(server.reply(dict(jsonrpc="2.0",method="notifications/initialized")))
        self.assertEqual(rpc("resources/read",uri="file:///private")["error"]["code"],-32002)
        self.assertTrue(rpc("tools/call",name="get_article",arguments={"id":"?"})["result"]["isError"])
        self.assertEqual(rpc("tools/list",_meta={VERSION_KEY:"2099-01-01"})["error"]["code"],-32022)
        (folder/"articles/stale.json").write_text("{}")
        with self.assertRaisesRegex(ValueError,"stale API"):
            audit(self.root, {}, publish=True)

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



class ApiTests(unittest.TestCase):
    def test_accessible_article_text(self):
        page = Page("""<main><nav><p>Menu</p></nav><h1>Example</h1>
            <script>private()</script><span hidden><p>Hidden</p></span>
            <details><summary>Prices</summary><p>One <b>public</b> observation.</p>
            <table><caption>Market</caption><tr><th>Fund</th><th>Return</th></tr>
            <tr><td>SPY<small>USD</small></td><td>0%</td></tr></table></details></main>""")
        blocks = ["".join(parts) for _,parts in page.blocks]
        self.assertEqual(blocks, ["Example", "Prices", "One public observation."])
        self.assertEqual(page.reading_tables, [{"caption":"Market","rows":[["Fund","Return"],["SPY USD","0%"]]}])

    def test_ytd_checks_identity_price_and_dates(self):
        guide = dict(article=URL, symbol="SPY", last_year=2025)
        snapshot = dict(article=URL, symbol="SPY", period="YTD", as_of="2026-06-30",
                        start_close_date="2025-12-31", start_close=50, end_close=50, price_return_pct=0)
        check_partial(snapshot, guide)
        for field, value in [("symbol","XLC"), ("start_close",0), ("end_close",None), ("price_return_pct",False),
                             ("price_return_pct","0"), ("as_of","2025-12-31"), ("start_close_date","2025-06-30"),
                             ("real_total",dict(as_of="2026-07-01",return_pct=0)), ("start_adjusted",1)]:
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                check_partial({**snapshot, field:value}, guide)

    def fixture(self, symbol):
        guide = dict(symbol=symbol, article=URL, last_year=2025, rows=[dict(year=2025,price=1,total=2,real=-2)])
        full = dict(year=2025, period="full year", start_close="2024-12-31", price_through="2025-12-31",
                    total_through="2025-12-31", real_through="2025-12-31", price_return_pct=1,
                    total_return_pct=2, real_total_return_pct=-2)
        pending = dict(full, year=2026, period="full year (CPI pending)", start_close="2025-12-31",
                       price_through="2026-12-31",total_through="2026-12-31",real_through="2026-11-30")
        january = dict(full, year=2027, period="YTD", start_close="2026-12-31",price_through="2027-01-04",
                       total_through="2027-01-04", real_through=None,real_total_return_pct=None)
        report = dict(schema_version=1, url=URL, symbol=symbol, annual=[full,pending,january],
                      as_of=dict(daily_end="2027-01-04",holdings="2026-12-30",real_returns="2026-11-30"),
                      holdings=[dict(ticker="AAA",weight_pct=3.25),dict(ticker="AAA.B",weight_pct=1.25)],
                      companies=[dict(tickers=["AAA","AAA.B"],weight_pct=4.5)],
                      example=dict(start_year=2025,end_year=2025,initial_usd=10000,with_distributions_usd=10200))
        return report, guide

    def test_january_does_not_invent_cpi_or_compound_a_pending_year(self):
        report, guide = self.fixture("SPY")
        check_report(report,guide,None)
        for i, field, value in [(2,"real_total_return_pct",0),(2,"total_through","2027-01-03"),
                                (1,"period","full year"), (1,"real_through","2026-12-31"),
                                (0,"price_return_pct",True),(0,"total_return_pct",2.00006),(0,"year",2024)]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                invalid = deepcopy(report)
                invalid["annual"][i][field] = value
                check_report(invalid,guide,None)
        report["example"]["with_distributions_usd"] += .01
        with self.assertRaisesRegex(ValueError,"reinvestment"):
            check_report(report,guide,None)

    def test_share_classes_keep_their_unscaled_weights(self):
        report, guide = self.fixture("XLC")
        check_report(report,guide,None)
        for tickers, weight in [(["AAA"],3.25),(["AAA","AAA.B"],100),(["AAA","AAA"],6.5)]:
            with self.subTest(tickers=tickers), self.assertRaises(ValueError):
                report["companies"] = [dict(tickers=tickers,weight_pct=weight)]
                check_report(report,guide,None)


if __name__ == "__main__":
    unittest.main()
