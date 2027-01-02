"""Validate the files a reader can actually fetch after the final HTML transforms."""
from collections import defaultdict
from datetime import date, datetime
from html.parser import HTMLParser
from pathlib import Path
from shutil import copyfile
from tempfile import TemporaryDirectory
from urllib.robotparser import RobotFileParser
from urllib.parse import parse_qsl, unquote, urljoin, urlsplit
from xml.etree import ElementTree
import csv
import json
import math
import re
import sys

from publication_gate import PublicationGate, ReviewRequired
from research_mcp import verify_delivery
from research_api import check_partial, finite, make_document, publish_api

ROOT = Path(__file__).resolve().parents[2]
ORIGIN = "https://tradingninvestment.com"
BASE = "/data/calculators/"
CATALOG = ORIGIN + "/data/research/index.json"
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
ARTICLE = re.compile(r'"@type"\s*:\s*(?:\[\s*)?"(?:Article|BlogPosting|NewsArticle|ScholarlyArticle|TechArticle)"')
SKIP = {"style", "template", "script", "svg"}
HIDDEN = re.compile(r"(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\b", re.I)


def require(value, message):
    if not value:
        raise ValueError(message)


def invalid_number(value):
    raise ValueError("non-finite JSON value " + value)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"), parse_constant=invalid_number)


def compact(parts):
    return " ".join("".join(parts).split())


