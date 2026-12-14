import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const origin = 'https://tradingninvestment.com'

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
    title: 'Stock Market Earnings Calendar | TradingNInvestment',
    description: 'Check the TNI earnings calendar for upcoming company reports and recent results. Find the stocks reporting this week and review their earnings dates.',
  },
]

const escapeHtml = (value) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;')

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
      'Stock Market Earnings Calendar',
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

console.log(`TNI static market page metadata generated: ${pages.length}`)
