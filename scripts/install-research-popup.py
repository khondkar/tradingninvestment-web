import csv
import json
import math
from pathlib import Path
from html.parser import HTMLParser
import re
import shutil
from newsletter_report import build_report, page_offer

dist = Path("dist")
source = Path("src/components/subscription")
assets = dist / 'tni-email-dialog'
assets.mkdir(exist_ok=True)
shutil.copyfile(source / 'TniKitSubscriptionPopup.css', assets / 'dialog.css')
shutil.copyfile(source / 'newsletter.js', assets / 'dialog.js')
shutil.copyfile(source / 'trialFrame.js', assets / 'trialFrame.js')


def returns_download():
    # Use completed calendar years shared by the published TNI price series.
    series = {}
    for index, start in (("dow", 1921), ("sp500", 1928), ("nasdaq", 1972)):
        data = json.loads(Path(f"src/data/charts/{index}AnnualReturns.json").read_text(encoding="utf-8"))
        values = {}
        for row in data["data"]:
            year = row["year"]
            if year >= data["current_year"]["year"] or "YTD" in row["label"]:
                continue
            if year in values or not math.isfinite(row["value"]):
                raise ValueError(f"Invalid {index} return in {year}")
            values[year] = row["value"]
        if sorted(values) != list(range(start, max(values) + 1)):
            raise ValueError(f"Missing {index} returns")
        series[index] = values
    last = min(max(values) for values in series.values())
    (dist / "data").mkdir(exist_ok=True)
    with (dist / "data/tni-annual-price-returns.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(["Year", "Dow Jones Industrial Average (%)", "S&P 500 (%)", "Nasdaq Composite (%)", "Return basis", "Source"])
        for year in range(1921, last + 1):
            returns = [values.get(year, "") for values in series.values()]
            writer.writerow([year, *returns, "Calendar year price return excluding dividends", "TradingNInvestment.com"])
    return last


returns_download()
records = build_report(dist, source)
slide_html = (source / "TniKitSubscriptionPopup.html").read_text(encoding="utf-8")
if '10046716/subscriptions' not in slide_html:
    raise SystemExit("Invalid email signup template.")


class OldAssets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        url = attrs.get('src') or attrs.get('href') or ''
        if tag in ('script', 'link') and url.startswith(
            ('/tni-sitewide-popup/', '/tni-static-signup/')
        ):
            self.tags.append(self.get_starttag_text() + ('</script>' if tag == 'script' else ''))

installed = 0
for p in dist.rglob('*.html'):
    html = p.read_text()
    if 'id="tni-sitewide-email"' not in html:
        continue
    parser = OldAssets()
    parser.feed(html)
    for tag in parser.tags:
        html = html.replace(tag, '')
    html = html.replace('<div data-tni-sitewide-popup></div>', '')
    # Refresh any earlier template when postbuild runs again on the same directory.
    path = '/' + p.relative_to(dist).as_posix().removesuffix('index.html')
    offer = page_offer(path, records)
    content = slide_html
    for key, value in offer.items():
        content = content.replace('{{' + key + '}}', value)
    if '{{' in content:
        raise ValueError(f'Unfilled newsletter field on {path}')
    template = '<template id="tni-email-dialog-template">' + content + '</template>'
    template_pattern = r'<template id="tni-email-dialog-template">.*?</template>'
    if re.search(template_pattern, html, flags=re.S):
        html = re.sub(template_pattern, lambda _: template, html, count=1, flags=re.S)
    else:
        html = html.replace('</head>',
            '<link rel="stylesheet" href="/tni-email-dialog/dialog.css">\n</head>', 1)
        html = html.replace('</body>', template + '\n'
            '<script type="module" src="/tni-email-dialog/dialog.js"></script>\n</body>', 1)
    html = html.replace('<script defer src="/tni-email-dialog/dialog.js">',
                        '<script type="module" src="/tni-email-dialog/dialog.js">')
    # Keep the homepage's first render free of blocking stylesheet requests,
    # including when this postbuild step is rerun against an existing dist.
    if p == dist / 'index.html':
        dialog_url = '/tni-email-dialog/dialog.css'
        style = f'<style data-tni-home-css="{dialog_url}">{(assets / "dialog.css").read_text()}</style>'
        html = re.sub(r'<style data-tni-home-css="/tni-email-dialog/dialog\.css">.*?</style>',
                      lambda _: style, html, count=1, flags=re.S)
        html = html.replace(f'<link rel="stylesheet" href="{dialog_url}">', style, 1)
    assert html.count('id="tni-email-dialog-template"') == 1, p
    p.write_text(html)
    installed += 1

article = (dist / 'tqqq-returns/index.html').read_text()
assert 'src="/tni-email-dialog/dialog.js"' in article
assert '/tni-sitewide-popup/popup.js' not in article
print(f"Updated {installed} pages. TQQQ article now uses /tni-email-dialog/dialog.js")