class Page(HTMLParser):
    """Read initial markup only. Native disclosures and noscript text are accessible."""
    def __init__(self, html, *, guide=False):
        super().__init__()
        self.stack = []
        self.fields = defaultdict(list)
        self.links, self.ids, self.sources, self.cutoffs = set(), set(), set(), set()
        self.main_links = []
        self.bylines = []
        self.alternates = set()
        self.canonicals, self.examples, self.headings = [], {}, []
        self.results = {}
        self.kind = self.tools = self.description = ""
        self.noindex = self.controls = False
        self.price_panel = None
        self.quote_dates = []
        self.guide_cells = [] if guide else None
        self.tables = []
        self.blocks, self.reading_tables = [], []
        self._display_tables = []
        self.feed(html)
        self.close()
        for caption, rows in self._display_tables:
            if rows:
                self.reading_tables.append({"caption": compact(caption), "rows": [[compact(cell) for cell in row] for row in rows if row]})

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if ((self.stack and self.stack[-1][1]) or tag in SKIP or "hidden" in a
                or a.get("aria-hidden") == "true" or HIDDEN.search(a.get("style") or "")):
            if tag not in VOID:
                self.stack.append((tag, True, ()))
            return
        captures = []
        if tag in {"br", "small", "div", "span"} and self.stack:
            # Adjacent display labels need a separator in the plain-text response.
            for parent, _, fields in reversed(self.stack):
                if parent in {"th", "td", "summary"} and fields:
                    if fields[0]:
                        fields[0].append(" ")
                    break
        if tag in {"h1","h2","h3","h4","p","blockquote","summary","li","dt","dd","table","caption","tr","td","th","figcaption","output"}:
            ancestors = {entry[0] for entry in self.stack}
            if ancestors & {"main", "article"} and not ancestors & {"nav", "form", "dialog", "footer", "button", "select"}:
                if tag == "table":
                    self._display_tables.append(([], []))
                elif "table" in ancestors and self._display_tables:
                    caption, rows = self._display_tables[-1]
                    if tag == "caption":
                        captures.append(caption)
                    elif tag == "tr":
                        rows.append([])
                    elif tag in {"td", "th"} and rows:
                        rows[-1].append([])
                        captures.append(rows[-1][-1])
                elif not ancestors & {"blockquote","li","p","summary","figcaption","dd","dt"}:
                    self.blocks.append((tag, []))
                    captures.append(self.blocks[-1][1])
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canonicals.append(a.get("href"))
        if tag == "link" and a.get("rel") == "alternate" and a.get("type") == "application/json":
            self.alternates.add(a.get("href"))
        if tag == "meta":
            name = (a.get("name") or "").lower()
            content = (a.get("content") or "").strip()
            if name == "description":
                self.description = content
            if name in {"robots", "googlebot", "oai-searchbot", "chatgpt-user"}:
                self.noindex |= bool(re.search(r"\b(noindex|none)\b", content, re.I))
        if tag == "section" and "ap" in (a.get("class") or "").split() and a.get("data-symbol"):
            self.price_panel = (a["data-symbol"], len(self.stack))
            captures.append(self.fields["quote"])
        if tag == "time" and self.price_panel:
            self.quote_dates.append((self.price_panel[0], a.get("datetime")))
        if tag == "h1":
            self.headings.append([])
            captures.append(self.headings[-1])
        if tag in {"title", "body", "caption", "th", "td"}:
            captures.append(self.fields[tag])
        if tag == "td" and self.guide_cells is not None:
            self.guide_cells.append([])
            captures.append(self.guide_cells[-1])
        if tag == "table":
            self.tables.append(set())
        if self.tables and tag in {"caption", "th", "td"} and any(t[0] == "table" for t in self.stack):
            self.tables[-1].add(tag)
        if "data-tni-research" in a:
            require(not self.kind, "duplicate research declaration")
            self.kind = a["data-tni-research"] or ""
            self.tools = a.get("data-tni-calculators") or ""
        for field in ("finding", "method", "limitations"):
            if "data-tni-" + field in a:
                captures.append(self.fields[field])
        if tag == "time" and "data-tni-cutoff" in a:
            stamp = a.get("datetime") or ""
            require(date.fromisoformat(stamp).isoformat() == stamp, "use YYYY-MM-DD for each observation cutoff")
            self.cutoffs.add(stamp)
            captures.append(self.fields["date:" + stamp])
        if tag == "a" and a.get("href"):
            href = a["href"]
            self.links.add(href)
            if "author" in (a.get("rel") or "").lower().split():
                name = []
                self.bylines.append((href, name))
                captures.append(name)
            if any(parent[0] == "main" for parent in self.stack):
                label = [a.get("aria-label") or ""]
                self.main_links.append((href, label))
                captures.append(label)
            if "data-tni-source" in a:
                self.sources.add(href)
            if a.get("data-tni-example"):
                key = a["data-tni-example"]
                require(key not in self.examples, "duplicate calculator example " + key)
                self.examples[key] = href
        if a.get("data-tni-result"):
            key = a["data-tni-result"]
            require(key not in self.results, "duplicate calculator result " + key)
            self.results[key] = []
            captures.append(self.results[key])
        if tag == "input" and (a.get("type") in {"number", "range"} or a.get("inputmode") in {"decimal", "numeric"}):
            self.controls = True
        if tag not in VOID:
            self.stack.append((tag, False, captures))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                if self.price_panel and i <= self.price_panel[1]:
                    self.price_panel = None
                del self.stack[i:]
                return

    def handle_data(self, text):
        if not self.stack or self.stack[-1][1]:
            return
        for _, _, fields in self.stack:
            for field in fields:
                field.append(text)

    def text(self, name):
        return compact(self.fields[name])

    def basic(self, url):
        require(self.canonicals == [url], f"expected one canonical at {url}")
        require(not self.noindex, "robots metadata prevents indexing")
        require(self.text("title") and self.description, "missing title or search description")
        require(len(self.headings) == 1 and compact(self.headings[0]), "expected one visible H1")
        require(len(self.text("body")) > 200, "initial HTML has too little readable content")


def local_path(dist, url):
    path = (dist / unquote(urlsplit(url).path).lstrip("/")).resolve()
    require(path.is_relative_to(dist.resolve()), "download outside build directory")
    return path


def download(dist, url):
    path = local_path(dist, url)
    require(path.is_file(), "missing download " + url)
    if path.suffix.lower() == ".json":
        data = read_json(path)
        require(isinstance(data, (list, dict)) and data, "empty or invalid JSON " + url)
        return data
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f, strict=True)
        header = next(reader, [])
        require(len(header) >= 2 and all(h.strip() for h in header) and len(set(header)) == len(header)
                and not header[0].lstrip().startswith("<"), "invalid CSV header " + url)
        count = 0
        for row in reader:
            if not row:
                continue
            require(len(row) == len(header), f"malformed CSV {url} line {reader.line_num}")
            count += 1
        require(count, "CSV has no observations " + url)


