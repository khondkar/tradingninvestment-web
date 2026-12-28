import { useInvestment } from './Investment'
import { amountLabel } from './amount'
import { useState } from 'react'
import TableDisclosure from '../../components/research/TableDisclosure'
import { createPortfolioLab } from '../../components/research/PortfolioLab'
import { sessions as indexSessions } from '../../components/research/NasdaqStrategyLab'
import { common } from '../annual-returns/indexHistory'
import type { Day } from '../leveraged-etf/tqqqStrategies'
import { date, money, pct } from './report'

const sessions: Day[] = indexSessions.map(({ date, monthEnd, gross: [nasdaq, dow, sp, cash] }) => ({
  date, monthEnd, gross: [sp, dow, nasdaq, cash],
}))
const windows = [
  ['2000–2009', '1999-12-31', '2009-12-31'],
  ['Dot-com decline', '1999-12-31', '2002-12-31'],
  ['2008', '2007-12-31', '2008-12-31'],
  ['1971–2009', sessions[0].date, '2009-12-31'],
]
function EarlyHistory({ active }: { active: boolean }) {
  const {amount} = useInvestment()
  const [choice, choose] = useState(0)
  if (!active) return null
  const [, from, to] = windows[choice]
  const first = common.prices.find(r => r.date >= from)!
  const last = common.prices.findLast(r => r.date <= to)!
  return <section className="tq-content mr-paper mr-crisis">
    <h3>What happened to {amountLabel(amount)} before 2010?</h3>
    <div className="tl-periods">{windows.map(([label], i) =>
      <button key={label} type="button" aria-pressed={i === choice} onClick={() => choose(i)}>{label}</button>)}</div>
    <p className="tq-muted">{date(first.date)} to {date(last.date)} · Price indexes, excluding dividends</p>
    <TableDisclosure label="Returns and balances by index">
      <div className="tq-scroll"><table className="tq-table">
        <thead><tr><th>Index</th><th>Price return</th><th>Ending value</th></tr></thead>
        <tbody>{(['sp500', 'dow', 'nasdaq'] as const).map((key, i) => {
          const growth = last[key] / first[key]
          return <tr key={key}><th scope="row">{['S&P 500', 'Dow', 'Nasdaq Composite'][i]}</th>
            <td className={growth < 1 ? 'tq-down' : 'tq-up'}>{pct(100 * (growth - 1))}</td><td><strong>{money(amount * growth)}</strong></td></tr>
        })}</tbody>
      </table></div>
    </TableDisclosure>
  </section>
}

export default createPortfolioLab({
  sessions, names: ['SP500', 'Dow', 'Nasdaq', 'Cash'], History: EarlyHistory, crisisTest: true,
  source: <>The S&amp;P 500, Dow and Nasdaq Composite use daily price returns on shared sessions since February 1971. They exclude dividends.</>,
  indexSeries: { symbol: 'SP500', levels: common.prices.map(row => [row.date, row.sp500]) },
  sampleNote: 'The sample uses price indexes from 1971 onward and excludes dividends.',
})
