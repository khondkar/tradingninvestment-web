import { IndexDrawdown, IndexRecovery } from '../../components/research/IndexRiskSections'
import TradingLab from '../../components/research/TradingLab'
import { priceHistory } from '../annual-returns/priceHistory'
import raw from '../../data/market/sp500/daily.csv?raw'
import tail from '../../data/market/stock-sp500-tail.csv?raw'
import { date, quote } from './report'

// The later close-only records can extend drawdowns but cannot supply trading ranges.
const daily = raw.trim().split(/\r?\n/).slice(1).map(line => line.split(',').slice(0, 5))
const closes = daily.map(r => [r[0], r[4]])
for (const line of [...tail.trim().split(/\r?\n/).slice(1), quote.date + ',' + quote.close]) {
  const row = line.split(',')
  if (row[0] > closes.at(-1)![0]) closes.push(row)
}
const { risk } = priceHistory('Date,Close\n' + closes.map(row => row.join(',')).join('\n'), { fullPrecision: true })
const details = {
  prefix: 'sp500', name: 'S&P 500', shortName: 'S&P 500', risk,
  basis: <p>Daily index closes through {date(risk.through)} exclude dividends. Earlier history includes predecessor indexes before the S&amp;P 500 launched in 1957.</p>,
}
export function Drawdown() { return <IndexDrawdown {...details}/> }
export function Recovery() { return <IndexRecovery {...details}/> }

const candles = daily.filter(row => row[0] >= '1990-01-01')
const rows: [string, number][] = candles.map(r => [r[0], Number(r[4])])
const ranges = 'Date,Open,High,Low,Close\n' + candles.map(r => r.join(',')).join('\n')

export function Trading() {
  return <>
    <p className="mr-note">S&amp;P 500 price index · Daily trading ranges from {date(rows[0][0])} through {date(rows.at(-1)![0])}. Prices are in index points.</p>
    <TradingLab symbol="SP500" indexName="S&P 500" rows={rows} rangeCsv={ranges} source="https://finance.yahoo.com/quote/%5EGSPC/history/"/>
  </>
}
