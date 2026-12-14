"""Check the rendered public pages, including content produced outside React."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

DIST = Path(__file__).resolve().parents[1] / "dist"


class ImageCheck(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.count = 0
        self.errors = []

    def handle_starttag(self, tag, attrs):
        if tag != "img":
            return
        self.count += 1
        image = dict(attrs)
        alt = image.get("alt")
        decorative = image.get("role") in ("presentation", "none") or image.get("aria-hidden") == "true"
        if alt is None or (not alt.strip() and not decorative):
            self.errors.append(f"{self.path} line {self.getpos()[0]}: check alt text for {image.get('src', '')[:120]}")


if __name__ == "__main__":
    locations = ElementTree.parse(DIST / "sitemap.xml").findall(".//{*}loc")
    errors = []
    total = 0
    for loc in locations:
        route = urlsplit(loc.text).path
        check = ImageCheck(route)
        check.feed((DIST / route.strip("/") / "index.html").read_text(encoding="utf-8"))
        check.close()
        total += check.count
        errors.extend(check.errors)
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Verified image alternatives for {total} images across {len(locations)} public pages.")
