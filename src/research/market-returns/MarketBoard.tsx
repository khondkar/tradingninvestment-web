import { InvestmentField, useInvestment } from './Investment'
import { amountLabel } from './amount'
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import ResearchBoard from '../../components/research/ResearchBoard'
import TableDisclosure from '../../components/research/TableDisclosure'
import Menu from '../../pages/sectors/ResearchMenu'
import Fundamentals from '../../pages/sectors/Fundamentals'
import Holdings from './MarketHoldings'
import { complete, end, money, pct, annualFile } from './report'
import { summarize, type Measure } from './math'
import '../../components/research/TqqqSections.css'
import '../../pages/xlf/xlf.css'
import './MarketBoard.css'
import './MarketMenu.css'

const Chart = lazy(() => import('../../components/charts/SP500ReturnMethodChart'))
const Compare = lazy(() => import('../../components/research/Sp500IndexComparisons'))
const Strategy = lazy(() => import('./MarketStrategy'))
const Trading = lazy(() => import('./MarketHistory').then(m => ({ default: m.Trading })))
const Drawdown = lazy(() => import('./MarketHistory').then(m => ({ default: m.Drawdown })))
const Recovery = lazy(() => import('./MarketHistory').then(m => ({ default: m.Recovery })))
const Metrics = lazy(() => import('./MarketMetrics').then(m => ({ default: m.Metrics })))
const Calculator = lazy(() => import('./MarketMetrics').then(m => ({ default: m.Calculator })))

const loading = <p role="status" className="mr-note">Loading market history…</p>

// Leave deep links in the static article. Mount expensive charts only on first
// selection and keep them mounted so edits survive a change of tab.
function OnOpen({ anchor, children }: { anchor?: string, children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [opened, setOpened] = useState(false)
  useEffect(() => {
    const panel = ref.current!.closest('[data-tqqq-panel]')!
    const observer = new MutationObserver(open)
    function open() {
      if (panel.hasAttribute('hidden')) return
      observer.disconnect()
      setOpened(true)
    }
    observer.observe(panel, { attributes: true, attributeFilter: ['hidden'] })
    open()
    return () => observer.disconnect()
  }, [])
  const fallback = <div id={anchor}>{loading}</div>
  return <div ref={ref}>{opened ? <Suspense fallback={fallback}>{children}</Suspense> : fallback}</div>
}

const methods = {
  price_return: ['price-return', 'Price return', 'Index price changes only. Dividends are excluded.'],
  total_return: ['dividend-adjusted-return', 'Total return', 'All dividends are reinvested. Values are in nominal dollars.'],
  real_total_return: ['inflation-adjusted-return', 'Real return', 'Dividends are reinvested. Ending values are in starting-year dollars.'],
}
function Returns({ mode }: { mode: Measure }) {
  const {amount} = useInvestment()
  const [years, setYears] = useState(30)
  const [slug, title, note] = methods[mode]
  const selected = complete.slice(-years)
  const summary = summarize(selected, mode)
  const period = selected[0].year + '–' + end
  return <section className="tq-content" id={'sp500-' + slug}>
    <div className="tq-heading"><h2>{title} by year</h2><a href={annualFile} download>↓ CSV</a></div>
    <p className="tq-muted">{note} {selected[0].year < 1957 && 'Years before 1957 use reconstructed U.S. market history.'}</p>
    <div className="mr-presets" role="group" aria-label={title + ' period'}>
      {[5, 10, 20, 30, 50, 100, complete.length].map(n =>
        <button key={n} type="button" aria-pressed={n === years} onClick={() => setYears(n)}>{n === complete.length ? 'All' : n + 'Y'}</button>)}
    </div>
    <p aria-live="polite"><b>{period}</b> · Average {pct(summary.mean)} · Annualized {pct(summary.cagr)} · {amountLabel(amount)} ended at <b>{money(amount * summary.multiple)}</b></p>
    <OnOpen><Chart mode={mode} data={selected} rangeLabel={period}/></OnOpen>
    <a href="#stock-market-returns-by-year">Compare all three measures by year ↓</a>
  </section>
}

function Dividends() {
  const investment = useInvestment()
  const principal = investment.amount
  return <section className="tq-content mr-paper" id="sp500-video">
    <div className="tq-heading"><h2>What did reinvested dividends add?</h2>
      <InvestmentField {...investment} />
    </div>
    <p className="tq-muted">The gap includes the growth of shares purchased with earlier dividends. All periods end in {end}.</p>
    <TableDisclosure label="Dividend impact by holding period">
      <div className="tq-scroll"><table className="tq-table">
        <thead><tr><th>Years</th><th>Price only</th><th>Reinvested</th><th>Added value</th></tr></thead>
        <tbody>{[1, 3, 5, 10, 15, 20, 30, 50].map(n => {
          const period = complete.slice(-n)
          const price = principal * summarize(period, 'price_return').multiple
          const total = principal * summarize(period, 'total_return').multiple
          return <tr key={n}><th scope="row">{n}</th><td>{money(price)}</td><td>{money(total)}</td><td className="tq-up">{money(total - price)}</td></tr>
        })}</tbody>
      </table></div>
      <p className="tq-muted">Added value uses unrounded balances. Rounding to whole dollars can create a $1 difference.</p>
    </TableDisclosure>
    <a href="#dividends-and-compounding">Explore the full compounding chart ↓</a>
  </section>
}

export default function MarketBoard() {
  const panels = {
    holdings: <Holdings/>,
    'price-return': <Returns mode="price_return"/>,
    'dividend-adjusted-return': <Returns mode="total_return"/>,
    'inflation-adjusted-return': <Returns mode="real_total_return"/>,
    'strategy-lab': <Suspense fallback={loading}><Strategy/></Suspense>,
    'trading-lab': <Suspense fallback={loading}><Trading/></Suspense>,
    compare: <div id="sp500-compare"><OnOpen><Compare market/></OnOpen></div>,
    risk: <OnOpen anchor="sp500-risk"><Metrics/></OnOpen>,
    calculator: <OnOpen anchor="sp500-calculator"><Calculator/></OnOpen>,
    fundamentals: <div id="sp500-fundamentals">
      <p className="mr-note">SPY tracks the S&amp;P 500. These fund figures serve as a proxy for index fundamentals.</p>
      <Fundamentals symbol="SPY"/>
    </div>,
    drawdown: <OnOpen anchor="sp500-drawdown"><Drawdown/></OnOpen>,
    recovery: <OnOpen anchor="sp500-recovery"><Recovery/></OnOpen>,
  }
  return <div id="return-research">
    <div id="board" className="mr-market">
      <ResearchBoard Menu={Menu} symbol="SP500" compare="S&P 500, Dow and Nasdaq" panels={panels}
        videoCount={0} videos={() => <Dividends/>}/>
    </div>
  </div>
}
