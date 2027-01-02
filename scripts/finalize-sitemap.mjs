import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { assertPublic, fundedMapName, fundedSitemap, origin, readMap, sha, writeMap } from './search-sitemap.mjs'

// Some historical charts and the scanner load their data after hydration.
const chartFiles = {
  '/sp-500-returns/': ['src/data/charts/sp500AnnualReturns.json', 'src/data/sp500-historical-return-methods.json'],
  '/sp-500-monthly-returns/': ['src/data/charts/sp500MonthlyReturns.json'],
  '/stock-market-correction-myth-and-reality/': ['public/data/research/sp500-drawdowns.json'],
  '/nasdaq-historical-annual-returns/': ['src/data/charts/nasdaqAnnualReturns.json'],
  '/nasdaq-monthly-returns/': ['src/data/charts/nasdaqMonthlyReturns.json'],
  '/stock-market-historical-returns/': ['src/data/charts/dowAnnualReturns.json', 'src/data/charts/dowRisk.json'],
  '/100-years-dow-jones-industrial-average-djia-events-history-chart/': ['src/data/charts/dowHistoricalPrices.json'],
  '/research/scanners/leveraged-etf/': ['src/pages/leveraged-etf-daily-metrics.json'],
  '/snxx-etf/': ['src/data/charts/snxxHourlyWeekdayReturns.json'],
}

export function inspectPage(path, html) {
  const head = html.split('</head>')[0]
  const title = [...head.matchAll(/<title>(.*?)<\/title>/gis)]
  const descriptions = [...head.matchAll(/<meta\b[^>]*\bname="description"[^>]*\bcontent="([^"]*)"/gi)]
  const canonicals = [...head.matchAll(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]*)"/gi)]
  if (title.length !== 1 || !title[0][1].trim() || descriptions.length !== 1 ||
      !descriptions[0][1].trim() || canonicals.length !== 1 || canonicals[0][1] !== origin + path ||
      /<meta\b[^>]*\bnoindex\b/i.test(head) || html.includes('data-tni-private-gateway')) {
    throw new Error('Invalid public page metadata: ' + path)
  }
  // Ignore the site shell, analytics, CSS, script filenames and hashed assets.
  const body = html.split('</head>')[1] ?? ''
  const content = body.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? body
  const text = content.replace(/<(script|style|nav|footer|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->|<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  const data = (chartFiles[path] ?? []).map(file => sha(readFileSync(file)))
  const fields = [title[0][1].trim(), descriptions[0][1].trim()]
  return { fields, digest: sha(JSON.stringify([...fields, text, ...data])) }
}

export function updateMap(paths, previous, today, load) {
  const result = new Map()
  const seen = [new Map(), new Map()]
  assertPublic(paths)
  for (const path of paths) {
    const { fields, digest } = inspectPage(path, load(path))
    fields.forEach((value, i) => {
      if (seen[i].has(value)) throw new Error('Duplicate ' + ['title', 'description'][i] + ': ' + seen[i].get(value) + ' and ' + path)
      seen[i].set(value, path)
    })
    const old = previous.get(path)
    const date = old?.digest === digest && old.date && old.date <= today ? old.date : today
    result.set(path, { date, digest })
  }
  return result
}

async function finalize() {
  const file = 'dist/sitemap.xml'
  const source = readMap(readFileSync(file, 'utf8'))
  let previous = source
  // Only a hosting build consults production. Local tests and previews can
  // always build offline from the checked-in release snapshot.
  const deployed = process.env.RENDER_GIT_COMMIT || process.env.CF_PAGES_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA
  if (deployed) {
    try {
      const res = await fetch(origin + '/sitemap.xml', { redirect: 'error', signal: AbortSignal.timeout(8000), cache: 'no-store' })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const live = readMap(await res.text())
      if ([...live.values()].every(item => item.digest && item.date)) previous = live
    } catch (error) {
      console.warn('Using the checked-in sitemap snapshot:', error.message)
    }
  }
  let revision = deployed
  if (!revision) {
    try { revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() }
    catch { revision = '' }
  }
  const today = new Date().toISOString().slice(0, 10)
  const result = updateMap([...source.keys()], previous, today, path => readFileSync('dist' + path + 'index.html', 'utf8'))
  writeFileSync(file, writeMap(result, revision))
  writeFileSync(resolve('dist', fundedMapName), fundedSitemap(result))
  const chip = '/ai-chip-stocks-vs-dot-com-crash/'
  if (result.has(chip)) writeFileSync('dist/sitemap-sox-research.xml', writeMap(new Map([[chip, result.get(chip)]])))
  console.log('Checked ' + result.size + ' public pages for unique titles, descriptions, canonicals and content dates.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await finalize()