def check_evidence(page, url, growth, files, waived=frozenset()):
    require(page.kind in {"data", "commentary"}, "declare data-tni-research and data-tni-calculators (see scripts/agent-access/README.md)")
    if "03" not in waived:
        for field in ("finding", "method", "limitations"):
            require(page.text(field), "missing visible data-tni-" + field)
        require(any(urlsplit(s).scheme in {"http", "https"} and urlsplit(s).netloc for s in page.sources),
                "link the source with data-tni-source")
        require(page.cutoffs and all(page.text("date:" + d) for d in page.cutoffs), "missing visible time with data-tni-cutoff")
    for stamp in page.cutoffs:
        label = page.text("date:" + stamp)
        # Accept English publication dates as well as ISO text, but compare the
        # visible day with the machine date rather than trusting either alone.
        for pattern in ("%Y-%m-%d", "%B %d, %Y", "%b %d, %Y"):
            try:
                visible = datetime.strptime(label, pattern).date()
                break
            except ValueError:
                continue
        else:
            raise ValueError("show the cutoff as YYYY-MM-DD or an English calendar date")
        require(visible.isoformat() == stamp, "visible and machine cutoff dates disagree")
    names = page.tools.split()
    require(names and len(names) == len(set(names)) and all(re.fullmatch(r"[a-z][a-z0-9-]*", n) for n in names),
            "list calculators in data-tni-calculators or explicitly declare none")
    if "none" in names:
        require(names == ["none"] and not page.controls, "numeric controls need a calculator declaration")
    require(("growth" in names) == bool(growth), "growth declaration and generated annual guide disagree")
    if "03" not in waived:
        if page.kind == "commentary":
            require(names == ["none"] and not page.tables, "use data for tables or calculators")
        else:
            require(any(t == {"caption", "th", "td"} for t in page.tables) and
                    all(page.text(tag) for tag in ("caption", "th", "td")), "include a captioned HTML data table with headers and values")
            require(files, "link a local CSV or JSON download")
            for href, data in files.items():
                if isinstance(data, dict) and isinstance(data.get("as_of"), str):
                    require(data["as_of"][:10] in page.cutoffs, "unmatched data cutoff in " + href)
    if "08" in waived and not page.examples and not page.results:
        return  # A specific waiver may omit examples. Published examples must still match.
    custom = set(names) - {"none", "growth"}
    require(custom == set(page.examples) == set(page.results), "every custom calculator needs a linked scenario and visible result")
    for key in custom:
        link = urlsplit(urljoin(url, page.examples[key]))
        require(link._replace(query="", fragment="").geturl() == url and unquote(link.fragment) in page.ids,
                key + " needs a same-article deep link to a real section")
        pairs = parse_qsl(link.query, keep_blank_values=True, strict_parsing=True)
        require(pairs and all(k and v for k, v in pairs) and len(dict(pairs)) == len(pairs), key + " needs unique named inputs")
        result = compact(page.results[key])
        require(result and any(isinstance(data, dict) and isinstance(data.get("examples"), dict)
                               and data["examples"].get(key) == {"inputs": dict(pairs), "result": result}
                               and data.get("as_of") in page.cutoffs for data in files.values()),
                key + " needs linked JSON matching the dated example, query inputs and visible result")


def check_displayed_return(page, snapshot):
    """Verify the visible quote independently of the calculator navigation."""
    stamp, symbol = snapshot["as_of"], snapshot["symbol"]
    if symbol in ("SPY", "NVDA"):
        # Study pages expose both returns in the server-rendered yearly table.
        value = date.fromisoformat(stamp)
        display = f"{value:%b} {value.day}, {value.year}"
        body = page.text("body")
        require(symbol + " annual returns" in body, "annual table symbol mismatch for " + symbol)
        require("YTD price and total through " + display in body, symbol + " cutoff mismatch")
        text = body.partition(str(value.year) + " YTD")[2]
        measures = ("price_return_pct", "total_return_pct")
    else:
        require(page.quote_dates == [(symbol, stamp)], "quote symbol or cutoff mismatch")
        panel = page.text("quote")
        text = panel.rpartition("YTD")[2]
        measures = ("price_return_pct",)
        if "YTD total return" in panel:
            text = panel.partition("YTD total return")[2].partition("%")[0] + "%" + text
            measures = ("total_return_pct", "price_return_pct")
    for metric in measures:
        found = re.match(r"\s*([+−-]?[\d,.]+)%", text)
        require(found, "missing displayed YTD " + metric)
        shown = float(found[1].replace("−", "-").replace(",", ""))
        require(abs(shown - snapshot[metric]) <= .00501, "displayed YTD mismatch for " + symbol)
        text = text[found.end():]


