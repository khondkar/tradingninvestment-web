import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fundedRoot, fundedMapName, fundedSitemap, origin, publicPath, readMap, writeMap } from '../search-sitemap.mjs'
import { updateMap } from '../finalize-sitemap.mjs'
import { changedPaths, submit, verifyLiveResearch } from '../indexnow.mjs'

const path = '/research/etfs/tqqq/'
const key = 'd'.repeat(32)
test('funded accounts sitemap contains exactly the scanner, firms and guides with matching dates', () => {
  const load = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8')
  const registry = ['routes', 'funded-routes', 'funded-topics', 'funded-catalog-routes'].flatMap(name =>
    JSON.parse(load('src/components/trading/' + name + '.json')).map(r => r.path)
  ).filter(p => p.startsWith(fundedRoot))
  assert.equal(new Set(registry).size, registry.length)
  const main = readMap(load('public/sitemap.xml'))
  const section = readMap(fundedSitemap(main))
  assert.deepEqual([...section.keys()].sort(), registry.sort())
  for (const [url, details] of section) assert.deepEqual(details, main.get(url))
  assert(load('public/robots.txt').includes('Sitemap: ' + origin + '/' + fundedMapName))
  assert.throws(() => fundedSitemap(new Map()), /Missing funded/)
  for (const suffix of ['?view=featured', 'ftuk/#rules-ftuk-pay', 'programs.json']) {
    assert.throws(() => fundedSitemap(new Map([[fundedRoot], [fundedRoot + suffix]])), /canonical/)
  }
})
const html = (route, body = 'Returns', asset = 'one') =>
  `<head><title>TQQQ</title><meta name="description" content="TQQQ results"><link rel="canonical" href="${origin + route}"></head><body><main>${body}</main><script src="/${asset}.js"></script></body>`
const build = (date, previous, text, asset) => updateMap([path], previous, date, route => html(route, text, asset))

test('a working direct URL is insufficient when the live library, catalog or article is stale', async () => {
  const library = '/research/', feed = '/data/research/index.json'
  const feedItem = {url:origin+path,kind:'annual',downloads:[origin+'/data/rows.csv']}
  const directory = '/api/v1/articles.json'
  const id = 'research--etfs--tqqq'
  const endpoint = '/api/v1/articles/'+id+'.json'
  const apiItem = {url:feedItem.url,kind:'annual',id,api_url:origin+endpoint}
  const doc = {schema_version:1,id,api_url:apiItem.api_url,article:feedItem,blocks:[{type:'p',text:'Returns'}]}
  const site = {
    [library]:html(library, `<details id="research-index"><a href="${path}">TQQQ</a></details>`),
    [path]:html(path).replace('</head>', '<link rel="alternate" href="'+apiItem.api_url+'"></head>').replace('TQQQ</title>', 'Fund</title>').replace('TQQQ results', 'Fund results'),
    [feed]:JSON.stringify({schema_version:1, articles:[feedItem]}),
    [directory]:JSON.stringify({schema_version:1,articles:[apiItem]}),
    [endpoint]:JSON.stringify(doc), '/data/rows.csv':'year,value\n2025,1\n',
  }
  const map = updateMap([library,path],new Map(),'2026-11-10',p=>site[p])
  const check = (files=site) => verifyLiveResearch(map,[path],async url=>new Response(files[new URL(url).pathname]))
  await check()
  await assert.rejects(check({...site,[directory]:JSON.stringify({schema_version:1,articles:[]})}),/incomplete/)
  await assert.rejects(check({...site,[endpoint]:JSON.stringify({...doc,article:{...feedItem,modified:'2020-12-02'}})}),/differs/)
  await assert.rejects(check({...site,'/data/rows.csv':'<html>not found</html>'}),/Missing live data/)
  await assert.rejects(check({...site,[library]:html(library)}), /differs/)
  await assert.rejects(check({...site,[path]:site[path].replace('Returns','Outdated')}), /differs/)
  await assert.rejects(check({...site,[feed]:site[feed].replace(path,'/missing/')}), /disagree/)
  await assert.rejects(check({...site,[library]:site[library].replace('href="'+path+'"','href="/wrong/"')}), /disagree/)
})
test('dates survive rebuilds and asset changes, including a second update on the same day', () => {
  const first = build('2026-11-05', new Map())
  const next = build('2026-11-10', readMap(writeMap(first)), 'Returns', 'two')
  assert.deepEqual(next, first)
  assert.deepEqual(changedPaths(next, first), [])
  const edit = build('2026-11-11', next, 'New research')
  assert.equal(edit.get(path).date, '2026-11-11')
  assert.deepEqual(changedPaths(build('2026-11-11', edit, 'Revised research'), edit), [path])
  assert.deepEqual(changedPaths(first, null, Date.parse('2026-11-15')), [])
  assert.deepEqual(changedPaths(first, new Map()), [path])
})
test('only public canonical pages with distinct metadata can be published', () => {
  for (const url of ['https://app.tradingninvestment.com/', origin + '/?foo', origin + '/a/../b/', origin + '/x/#hash']) {
    assert.throws(() => publicPath(url))
  }
  assert.throws(() => updateMap([path, '/about/'], new Map(), '2026-11-10', html), /Duplicate title/)
  assert.throws(() => updateMap([path], new Map(), '2026-11-10', p => html(p).replace('</head>', '<meta name="robots" content="noindex"></head>')))
  assert.throws(() => updateMap([path], new Map(), '2026-11-10', () => html('/')))
})
test('empty batches, private URLs and incorrect verification files never POST', async () => {
  const noNetwork = () => assert.fail('Unexpected call')
  await submit([], key, noNetwork)
  await assert.rejects(submit(['/spy-opening-gaps-drawdowns-recovery/'], key, noNetwork), /Restricted/)
  await assert.rejects(submit([path], key, async (_, opts) => {
    assert.ok(!opts.method)
    return new Response('<html>SPA fallback</html>')
  }), /verification file/)
})
test('single deduplicated batch checks ownership, accepts 200/202 and rejects errors', async () => {
  for (const status of [200, 202, 403, 429, 500]) {
    let posts = 0
    const result = submit([path, path], key, async (url, opts) => {
      if (!opts.method) {
        assert.equal(url, origin + '/' + key + '.txt')
        return new Response(key)
      }
      posts++
      assert.equal(url, 'https://api.indexnow.org/indexnow')
      assert.deepEqual(JSON.parse(opts.body).urlList, [origin + path])
      return new Response('', { status })
    })
    if (status > 202) await assert.rejects(result, /IndexNow HTTP/)
    else assert.equal(await result, status)
    assert.equal(posts, 1)
  }
})
