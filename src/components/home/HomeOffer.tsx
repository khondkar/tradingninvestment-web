import { useState } from 'react'
import examples from './historicalSignalRecord.json'
import scorecard from './historicalScorecard.json'

import { TrialSignup } from './TrialSignup'
import { trialEvent } from './miniLabEvents'
import { studyUrl } from './homeLinks'

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
const date = (value: string) =>
  new Date(value + 'T12:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  })
const companies: Record<string, string> = {
  NVDA: 'NVIDIA',
  WDC: 'Western Digital',
  CRDO: 'Credo Technology',
}
const range = Math.max(
  25,
  ...examples.examples.map((item) => Math.abs(item.returnPct)),
)
const pct = (n: number) => (n < 0 ? '−' : '+') + Math.abs(n).toFixed(2) + '%'
export function StockOffer() {
  const [symbol, pick] = useState('NVDA')
  const pair = examples.examples
    .filter((item) => item.ticker === symbol)
    .sort((a, b) => a.signalDate.localeCompare(b.signalDate))
  return (
    <section
      className="offer card lead-one"
      id="prediction-lab-intro"
      aria-labelledby="stock-title"
    >
      <div className="pitch">
        <div className="offer-kicker">
          <span>Prediction Lab</span>
          <span>No credit card required</span>
        </div>
        <h1 id="stock-title">
          Buy, hold or sell?
          <br />
          <em>Check your stocks.</em>
        </h1>
        <p>
          See the model score, news and risks behind each stock rating.
          Check how past calls held up against actual prices.
        </p>
      </div>
      <div className="enroll" id="start-trial">
        <TrialSignup />
        <div className="subnav">
          <a href="#try-an-etf">Try the free ETF demo ↓</a>
          <a href="#trial">What’s included?</a>
        </div>
      </div>
      <div className="showcase" id="stock-example">
        <div className="sctitle">
          <span>Past buy signals</span>
          <span>2026</span>
        </div>
        <div
          className="tickers"
          role="group"
          aria-label="Pick a stock to compare historical buy signals"
        >
          {Object.keys(companies).map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={key === symbol}
              onClick={() => {
                pick(key)
                trialEvent('trial_example_open', key)
              }}
            >
              {key}
            </button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true" className="signals">
          <h2>{companies[symbol]}</h2>
          <div className="scmeta">
            15 trading days <span>before costs</span>
          </div>
          {pair.map((r) => (
            <div
              className={'outcome ' + (r.returnPct < 0 ? 'neg' : 'pos')}
              key={r.signalDate}
            >
              <div className="result">
                <div>
                  <strong>{date(r.signalDate)} buy</strong>
                  <span>Score {(r.modelScore * 100).toFixed(2)} / 100</span>
                </div>
                <b>{pct(r.returnPct)}</b>
              </div>
              <div className="range" aria-hidden="true">
                <div
                  style={{
                    left:
                      r.returnPct < 0
                        ? 50 + (50 * r.returnPct) / range + '%'
                        : '50%',
                    width: (Math.abs(r.returnPct) * 50) / range + '%',
                  }}
                />
              </div>
              <div className="cost">
                <span>
                  {date(r.entryDate)} open <b>{money.format(r.entryPrice)}</b>
                </span>
                <span>
                  {date(r.outcomeDate)} close{' '}
                  <b>{money.format(r.closePrice)}</b>
                </span>
              </div>
            </div>
          ))}
          <p className="scnote">
            A model score ranks signals. It doesn’t tell you the odds of a gain.
          </p>
        </div>
        <details key={symbol} className="moreinfo">
          <summary>See model scores and prices</summary>
          {pair.map((r) => (
            <p key={r.signalDate}>
              <strong>
                {date(r.signalDate)} score {(r.modelScore * 100).toFixed(2)} /
                100
              </strong>
              <br />
              {date(r.entryDate)} open {money.format(r.entryPrice)}
              <br />
              {date(r.outcomeDate)} close {money.format(r.closePrice)}
            </p>
          ))}
          <p>A score ranks signals. It doesn’t give the odds of a gain.</p>
          <a href="#results">See historical results →</a>
        </details>
        <a href="#results" className="score-link">
          See results for {scorecard.eligible.signals.toLocaleString('en-US')}{' '}
          eligible signals →
        </a>
      </div>
    </section>
  )
}

// Rounded ending values from the article’s 40-backtest-results.csv.
const tenYear = [
  ['TQQQ', 285705],
  ['QLD', 184478],
  ['50/50', 129551],
  ['QQQ', 74624],
] as const
const fiveYear = [
  ['QLD', 11166],
  ['50/50', 10966],
  ['QQQ', 10767],
  ['TQQQ', 9109],
] as const
function StudyBars({
  title,
  rows,
  color,
}: {
  title: string
  rows: readonly (readonly [string, number])[]
  color: string
}) {
  return (
    <div className="bg">
      <h4>{title}</h4>
      {rows.map(([label, value]) => (
        <div className="r" key={label}>
          <span>{label}</span>
          <div className="tr" aria-hidden="true">
            <div
              className={'fl ' + (label === 'TQQQ' ? color : '')}
              style={{ width: (value / rows[0][1]) * 100 + '%' }}
            />
          </div>
          <span className="v">${value.toLocaleString('en-US')}</span>
        </div>
      ))}
    </div>
  )
}
export function FeaturedStudy() {
  return (
    <a className="card feat" href={studyUrl}>
      <div className="study-intro">
        <span className="k">Featured study</span>
        <h2>
          TQQQ vs. QLD vs. QQQ
          <br />
          Who won 40 tests?
        </h2>
        <p className="d">
          TQQQ buy-and-hold finished first over 10 years and last over five.
          What changed when the starting date moved?
        </p>
        <b>
          Explore the backtest <span aria-hidden="true">→</span>
        </b>
      </div>
      <StudyBars
        rows={tenYear}
        color="hi"
        title="10 years · $12,000 in November 2016"
      />
      <StudyBars
        rows={fiveYear}
        color="lo"
        title="5 years · $6,000 in November 2021"
      />
      <p className="fine">
        Lump sums through Nov 10, 2026. The 50/50 portfolio split its money
        between QQQ and QLD. Adjusted for splits and distributions, before taxes
        and costs.
      </p>
    </a>
  )
}
