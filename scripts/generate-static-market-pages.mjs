import {renderMarketPages} from './market-reader/reader-markets.mjs'
import {installMarketChartArchives} from './market-reader/chart-archive.mjs'
import {refCss} from './market-reader/reader-shared.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const origin = 'https://tradingninvestment.com'

const dashboards = await renderMarketPages(root, {
  '/stock-market-today/': 'Overview',
  '/stock-market-today/heatmap/': 'Heatmap',
  '/stock-market-today/sector-health/': 'Sector-Health',
})
const pages = [
  {
    path: '/stock-market-today/',
    title: 'Stock Market Today: S&P 500, Stock Movers & Market Trends | TradingNInvestment',
    description: 'Follow the stock market today with S&P 500 performance, major market indexes, top stock gainers and losers, market breadth, S&P 500 heatmap, sector performance and upcoming earnings.',
  },
  {
    path: '/stock-market-today/heatmap/',
    title: 'S&P 500 Heatmap Today | TradingNInvestment',
    description: 'Scan the S&P 500 heatmap for daily gainers and losers. Compare sectors and select a stock to see its price, percentage change and industry.',
  },
  {
    path: '/stock-market-today/sector-health/',
    title: 'Stock Market Sector Health Today | TradingNInvestment',
    description: 'Compare S&P 500 sector performance today, this week, this month and year to date. Check market breadth to see how many stocks are moving together.',
  },
  {
    path: '/stock-market-today/earnings-calendar/',
    title: 'S&P 500 Earnings Calendar, EPS & Stock Returns | TradingNInvestment',
    description: 'Search S&P 500 earnings dates and reporting times. Compare EPS estimates with results, see earnings surprises and check stock returns one and five sessions later.',
  },
]

const escapeHtml = (value) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;')

function earningsPreview() {
  const file = path.join(root, 'src/data/market-today/earnings-calendar.json')
  const { earnings, as_of, through } = JSON.parse(fs.readFileSync(file, 'utf8'))
  const upcoming = earnings.filter(e => e.report_date >= as_of && e.actual_eps == null)
  const results = earnings.filter(e => e.actual_eps != null).reverse()
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
  const eps = value => value == null ? '—' : money.format(value)
  const pct = value => value == null ? '—' : value.toFixed(2) + '%'
  const times = { 'pre-market': 'Before open', 'post-market': 'After close', unspecified: 'Unspecified' }
  function table(title, list, reported) {
    const body = list.slice(0, 12).map(e => {
      const cells = [e.report_date, e.ticker, e.company, times[e.timing], eps(e.eps_estimate)]
      if (reported) cells.push(eps(e.actual_eps), pct(e.surprise), pct(e.prices?.day1?.change), pct(e.prices?.day5?.change))
      return '<tr>' + cells.map(cell => '<td>' + escapeHtml(cell) + '</td>').join('') + '</tr>'
    }).join('')
    return '<section><h2>' + title + '</h2><div style="overflow:auto"><table><thead><tr>' +
      '<th>Date</th><th>Ticker</th><th>Company</th><th>Time (ET)</th><th>Est. EPS</th>' +
      (reported ? '<th>Actual EPS</th><th>Surprise</th><th>1-day return</th><th>5-day return</th>' : '') +
      '</tr></thead><tbody>' + body + '</tbody></table></div></section>'
  }
  return '<p>Updated ' + escapeHtml(as_of) + ' · Schedule through ' + escapeHtml(through) + '</p>' +
    table('Upcoming earnings', upcoming, false) + table('Recently reported earnings', results, true) +
    '<p>Nasdaq provides earnings dates, estimates and results. Dates may change. Price returns use Yahoo Finance closes from the report date to one and five trading sessions later, excluding dividends.</p>'
}

