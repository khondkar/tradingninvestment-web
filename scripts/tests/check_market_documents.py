"""Verify the built site over HTTP with no client-side code or third-party requests.

Requires Python 3.11+, lxml and jsonschema. Serve dist at the root of a local
origin and run python scripts/tests/check_market_documents.py http://127.0.0.1:8000
"""
import datetime as dt
import json
import sys
from urllib import request
from urllib.parse import urlsplit, urljoin
from urllib.robotparser import RobotFileParser
import lxml.html as html
from jsonschema import Draft202012Validator, FormatChecker

if not __debug__ or len(sys.argv) != 2:
    raise SystemExit('Supply a base URL and enable assertions')
base=sys.argv[1].rstrip('/')
def local(url):
    u=urlsplit(url)
    assert not u.netloc or u.netloc=='tradingninvestment.com'
    return base+u.path
def get(url,mime=None):
    with request.urlopen(local(url),timeout=5) as r:
        assert r.status==200 and r.url==local(url)
        if mime: assert r.headers.get_content_type()==mime, (url,r.headers)
        assert 'noindex' not in r.headers.get('X-Robots-Tag','').lower()
        return r.read().decode('utf-8-sig')
index='/stock-market-today/market-index.json'
r=RobotFileParser()
r.parse(get('/robots.txt').splitlines())
for llms in ['/llms.txt','/llms-full.txt']:assert index in get(llms)
sm=get('/sitemap.xml')

catalog=json.loads(get(index,'application/json'))
pages=catalog['pages']
schema=json.loads(get(catalog['schema'],'application/json'))
Draft202012Validator.check_schema(schema)
validator=Draft202012Validator(schema,format_checker=FormatChecker())

def validate(record):
    # Checking the matching branch separately makes an error point to a field.
    validator.evolve(schema=schema['$defs'][record.get('id','index')]).validate(record)
    validator.validate(record)

validate(catalog)
assert len(pages)==len(set(p['url'] for p in pages))==7
docs={}
for p in pages:
    for agent in ['Googlebot','OAI-SearchBot','ChatGPT-User','Claude-SearchBot','Claude-User','PerplexityBot','Perplexity-User','other']:
        for url in [p['url'],p['data'],'https://tradingninvestment.com'+index]:
            assert r.can_fetch(agent,url),(agent,url)
    assert p['url'] in sm
    markup=get(p['url'],'text/html')
    t=html.fromstring(markup)
    canonical=t.xpath('//link[@rel="canonical"]/@href')
    jsonLinks=t.xpath('//link[@rel="alternate" and @type="application/json"]/@href')
    assert canonical==[p['url']],canonical
    assert p['data'] in [urljoin(p['url'],link) for link in jsonLinks], jsonLinks
    assert all('noindex' not in tag.lower() for tag in t.xpath('//meta[@name="robots"]/@content'))
    schemas=[json.loads(x) for x in t.xpath('//script[@type="application/ld+json"]/text()')]
    headers=t.xpath('//h1')
    rows=t.xpath('//table//tr[td]')
    assert len(headers)==1 and rows and schemas, (p['title'], len(headers),len(rows),len(schemas))
    d=json.loads(get(p['data'],'application/json'))
    validate(d)
    assert d['id']==p['id'] and d['schema']==catalog['schema']
    assert d['version']==1 and d['source'] and d['observedAt']==p['observedAt'] and d['url']==p['url']
    assert d['index'].endswith(index)
    dt.datetime.fromisoformat(d['observedAt'])
    assert d['id'] not in docs
    docs[d['id']]=d
    print(p['title'],len(rows),'rows',len(schemas),'schema blocks',p['observedAt'])
sent,overview,heat,sectors=(docs[key] for key in ['market-sentiment','overview','heatmap','sector-health'])
def iso(s):
    t=dt.datetime.fromisoformat(s)
    return t.replace(microsecond=t.microsecond//1000*1000) # JS uses milliseconds
assert iso(sent['breadth']['observedAt'])==iso(overview['observedAt'])==iso(heat['observedAt'])==iso(sectors['observedAt'])

assert -100<=sent['outlook']['estimatedBullMinusBearPoints']<=100
assert sent['outlook']['observedAt']==sent['observedAt']
assert not any(x in json.dumps(sent).lower() for x in ['coefficient','weights','feature_names','hyperparameter'])
stocks={s['ticker']:s for s in heat['stocks']}
assert len(stocks)==heat['quoted']==overview['quoted']
metrics=[('advancing',lambda a:a>0),('declining',lambda a:a<0),('unchanged',lambda a:a==0)]
for metric,f in metrics:
    n=sum(f(s['changePercent']) for s in heat['stocks'])
    assert n==overview[metric]==sum(s[metric] for s in sectors['periods'][0]['sectors'])
    assert n==sent['breadth']['flat' if metric=='unchanged' else metric]
for key in ['sinceUpdate','premarketSinceUpdate']:
    t=heat[key]
    if not t['available']:
        assert t['stocks']==[] and t['reason']
        continue
    assert iso(t['from'])<iso(t['to']) and t['from'][:10]==t['to'][:10]
    assert t['matched']==len(t['stocks'])==len(set(s['ticker'] for s in t['stocks']))>0
    for s in t['stocks']:
        if key=='sinceUpdate':
            assert s['priceUSD']==stocks[s['ticker']]['priceUSD']
        assert s['quoteDate']==t['to'][:10]
        if s['quoteTime']:
            assert iso(s['previousQuoteTime'])<iso(s['quoteTime'])<=iso(t['to'])
        else:
            assert key=='sinceUpdate' and heat['session']=='closed'
        assert abs(100*(s['priceUSD']/s['previousPriceUSD']-1)-s['changePercent'])<.000001
    for metric,f in metrics:
        assert t[metric]==sum(f(s['changePercent']) for s in t['stocks'])
    print(key,t['matched'],'matched',t['advancing'],'up',t['declining'],'down',t['unchanged'],'flat')
print('PASS')
