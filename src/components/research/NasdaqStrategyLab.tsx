import {useMemo, useState} from 'react'
import {common} from '../../research/annual-returns/indexHistory'
import {riskSeries} from '../../research/leveraged-etf/fundRisk'
import {labDefaults, money, replay, type Day} from '../../research/leveraged-etf/tqqqStrategies'
import {createPortfolioLab} from './PortfolioLab'
import {Note, NumberInput, Sources, Summary, Warning} from './PortfolioControls'
import StrategyChart from './StrategyChart'
import {date} from './IndexRiskSections'
import {pct} from './IndexReturnControls'

const {prices, rates, total} = common
const treasury = riskSeries(prices, 'nasdaq', rates)

// Use like-for-like price indexes across the full history. The next observed
// trading session confirms month end, even when a test ends mid-month.
export const sessions: Day[] = prices.map((current, i) => {
  const prev = prices[i-1] ?? current
  const next = prices[i+1]
  const cash = treasury[i].cash
  if (i && cash === null) throw Error('Missing Treasury yield for ' + current.date)
  return {
    date: current.date,
    monthEnd: !!next && current.date.slice(0,7) !== next.date.slice(0,7),
    gross: [current.nasdaq / prev.nasdaq, current.dow / prev.dow, current.sp500 / prev.sp500, 1 + (cash ?? 0)],
  }
})

const periods = [
  {label:'Dot-com crash', from:'1999-12-31', to:'2002-12-31'},
  {label:'2008 crisis', from:'2007-12-31', to:'2008-12-31'},
  {label:'Full period', from:sessions[0].date, to:'2009-12-31'},
]

export function earlyInvestment(period: typeof periods[number], start: number) {
  const days = sessions.filter(day => day.date >= period.from && day.date <= period.to)
  const result = replay(days, {start, deposit:0, every:0, mix:[100,0,0,0]})
  return {
    ...result,
    points: days.map((day, i) => ({label:day.date, values:[result.values[i], start]})),
  }
}

function EarlyHistory({active}:{active:boolean}) {
  const [index, choose] = useState(0)
  const [initial, setInitial] = useState(String(labDefaults.plan.start))
  const period = periods[index]
  const amount = Number(initial)
  const result = useMemo(() => active && amount >= 1 && amount <= 1e8
    ? earlyInvestment(period, amount) : null, [active, amount, period])
  if (!active) return null
  return <>
    <div className="tl-kicker">Nasdaq Composite · Historical price returns</div>
    <h3>What happened to the Nasdaq before 2010?</h3>
    <div className="tl-periods" role="group" aria-label="Historical scenario">
      {periods.map((p, i) => <button type="button" key={p.label} aria-pressed={i===index}
        onClick={() => choose(i)}>{p.label}</button>)}
    </div>
    <div className="tl-sub">{date(period.from)} – {date(period.to)} · One starting amount · Dividends excluded</div>
    {result ? <>
      <Summary items={[['Ending value',money(result.balance)], ['Price return',pct(100*(result.balance/amount-1))], ['Max drawdown',pct(100*result.worst)]]}/>
      <StrategyChart symbol="Nasdaq" key={index} file="pre-2010" log points={result.points}
        labels={['Nasdaq Composite', 'Initial amount']} notes={'Nasdaq Composite price index | Initial '+initial+' | No deposits or dividends'}/>
      <Note>The largest decline from a prior high was <b>{pct(result.worst*100)}</b> on {date(result.low)}.</Note>
    </> : <Warning message="Enter a starting amount from $1 to $100 million."/>}
    <div className="tl-fields"><NumberInput title="Start ($)" value={initial} onChange={setInitial} min={1} max={1e8}/></div>
    <Sources><p>We scale the <a href="https://finance.yahoo.com/quote/%5EIXIC/history/">Nasdaq Composite’s closing level</a> to your starting amount. The horizontal line marks that amount. The index cannot be bought directly.</p></Sources>
  </>
}

const Lab = createPortfolioLab({
  sessions, names:['Nasdaq','Dow','S&P 500','Cash'], History:EarlyHistory,
  indexSeries:{symbol:'XCMP', levels:total.map(row => [row.date, row.xcmp])},
  sampleNote:'The historical sample includes the dot-com crash and the 2008 crisis.',
  source:<>The presets use daily closing levels for the Nasdaq Composite, Dow Jones Industrial Average and S&amp;P 500 since {date(sessions[0].date)}. These index levels exclude dividends. A new month’s first close confirms the previous month’s final session. Before September 1981 the cash series uses converted <a href="https://fred.stlouisfed.org/series/DTB3">Treasury bill discount rates</a>.</>,
})

export default function NasdaqStrategyLab() {
  return <div className="tq-board">
    <Lab />
    <div className="tl-sub">Index presets exclude dividends. Custom tickers use total returns. All tests exclude commissions, bid-ask spreads, other trading costs and taxes.</div>
  </div>
}
