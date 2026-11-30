import { useState } from 'react'
import record from './historicalSignalRecord.json'
import { historicalSummaryHtml } from './historicalSignalSummary.mjs'
import './HistoricalSignalRecord.css'

type Props = { market: 'SPY' | 'QQQ' | 'IWM'; track: (event: string, ticker: string) => void }
const trialUrl = 'https://app.tradingninvestment.com/request-access?plan=prediction-lab-trial'
const symbols = ['SPY', 'QQQ', 'NVDA', 'CRDO', 'WDC']
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const date = (iso: string) => dateFormat.format(new Date(iso + 'T12:00:00Z'))
const pct = (value: number) => (value > 0 ? '+' : '') + value.toFixed(2) + '%'

export function SignalResultsSummary({ market, track }: Props) {
  return <section id="historical-signal-results" className="signal-results-summary" aria-labelledby="pl-record-title">
    <div dangerouslySetInnerHTML={{ __html: historicalSummaryHtml }} />
    <div className="signal-results-foot">
      <a href="#signal-history-filters" onClick={() => {
        const details = document.getElementById('signal-history')
        if (details instanceof HTMLDetailsElement) details.open = true
        track('mini_lab_signal_results_clicked', market)
      }}>See dated signals</a>
      <a className="signal-history-signup" href={trialUrl} onClick={() => track('mini_lab_signal_signup_clicked', market)}>Try Prediction Lab free for 15 days</a>
    </div>
  </section>
}

export function HistoricalSignalRecord({ market, track }: Props) {
  const [ticker, setTicker] = useState(market === 'IWM' ? 'All' : String(market))
  const [outcome, setOutcome] = useState('All')
  const examples = record.examples.filter(row => (ticker === 'All' || row.ticker === ticker) &&
    (outcome === 'All' || (outcome === 'Positive' ? row.returnPct > 0 : row.returnPct < 0)))
  const marketResult = market === 'IWM' ? undefined : record.marketResults[market]
  return <section className="signal-history-panel" aria-labelledby="signal-history-heading" id="signal-tracker">
    <h2 id="signal-history-heading">Behind the signal results</h2>
    <p className="signal-history-context"><strong>{market} history</strong> {marketResult
      ? marketResult.n + ' eligible buys scoring at least 50% · ' + pct(marketResult.avg) + ' average 15-day return.'
      : 'The August workbook has no completed IWM signals. Explore the five tickers in the public sample.'}</p>
    <details id="signal-history" onToggle={event => {
      if (event.currentTarget.open) track('mini_lab_signal_history_opened', market)
    }}>
      <summary>Explore dated signals</summary>
      <p>Ten examples from all eligible buys (scores ≥50%), drawn from the first and last completed signal dates for five selected tickers. Open a row to see its score, entry and outcome.</p>
      <div className="signal-history-filters" id="signal-history-filters" tabIndex={-1}>
        <label>Ticker<select value={ticker} onChange={e => setTicker(e.target.value)}><option value="All">All five tickers</option>{symbols.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Outcome<select value={outcome} onChange={e => setOutcome(e.target.value)}><option value="All">All outcomes</option><option>Positive</option><option>Negative</option></select></label>
      </div>
      <p className="signal-history-count" aria-live="polite">{examples.length} of 10 public examples · Newest first</p>
      {examples.length === 0 && <p>No public example matches. Select another ticker or all outcomes.</p>}
      {examples.map(row => <details className="signal-history-row" key={row.ticker + row.signalDate}>
        <summary>
          <strong>{row.ticker}</strong><time dateTime={row.signalDate}>{date(row.signalDate)}</time>
          <b className={row.returnPct < 0 ? 'negative' : 'positive'}>{pct(row.returnPct)}</b>
        </summary>
        <dl>
          <div><dt>Model score at signal</dt><dd>{(row.modelScore * 100).toFixed(2)}%</dd></div>
          <div><dt>Next session open</dt><dd>{usd.format(row.entryPrice)} · {date(row.entryDate)}</dd></div>
          <div><dt>15th session close</dt><dd>{usd.format(row.closePrice)} · {date(row.outcomeDate)}</dd></div>
          <div><dt>Return before costs</dt><dd>{pct(row.returnPct)}</dd></div>
        </dl>
      </details>)}
    </details>
    <div className="signal-history-account">
      <div><h3>Follow stock signals in Prediction Lab</h3><p>Explore live stock signals for 15 days. Get your setup link by email and set your password to start your trial. No card required.</p></div>
      <div><a className="signal-history-signup" href={trialUrl} onClick={() => track('mini_lab_signal_signup_clicked', market)}>Request my 15-day trial</a>
        <a className="signal-history-login" href={'https://app.tradingninvestment.com/sign-in?next=' + encodeURIComponent('/prediction-lab?ticker=' + market)}>Already a member? Sign in</a></div>
    </div>
  </section>
}