def check_growth(dist, article, row, links, listing, all_rows, article_page):
    """Use independent year-end index ratios to check the published factors."""
    guide = row["guide"]
    require(guide == ORIGIN + BASE + row["id"] + "/" and guide in links and guide in listing,
            "annual guide is missing from article or discovery")
    require(row["observations"] in links and row["periods"] in links, "annual files missing from article")
    page = Page((local_path(dist, guide) / "index.html").read_text(encoding="utf-8"), guide=True)
    require(page.canonicals == [guide] and not page.noindex and page.tables and
            {"annual.json", "periods.csv", article} <= page.links, "broken annual guide or downloads")
    source = read_json(local_path(dist, row["observations"]))
    require(all(source.get(k) == v for k, v in row.items() if k != 'ytd'), "annual metadata mismatch")
    if row.get("ytd"):
        ytd = row["ytd"]
        require(ytd["url"] in links and "ytd.json" in page.links, "missing partial-year inputs")
        snapshot = read_json(local_path(dist, ytd["url"]))
        require(snapshot["as_of"] == ytd["as_of"] and snapshot["article"] == article and
                snapshot["as_of"] in page.text("body"), "incorrect YTD date")
        check_partial(snapshot, row)
        check_displayed_return(article_page, snapshot)
    rows = source["rows"]
    require([r["year"] for r in rows] == list(range(row["first_year"], row["last_year"] + 1)) and rows,
            "missing or duplicate annual observation")
    measures = ("price", "total", "real")
    index = {key: [1.0] for key in measures}
    require(row["measures"] == [m for m in measures if all(r.get(m) is not None for r in rows)]
            and "price" in row["measures"], "annual measure catalog mismatch")
    for r in rows:
        for m in measures:
            value = r.get(m)
            require(value is None or finite(value) and value > -100,
                    "invalid annual return")
            if m in row["measures"]:
                require(value is not None, "missing " + m + " return")
                index[m].append(index[m][-1] * (1 + value/100))
        merged = all_rows.pop((row["id"], r["year"]), None)
        require(merged and merged["article_url"] == article and merged["symbol"] == row["symbol"],
                "missing observation in combined CSV")
        for key, col in zip(measures, ("price_return_pct", "total_return_pct", "real_total_return_pct")):
            require((float(merged[col]) if merged[col] else None) == r.get(key), "combined CSV return mismatch")
    cells = [float(compact(cell)) for cell in page.guide_cells]
    levels = [100 * index[m][i] for i in range(len(rows) + 1) for m in row["measures"]]
    require(len(cells) == len(levels) and all(math.isclose(x, y, rel_tol=1e-10) for x, y in zip(cells, levels)),
            "HTML growth index differs from the data download")
    body = page.text("body")
    key = "total" if "total" in row["measures"] else "price"
    expected = 10000 * index[key][-1] / index[key][-1-min(10, len(rows))]
    displayed = re.search(r"\$10,000 invested for \d{4}–\d{4}\s*\$([\d,]+\.\d{2})", body)
    require(displayed and abs(float(displayed[1].replace(",", "")) - expected) <= .005001,
            "guide balance does not match annual returns")
    with local_path(dist, row["periods"]).open(encoding="utf-8", newline="") as f:
        records = csv.reader(f)
        require(next(records, []) == ["first_year", "last_year", "price_factor", "total_factor", "real_total_factor"],
                "bad factor header")
        for i, start in enumerate(rows):
            for j in range(i, len(rows)):
                record = next(records, [])
                require(len(record) == 5 and record[:2] == [str(start["year"]), str(rows[j]["year"])],
                        "missing or incorrect period")
                for m, field in zip(measures, record[2:]):
                    if m in row["measures"]:
                        require(math.isclose(float(field), index[m][j+1] / index[m][i], rel_tol=1e-10),
                                "incorrect " + m + " factor for " + "–".join(record[:2]))
                    elif field:
                        require(all(r.get(m) is not None for r in rows[i:j+1]) and
                                math.isclose(float(field), math.prod(1+r[m]/100 for r in rows[i:j+1]), rel_tol=1e-10),
                                "unsupported partial factor")
        require(next(records, None) is None, "extra factor row")