for (const page of pages) {
  const canonical = origin + page.path
  const replacements = [
    [/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(page.title)}</title>`],
    [/(<meta\s+name="description"\s+content=")[^"]*("\s*\/>)/, `$1${escapeHtml(page.description)}$2`],
    [/(<meta\s+property="og:title"\s+content=")[^"]*("\s*\/>)/, `$1${escapeHtml(page.title)}$2`],
    [/(<meta\s+property="og:description"\s+content=")[^"]*("\s*\/>)/, `$1${escapeHtml(page.description)}$2`],
    [/(<meta\s+property="og:url"\s+content=")[^"]*("\s*\/>)/, `$1${canonical}$2`],
    [/(<meta\s+property="og:type"\s+content=")[^"]*("\s*\/>)/, '$1website$2'],
    [/(<meta\s+name="twitter:title"\s+content=")[^"]*("\s*\/>)/, `$1${escapeHtml(page.title)}$2`],
    [/(<meta\s+name="twitter:description"\s+content=")[^"]*("\s*\/>)/, `$1${escapeHtml(page.description)}$2`],
    [/(<link\s+rel="canonical"\s+href=")[^"]*("\s*\/>)/, `$1${canonical}$2`],
  ]

  let html = template
  if (page.path === '/stock-market-today/sector-health/') {
    // Sector Health charts are shared as individual PNGs.
    html = html
      .replace(/<meta\b[^>]*\b(?:property|name)=["'](?:og|twitter):image(?::[^"']+)?["'][^>]*>/gi, '')
      .replace(/(<meta\b[^>]*\bname="twitter:card"[^>]*\bcontent=")summary_large_image(")/i, '$1summary$2')
  }

  for (const [pattern, replacement] of replacements) {
    if (!pattern.test(html)) {
      throw new Error(`Missing metadata in ${page.path}: ${pattern}`)
    }
    html = html.replace(pattern, replacement)
  }


  // Static, crawlable content for visitors and search engines without JS.
  // React uses createRoot() for these routes and replaces this shell.
  const headings = {
    '/stock-market-today/':
      'Stock Market Today — S&P 500, Market Movers and Trends',
    '/stock-market-today/heatmap/':
      'S&P 500 Stock Components Heatmap Today',
    '/stock-market-today/sector-health/':
      'Stock Market Sector Health Today',
    '/stock-market-today/earnings-calendar/':
      'S&P 500 Earnings Calendar',
  }

  const links = [
    ['/stock-market-today/', 'Stock Market Today'],
    ['/stock-market-today/heatmap/', 'S&P 500 Heatmap'],
    ['/stock-market-today/sector-health/', 'Sector Health'],
    ['/stock-market-today/earnings-calendar/', 'Earnings Calendar'],
  ]

  const navigation = links.map(([href, label]) =>
    `<a href="${href}">${escapeHtml(label)}</a>`
  ).join(' ')


  const marketGuides = {
    '/stock-market-today/': {
      title: 'How to Use Stock Market Today',
      intro: 'Start with major market benchmarks, then examine stock movers and market breadth to understand whether the trading session is broadly strong, weak, or mixed.',
      topics: [
        ['Follow Major Market Benchmarks', 'Compare SPY, QQQ, DIA and IWM to assess large-cap, technology-heavy, blue-chip and small-cap performance. Use VIX to understand expected market volatility.'],
        ['Identify Today’s Leaders and Laggards', 'Review the S&P 500 top gainers and losers to identify stocks experiencing the largest daily price changes.'],
        ['Evaluate Market Breadth', 'Compare advancing and declining stocks to see whether market participation is widespread or concentrated.'],
        ['Explore Sector Leadership', 'Use the S&P 500 Heatmap to explore individual stocks and Sector Health to compare daily, weekly, monthly and year-to-date sector performance.'],
        ['Follow Upcoming Earnings', 'Explore the Earnings Calendar to identify upcoming company reports and potential market-moving events.'],
      ],
      note: 'Check the displayed update time and stock coverage. Market data may be delayed.',
    },

    '/stock-market-today/heatmap/': {
      title: 'How to Read the S&P 500 Heatmap',
      intro: 'Explore daily stock performance across the S&P 500. The heatmap helps identify market leaders, laggards, and concentrations of strength or weakness.',
      topics: [
        ['Understand the Colors', 'Green indicates positive price performance, while red indicates negative performance. Stronger color intensity generally represents larger price changes.'],
        ['Explore Individual Stocks', 'Hover over any stock tile to view its ticker symbol, latest available stock price, price change, sector, and industry.'],
        ['Identify Market Trends', 'Compare stocks within sectors to identify broad market participation or concentrated leadership. Look for clusters of advancing and declining companies.'],
      ],
      note: 'Market data may be delayed. Price movements do not constitute investment recommendations.',
    },
    '/stock-market-today/sector-health/': {
      title: 'How to Interpret Sector Health',
      intro: 'Compare S&P 500 sector leadership across four time horizons to understand daily performance and longer-term market rotation.',
      topics: [
        ["What's Happening Today — Daily Performance", "Identify which sectors are leading and lagging during today's trading session."],
        ['Short-Term Sector Leadership — Weekly Performance', 'Compare sector returns for the week to identify short-term leaders and laggards.'],
        ['Medium-Term Sector Leadership — Monthly Performance', 'Examine monthly returns to identify sustained sector strength, weakness, and potential rotation.'],
        ['Long-Term Sector Leadership — Year-to-Date Performance', 'Compare returns since the beginning of the calendar year to identify longer-term sector leaders and laggards.'],
        ['Compare the Four Horizons', 'Leadership across multiple periods may indicate more persistent momentum than strength limited to a single trading session.'],
      ],
      note: 'Sector rankings depend on the selected performance period. Past performance does not guarantee future results.',
    },
  }

  const marketGuide = marketGuides[page.path]

  const marketGuideHtml = marketGuide
    ? `<section aria-label="${escapeHtml(marketGuide.title)}">
        <h2>${escapeHtml(marketGuide.title)}</h2>
        <p>${escapeHtml(marketGuide.intro)}</p>
        ${marketGuide.topics.map(([heading, description]) =>
          `<section><h3>${escapeHtml(heading)}</h3><p>${escapeHtml(description)}</p></section>`
        ).join('')}
        <p>${escapeHtml(marketGuide.note)}</p>
      </section>`
    : ''

  const staticBody = `
    <div class="site">
      <main class="stock-market-today-page">
        <nav aria-label="Stock Market Today">${navigation}</nav>
        <section class="market-today-hero">
          <h1>${escapeHtml(headings[page.path])}</h1>
          <p>${escapeHtml(page.description)}</p>
        </section>
        ${marketGuideHtml}
        ${page.path === '/stock-market-today/earnings-calendar/' ? earningsPreview() : ''}
      </main>
    </div>
  `

  // Replace only the prerendered homepage root content.
  // Preserve the root opening tag, closing tag, and script assets.
  const rootStart = html.indexOf('<div id="root"')
  const bodyEnd = html.lastIndexOf('</body>')
  const rootClose = html.lastIndexOf('</div>', bodyEnd)

  if (rootStart === -1 || rootClose === -1 || rootClose <= rootStart) {
    throw new Error(`Cannot identify complete homepage root: ${page.path}`)
  }

  const rootOpenEnd = html.indexOf('>', rootStart) + 1
  const rootOpen = html.slice(rootStart, rootOpenEnd)

  html =
    html.slice(0, rootStart) +
    rootOpen +
    staticBody +
    '</div>' +
    html.slice(rootClose + '</div>'.length)

  const rendered = dashboards.get(page.path)
  if (rendered) {
    const headEnd=html.indexOf('</head>')
    const head=html.slice(0,headEnd)
      .replace(/<title>[^<]*<\/title>|<meta\b[^>]*(?:name|property)=["'](?:description|twitter:[^"']*|og:[^"']*)["'][^>]*>|<link\b[^>]*rel="canonical"[^>]*>|<script type="application\/ld\+json">[\s\S]*?<\/script>/gi,'')
    html=head+rendered.meta+'<style>'+refCss+'</style>'+html.slice(headEnd)
    html=html.replace(staticBody,()=>rendered.html)
    if(!html.includes('id="market-reference"'))throw Error('Missing static market data '+page.path)
    const file=path.join(dist,page.path.slice(1),'index.html')
    fs.mkdirSync(path.dirname(file),{recursive:true})
    fs.writeFileSync(file,html)
    continue
  }
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: headings[page.path],
    description: page.description,
    url: canonical,
    isPartOf: {
      '@type': 'WebSite',
      name: 'TradingNInvestment',
      url: origin + '/',
    },
  }

  html = html.replace(
    '</head>',
    `<script type="application/ld+json">${JSON.stringify(schema)}</script>\n</head>`
  )

  if (!html.includes(`<h1>${escapeHtml(headings[page.path])}</h1>`)) {
    throw new Error(`Missing market-page heading: ${page.path}`)
  }

  const destination = path.join(dist, page.path.slice(1), 'index.html')
  fs.mkdirSync(path.dirname(destination), { recursive: true })
  fs.writeFileSync(destination, html)
}

installMarketChartArchives(dist)
console.log(`TNI static market page metadata generated: ${pages.length}`)
