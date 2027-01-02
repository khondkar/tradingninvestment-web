import {articleUrl} from './social'

// Chart boundaries include the plot, its scales and its legend, but no account or form areas.
const charts = [
  '.mmm-charts .tni-trade-summary', '.mmm-charts .tni-mc-panel',
  '.ap-chart', '.tp-chart', '.dow-adjust-chart', '.soxl-series', '.tr-bars', '.tl-figure',
  '.tni-trade-chart', '.tni-mc-chart', '.tni-comparison-figure', '.ac-plot', '.tni-nasdaq-chart', '.tni-monthly-chart-card',
  '.tni-monthly-heatmap', '.tni-leveraged-drawdown__chart', '.tni-dividend-explorer__chart',
  '.tni-drawdown-chart-shell', '.tni-iphone-chart-scroll', '.tni-brkb-events__bars',
  '.tni-chip-drawdowns__chart', '.ipo-chart-scroll', '.tni-hm-map', '.nas-dist-plot',
  '.mr-plot', '.mr-gap-chart', '.mr-examples', '.spy-doji-figure', '.doji-rc-figure',
  '.giants-view', '.chart-surface', '.bt-figure', '.bt-bars', '.bank-earnings-figure',
  '.nac-bars', '.ns26-chart', '.ns26-bars', '.jpm-bars', '.sector-bars', '.sec-chart',
  '.tni-monthly-bar-chart', '.bank-earnings-chart', '.tni-leveraged-drawdown__timeline',
  '.mh-graph', '.xu-lead-chart', '.tni-etf-visual', '.tni-mini-chart', '.pc-plot', '.upro-pair-chart', '.tni-heatmap-flat', '[data-tni-chart]',
].join(',')
const media = '.tni-r-share-study img,svg,canvas,figure img,article img,main img,[role="img"]'
const skip = 'a,button,header.site-header,footer,aside[role="dialog"],dialog,.tni-chart-tools,.tni-r-study,.tni-r-hub-card,.tq-film,.video-figure,.tower-video,.bt-video,.tni-r-company-list'
const chartImage = /chart|graph|history|returns|drawdown|recovery|price|growth|crash|forecast|backtest|comparison|balance|candlestick|performance|market.cap|bear market|nasdaq|index|portfolio|annual|dividend|earnings|recession|study-og|rebound-og/i
const ignoreImage = /headshot|portrait|avatar|logo|youtube|ytimg|thumbnail|kamal|profile|flag-|\/icons?\/|\.gif($|\?)/i

export type Chart = { visual: Element; anchor: Element }
export const candidates = charts + ',' + media

export function target(node: Element): Chart | undefined {
  // Articles with their own export controls also own their linked chart images.
  if (node.closest('[data-no-chart-share]')) return
  // Custom export rows render their own tools and use the original PNG.
  if (node.closest('.mc-figure,.mmm-story,.tni-invest,.tower-data>figure,.tni-mini-share-panel,[data-embed-chart]')) return
  if (node.closest('.ap')?.querySelector('[data-native-png]')) return
  if (node.closest('.ap')?.querySelector('.s-tools')) return
  const study = node.closest('.tni-r-share-study > a')
  if (study && node instanceof HTMLImageElement) return {visual:node,anchor:study}
  if (node instanceof HTMLImageElement) {
    const link=node.closest('figure a[href]')
    if (link && !link.closest(charts) && /\.(jpe?g|png|webp|svg)$/i.test(link.getAttribute('href') || '') &&
        !ignoreImage.test(node.src) && new URL(node.src,location.href).origin===location.origin)
      return {visual:node,anchor:link}
  }
  if (node.closest(skip) || node.closest('svg svg')) return
  const wrapper = node.closest(charts)
  if (wrapper && wrapper !== node) return
  let visual = node
  if (!wrapper) {
    if (node.closest('svg') && !(node instanceof SVGSVGElement)) return
    if (node instanceof SVGSVGElement) {
      const box = node.viewBox.baseVal
      if (box.width && (box.width < 180 || box.height < 80)) {
        if (node.getBoundingClientRect().width < 210) return
      }
      if (!box.width && node.width.baseVal.value < 210) return
      if (node.matches('.tni-home-globe,.tq-trace,.mr-watermark,.ed-spark,.orbit-dial')) return
      // D3 removes all children of the plot host on redraw. Keep the toolbar outside it.
      if (node.parentElement?.tagName === 'DIV' && node.parentElement.childElementCount === 1 &&
          node.parentElement.id !== 'root') visual = node.parentElement
    } else if (node instanceof HTMLImageElement) {
      const label = node.alt + ' ' + node.getAttribute('src')
      if (ignoreImage.test(label) || (!node.closest('figure') && !chartImage.test(label)) ||
          new URL(node.src,location.href).origin !== location.origin ||
          (node.naturalWidth && node.naturalWidth < 250)) return
    } else if (node instanceof HTMLCanvasElement) {
      if (node.width < 250 || node.height < 100) return
    } else if (node.getAttribute('role') !== 'img' || !chartImage.test(node.getAttribute('aria-label') || '') ||
        node.closest('table,svg') || node.querySelector('svg,canvas')) return
  }
  if (visual.parentElement?.closest(charts) || visual.closest('a,button,dialog')) return
  const host = visual.closest('.ap-grid,.tni-monthly-heatmap-scroll,.tni-iphone-chart-scroll,.ipo-chart-scroll,.mr-window')
  const anchor = visual.closest('.tni-trade-display') || host || visual.closest('picture') || visual
  return { visual, anchor }
}