def research_links(page, url):
    """Only follow labelled HTML links in the library, never the global footer or JS."""
    return {urljoin(url, href) for href, label in page.main_links if compact(label)}


def check_library(dist, registry, readable):
    home = ORIGIN + "/research/"
    archive = home + "archive/"

    def links(url):
        readable(url)
        page = Page((local_path(dist, url) / "index.html").read_text(encoding="utf-8"))
        require(page.canonicals == [url] and not page.noindex, "invalid Research hub " + url)
        if url == home:
            require(CATALOG in {urljoin(home, href) for href in page.alternates}, "missing Research catalog link")
        return research_links(page, url)

    # A complete HTML index survives pagination and the rotating Latest list.
    direct = links(home)
    missing = sorted(set(registry) - direct)
    require(not missing, "missing direct Research links: " + ", ".join(missing))
    # Also prove readers can reach the articles through real collections.
    # Avoid counting the all-articles archive, footers and cross-links between articles.
    seen = {home, archive}
    pending = list(direct)
    found = set()
    while pending:
        url = pending.pop().split("#", 1)[0].split("?", 1)[0]
        if not url.startswith(home) or url in seen or url in registry or not url.endswith("/"):
            continue
        seen.add(url)
        targets = links(url)
        found.update(targets.intersection(registry))
        pending.extend(targets)
    missing = sorted(set(registry) - found)
    require(not missing, "unreachable through Research categories: " + ", ".join(missing))


def article_metadata(html, page, url):
    """Find the Article in standalone or @graph JSON-LD and check the reader's byline."""
    def articles(obj):
        if isinstance(obj, list):
            for item in obj:
                yield from articles(item)
        elif isinstance(obj, dict):
            types = obj.get("@type", [])
            if isinstance(types, str):
                types = [types]
            if set(types).intersection({"Article", "NewsArticle", "BlogPosting", "ScholarlyArticle", "TechArticle"}):
                yield obj
            yield from articles(obj.get("@graph"))

    scripts = re.findall(r'<script\b[^>]*\btype=["\']application/ld\+json["\'][^>]*>(.*?)</script>', html, re.S | re.I)
    items = list(articles([json.loads(text) for text in scripts]))
    require(len(items) == 1, "expected one Article in JSON-LD")
    article = items[0]
    author = article.get("author")
    require(isinstance(author, dict) and author.get("@type") == "Person" and
            isinstance(author.get("name"), str) and author["name"].strip() and
            isinstance(author.get("url"), str) and author["url"].startswith("https://"),
            "missing Article author name or profile URL")
    require(any(compact(name) == author["name"] and urljoin(url, href) == author["url"]
                for href, name in page.bylines), "byline must match the Article author and profile")
    return article


def catalog_topics(dist, registry):
    entries = read_json(dist / "data/research/topics.json")
    topics = {entry["url"]: entry for entry in entries}
    require(len(entries) == len(topics) and topics.keys() == registry.keys(), "research topic coverage mismatch")
    for url, entry in topics.items():
        for field in ("categories", "topics", "related"):
            values = entry[field]
            require(isinstance(values, list) and (values or (field == "related" and len(registry) == 1))
                    and all(isinstance(v, str) and v.strip() for v in values),
                    f"{url}: missing {field}")
        require(entry["kind"] and (entry["symbol"] is None or isinstance(entry["symbol"], str)),
                f"{url}: invalid article type or symbol")
        related = set(entry["related"])
        require(url not in related and related <= registry.keys() and len(related) == len(entry["related"]),
                f"{url}: invalid related article")
    return topics


class PublisherApprovalPending(ValueError):
    """Validated preview, still blocked until every publisher decision matches."""


