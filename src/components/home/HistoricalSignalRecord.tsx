import { useState } from 'react'
import record from './historicalSignalRecord.json'
import scorecard from './historicalScorecard.json'
import { trialUrl } from './homeLinks'
import './HistoricalSignalRecord.css'

type Props = {
  market: 'SPY' | 'QQQ' | 'IWM'
  track: (event: string, ticker: string) => void
}
const symbols = ['SPY', 'QQQ', 'NVDA', 'CRDO', 'WDC']
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
const date = (iso: string) => dateFormat.format(new Date(iso + 'T12:00:00Z'))
const pct = (value: number) => (value > 0 ? '+' : '') + value.toFixed(2) + '%'

const { eligible: all, highScore: high } = scorecard
const comparisons: [string, (group: typeof all) => string][] = [
  ['Completed signals', (g) => g.signals.toLocaleString('en-US')],
  ['Tickers', (g) => String(g.tickers)],
  ['Average after 15 trading days', (g) => pct(g.meanPct)],
  ['Finished positive', (g) => ((g.wins / g.signals) * 100).toFixed(2) + '%'],
  ['Simulated portfolio gain', (g) => pct((g.endingValue / 10000 - 1) * 100)],
]
export function SignalResultsSummary({ market, track }: Props) {
  return (
    <section id="results">
      <div className="sh" id="historical-signal-results">
        <div>
          <h2 className="s">Prediction Lab signal results</h2>
          <p className="sub">
            January–August 2026 · Simulated returns before trading costs
          </p>
        </div>
        <a
          href="#signal-history-filters"
          onClick={() => {
            const details = document.getElementById('signal-history')
            if (details instanceof HTMLDetailsElement) details.open = true
            track('mini_lab_signal_results_clicked', market)
          }}
        >
          <b>See dated signals ↓</b>
        </a>
      </div>
      <div className="res">
        <div className="card fig">
          <span className="lbl">
            Simulated portfolio gain · scores of 95% and above
          </span>
          <div className="n">{pct((high.endingValue / 10000 - 1) * 100)}</div>
          <p>
            A hypothetical $10,000 grew to $
            {Math.round(high.endingValue).toLocaleString('en-US')} by August 21.
          </p>
          <span className="lbl">
            Average return per signal after 15 trading days
          </span>
          <div className="n">{pct(high.meanPct)}</div>
          <p>
            Of {high.signals} completed signals across {high.tickers} tickers,{' '}
            {high.wins} finished positive.
          </p>
        </div>
        <div className="card tb">
          <table aria-label="Historical returns by signal score">
            <thead>
              <tr>
                <th scope="col">Compare signals</th>
                <th scope="col">All buys ≥50%</th>
                <th scope="col">Buys ≥95%</th>
              </tr>
            </thead>
            <tbody>
              {comparisons.map(([label, format]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{format(all)}</td>
                  <td>{format(high)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="note">
        These results cover one eight-month period. The high-score group held
        just six stocks, with heavy exposure to chip and memory companies. The
        model score is a ranking. A 95% score does not imply a 95% chance of
        profit.
      </p>
      <details className="fold">
        <summary>How the returns were calculated</summary>
        <p>
          Eligible buys scored at least 50%. WDC, NVDA, CRDO, BLTE, ASML and CLF
          reached 95%. Signals ran January 2 – July 31, 2026, with first entry
          January 5 and last exit August 21.
        </p>
        <p>
          The simulation split $10,000 into 15 equal parts. Each day, one part
          bought qualifying signals in equal amounts at the next open, or stayed
          in cash. Positions sold at the 15th close, and proceeds were
          reinvested. It assumes fractional shares, no leverage, stops, cash
          interest, separate dividends, costs or slippage. Median returns were{' '}
          {pct(high.medianPct)} for the 95% group and {pct(all.medianPct)} for
          all eligible buys. Holding periods can overlap.
        </p>
        <p>
          The signal file with every date, score, entry and exit is available on
          request at{' '}
          <a href="mailto:contact@tradingninvestment.com?subject=Request%20Prediction%20Lab%20signal%20CSV">
            contact@tradingninvestment.com
          </a>
          .
        </p>
      </details>
      <div className="inl">
        <span>
          See which individual stocks the model rates Buy, Hold or Sell today.
        </span>
        <a className="btn sm" href={trialUrl}>
          Start free 15-day trial
        </a>
      </div>
    </section>
  )
}

export function HistoricalSignalRecord({ market, track }: Props) {
  const [ticker, setTicker] = useState(
    market === 'IWM' ? 'All' : String(market),
  )
  const [outcome, setOutcome] = useState('All')
  const examples = record.examples.filter(
    (row) =>
      (ticker === 'All' || row.ticker === ticker) &&
      (outcome === 'All' ||
        (outcome === 'Positive' ? row.returnPct > 0 : row.returnPct < 0)),
  )
  const marketResult =
    market === 'IWM' ? undefined : record.marketResults[market]
  return (
    <section
      className="signal-history-panel"
      aria-labelledby="signal-history-heading"
      id="signal-tracker"
    >
      <h2 id="signal-history-heading">Behind the signal results</h2>
      <p className="signal-history-context">
        <strong>{market} history</strong>{' '}
        {marketResult
          ? marketResult.n +
            ' eligible buys scoring at least 50% · ' +
            pct(marketResult.avg) +
            ' average 15-day return.'
          : 'The August workbook has no completed IWM signals. Explore the five tickers in the public sample.'}
      </p>
      <details
        id="signal-history"
        onToggle={(event) => {
          if (event.currentTarget.open)
            track('mini_lab_signal_history_opened', market)
        }}
      >
        <summary>Explore dated signals</summary>
        <p>
          Ten examples from all eligible buys (scores ≥50%), drawn from the
          first and last completed signal dates for five selected tickers. Open
          a row to see its score, entry and outcome.
        </p>
        <div
          className="signal-history-filters"
          id="signal-history-filters"
          tabIndex={-1}
        >
          <label>
            Ticker
            <select value={ticker} onChange={(e) => setTicker(e.target.value)}>
              <option value="All">All five tickers</option>
              {symbols.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Outcome
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
            >
              <option value="All">All outcomes</option>
              <option>Positive</option>
              <option>Negative</option>
            </select>
          </label>
        </div>
        <p className="signal-history-count" aria-live="polite">
          {examples.length} of 10 public examples · Newest first
        </p>
        {examples.length === 0 && (
          <p>
            No public example matches. Select another ticker or all outcomes.
          </p>
        )}
        {examples.map((row) => (
          <details
            className="signal-history-row"
            key={row.ticker + row.signalDate}
          >
            <summary>
              <strong>{row.ticker}</strong>
              <time dateTime={row.signalDate}>{date(row.signalDate)}</time>
              <b className={row.returnPct < 0 ? 'negative' : 'positive'}>
                {pct(row.returnPct)}
              </b>
            </summary>
            <dl>
              <div>
                <dt>Model score at signal</dt>
                <dd>{(row.modelScore * 100).toFixed(2)}%</dd>
              </div>
              <div>
                <dt>Next session open</dt>
                <dd>
                  {usd.format(row.entryPrice)} · {date(row.entryDate)}
                </dd>
              </div>
              <div>
                <dt>15th session close</dt>
                <dd>
                  {usd.format(row.closePrice)} · {date(row.outcomeDate)}
                </dd>
              </div>
              <div>
                <dt>Return before costs</dt>
                <dd>{pct(row.returnPct)}</dd>
              </div>
            </dl>
          </details>
        ))}
      </details>
      <div className="signal-history-account">
        <div>
          <h3>Follow stock signals in Prediction Lab</h3>
          <p>Start the 15-day trial from your emailed setup link.</p>
        </div>
        <div>
          <a
            className="signal-history-signup"
            href={trialUrl}
            onClick={() => track('mini_lab_signal_signup_clicked', market)}
          >
            Try stock signals free for 15 days
          </a>
          <a
            className="signal-history-login"
            href={
              'https://app.tradingninvestment.com/sign-in?next=' +
              encodeURIComponent('/prediction-lab?ticker=' + market)
            }
          >
            Already a member? Sign in
          </a>
        </div>
      </div>
    </section>
  )
}
