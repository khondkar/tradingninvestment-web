"""Publisher decisions for new articles and dashboards. Runs against the final site."""
import hashlib
import json
import os
from datetime import date, datetime, timezone
from pathlib import Path
import re
from urllib.parse import urlsplit

ORIGIN = "https://tradingninvestment.com"
CHECKS = {f"{i:02}" for i in range(1, 11)}
HERE = Path(__file__).resolve().parent
BASELINE = HERE / "publication-baseline.json"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "duplicate publication review field")
        result[key] = value
    return result


def digest(content):
    return hashlib.sha256(content.encode('utf-8')).hexdigest()


def editorial_version(html):
    # Deliberately separate editorial changes from scheduled observations.
    versions = re.findall(r'\bdata-tni-revision\s*=\s*["\x27]([^"\x27]+)["\x27]', html, re.I)
    require(len(versions) <= 1, 'duplicate editorial revision')
    return versions[0] if versions else ''


def release_id(url, html, files):
    # Avoid build timestamps, asset hashes and other site shell changes.
    main = re.search(r'<main\b.*?</main\s*>', html, re.S | re.I)
    body = main.group() if main else html.split('</head>')[-1]
    body = re.sub(r'<(?:script|style)\b.*?</(?:script|style)>|<!--.*?-->', '', body, flags=re.S | re.I)
    body = re.sub(r'/assets/[^"\x27\s<>]+', '/assets/', body)
    meta = re.findall(r'<title\b.*?</title>|<meta\b[^>]+(?:description|og:title)[^>]*>|'
                      r'<script\b[^>]+application/ld\+json[^>]*>.*?</script>', html, re.S | re.I)
    inputs = [url, editorial_version(html), meta, body, sorted(files.items())]
    return digest(json.dumps(inputs, sort_keys=True, separators=(',', ':')))


class ReviewRequired(ValueError):
    """The publisher has not decided on this exact release."""

    def __init__(self, url, version):
        self.url, self.version = url, version
        super().__init__(f"Publisher review missing or stale for {url} release {version}. "
                         "Complete checks 01-10 or record specific publisher exceptions.")


def decision(reviews, url, version):
    hint = f"{url} release {version}"
    record = reviews.get(url)
    if not isinstance(record, dict) or record.get("release") != version:
        raise ReviewRequired(url, version)
    require(set(record) == {"publisher", "reviewer", "date", "release", "passed", "waived"},
            "incomplete publisher review for " + hint)
    for k in ("publisher", "reviewer"):
        require(isinstance(record[k], str) and record[k].strip(), "missing " + k + " for " + hint)
    stamp = record["date"]
    require(isinstance(stamp, str) and date.fromisoformat(stamp).isoformat() == stamp and
            date.fromisoformat(stamp) <= datetime.now(timezone.utc).date(), "invalid review date for " + hint)
    passed, waived = record["passed"], record["waived"]
    require(isinstance(passed, list) and all(isinstance(k, str) for k in passed) and
            len(passed) == len(set(passed)) and isinstance(waived, dict) and
            all(isinstance(reason, str) and reason.strip() for reason in waived.values()) and
            set(passed).isdisjoint(waived) and set(passed) | set(waived) == CHECKS,
            "account for checks 01-10 exactly once with a reason for each waiver for " + hint)
    print("Publisher review verified for", hint, "waivers", sorted(waived))
    return set(waived)


class PublicationGate:
    def __init__(self):
        baseline = json.loads(BASELINE.read_text(encoding="utf-8"), object_pairs_hook=unique)
        self.articles = baseline["articles"]
        self.dashboards = set(baseline["dashboards"])
        self.support = set(baseline["support"])
        # This comes only from the publisher-controlled build environment.
        # Reviews, reviewer names and exception reasons never enter public files.
        self.reviews = json.loads(os.environ.get("TNI_PUBLISHER_REVIEWS", "{}"), object_pairs_hook=unique)
        require(isinstance(self.reviews, dict) and all(k.startswith(ORIGIN+"/") and k.endswith("/")
                and "*" not in k for k in self.reviews), "expected reviews keyed by exact canonical URL")

    def check_routes(self, dist, routes, growth):
        """An unregistered WebPage or standalone HTML dashboard cannot skip the catalog."""
        paths = {urlsplit(url).path for url in routes}
        guides = {urlsplit(item["guide"]).path for item in growth.values()}
        missing = []
        for file in dist.rglob("*"):
            if file.suffix.lower() not in {".htm", ".html"} or not file.is_file():
                continue
            path = "/" + file.relative_to(dist).as_posix().removesuffix("index.html")
            if path in paths or path in guides:
                continue
            html = file.read_text(encoding="utf-8")
            if 'data-tni-private-gateway' in html and 'noindex' in html:
                continue
            if path in self.dashboards:
                if not editorial_version(html):
                    continue
            elif path in self.support and 'data-tni-dashboard' not in html:
                continue
            elif path.startswith('/research/') and '<main class="tni-research-experience ' in html and \
                    'data-tni-dashboard' not in html and (path == '/research/' or '<article ' not in html):
                continue
            elif path.startswith('/embed/') and 'noindex' in html and 'data-tni-dashboard' not in html and \
                    any(path.startswith('/embed' + parent) for parent in paths):
                continue
            missing.append(path)
        require(not missing, "Unregistered pages. Register each new article or dashboard in Research before publication: "
                + ", ".join(sorted(missing)))

    def review(self, dist, url, html, metadata, files):
        path = urlsplit(url).path
        if path in self.articles and self.articles[path] == metadata.get("datePublished") and not editorial_version(html):
            return None
        digests = {}
        for href in files:
            target = (dist / urlsplit(href).path.lstrip('/')).resolve()
            require(target.is_relative_to(dist.resolve()), "invalid review download path")
            digests[href] = hashlib.sha256(target.read_bytes()).hexdigest()
        version = release_id(url, html, digests)
        return decision(self.reviews, url, version)
