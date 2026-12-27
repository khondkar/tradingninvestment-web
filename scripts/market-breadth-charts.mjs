import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MarketBreadthCharts, MarketChartLibrary } from '../src/components/market/MarketChartLibrary.mjs'

// Only the first image is the share card. Both are downloadable chart assets.
const charts = JSON.parse(readFileSync(new URL('../src/components/market/marketBreadthCharts.json', import.meta.url), 'utf8'))
export const breadthImages = charts.map(chart => 'https://tradingninvestment.com' + chart.src)
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

export const breadthMeta = `<meta property="og:image" content="${breadthImages[0]}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escape(charts[0].alt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${breadthImages[0]}" />
    <meta name="twitter:image:alt" content="${escape(charts[0].alt)}" />`

export const historyCss = readFileSync(new URL('../src/components/market/MarketChartLibrary.css', import.meta.url), 'utf8')
export const breadthDownloads = directory => renderToStaticMarkup(createElement(MarketBreadthCharts, { directory }))
export const historyLibrary = directory => renderToStaticMarkup(createElement(MarketChartLibrary, { directory }))
