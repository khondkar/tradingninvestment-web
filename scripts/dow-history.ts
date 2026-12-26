import { kamalResearchAuthor } from '../src/research/author.ts'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { guides, sourceBlock } from '../src/research/dow-history/records.mjs'
import { renderStudy } from '../src/research/dow-history/edition.mjs'
import type { Plugin } from 'vite'
import { dowArchiveLinks, dowPath } from '../src/dowArchive.ts'
import { writeDowImageSizes } from './dow-archive-images.ts'
import { blackMondayChart, decadeImages, pandemicRecoveryChart, recentDecline } from './dow-story.ts'

const summary = 'The Dow fell 89% after the 1929 crash. Explore 100 years of interactive charts, historical prices, yearly returns, market crashes and recovery times.'
const route = dowPath.slice(0,-1)

// The static host serves directory indexes. The instant refresh also works
// without JavaScript. Keep the published article as the single canonical URL.
export function dowRedirect(slug: string) {
  const anchor = dowArchiveLinks.get(slug)
  if (!anchor) return
  const target = dowPath + '#' + anchor
  return `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Dow Jones history chart archive | TradingNInvestment</title>
  <link rel="canonical" href="https://tradingninvestment.com${dowPath}">
  <meta http-equiv="refresh" content="0; url=${target}">
</head><body><a href="${target}">View the original Dow Jones chart</a></body></html>`
}
const day = 86_400_000
const number = (n: number) => n.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})

// Four 1920s year ends in the daily archive repeat the preceding quote.
// S&P Dow Jones Indices, The Dow Turns 120, closing values by year.
// Apply these only to this view, without editing a shared market data source.
const historicalClose = new Map([[1921, 81.10], [1922, 98.73], [1925, 156.66], [1927, 202.40]])

export function historyData(csv: string) {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  if (header !== 'Date,Close') throw Error('Expected Date,Close in the Dow archive')
  const points: number[][] = []
  const ends = new Map<number, number>()
  for (const line of lines) {
    const [date, raw] = line.split(',')
    const time = Date.parse(date + 'T00:00:00Z') / day
    const close = Number(raw)
    if (!Number.isInteger(time) || !(close > 0) || !Number.isFinite(close) ||
        (points.length && time <= points.at(-1)![0])) throw Error('Invalid Dow session ' + line)
    const year = Number(date.slice(0, 4))
    if (year < 1919) continue
    ends.set(year, points.length)
    points.push([time, close])
  }
  const lastYear = Array.from(ends.keys()).at(-1)
  if (!ends.has(1919) || !lastYear || lastYear < 1920) throw Error('Missing base for 1920')
  for (const [year, close] of historicalClose) {
    const end = ends.get(year)
    if (end !== undefined) points[end][1] = close
  }
  const extremes = new Map<number, {high:number, low:number}>()
  for(const [time,v] of points) {
    const year = new Date(time*day).getUTCFullYear()
    const row = extremes.get(year) ?? {high:v,low:v}
    extremes.set(year, {high:Math.max(row.high,v), low:Math.min(row.low,v)})
  }
  const years = []
  for (let year = 1920; year <= lastYear; year++) {
    const end = ends.get(year)
    if (end === undefined) throw Error('Missing year in Dow archive ' + year)
    const [time, close] = points[end]
    const previous = points[ends.get(year - 1)!][1]
    const date = new Date(time * day).toISOString().slice(0, 10)
    // A weekend on December 31 makes Friday the final scheduled session.
    const lastDay = Date.UTC(year, 11, 31)
    const weekday = new Date(lastDay).getUTCDay()
    const lastSession = lastDay / day - (weekday === 0 ? 2 : weekday === 6 ? 1 : 0)
    const partial = year === lastYear && time < lastSession
    years.push({year, date, close, previous, pct: (close / previous - 1) * 100, partial, ...extremes.get(year)!})
  }
  return {points: points.slice(ends.get(1919)!), years}
}