def verify_catalog(target_root, records, documents, readable):
    target = local_path(target_root, CATALOG)
    target.parent.mkdir(parents=True, exist_ok=True)
    data = {"schema_version": 1, "articles": records}
    target.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2) + "\n", encoding="utf-8")
    require(read_json(target) == data, "published research catalog does not match the release")
    publish_api(target_root, data, documents, ORIGIN, readable)
    verify_delivery(target_root / "api/v1", data)


def preview_catalog(dist, records, documents, readable):
    # API generation writes discovery links into HTML. Keep every draft write
    # outside dist. Only copy the documents touched by the API generator.
    with TemporaryDirectory(prefix="tni-review-") as tmp:
        preview = Path(tmp)
        pages = [local_path(dist, r["url"]) / "index.html" for r in records]
        for source in pages + [dist / "research/index.html", dist / "llms.txt", dist / "llms-full.txt"]:
            target = preview / source.relative_to(dist.resolve())
            target.parent.mkdir(parents=True, exist_ok=True)
            copyfile(source, target)
        verify_catalog(preview, records, documents, readable)


def audit(dist, existing, *, publish=False, gate=None):
    folder = dist / "data/calculators"
    coverage = read_json(folder / "articles.json")
    registry = {item["url"]: item["annual_growth"] for item in coverage}
    require(len(coverage) == len(registry) > 0, "empty or duplicate research registry")
    directory = read_json(folder / "index.json")
    growth = {item["article"]: item for item in directory["series"]}
    require(len(growth) == len(directory["series"]) and
            {url: g["guide"] for url, g in growth.items()} == {k: v for k, v in registry.items() if v},
            "annual catalog and article coverage disagree")
    require(directory["annual_returns_csv"] == ORIGIN + BASE + "annual.csv", "missing annual CSV discovery link")
    with (folder / "annual.csv").open(encoding="utf-8", newline="") as f:
        combined = list(csv.DictReader(f))
    all_rows = {(r["series_id"], int(r["calendar_year"])): r for r in combined}
    require(len(all_rows) == len(combined), "duplicate combined CSV rows")
    robots = RobotFileParser()
    robots.parse((dist / "robots.txt").read_text(encoding="utf-8").splitlines())

    def readable(url):
        for bot in ("Googlebot", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User",
                    "PerplexityBot", "Perplexity-User", "*"):
            require(robots.can_fetch(bot, url), f"robots.txt blocks {bot} on {url}")

    for name in ("", "index.json", "articles.json", "annual.csv"):
        readable(ORIGIN + BASE + name)
    check_library(dist, registry, readable)
    for resource in (CATALOG, ORIGIN + "/data/research/topics.json", ORIGIN + "/llms.txt",
                     ORIGIN + "/llms-full.txt", ORIGIN + "/sitemap.xml"):
        readable(resource)
    topics = catalog_topics(dist, registry)
    short = (dist / "llms.txt").read_text(encoding="utf-8")
    listing = (dist / "llms-full.txt").read_text(encoding="utf-8")
    require(all(CATALOG in index for index in (short, listing)), "missing catalog in AI discovery files")
    sitemap = {e.text for e in ElementTree.parse(dist / "sitemap.xml").findall(".//{*}loc")}
    # Include Article markup even when a generator forgot to register the route.
    routes = set(registry)
    for file in dist.rglob("index.html"):
        route = "/" + file.relative_to(dist).as_posix()[:-len("index.html")]
        if ORIGIN + route not in routes:
            html = file.read_text(encoding="utf-8")
            if ARTICLE.search(html) or "data-tni-research=" in html or 'rel="author"' in html:
                routes.add(ORIGIN + route)
    if gate:
        gate.check_routes(dist, routes, growth)
    errors, downloads = [], {}
    pending = []
    records, documents = [], []
    strict = 0
    for url in sorted(routes):
        try:
            path = urlsplit(url).path
            require(url == ORIGIN + path and path.endswith("/"), "expected canonical TNI article path")
            require(url in registry or existing.get(path) == "market", "article absent from research registry")
            readable(url)
            require(re.search(re.escape(url) + r'(?=[\s)#?\]]|$)', short), "missing from llms.txt")
            require(url in sitemap and re.search(re.escape(url) + r'(?=[\s)#?\]]|$)', listing), "missing from sitemap or llms-full.txt")
            html = (local_path(dist, url) / "index.html").read_text(encoding="utf-8")
            require(ARTICLE.search(html), "missing Article metadata")
            page = Page(html)
            page.basic(url)
            metadata = article_metadata(html, page, url)
            readable(metadata["author"]["url"])
            links = {urljoin(url, href) for href in page.links}
            files = {}
            for href in sorted(links):
                parts = urlsplit(href)
                if parts.netloc == urlsplit(ORIGIN).netloc and parts.path.lower().endswith((".json", ".csv")):
                    if href not in downloads:
                        readable(href)
                        downloads[href] = download(dist, href)
                    files[href] = downloads[href]
            if existing.get(path) == "growth":
                require(url in growth, "lost existing annual calculator")
            if url in growth:
                readable(growth[url]["guide"])
                check_growth(dist, url, growth[url], links, listing, all_rows, page)
            try:
                review = gate.review(dist, url, html, metadata, files) if gate else None
            except ReviewRequired as request:
                # No waivers apply to a different or unsigned release. Run all
                # evidence checks, then refuse publication even if they pass.
                pending.append(request)
                review = set()
            waived = review or set()
            checked = False
            if review is not None or path not in existing or page.kind or page.tools:
                dates = [metadata.get(key) for key in ("datePublished", "dateModified")]
                require(all(isinstance(d, str) and re.match(r"^\d{4}-\d\d-\d\d(?:T|$)", d) for d in dates),
                        "supply datePublished and dateModified in Article metadata")
                published, modified = (datetime.fromisoformat(d.replace("Z", "+00:00")).date() for d in dates)
                require(modified >= published, "editorial modification precedes publication")
                check_evidence(page, url, url in growth, files, waived)
                checked = not waived.intersection({'03', '08'})
                strict += int(checked)
            # Never substitute an editorial date for a market observation.
            record = topics.get(url) or dict(url=url, symbol=None, kind="market", categories=["market"],
                                             topics=["sentiment"], related=[])
            require(set(record["related"]) <= links, "related research missing from article HTML")
            records.append({
                **record, "title": page.text("title"), "description": page.description,
                "evidence_checked": checked,
                "author": {k: metadata["author"][k] for k in ("name", "url")},
                "published": metadata.get("datePublished"), "modified": metadata.get("dateModified"),
                "observation_dates": sorted(page.cutoffs), "annual_growth": registry.get(url),
                "ytd": growth.get(url, {}).get("ytd"),
                "downloads": sorted(files), "sources": sorted(page.sources),
                "examples": {key: urljoin(url, href) for key, href in page.examples.items()},
            })
            if publish:
                documents.append(make_document(records[-1], page, growth.get(url), files, ORIGIN))
        except (ValueError, KeyError, OSError, TypeError, csv.Error, OverflowError, ZeroDivisionError) as exc:
            errors.append(f"{url}: {exc}")
    if errors:
        raise ValueError("\n".join(errors + [str(request) for request in pending]))
    require(not all_rows, "unexpected series in combined CSV")
    if pending:
        if publish:
            preview_catalog(dist.resolve(), records, documents, readable)
            print(f"Verified discovery, page evidence, calculator data and private API/MCP preview "
                  f"for {len(records)} articles. No release published.", flush=True)
            for request in pending:
                print(f"TNI review ready | {request.url} | {request.version}", flush=True)
        raise PublisherApprovalPending("\n".join(str(request) for request in pending))
    if publish:
        verify_catalog(dist, records, documents, readable)
        print(f"Published and verified {len(documents)} articles through API and MCP.")
    return (f"Verified {len(registry)} direct Research links and category paths. "
            f"Agent access passed for {len(routes)} articles ({strict} under the new release rules). "
            f"Verified {len(growth)} annual guides, {len(combined)} annual rows and {len(downloads)} local downloads.")


if __name__ == "__main__":
    try:
        print(audit(ROOT / "dist", read_json(Path(__file__).with_name("existing-research.json")), publish=True, gate=PublicationGate()))
    except PublisherApprovalPending as error:
        sys.exit("Publisher approval required. Open scripts/agent-access/publisher.html locally "
                 "and paste one TNI review ready line per release.\n" + str(error))
    except (OSError, ValueError, KeyError, TypeError, csv.Error) as error:
        sys.exit("Agent access check failed\n" + str(error))
