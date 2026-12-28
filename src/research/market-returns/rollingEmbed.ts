import { defaultAmount, parseAmount } from './amount'
import { holdingPeriods } from './math'
import { complete, pageUrl, start } from './report'
import { metrics, type Mode, type RollingChart, type Selection } from './rollingChart'

export const defaultPeriod = 'all' as const

export type ChartView = {
  period: number | 'all'
  mode: Mode
  pick: Selection
  amount?: number
  barsView?: boolean
}

export function embedView(query: string): ChartView {
  const params = new URLSearchParams(query)
  const value = params.get('years')
  const period = holdingPeriods.find(n => String(n) === value) ?? defaultPeriod
  const mode = metrics.find(m => m.key === params.get('view'))?.key ?? 'all'
  const year = Number(params.get(period === 'all' ? 'end' : 'start'))
  const latest = complete.length - (period === 'all' ? 1 : period)
  const index = year - start
  const view = params.get('plot') === 'bars' ? { barsView: true } : {}
  const amount = parseAmount(params.get('amount') ?? '')
  return { period, mode, ...view, ...(amount === null ? {} : {amount}), pick: Number.isInteger(index) && index >= 0 && index < latest ? index : 'Latest' }
}

export function embedInfo(chart: RollingChart) {
  const url = new URL('embed/chart.html', pageUrl)
  url.searchParams.set('years', chart.full ? 'all' : String(chart.length))
  url.searchParams.set(chart.full ? 'end' : 'start', String(chart.yearAt(chart.index)))
  if (chart.mode !== 'all') url.searchParams.set('view', chart.mode)
  if (chart.amount !== defaultAmount) url.searchParams.set('amount', String(chart.amount))
  if (chart.barsView) url.searchParams.set('plot', 'bars')
  const title = 'U.S. stock market returns, ' + chart.label(chart.index) + ' | TradingNInvestment'
  const src = url.href.replaceAll('&', '&amp;')
  // A publisher's article column can be much narrower than the browser.
  // Size to that column, with the height attribute as a fallback.
  const code = `<div style="container-type:inline-size">
  <iframe src="${src}" title="${title}" width="100%" height="1200" style="display:block;width:100%;height:clamp(995px, 1450px - 37cqw, 1200px);border:0" loading="lazy"></iframe>
</div>`
  return { href: url.href, code, article: pageUrl + url.search + '#rolling-returns', title }
}