export function renderHistory(html: string, csv: string) {
  const {points, years} = historyData(csv)
  const last = years.at(-1)!
  const stamp = new Date(last.date).toLocaleDateString('en-US', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
  const table = years.slice().reverse().map(({year, date, previous, close, pct, partial, high, low}) =>
    `<tr data-year="${year}"${partial ? ' data-ytd' : ''}><th scope="row"><button type="button" aria-label="Show ${year} on chart">${year}${partial ? ' YTD' : ''}</button></th>` +
    `<td>${date}</td><td>${number(previous)}</td><td>${number(close)}</td><td>${number(high)}</td><td>${number(low)}</td>` +
    `<td class="${pct >= 0 ? 'gain' : 'loss'}">${pct > 0 ? '+' : ''}${number(pct)}%</td></tr>`
  ).join('\n')
  return html.replaceAll('{{year}}', String(last.year)).replaceAll('{{stamp}}', stamp)
    .replace('{{last}}',last.date).replace('{{authorUrl}}',kamalResearchAuthor.url).replace('{{authorName}}',kamalResearchAuthor.name)
    .replace('{{blackMonday}}', () => blackMondayChart(points))
    .replace('{{pandemicRecovery}}', () => pandemicRecoveryChart(points))
    .replace(/{{decline:(\d{4}-\d{2}-\d{2}):(\d{4}-\d{2}-\d{2})}}/g,
      (_,start,end) => recentDecline(points,start,end))
    .replace('{{sources}}',sourceBlock).replace('{{series}}', JSON.stringify(points)).replace('{{rows}}', table)
}

// Separate iframe document so the site's search, analytics, email prompts and
// archived illustrations are never loaded by a third-party chart embed.
export function embedHistory(page: string) {
  const main = page.slice(page.indexOf('<section class="explorer"'),page.indexOf('  <details class="fold" id="method">'))
    .replace(/<div class="dow-guide">[\s\S]*?(?=<div class="scope">)/, '')
    .replace(/<section id="range-events"[\s\S]*?<!-- end visual story -->[\s\S]*?<\/section>/, '')
  const data = page.slice(page.indexOf('<script type="application/json" id="sessions">'),page.length)
  return `<!doctype html>
<html lang="en" data-chart-only>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Dow Jones history | TradingNInvestment</title>
  <link rel="stylesheet" href="${route}/history.css">
  <script defer src="${route}/history.js"></script>
</head>
<body><main class="container" id="history">
${main}
<a class="frame-link" href="https://tradingninvestment.com${route}/" target="_blank" rel="noopener">Explore the full history at TradingNInvestment ↗</a>
${data}
</main>
</body>
</html>`
}

// Serve the same data in the React article and in the independent chart embed.
export function dowHistory(): Plugin {
  const virtual = 'virtual:dow-history'
  const moduleId = '\0' + virtual
  let root = ''
  let production = false
  function files() {
    return [resolve(root,'src/research/dow-history/article.html'),resolve(root,'src/data/market/dow/daily.csv'),resolve(root,'src/data/market/sp500/daily.csv'),resolve(root,'src/research/dow-history/snapshot-2016.html'),resolve(root,'src/research/dow-history/study.css')]
  }
  function companionPages() {
    return guides(historyData(readFileSync(files()[1],'utf8')).points, readFileSync(files()[3],'utf8'))
  }
  function studyFiles() {
    return decadeImages(historyData(readFileSync(files()[1],'utf8')).points, readFileSync(resolve(root,'public/favicon.svg'),'utf8'))
  }
  function article() {
    const [source, data] = files().slice(0,2).map(path => readFileSync(path,'utf8'))
    const last = data.trim().split('\n').at(-1)!.slice(0,10)
    const stamp = new Date(last).toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric', timeZone:'UTC'})
    return {markup:renderHistory(source,data), last, stamp, year:last.slice(0,4)}
  }
  return {
    name: 'dow-history',
    configResolved(config) {
      root = config.root
      production = config.command === 'build'
    },
    resolveId(id) { if (id === virtual) return moduleId },
    load(id, options) {
      if (id !== moduleId) return
      for (const file of files()) this.addWatchFile(file)
      const {markup: base, ...dates} = article()
      const {markup: full, jump, answer} = renderStudy(base,readFileSync(files()[2],'utf8'))
      // Keep the HTML tables and chart fallback. Load the daily observations once
      // in the browser instead of embedding the full series in the document.
      const markup = production || options?.ssr ? full.replace(/id="sessions">[^<]+/, 'id="sessions">') : full
      const body = production && !options?.ssr
        ? "document.getElementById('dow-content').innerHTML"
        : JSON.stringify(markup)
      return `export default {...${JSON.stringify({...dates, jump, answer, description: summary})}, markup:${body}}`
    },
    configureServer(server) {
      server.middlewares.use((req,res,next) => {
        const pathname = (req.url || '').split('?')[0]
        if(pathname.startsWith(dowPath)) {
          const slug = pathname.slice(dowPath.length).replace(/\/$/, '')
          if(slug==='study.css'){
            res.setHeader('Content-Type','text/css; charset=utf-8')
            return res.end(readFileSync(files()[4]))
          }
          if(['original-2016','methodology','milestones','corrections'].includes(slug)){
            res.setHeader('Content-Type','text/html; charset=utf-8')
            return res.end(companionPages().get(slug))
          }
        }
        if (pathname.startsWith(dowPath+'dow-') && /\.svg$/.test(pathname)) {
          const file = studyFiles().get(pathname.slice(dowPath.length))
          if (file) {
            res.setHeader('Content-Type','image/svg+xml')
            res.end(file)
            return
          }
        }
        const redirect = pathname.startsWith(dowPath) && dowRedirect(pathname.slice(dowPath.length).replace(/\/$/, ''))
        if (redirect) {
          res.setHeader('Content-Type','text/html; charset=utf-8')
          return res.end(redirect)
        }
        if ((req.url || '').split('?')[0] !== route + '/embed/chart.html') return next()
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(embedHistory(article().markup))
      })
    },
    async writeBundle({dir}) {
      if (!dir || this.environment.name !== 'client') return
      await writeDowImageSizes(root, dir)
      const {markup,year,last} = article()
      const base = resolve(dir, '.' + route)
      mkdirSync(base, {recursive:true})
      writeFileSync(resolve(base,'daily-'+last+'.json'),JSON.stringify(historyData(readFileSync(files()[1],'utf8')).points))
      const { dowHistoryCard } = await import('./dow-history-card.ts')
      const { default: sharp } = await import('sharp')
      const cover = dowHistoryCard(readFileSync(files()[1],'utf8'),readFileSync(files()[0],'utf8'),true)
      await sharp(Buffer.from(cover)).png().toFile(resolve(base,'dow-price-history.png'))
      writeFileSync(resolve(base,'study.css'),readFileSync(files()[4]))
      for(const [slug,body] of companionPages()){
        mkdirSync(resolve(base,slug),{recursive:true})
        writeFileSync(resolve(base,slug,'index.html'),body)
      }
      for (const [name, body] of studyFiles()) writeFileSync(resolve(base,name),body)
      for (const [slug, anchor] of dowArchiveLinks) {
        if (!markup.includes(`id="${anchor}"`)) throw Error('Missing Dow archive destination ' + anchor)
        const folder = resolve(base, slug)
        mkdirSync(folder, { recursive: true })
        writeFileSync(resolve(folder, 'index.html'), dowRedirect(slug)!)
      }
      mkdirSync(resolve(base,'embed'), {recursive:true})
      writeFileSync(resolve(base,'embed/chart.html'), embedHistory(markup))
      // Supply metadata and the Vite application entry. The standard research
      // prerenderer fills the root with the full App and enables hydration.
      const home = readFileSync(resolve(dir,'index.html'),'utf8')
      const assets = home.match(/<script type="module"[^>]*><\/script>|<link rel="(?:stylesheet|modulepreload)"[^>]*>/g)
      if (!assets?.some(tag => tag.includes('type="module"'))) throw Error('Missing TNI application entry')
      const tracking = home.match(/<script id="tni-analytics">[^]*?<\/script>/)?.[0]
      if (!tracking) throw Error('Missing production-only analytics snippet')
      const title = `Dow Jones Historical Data &amp; 100-Year Chart (1920–${year})`
      const description = summary
      const canonical = 'https://tradingninvestment.com' + route + '/'
      const head = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="/favicon.svg">
  <link rel="preload" as="fetch" crossorigin href="${route}/daily-${last}.json">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta property="og:site_name" content="TradingNInvestment">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${title}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="https://tradingninvestment.com/100-years-dow-jones-industrial-average-djia-events-history-chart/dow-price-history.png">
  <meta property="og:image:alt" content="Dow Jones Industrial Average chart with historical market events">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="https://tradingninvestment.com/100-years-dow-jones-industrial-average-djia-events-history-chart/dow-price-history.png">
  <meta name="twitter:image:alt" content="Dow Jones Industrial Average closing levels and major market events">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  ${assets.join('\n  ')}
  ${tracking}
</head>`
      writeFileSync(resolve(base,'index.html'), head + '\n<body><div id="root"></div></body></html>\n')
    },
  }
}
