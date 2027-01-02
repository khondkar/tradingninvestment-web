import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

export const origin = 'https://tradingninvestment.com'
export const fundedMapName = 'sitemap-funded-accounts.xml'
export const fundedRoot = '/trading/brokerage/funded-accounts/'
export const sha = data => createHash('sha256').update(data).digest('hex').slice(0, 32)

export function publicPath(url) {
  const { pathname } = new URL(url)
  if (url !== origin + pathname || !/^\/(?:[a-zA-Z0-9._-]+\/)*$/.test(pathname)) {
    throw new Error('Expected a public canonical TNI URL')
  }
  return pathname
}

// Read only the sitemap format emitted below. The comment is a content
// fingerprint, so two edits on the same calendar day still count separately.
export function readMap(xml) {
  const pages = new Map()
  if (!xml.includes('</urlset>')) throw new Error('Incomplete sitemap')
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const path = publicPath(block.match(/<loc>([^<]+)<\/loc>/)?.[1])
    if (pages.has(path)) throw new Error('Duplicate sitemap URL: ' + path)
    const date = block.match(/<lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>/)?.[1]
    const digest = block.match(/<!-- content:([a-f0-9]{32}) -->/)?.[1]
    pages.set(path, { date, digest })
  }
  if (!pages.size || pages.size !== xml.split('<loc>').length - 1) throw new Error('Invalid sitemap')
  return pages
}

export function writeMap(pages, release = '') {
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
  if (release) lines.push('  <!-- release:' + sha(release) + ' -->')
  for (const [path, item] of pages) {
    publicPath(origin + path)
    lines.push('  <url>', '    <loc>' + origin + path + '</loc>')
    if (item?.date) lines.push('    <lastmod>' + item.date + '</lastmod>')
    if (item?.digest) lines.push('    <!-- content:' + item.digest + ' -->')
    lines.push('  </url>')
  }
  return [...lines, '</urlset>', ''].join('\n')
}

// Reuse the main sitemap's approved URLs and content dates. This keeps the
// site-wide discovery feed intact while allowing separate section reporting.
export function fundedSitemap(pages) {
  const section = new Map([...pages].filter(([path]) => path.startsWith(fundedRoot)))
  if (!section.has(fundedRoot)) throw new Error('Missing funded account scanner in sitemap')
  assertPublic(section.keys())
  return writeMap(section)
}

export function assertPublic(paths) {
  const access = JSON.parse(readFileSync(new URL('../src/research/articleAccess.json', import.meta.url)))
  for (const path of paths) {
    const slug = path.slice(1, -1)
    if (access[slug] && access[slug].visibility !== 'public') throw new Error('Restricted research in sitemap')
  }
}
