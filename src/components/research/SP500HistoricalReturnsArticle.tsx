import type { AnnualReturnsArticleStatistics } from '../../research/annual-returns/articleCalculations'
import type { CompletedPeriodReturn } from '../../research/annual-returns/calculations'
import { formatReturn } from '../../research/annual-returns/pageShared'
import './SP500HistoricalReturnsArticle.css'

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
})
const balance = (returnPct: number) => dollars.format(10_000 * (1 + returnPct / 100))

type Props = {
  periods: CompletedPeriodReturn[]
  statistics: AnnualReturnsArticleStatistics
}

export default function SP500HistoricalReturnsArticle({ periods, statistics }: Props) {
  const { completedYears, negativeCount, negativeAverageReturnPct } = statistics
  const five = periods.find(period => period.years === 5)
  const first = five && completedYears.find(row => row.year === five.startYear)
  const second = five && completedYears.find(row => row.year === five.startYear + 1)

  return (
    <article className="sp500-research-article sp500-period-study" aria-labelledby="tni-search-ai-context">
      <h2 id="tni-search-ai-context">What $10,000 grew to in the S&amp;P 500</h2>
      <p>
        The average gives each year equal weight. The compound annual growth rate (CAGR) is the
        steady yearly return that would turn $10,000 into the ending balance.
      </p>
      <table>
        <caption>Price growth through December {completedYears.at(-1)!.year}, excluding dividends</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Average year</th>
            <th scope="col">CAGR</th>
            <th scope="col">Ending value</th>
          </tr>
        </thead>
        <tbody>
          {periods.filter(period => period.years > 1).map(period => (
            <tr key={period.years}>
              <th scope="row">{period.years} years<small>{period.startYear}–{period.endYear}</small></th>
              <td>{formatReturn(period.arithmeticMeanPct)}</td>
              <td>{formatReturn(period.annualizedReturnPct)}</td>
              <td>{balance(period.cumulativeReturnPct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {first && second && (
        <p>
          The five-year investment began with returns of {formatReturn(first.value)} in {first.year} and{' '}
          {formatReturn(second.value)} in {second.year}. By the time the three-year investment began,
          the original $10,000 was worth{' '}
          <strong>{dollars.format(10_000 * (1 + first.value / 100) * (1 + second.value / 100))}</strong>.
          Both investments then earned the same returns over the final three years.
        </p>
      )}
      {negativeAverageReturnPct !== null && negativeAverageReturnPct > -100 && (
        <>
          <h3>How much did it take to recover from an average loss?</h3>
          <p>
            From {completedYears[0].year} through {completedYears.at(-1)!.year}, the index fell in{' '}
            {negativeCount} of {completedYears.length} calendar years. The average decline in those years
            was {Math.abs(negativeAverageReturnPct).toFixed(2)}%. That loss would leave {balance(negativeAverageReturnPct)} of
            a $10,000 investment. Getting back to $10,000 would take a{' '}
            <strong>{(-100 * negativeAverageReturnPct / (100 + negativeAverageReturnPct)).toFixed(2)}% gain</strong>.
          </p>
        </>
      )}
      <a href="/average-stock-market-return/#rolling-returns">Compare returns with dividends and inflation →</a>
    </article>
  )
}
