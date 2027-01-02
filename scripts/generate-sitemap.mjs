// Published research and hubs share the same discovery registry as the site.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { assertPublic, fundedMapName, fundedSitemap, readMap, writeMap } from './search-sitemap.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const marketTodayPaths = [
  '/stock-market-today/',
  '/stock-market-breadth-today/',
  '/stock-market-today/heatmap/',
  '/stock-market-today/sector-health/',
  '/stock-market-today/market-sentiment/',
  '/stock-market-today/earnings-calendar/',
]

const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
let researchItems, researchHubs
try {
  ;({ researchItems, researchHubs } = await vite.ssrLoadModule('/src/research/discovery.ts'))
} finally {
  await vite.close()
}

const paths = [
  '/',
  '/about/',
  '/research-license/',
  '/average-stock-market-return/',
  '/snxx-etf/',
  '/nasdaq-ai-crash-2026/',
  '/research/scanners/leveraged-etf/',
  ...marketTodayPaths,
  ...JSON.parse(fs.readFileSync(path.join(root, 'src/components/trading/routes.json'), 'utf8')).map(route => route.path),
  ...JSON.parse(fs.readFileSync(path.join(root, 'src/components/trading/funded-routes.json'), 'utf8')).map(route => route.path),
  ...JSON.parse(fs.readFileSync(path.join(root, 'src/components/trading/funded-topics.json'), 'utf8')).map(route => route.path),
  ...JSON.parse(fs.readFileSync(path.join(root, 'src/components/trading/funded-catalog-routes.json'), 'utf8')).map(route => route.path),
  ...researchItems.map((item) => item.path),
  ...researchHubs.map((hub) => hub.path),
]
const uniquePaths = [...new Set(paths)]
assertPublic(uniquePaths)
// Keep existing page dates until the final HTML is available after prerendering.
const file = path.join(root, 'public', 'sitemap.xml')
const previous = fs.existsSync(file) ? readMap(fs.readFileSync(file, 'utf8')) : new Map()
const pages = new Map(uniquePaths.map(url => [url, previous.get(url)]))
fs.writeFileSync(file, writeMap(pages))
fs.writeFileSync(path.join(root, 'public', fundedMapName), fundedSitemap(pages))
console.log(`TNI sitemap generated: ${pages.size} URLs`)
