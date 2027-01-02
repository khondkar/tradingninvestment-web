"""Static, same-origin research API derived from the audited article inventory."""
from datetime import date
import json
import math
import re
from urllib.parse import urlsplit

VERSION = 1
BASE = "/api/v1/"
INDEX = BASE + "articles.json"
SPEC = BASE + "openapi.json"
MEASURES = {"price": "price_return_pct", "total": "total_return_pct", "real": "real_total_return_pct"}


def ensure(condition, message):
    if not condition:
        raise ValueError(message)


def finite(value):
    # Python bools are also ints. False must never become a zero return.
    return type(value) in (int, float) and math.isfinite(value)


def day(value):
    ensure(isinstance(value, str) and date.fromisoformat(value).isoformat() == value, "invalid observation date")
    return value


def check_partial(item, guide):
    end = day(item["as_of"])
    start = day(item["start_close_date"])
    year = int(end[:4])
    ensure(item["period"] == "YTD" and item["symbol"] == guide["symbol"] and item["article"] == guide["article"],
           "YTD series identity mismatch")
    ensure(start.startswith(f"{year-1}-12-") and guide["last_year"] < year, "YTD overlaps a completed year or has an invalid start")
    for key, metric in (("close", "price_return_pct"), ("adjusted", "total_return_pct")):
        fields = ("start_" + key, "end_" + key, metric)
        if key == "adjusted" and not any(k in item for k in fields[:2]):
            # Some independently refreshed studies supply a return but no endpoint pair.
            if metric in item:
                ensure(finite(item[metric]) and item[metric] > -100, "invalid reported total return")
            continue
        ensure(all(finite(item.get(k)) for k in fields), "missing or invalid YTD " + key)
        left, right, value = (item[k] for k in fields)
        ensure(left > 0 and right > 0, "invalid YTD close")
        ensure(math.isclose(value, 100*(right/left-1), abs_tol=1e-6, rel_tol=0), "incorrect YTD return")
    real = item.get("real_total")
    if real is not None:
        ensure(start < day(real["as_of"]) <= end and finite(real["return_pct"]) and real["return_pct"] > -100,
               "invalid real-return date or value")


def check_report(report, guide, partial):
    """SPY, XLC and XLU publish four-decimal reports and higher precision calculator inputs."""
    ensure(report["schema_version"] == 1 and report["url"] == guide["article"] and report["symbol"] == guide["symbol"],
           "incorrect research report identity")
    dates = report["as_of"]
    cutoff = day(dates["daily_end"])
    ensure(day(dates["holdings"]) <= cutoff and dates.get("market", cutoff) == cutoff, "report cutoff mismatch")
    rows = report["annual"]
    completed = guide["rows"]
    pending = [r for r in rows if r["period"] == "full year (CPI pending)"]
    partial_rows = [r for r in rows if r["period"] == "YTD"]
    ensure(len(pending) <= 1 and len(partial_rows) <= 1, "duplicate pending or YTD row")
    expected = ["full year"] * len(completed) + ["full year (CPI pending)"]*len(pending) + ["YTD"]*len(partial_rows)
    ensure([r["period"] for r in rows] == expected, "missing, extra or misplaced report year")
    ensure(not partial or partial_rows, "YTD reference missing")
    def agree(left, right, label):
        ensure(finite(left) and finite(right) and abs(left-right) <= .00005001, "research value mismatch " + label)
    for index, row in enumerate(rows):
        year = row["year"]
        ensure(type(year) is int and year == completed[0]["year"] + index, "invalid annual period")
        through = day(row["price_through"])
        start = day(row["start_close"])
        ensure(through == row["total_through"] and int(through[:4]) == year and through <= cutoff and
               start.startswith(f"{year-1}-12-") and (not index or start == rows[index-1]["price_through"]),
               "report date boundary mismatch")
        real_day = row.get("real_through")
        if real_day is None:
            ensure(row.get("real_total_return_pct") is None, "undated real return")
        else:
            ensure(start < day(real_day) <= through and finite(row["real_total_return_pct"]), "invalid CPI boundary")
        ensure(all(finite(row[k]) and row[k] > -100 for k in ("price_return_pct","total_return_pct")),
               "missing or invalid nominal return")
        if row["period"] == "full year":
            ensure(year == completed[index]["year"] and through.startswith(f"{year}-12-") and real_day == through,
                   "incorrect completed year")
            for key, metric in MEASURES.items():
                agree(row[metric], completed[index][key], metric)
        elif row["period"] == "full year (CPI pending)":
            ensure(through.startswith(f"{year}-12-") and real_day != through, "invalid pending CPI period")
        else:
            ensure(year > guide["last_year"] and through == cutoff, "partial period cutoff mismatch")
            if partial:
                ensure(through == partial["as_of"] and start == partial["start_close_date"], "different partial periods")
                for metric in ("price_return_pct", "total_return_pct"):
                    agree(row[metric], partial[metric], metric)
                real = partial.get("real_total")
                if real or real_day:
                    ensure(real and real_day == real["as_of"], "inconsistent real-return date")
                    agree(row["real_total_return_pct"], real["return_pct"], "real")
    ensure(rows[-1]["price_through"] == cutoff, "report missing latest session")
    actual_real = next((r["real_through"] for r in reversed(rows) if r.get("real_through")), None)
    ensure(actual_real == dates["real_returns"], "report CPI date mismatch")
    holdings = report["holdings"]
    ensure(holdings and len({h["ticker"] for h in holdings}) == len(holdings) and
           all(finite(h["weight_pct"]) and 0 <= h["weight_pct"] <= 100 for h in holdings),
           "missing, duplicate or invalid holding")
    if report["symbol"] in ("XLC", "XLU"):
        stocks = {h["ticker"]: h["weight_pct"] for h in holdings}
        used = set()
        for company in report["companies"]:
            tickers = company["tickers"]
            ensure(tickers and len(set(tickers)) == len(tickers) and set(tickers) <= stocks.keys()-used,
                   "unknown or repeated share class")
            agree(company["weight_pct"], sum(stocks[s] for s in tickers), "issuer weight")
            used.update(tickers)
        ensure(used == stocks.keys(), "unassigned fund share class")
    if report["symbol"] == "SPY":
        example = report["example"]
        inputs = [r for r in completed if example["start_year"] <= r["year"] <= example["end_year"]]
        ensure(inputs and len(inputs) == example["end_year"] - example["start_year"] + 1,
               "incomplete SPY example period")
        balance = example["initial_usd"] * math.prod(1+r["total"]/100 for r in inputs)
        ensure(abs(balance-example["with_distributions_usd"]) <= .005001, "inconsistent SPY reinvestment example")


