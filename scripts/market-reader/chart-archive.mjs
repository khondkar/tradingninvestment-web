import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {esc} from './reader-shared.mjs'

// Fixed PNG exports of the public dashboards. Keep these URLs stable when
// market quotes change. The live download buttons still export the selected view.
const periods = {daily:'Daily', weekly:'Weekly', monthly:'Month to date', ytd:'Year to date'}
const heatmap = {
  'session-changes':'Premarket to close · Stocks that changed direction',
  'premarket-since-update':'Premarket price moves since the previous update',
  'regular-since-update':'Regular session price moves since the previous update',
}
for (const [key, period] of Object.entries({premarket:'Premarket', ...periods})) {
  heatmap[key+'-heatmap'] = period+' · Full S&P 500 heatmap'
  heatmap[key+'-highlights'] = period+' · Five biggest moves in each sector'
  heatmap[key+'-leaders'] = period+' · Sector leaders and laggards'
  heatmap[key+'-top5'] = period+' · Top five gainers and losers'
}

const sectors = {}
for (const [key, period] of Object.entries(periods)) {
  sectors[key+'-ring'] = period+' · S&P 500 sector breadth ring'
  sectors[key+'-distribution'] = period+' · Distribution of stock returns'
}
const charts = {
  overview: {
    'daily-breadth':'Regular session · S&P 500 breadth by sector',
    'daily-movers':'Regular session · Top ten gainers and losers',
    'premarket-breadth':'Premarket · S&P 500 breadth by sector',
    'premarket-movers':'Premarket · Top ten gainers and losers',
  },
  heatmap,
  'sector-health': {
    ...sectors,
    rankings:'How sector leadership changed across four periods',
    'all-return':'Equal-weight sector returns across four periods',
    'all-rank':'Sector rankings across four periods',
    'all-breadth':'Share of stocks advancing by sector across four periods',
  },
  'market-sentiment': {
    comparison:'TNI Core vs. AAII bull–bear spread',
    history:'TNI Core vs. AAII weekly history',
    'comparison-plus':'TNI Plus vs. AAII bull–bear spread',
    'history-plus':'TNI Plus vs. AAII weekly history',
    'comparison-expanded':'TNI Expanded vs. AAII bull–bear spread',
    'history-expanded':'TNI Expanded vs. AAII weekly history',
    breadth:'S&P 500 breadth · December 24',
    'breadth-previous':'S&P 500 breadth · December 23',
    'breadth-five':'S&P 500 breadth · Five-session price change',
    daily:'Daily advances and declines over five sessions',
    averages:'S&P 500 vs. its 20, 50, 100 and 200-day moving averages',
    bands:'S&P 500 and its 20-day Bollinger Bands',
    rotation:'Weekly rotation across 11 sector ETFs',
    funds:'Sector ETF returns across four periods',
    fed:'Federal Reserve decision and effective federal funds rate',
    curve:'US Treasury yield curve and the 10-year to 2-year spread',
    leaders:'Top 20 stocks by weekly relative strength',
    'leaders-month':'Top 20 stocks by monthly relative strength',
    'leaders-ytd':'Top 20 stocks by year-to-date relative strength',
    swings:'Market direction · first ±5% or the day 21 close',
    'tni-aaii-cnn':'TNI Core vs. AAII Investor Sentiment Survey and CNN Fear & Greed Index · 224-week study',
    'swings-first-5pct-63':'Market direction · first ±5% or the day 63 close',
    'swings-first-10pct-126':'Market direction · first ±10% or the day 126 close',
    'swings-forward-6m':'Historical predictions of six-month market direction',
    backtest:'Survey leadership changes · 2016 to March 2026',
    'backtest-all11':'Survey leadership changes · 2019 to March 2026',
    'backtest-later':'Survey leadership changes · August to December 2026',
  },
}

// The standalone sentiment report does not load the main React application.
function sentimentSharing(dist) {
  const manifest = JSON.parse(readFileSync(join(dist, '.vite/manifest.json'), 'utf8'))
  const entry = 'src/chart-sharing/sentiment.ts'
  const styles = new Set(), visited = new Set()
  function collect(key) {
    if (visited.has(key)) return
    visited.add(key)
    manifest[key].imports?.forEach(collect)
    manifest[key].css?.forEach(file => styles.add(file))
  }
  collect(entry)
  return [...styles].map(file => `<link rel="stylesheet" href="/${file}">`).join('') +
    `<script type="module" src="/${manifest[entry].file}"></script>`
}

export function installMarketChartArchives(dist) {
  for (const [group, entries] of Object.entries(charts)) {
    const page = join(dist, 'stock-market-today', group === 'overview' ? '' : group, 'index.html')
    const html = readFileSync(page, 'utf8')
    const links = Object.entries(entries).map(([slug, label]) => {
      const src = '/images/research/stock-market-today/' + group + '/' + slug + '.png'
      const png = readFileSync(join(dist, src))
      if (png.toString('hex', 0, 8) !== '89504e470d0a1a0a' || png.toString('ascii', 12, 16) !== 'IHDR') {
        throw new Error('Invalid chart PNG ' + src)
      }
      const width = png.readUInt32BE(16), height = png.readUInt32BE(20)
      return `<a href="${src}" download><img src="${src}" alt="${esc(label)}" width="${width}" height="${height}" loading="lazy" decoding="async" style="display:block;width:100%;height:auto">${esc(label)} ↓</a>`
    })
    // The exports already include attribution. Bypass the global PNG re-encoder.
    const archive = `<details id="market-chart-archive" data-no-chart-share><summary>Chart archive · December 2026 · ${links.length} PNGs</summary>
      <p>These are saved charts. Each image shows its own reporting period. Select a chart to download it.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:24px;align-items:start">${links.join('\n')}</div></details>`
    // All four pages retain this reference section after client startup.
    const marker = '<div class="ref-source">'
    let clean = html.replace(/<details id="market-chart-archive"[^>]*>[\s\S]*?<\/details>/, '')
    if (group === 'market-sentiment') {
      clean = clean.replace(/<!--chart-share-->[\s\S]*?<!--end-chart-share-->/, '')
        .replace('</head>', () => '<!--chart-share-->' + sentimentSharing(dist) + '<!--end-chart-share--></head>')
    }
    if (clean.split(marker).length !== 2) throw new Error('Missing or ambiguous chart archive position in ' + page)
    writeFileSync(page, clean.replace(marker, () => archive + marker))
  }
}
