import prices from '../../data/charts/dowHistoricalPrices.json'
import { calculateCompletedPeriodReturn } from '../../research/annual-returns/calculations'
import annual from '../../data/charts/dowAnnualReturns.json'

function trailingReturns() {
  const latest = prices.data.findLast(row => row.frequency === 'monthly')
  if (!latest) return []
  const through = new Date(latest.date + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  })
  const periods = [1, 3, 5, 10, 20].flatMap(years => {
    const month = String(Number(latest.date.slice(0, 4)) - years) + latest.date.slice(4, 7)
    const start = prices.data.find(row => row.frequency === 'monthly' && row.date.startsWith(month))
    if (!start) return []
    const factor = latest.close / start.close
    const change = ((factor - 1) * 100).toFixed(2)
    const cagr = ((factor ** (1 / years) - 1) * 100).toFixed(2)
    return [years === 1 ? '1 year, ' + change + '%' : years + ' years, ' + cagr + '% a year (' + change + '% cumulative)']
  })
  return periods.length ? [{
    question: 'What were the Dow’s trailing returns through ' + through + '?',
    answer: 'These price returns end at the latest completed month-end. ' + periods.join(' · ') + '.',
  }] : []
}

const { summary } = annual
const fullPeriod = calculateCompletedPeriodReturn(annual, summary.completed_years_analyzed)

export const dowFaq = [
  ...(fullPeriod ? [{
    question: 'What is the Dow’s average annual return?',
    answer: `From ${fullPeriod.startYear} through ${fullPeriod.endYear}, the Dow’s average annual price return was ${summary.average_annual_return_pct.toFixed(2)}%. Over the same period, its compound annual growth rate was ${fullPeriod.annualizedReturnPct.toFixed(2)}%. The difference reflects how gains and losses compound.`,
  }] : []),
  ...trailingReturns(),
  {
    question: 'Do the Dow’s yearly returns include dividends?',
    answer: 'Price Return tracks the index level. Total Return includes reinvested dividends from 1929 onward. Real Return shows how inflation affected purchasing power.',
  },
  {
    question: 'Why do total and real returns sometimes end earlier than price returns?',
    answer: 'The closing level updates after each trading day. The adjusted series ends at the latest month with both dividend and inflation data.',
  },
  {
    question: 'Which download includes inflation and dividends?',
    answer: 'Choose Download CSV above the annual chart for price, total and real returns. The annual price CSV in the chart sharing section includes the opening and closing index levels.',
  },
]

export default function DowHistoricalReturnsFAQ() {
  return (
    <section className="dow-study" aria-labelledby="dow-returns-faq">
      <h2 id="dow-returns-faq">Dow Jones returns FAQ</h2>
      {dowFaq.map(({question, answer}) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </section>
  )
}