def article_id(url):
    slug = urlsplit(url).path.strip("/").replace("/", "--")
    ensure(re.fullmatch(r"[a-z0-9][a-z0-9_-]*", slug), "unsafe article identifier")
    return slug


def make_document(record, page, guide, files, origin):
    """Keep the catalog fields, independent measurement dates and public display text."""
    key = article_id(record["url"])
    blocks = []
    for kind, parts in page.blocks:
        text = " ".join("".join(parts).split())
        if text and (not blocks or blocks[-1]["text"] != text):
            blocks.append({"type": kind, "text": text})
    ensure(any(b["type"] not in ("h1", "h2", "h3", "h4") for b in blocks), "no readable article content")
    values = {field: page.text(field) or None for field in ("finding", "method", "limitations")}
    annual = files[guide["observations"]] if guide else None
    partial = files[guide["ytd"]["url"]] if guide and guide.get("ytd") else None
    reference = None
    if guide and guide["id"] in ("spy", "xlc", "xlu"):
        url = origin + "/data/" + guide["id"] + "-research.json"
        ensure(url in files, "missing reference research report")
        report = files[url]
        check_report(report, annual, partial)
        reference = {"url": url, **{k: report[k] for k in ("as_of", "sources", "definitions", "holdings")}}
        reference["pending_cpi"] = [row for row in report["annual"] if row["period"] == "full year (CPI pending)"]
        if "companies" in report:
            reference["companies"] = report["companies"]
        if report["annual"][-1]["period"] == "YTD" and not partial:
            row = report["annual"][-1]
            partial = {"symbol": report["symbol"], "article": report["url"], "source": url,
                       "period": "YTD", "as_of": row["price_through"], "start_close_date": row["start_close"],
                       "price_return_pct": row["price_return_pct"], "total_return_pct": row["total_return_pct"]}
            if row.get("real_through"):
                partial["real_total"] = {"as_of": row["real_through"], "return_pct": row["real_total_return_pct"]}
    return dict(schema_version=VERSION, id=key, api_url=origin+BASE+"articles/"+key+".json",
                article=record, evidence=values, blocks=blocks, tables=page.reading_tables,
                annual=annual, partial_year=partial, reference=reference)


