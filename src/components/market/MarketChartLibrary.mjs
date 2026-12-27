import { createElement as h } from 'react'
import breadthCharts from './marketBreadthCharts.json' with { type: 'json' }

const origin = 'https://tradingninvestment.com'
const dowPage = '/100-years-dow-jones-industrial-average-djia-events-history-chart/'
// Preserve the original filenames, including the three periods in the 1941–1960 PNG.
export const dowCharts = [
  ['1920–1940', 'The 1929 crash', '2015/12/Dow-Jones-History-1920-to-1940-r43.jpg', 736, 606],
  ['1941–1960', 'The postwar rally', '2016/03/Dow-Jones-History-1941-to-1960-...png', 736, 362],
  ['1961–1980', 'The 1973–74 bear market', '2016/03/Dow-Jones-Industrial-Average-History-Chart-1961-to-1980.jpg', 2084, 1697],
  ['1981–1990', 'Black Monday', '2016/03/Dow-Jones-Industrial-Average-History-Chart-1981-to-1990.jpg', 2084, 1697],
  ['1991–2000', 'The dot-com boom', '2016/03/Dow-Jones-Industrial-Average-History-Chart-1991-to-2000.jpg', 736, 592],
].map(([years, label, file, width, height]) => ({
  years, label, src: '/wp-content/uploads/' + file, width, height, alt: 'Dow Jones Industrial Average, ' + years + '. ' + label + '.'
}))

export const returnCharts = [
  { label: 'Stock market historical returns', path: '/stock-market-historical-returns/',
    src: '/images/social/stock-market-historical-returns-og.png', width: 1536, height: 1024,
    alt: 'Dow Jones returns by year, with historical crashes and recoveries.' },
  { label: 'Average stock market return', path: '/average-stock-market-return/',
    src: '/images/social/average-stock-market-return-donut.png', width: 1200, height: 630,
    alt: 'Growth of $10,000 from 1872 to 2025 with price returns, reinvested dividends and inflation adjustment.' },
  { label: 'Nasdaq returns by year', path: '/nasdaq-historical-annual-returns/',
    src: '/images/social/nasdaq-returns-distribution.png', width: 1200, height: 630,
    alt: 'Nasdaq Composite annual price returns grouped by percentage range, 1972–2025.' },
]

function imagePath(src, directory) {
  return directory ? directory + src.split('/').pop() : src
}

export function MarketBreadthCharts({ directory }) {
  return h('details', { className: 'tni-breadth-files', 'data-no-chart-share': '' },
    h('summary', null, 'Download market breadth charts (PNG)'),
    h('p', null, 'December 24, 2026 snapshot. The sector chart uses 498 quoted stocks. The historical chart covers 503 listings.'),
    h('div', null, breadthCharts.map(({ src, alt, label }) => {
      const url = imagePath(src, directory)
      return h('a', { key: src, href: url, download: src.split('/').pop() },
        h('img', { src: url, alt, loading: 'lazy', width: 1200, height: 630 }), label + ' ↓')
    })))
}

export function MarketChartLibrary({ directory }) {
  const link = path => directory ? origin + path : path
  const picture = ({ src, alt, width, height }) => h('span', { className: 'tni-history-art' },
    h('img', { src: imagePath(src, directory), width, height, alt, loading: 'lazy', decoding: 'async' }))
  return h('section', { id: 'historical-charts', className: 'tni-history', 'aria-label': 'Historical market charts' },
    h('div', { className: 'tni-history-heading' },
      h('h2', null, 'The Dow through five eras'),
      h('a', { href: link(dowPage) }, '100-year Dow chart ↗')),
    h('div', { className: 'tni-history-eras' }, dowCharts.map(chart =>
      h('a', { key: chart.src, href: link(chart.src), target: '_blank', rel: 'noopener' },
        picture(chart), h('span', null, h('strong', null, chart.years), chart.label)))),
    h('h2', null, 'Stock market returns'),
    h('div', { className: 'tni-history-studies' }, returnCharts.map(chart =>
      h('a', { key: chart.src, href: link(chart.path) }, picture(chart),
        h('strong', null, chart.label, h('span', { 'aria-hidden': true }, ' ↗'))))))
}
