"""Index original chart files on public article pages after prerendering."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree as ET

DIST = Path(__file__).resolve().parents[1] / "dist"
ORIGIN = "https://tradingninvestment.com"
SITEMAP = "http://www.sitemaps.org/schemas/sitemap/0.9"
IMAGE = "http://www.google.com/schemas/sitemap-image/1.1"
# Only first-party research assets. Exclude site chrome, avatars and citations.
ROOTS = (
    "/images/research/", "/images/social/", "/research-media/", "/wp-content/uploads/",
    "/ai-chip-stocks-vs-dot-com-crash/", "/100-years-dow-jones-industrial-average-djia-events-history-chart/",
)
CHARTS = {
    "/images/msft-annual-stock-returns.png", "/images/sp500-annual-returns-preview.svg",
    "/images/sp500-returns-linkedin.png", "/images/sp500-returns-linkedin.svg",
    # The calculator's default PNG is built alongside its CSV, outside the image folders.
    "/data/us-stock-market-rolling-returns.png",
}
EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".svg", ".avif", ".gif"}
CHART_PAGES = {
    "/stock-market-correction-myth-and-reality/",
    "/stock-market-today/",
    "/stock-market-breadth-today/",
    "/stock-market-today/heatmap/",
    "/stock-market-today/sector-health/",
    "/stock-market-today/market-sentiment/",
}


class ArticleImages(HTMLParser):
    def __init__(self):
        super().__init__()
        self.article = False
        self.urls = set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta":
            if a.get("property") == "og:type" and a.get("content") == "article":
                self.article = True
            if a.get("property") == "og:image":
                self.urls.add(a.get("content"))
        elif tag == "img" and a.get("alt") != "":
            self.urls.add(a.get("src"))
        elif tag in ("image", "a"):
            self.urls.add(a.get("href") or a.get("xlink:href"))
        elif tag == "object":
            self.urls.add(a.get("data"))
        elif tag == "video":
            self.urls.add(a.get("poster"))
        if tag in ("source", "img") and a.get("srcset"):
            for candidate in a["srcset"].split(","):
                if candidate.strip():
                    self.urls.add(candidate.split()[0])


def chart_urls(page, dist):
    path = urlsplit(page).path
    html = (dist / path.strip("/") / "index.html").read_text(encoding="utf-8")
    if "og:type" not in html:
        return set()
    parsed = ArticleImages()
    parsed.feed(html)
    parsed.close()
    # These pages have original charts but use og:type=website.
    if not parsed.article and path not in CHART_PAGES:
        return set()
    # Only the initial range is rendered to HTML. The other buttons swap in these files.
    if "/images/research/soxl-three-way-history.svg" in parsed.urls:
        parsed.urls.update("/images/research/soxl-three-way-" + r + ".svg" for r in ("latest", "recovery"))
    images = set()
    for raw in filter(None, parsed.urls):
        url = urlsplit(urljoin(page, raw))
        if (url.scheme, url.netloc) != ("https", "tradingninvestment.com"):
            continue
        path = url.path
        if "thumbnail" in path.lower():
            continue
        if not (path.startswith(ROOTS) or path in CHARTS):
            continue
        file = dist / unquote(path.lstrip("/"))
        if file.suffix.lower() not in EXTENSIONS or not file.resolve().is_relative_to(dist):
            continue
        if not file.is_file() or not file.stat().st_size:
            print(f"Skipping missing image on {page}: {path}")
            continue
        images.add(url._replace(fragment="").geturl())
    return images


def generate(dist):
    dist = dist.resolve()
    ET.register_namespace("", SITEMAP)
    ET.register_namespace("image", IMAGE)
    root = ET.Element(f"{{{SITEMAP}}}urlset")
    unique = set()
    for loc in ET.parse(dist / "sitemap.xml").findall("./{*}url/{*}loc"):
        page = loc.text
        if not page.startswith(ORIGIN + "/"):
            raise ValueError(f"Unexpected sitemap URL: {page}")
        images = chart_urls(page, dist)
        if not images:
            continue
        if len(images) > 1000:
            raise ValueError(f"Too many images on {page}")
        entry = ET.SubElement(root, f"{{{SITEMAP}}}url")
        ET.SubElement(entry, f"{{{SITEMAP}}}loc").text = page
        for url in sorted(images):
            item = ET.SubElement(entry, f"{{{IMAGE}}}image")
            ET.SubElement(item, f"{{{IMAGE}}}loc").text = url
        unique.update(images)
    if not unique:
        raise ValueError("No public chart images found")
    ET.indent(root)
    ET.ElementTree(root).write(dist / "sitemap-images.xml", encoding="utf-8", xml_declaration=True)
    print(f"Image sitemap: {len(unique)} unique images on {len(root)} pages.")


if __name__ == "__main__":
    generate(DIST)
