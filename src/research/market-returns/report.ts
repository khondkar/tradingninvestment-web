import annual from '../../data/charts/sp500AnnualReturns.json'
import dataset from '../../data/sp500-historical-return-methods.json'
import { completeYears, fromInception, holdingPeriods, rolling, summarize } from './math'

export const rows = dataset.data
export const complete = completeYears(rows)
export const start = complete[0].year
export const end = complete[complete.length - 1].year
export const latest = rows[rows.length - 1]
// The same after-close snapshot used by the annual S&P 500 research run.
// Total returns and CPI have their own through dates in the methods file.
export const quote = annual.latest_close
export const priceYtd = annual.current_year?.through_date === quote.date ? annual.current_year.return_pct : null
const marketDate = quote.date > latest.data_through ? quote.date : latest.data_through
export const nominal = summarize(complete, 'total_return')
export const real = summarize(complete, 'real_total_return')
export const price = summarize(complete, 'price_return')
export const annualFile = '/data/sp500-historical-return-methods.csv'
export const rollingFile = '/data/us-stock-market-rolling-returns.csv'
export const pageUrl = 'https://tradingninvestment.com/average-stock-market-return/'
export const pct = (n: number) => n.toFixed(n !== 0 && Math.abs(n) < 0.005 ? 4 : 2).replace('-', '−') + '%'
export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const date = (s: string) => s ? new Date(s + 'T00:00:00Z').toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
}) : 'pending'
export const fullSeries = fromInception(complete)
export const decadeSeries = rolling(complete, 10)
export const headline = `Average Stock Market Return Since ${start}`
export const hook = `What ${pct(nominal.mean)} Hides`
export const reportMetadata = {
  updated: marketDate > '2026-12-14' ? marketDate : '2026-12-14',
  title: `${headline} — ${hook}`,
  description: `U.S. stocks averaged ${pct(nominal.mean)} but compounded at ${pct(nominal.cagr)} a year. Compare price, total and real returns across ${decadeSeries.length} ten-year periods and see what dividends added.`,
}

export function rollingCsv() {
  const lines = ['holding_years,start_year,end_year,price_cagr_pct,total_cagr_pct,real_total_cagr_pct']
  for (const n of holdingPeriods) {
    for (const r of rolling(complete, n)) {
      lines.push([n, r.start, r.end, r.price_return.toFixed(6), r.total_return.toFixed(6), r.real_total_return.toFixed(6)].join(','))
    }
  }
  return lines.join('\n') + '\n'
}

export function historyCsv() {
  const lines = ['start_year,end_year,years_held,price_cagr_pct,total_cagr_pct,real_total_cagr_pct,price_usd,total_usd,real_start_year_usd,dividend_contribution_usd']
  for (const r of fullSeries) {
    const held = r.end - r.start + 1
    const rates = [r.price_return, r.total_return, r.real_total_return]
    const balances = rates.map(rate => 10000 * (1 + rate / 100) ** held)
    lines.push([r.start, r.end, held, ...rates.map(v => v.toFixed(6)),
      ...balances.map(v => v.toFixed(2)), (balances[1] - balances[0]).toFixed(2)].join(','))
  }
  return lines.join('\n') + '\n'
}