const clean = (s?: string | null) => (s || '').replace(/\s+/g, ' ').trim()
export function chartInfo(el: Element) {
  const card = el.closest<HTMLAnchorElement>('.tni-r-share-study > a')
  const section = el.closest('section,article,figure')
  const chartLabel = el.getAttribute('aria-label') || el.querySelector('svg[aria-label]')?.getAttribute('aria-label')
  const caption = el.querySelector('figcaption strong,h3')?.textContent
  // The XLU study contains several charts under different headings.
  const localHeading = el.matches('.xu-lead-chart') ? el.previousElementSibling : null
  const heading = localHeading?.matches('h2,h3') ? localHeading :
    section?.querySelector('h2,h3') || section?.parentElement?.closest('section')?.querySelector('h2,h3')
  const subject = clean(document.querySelector('h1')?.textContent) || document.title.split('|')[0].trim()
  const prefix = document.querySelector('.ap[data-symbol]')?.getAttribute('data-symbol') || subject.match(/\(([A-Z.]{1,6})\)/)?.[1]
  const strategy=el.closest('.tni-trade-lab')?.getAttribute('data-strategy')
  const simulation = chartLabel?.replace('Simulated cumulative return. ','').replace(', 10th to 90th percentile ', ' · 10th–90th percentile ')
  const titleForSimulation=el.matches('.tni-mc-chart,.tni-mc-panel') && strategy && simulation && 'Monte Carlo · '+strategy+'\n'+simulation
  const titleForStats=el.matches('.tni-trade-summary') && strategy && strategy+' · Trading results'
  const label = titleForSimulation || titleForStats || card?.querySelector('h3')?.textContent || el.getAttribute('data-tni-chart') || (el.matches('.tr-bars,.dow-adjust-chart') && caption) ||
    chartLabel?.split(', use arrow keys')[0] || heading?.textContent || (el instanceof HTMLImageElement && el.alt) || subject
  const title = titleForSimulation || clean(label).replace(/[.]$/,'')
  const titleText = prefix && !title.includes(prefix) ? prefix+' · '+title : title
  const mmmSource = el.closest('.mmm-charts') && (
    el.matches('.dow-exposure') ? 'ETF weights as dated · Stock Alarm and Stock Analysis' :
    el.matches('.dv-sheet') ? 'Source · Stock Analysis · Forward earnings are estimates.' :
    el.matches('.ap-chart,.tp-chart,.tni-trade-chart,.tni-trade-summary') ? 'Source · Yahoo Finance · Prices exclude cash dividends.' :
    el.matches('.dow-adjust-chart') ? 'Source · Yahoo Finance · Dividends reinvested'+(el.closest('#mmm-inflation-adjusted-return')?' · CPI-U via FRED':'') :
    el.matches('.curve,.tq-scroll') ? 'Source · TNI calculations from historical prices and adjusted closes' : '')
  const note = mmmSource || (el.matches('.tni-mc-chart,.tni-mc-panel') ? 'Simulated outcomes from past trades. Results depend on the selected settings and exclude fees and taxes.'
    : el.matches('.tl-figure') ? 'Historical or simulated portfolio outcomes depend on the selected assumptions.' : '')
  const fragment = el.closest('[data-tqqq-panel]')?.querySelector(':scope > section[id]')?.id ||
    el.closest('section[id],article[id],figure[id]')?.id
  const url = articleUrl()
  url.pathname = card?.pathname || el.closest('[data-chart-route]')?.getAttribute('data-chart-route') || url.pathname
  if (!card && fragment && /^[a-z][a-z0-9_-]{1,95}$/i.test(fragment)) url.hash = fragment
  const slug = titleText.replace(/[^\w]+/g,'-').slice(0,82).replace(/^-|-$/g,'') || 'Research'
  return { title:titleText, note, url:url.href, fileName:'TNI-'+slug+'.png' }
}
export type ChartInfo = ReturnType<typeof chartInfo>
