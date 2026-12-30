// Read the live public sitemap only. A build or local preview never submits URLs.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { assertPublic, origin, publicPath, readMap, sha } from './search-sitemap.mjs'
import { inspectPage } from './finalize-sitemap.mjs'

export function changedPaths(current, previous, now = Date.now()) {
  const since = new Date(now - 7 * 86400000).toISOString().slice(0, 10)
  const paths = []
  for (const [path, { date, digest }] of current) {
    publicPath(origin + path)
    if (!date || !digest) throw new Error('Missing content version for ' + path)
    if (previous ? previous.get(path)?.digest !== digest : date >= since) paths.push(path)
  }
  assertPublic(paths)
  return paths
}

const options = { redirect: 'error', cache: 'no-store' }

// A successful direct article request can coexist with a stale library.
// Check public HTML against this deployment before notifying search engines.
export async function verifyLiveResearch(current, paths, request = fetch) {
  const get = async path => {
    const res = await request(origin + path, { ...options, signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw new Error(path + ' HTTP ' + res.status)
    return res
  }
  const verify = async path => {
    const html = await (await get(path)).text()
    if (inspectPage(path, html).digest !== current.get(path)?.digest)
      throw new Error('Live content differs from the release sitemap for ' + path)
    return html
  }
  const library = await verify('/research/')
  const catalog = await (await get('/data/research/index.json')).json()
  const index = library.match(/<details\b[^>]*id="research-index"[^>]*>([\s\S]*?)<\/details>/)?.[1]
  if (!index || catalog.schema_version !== 1 || !catalog.articles?.length)
    throw new Error('Missing live Research index or catalog')
  const links = new Set([...index.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(match => match[1]))
  const articles = new Set()
  for (const {url, kind} of catalog.articles) {
    const path = publicPath(url)
    if (!current.has(path) || articles.has(path) || (kind !== 'market' && !links.delete(path)))
      throw new Error('Live Research catalog, library and sitemap disagree on ' + path)
    articles.add(path)
  }
  if (links.size) throw new Error('Unlisted article in live Research index')
  const check = paths.filter(path => articles.has(path))
  for (let i = 0; i < check.length; i += 4)
    await Promise.all(check.slice(i, i + 4).map(verify))
  console.log('Verified live Research index and ' + check.length + ' changed articles.')
}

export async function submit(paths, key, request = fetch) {
  const unique = [...new Set(paths)]
  if (!unique.length) return
  assertPublic(unique)
  if (!/^[0-9a-f]{32}$/.test(key)) throw new Error('Invalid IndexNow key format')
  const urlList = unique.map(path => origin + publicPath(origin + path))
  const keyLocation = origin + '/' + key + '.txt'
  const check = await request(keyLocation, { ...options, signal: AbortSignal.timeout(15000) })
  if (!check.ok || (await check.text()).trim() !== key) throw new Error('The IndexNow verification file is not live')
  if (urlList.length > 10000) throw new Error('Split this batch before sending')
  const response = await request('https://api.indexnow.org/indexnow', {
    ...options, method: 'POST', signal: AbortSignal.timeout(30000),
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(origin).hostname, key, keyLocation, urlList }),
  })
  if (![200, 202].includes(response.status)) throw new Error('IndexNow HTTP ' + response.status)
  console.log('IndexNow received ' + urlList.length + ' URLs. HTTP ' + response.status +
    (response.status === 202 ? ' (key verification pending)' : ''))
  return response.status
}

async function deployedSitemap(revision) {
  for (let i = 0; i < 20; i++) {
    if (i) await wait(30000)
    try {
      const response = await fetch(origin + '/sitemap.xml', { ...options, signal: AbortSignal.timeout(10000) })
      if (response.status === 429) break
      const xml = await response.text()
      if (response.ok && xml.includes('<!-- release:' + sha(revision) + ' -->')) return xml
    } catch (err) { console.warn(err.message) }
    console.log('Waiting for the production sitemap, attempt ' + (i + 1))
  }
  throw new Error('Expected deployment not live. No URLs submitted.')
}

async function main() {
  if (process.env.GITHUB_REF !== 'refs/heads/main' || !process.env.GITHUB_SHA ||
      process.env.GITHUB_REPOSITORY !== 'khondkar/tradingninvestment-web') throw new Error('Expected the TNI production workflow')
  const xml = await deployedSitemap(process.env.GITHUB_SHA)
  const current = readMap(xml)
  const file = '.indexnow-submitted.xml'
  const previous = existsSync(file) ? readMap(readFileSync(file, 'utf8')) : null
  const paths = changedPaths(current, previous)
  await verifyLiveResearch(current, paths)
  // A URL removed from the sitemap might be private or still online.
  // Only notify for genuinely removed, formerly public, non-restricted pages.
  if (previous) {
    const access = JSON.parse(readFileSync('src/research/articleAccess.json'))
    for (const path of previous.keys()) {
      if (current.has(path) || access[path.slice(1, -1)]?.visibility === 'private') continue
      const check = await fetch(origin + path, { ...options, redirect: 'manual', method: 'HEAD', signal: AbortSignal.timeout(10000) })
      if ([404, 410].includes(check.status)) paths.push(path)
      if (check.status === 429 || check.status >= 500) throw new Error('Could not verify removed page')
    }
  }
  const keys = readdirSync('public').filter(name => /^[a-f0-9]{32}\.txt$/.test(name))
  if (keys.length !== 1) throw new Error('Expected one IndexNow verification file')
  if (paths.length) await submit(paths, keys[0].slice(0, -4))
  else console.log('No changed public pages.')
  // Advance the checkpoint only after the entire batch has been accepted.
  if (!previous || paths.length || previous.size !== current.size) writeFileSync(file, xml)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main()