def openapi(origin):
    def obj(properties):
        return {"type": "object", "required": list(properties), "properties": properties}
    def array(items):
        return {"type": "array", "items": items}
    string = {"type": "string"}
    link = {"type": "string", "format": "uri"}
    text_or_null = {"type": ["string", "null"]}
    numeric = {"type": "number"}
    whole = {"type": "integer"}
    stamp = {"type": "string", "format": "date"}
    def optional_object(properties, required=()):
        return {"type": ["object", "null"], "properties": properties, "required": list(required)}
    common = dict(url=link, title=string, description=string, symbol=text_or_null,
                  kind=string, categories=array(string), topics=array(string),
                  published=text_or_null, modified=text_or_null, evidence_checked={"type":"boolean"})
    metadata = obj(dict(**common, related=array(link), author=obj(dict(name=string, url=link)),
                        observation_dates=array(stamp), downloads=array(link), sources=array(string),
                        examples={"type":"object", "additionalProperties":link}, annual_growth=text_or_null,
                        ytd=optional_object(dict(url=link, as_of=stamp))))
    compact = obj(dict(id=string, api_url=link, **common))
    schema = {"type": "integer", "const": VERSION}
    catalog = obj(dict(schema_version=schema, articles=array(compact)))
    observation = {"type": "object", "required": ["year","price"],
                   "properties": dict(year=whole, price=numeric,
                                      total={"type":["number","null"]}, real={"type":["number","null"]})}
    annual = optional_object(dict(symbol=string, first_year=whole, last_year=whole, measures=array(string),
                                  source=string, rows=array(observation), unit=string, period=string),
                             ["symbol","first_year","last_year","rows","measures"])
    partial = optional_object(dict(symbol=string, as_of=stamp, period=string, start_close_date=stamp,
                                   price_return_pct=numeric, total_return_pct=numeric,
                                   real_total=optional_object(dict(as_of=stamp, return_pct=numeric)), source=link),
                              ["symbol","as_of","period","price_return_pct"])
    reference = optional_object(dict(url=link, as_of={"type":"object"}, sources={"type":"object"},
                                     holdings=array({"type":"object"}), pending_cpi=array({"type":"object"})))
    article = obj(dict(schema_version=schema, id=string, api_url=link, article=metadata,
                       blocks=array(obj(dict(type=string, text=string))),
                       tables=array(obj(dict(caption=string, rows=array(array(string))))),
                       evidence=obj(dict(finding=text_or_null, method=text_or_null, limitations=text_or_null)),
                       annual=annual, partial_year=partial, reference=reference))
    def operation(name, summary, result, params):
        return {"get": {"operationId": name, "summary": summary, "parameters": params,
                        "responses": {"200": {"description": "Public TNI research",
                                              "content": {"application/json": {"schema": result}}}}}}
    return {"openapi": "3.1.0", "info": {"title": "TNI research", "version": "1.0.0",
            "description": "Read-only article snapshots. Use the canonical article URL for citations. Dates and measures may be unavailable. Never infer a zero or treat YTD as a full year."},
            "servers": [{"url": origin}], "paths": {
                INDEX: operation("listArticles", "List published articles and their stable IDs", catalog, []),
                BASE+"articles/{id}.json": operation("readArticle", "Read one study with text, tables, sources and dated returns", article,
                    [{"name": "id", "in": "path", "required": True, "schema": {"type": "string", "pattern": "^[a-z0-9][a-z0-9_-]*$"}}])}}


def publish_api(dist, catalog, documents, origin, readable):
    entries = []
    def put(path, value):
        readable(origin+path)
        target = dist / path.lstrip("/")
        ensure(target.resolve().is_relative_to(dist.resolve()), "API path outside build")
        target.parent.mkdir(parents=True, exist_ok=True)
        encoded = json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n"
        target.write_text(encoded, encoding="utf-8")
        ensure(json.loads(target.read_text(encoding="utf-8")) == value, "API readback mismatch")
    ensure([item["article"] for item in documents] == catalog["articles"], "API catalog mismatch")
    ids = {item["id"] for item in documents}
    ensure(len(ids) == len(documents), "article ID collision")
    folder = dist / BASE.strip("/") / "articles"
    ensure(not folder.exists() or all(f.stem in ids for f in folder.glob("*.json")),
           "stale API article, rebuild the distribution from scratch")
    for item in documents:
        article = item["article"]
        put(BASE+"articles/"+item["id"]+".json", item)
        entries.append(dict(id=item["id"], api_url=item["api_url"], **{k: article[k] for k in
                         ("url", "title", "description", "symbol", "kind", "categories", "topics", "published", "modified", "evidence_checked")}))
    put(INDEX, {"schema_version": VERSION, "articles": entries})
    put(SPEC, openapi(origin))
    for url, endpoint in [(d["article"]["url"], d["api_url"]) for d in documents] + [(origin+"/research/", origin+INDEX)]:
        path = dist / urlsplit(url).path.strip("/") / "index.html"
        html = path.read_text(encoding="utf-8")
        tag = f'<link rel="alternate" type="application/json" title="TNI research API v1" href="{endpoint}">'
        if tag not in html:
            ensure("</head>" in html and 'title="TNI research API v1"' not in html, "missing head or stale API link " + url)
            path.write_text(html.replace("</head>",tag+"\n</head>",1),encoding="utf-8")
        ensure(path.read_text(encoding="utf-8").count(tag) == 1, "duplicate or missing article API")
    for name in ("llms.txt", "llms-full.txt"):
        path = dist / name
        text = path.read_text(encoding="utf-8")
        marker = "\n## Research API v1\n"
        section = (marker + "\n- [Article directory]("+origin+INDEX+")\n- [OpenAPI specification]("+origin+SPEC+")\n"
                   "Use api_url for article text, tables and public data. Cite the canonical url. "
                   "Check dates for each series. A missing value is unknown. Partial years are separate.\n")
        if marker not in text:
            path.write_text(text.rstrip()+"\n"+section,encoding="utf-8")
        ensure(section in path.read_text(encoding="utf-8"), "missing API discovery in " + name)
