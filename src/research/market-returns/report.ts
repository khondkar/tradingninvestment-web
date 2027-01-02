import type { AnnualReturnsCalculationDataset } from '../annual-returns/calculations'
import annual from '../../data/charts/sp500AnnualReturns.json'
import dataset from '../../data/sp500-historical-return-methods.json'
import { completeYears, fromInception, holdingPeriods, median, rolling, summarize } from './math'

export const rows = dataset.data
export const complete = completeYears(rows)
export const start = complete[0].year
export const end = complete[complete.length - 1].year
export const latest = rows[rows.length - 1]
// The same after-close snapshot used by the annual S&P 500 research run.
// Total returns and CPI have their own through dates in the methods file.
export const quote = annual.latest_close
const snapshot: AnnualReturnsCalculationDataset = annual
export const priceYtd = snapshot.current_year?.through_date === quote.date ? snapshot.current_year.return_pct : null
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
export const coverage = `${start}–present`
export const headline = `Average Stock Market Return (${coverage})`
export const hook = `What ${pct(nominal.mean)} Hides`
export const reportMetadata = {
  updated: marketDate > '2026-12-27' ? marketDate : '2026-12-27',
  title: `${headline} — ${hook}`,
  description: `${pct(nominal.cagr)} a year, or ${pct(real.cagr)} after inflation. See U.S. stock returns with dividends reinvested over the last 150+ years (${coverage}). Why was the average ${pct(nominal.mean)}?`,
}

// Use the same full-year windows in the visible table and the downloadable data.
const windows = holdingPeriods.map(years => ({ years, periods: years === 10 ? decadeSeries : rolling(complete, years) }))
// The calculator keeps its six original presets. The loss chart fills every
// intermediate horizon using the same validated series and calculations.
export const holdingResults = Array.from({length:30}, (_, i) => {
  const years = i + 1
  return windows.find(w => w.years === years) ?? { years, periods: rolling(complete, years) }
}).map(({ years, periods }) => ({
  periods,
  years, count: periods.length,
  medianTotal: median(periods.map(p => p.total_return)),
  nominalLosses: periods.filter(p => p.total_return < 0).length,
  realLosses: periods.filter(p => p.real_total_return < 0).length,
  worstReal: periods.reduce((worst, p) => p.real_total_return < worst.real_total_return ? p : worst),
}))
const worstDecade = holdingResults.find(r => r.years === 10)!.worstReal
const lastDecade = decadeSeries[decadeSeries.length - 1]
const inflationLosses = decadeSeries.filter(r => r.total_return > 0 && r.real_total_return < 0)
const decadeBalance = (rate: number) => money(10000 * (1 + rate / 100) ** 10)
export const returnQuestions = [
  {
    question: 'What was the average annual U.S. stock market return?',
    answer: `With dividends reinvested, the arithmetic average was ${pct(nominal.mean)} across ${complete.length} complete calendar years. A single investment compounded at ${pct(nominal.cagr)} a year, or ${pct(real.cagr)} after inflation. The ${coverage} series shows year-to-date figures separately.`,
  },
  {
    question: 'What did $10,000 grow to over the last full decade?',
    answer: `Over the most recent ten complete calendar years, $10,000 grew to ${decadeBalance(lastDecade.price_return)} from price changes alone and ${decadeBalance(lastDecade.total_return)} with dividends reinvested. After inflation, the latter bought what ${decadeBalance(lastDecade.real_total_return)} bought at the start.`,
  },
  {
    question: 'How often did a ten-year gain fail to keep up with inflation?',
    answer: `In ${inflationLosses.length} of ${decadeSeries.length} overlapping ten-year periods, an investor ended with more dollars but less purchasing power. The calculation includes reinvested dividends and excludes taxes and fees.`,
  },
  {
    question: 'Which ten years were hardest on purchasing power?',
    answer: `The lowest annualized real return was ${pct(worstDecade.real_total_return)} over ${worstDecade.start}–${worstDecade.end}. A $10,000 investment finished with ${decadeBalance(worstDecade.real_total_return)} in starting-year dollars, even with dividends reinvested.`,
  },
  {
    question: 'How much of the long-term return came from price changes alone?',
    answer: `Prices compounded at ${pct(price.cagr)} a year across all complete years. With dividends reinvested, the compound rate was ${pct(nominal.cagr)}. The ${(nominal.cagr - price.cagr).toFixed(2)} percentage point difference includes growth on reinvested dividends.`,
  },
  {
    question: 'How can the data begin in 1872 if the S&P 500 launched in 1957?',
    answer: 'TNI uses reconstructed U.S. stock returns and predecessor benchmarks for the early years. The full series describes the history of U.S. stocks. The modern S&P 500 began on March 4, 1957.',
  },
  {
    question: 'Why can the year-to-date return after inflation have an earlier date?',
    answer: 'Stock indexes close each trading day. Consumer prices are published monthly. TNI matches the market return to the latest available inflation month and shows each observation date in the dashboard.',
  },
]

export function rollingCsv() {
  const lines = ['holding_years,start_year,end_year,price_cagr_pct,total_cagr_pct,real_total_cagr_pct']
  for (const { years: n, periods } of windows) {
    for (const r of periods) {
      lines.push([n, r.start, r.end, r.price_return.toFixed(6), r.total_return.toFixed(6), r.real_total_return.toFixed(6)].join(','))
    }
  }
  return lines.join('\n') + '\n'
}

export function historyCsv(amount = 10000) {
  const lines = ['start_year,end_year,years_held,price_cagr_pct,total_cagr_pct,real_total_cagr_pct,price_usd,total_usd,real_start_year_usd,dividend_contribution_usd']
  const balances = [amount, amount, amount]
  for (const r of fullSeries) {
    const held = r.end - r.start + 1
    const rates = [r.price_return, r.total_return, r.real_total_return]
    const observation = complete[held-1]
    balances[0] *= 1 + observation.price_return / 100
    balances[1] *= 1 + observation.total_return / 100
    balances[2] *= 1 + observation.real_total_return / 100
    lines.push([r.start, r.end, held, ...rates.map(v => v.toFixed(6)),
      ...balances.map(v => v.toFixed(2)), (balances[1] - balances[0]).toFixed(2)].join(','))
  }
  return lines.join('\n') + '\n'
}
