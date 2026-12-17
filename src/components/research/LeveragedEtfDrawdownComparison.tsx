import "./LeveragedEtfDrawdownComparison.css"
import {
  useEffect,
  useMemo,
  useRef,
} from 'react'

import {
  renderDrawdownComparisonChart,
} from '../../charts/tni/renderDrawdownComparisonChart'

import type {
  TNIDrawdownComparisonPoint,
} from '../../charts/tni/renderDrawdownComparisonChart'


export type DrawdownSummary = {
  max_drawdown_pct: number
  peak_date: string
  trough_date: string
  recovery_date: string | null
  calendar_days_peak_to_trough: number
  calendar_days_trough_to_recovery: number | null
  total_calendar_days_underwater: number | null
  current_drawdown_pct: number
}


export type LeveragedEtfDrawdownDataset = {
  dataset: string
  asset: string
  benchmark: string
  asset_type: string
  price_basis: string
  source: string
  methodology: string

  range: {
    first_date: string
    last_date: string
    daily_observations: number
  }

  asset_summary: DrawdownSummary
  benchmark_summary: DrawdownSummary

  data: TNIDrawdownComparisonPoint[]
}


type Props = {
  view?: "combined" | "drawdown" | "recovery"
  dataset: LeveragedEtfDrawdownDataset
}


const STARTING_VALUE = 10000


function formatPercent(
  value: number,
  digits = 2,
): string {
  return `${value.toFixed(digits)}%`
}


function formatCurrency(
  value: number,
): string {
  return new Intl.NumberFormat(
    'en-US',
    {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    },
  ).format(value)
}


function formatDate(
  value: string | null,
): string {
  if (!value) {
    return 'Not yet recovered'
  }

  const date =
    new Date(
      `${value}T00:00:00Z`,
    )

  return new Intl.DateTimeFormat(
    'en-US',
    {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    },
  ).format(date)
}


function valueAtTrough(
  maxDrawdownPct: number,
): number {
  return (
    STARTING_VALUE *
    (
      1 +
      maxDrawdownPct / 100
    )
  )
}


function recoveryGain(
  maxDrawdownPct: number,
): number {
  const remaining =
    1 +
    maxDrawdownPct / 100

  if (remaining <= 0) {
    return Infinity
  }

  return (
    (
      1 / remaining
    ) - 1
  ) * 100
}


export default function LeveragedEtfDrawdownComparison({
  dataset,
  view = "combined",
}: Props) {
  const showStockRecovery = dataset.price_basis !== 'close' && (dataset.asset === 'NVDA' || dataset.asset === 'AMD')
  const stockName = dataset.asset === 'NVDA' ? 'NVIDIA' : dataset.asset
  const isBerkshire = ["BRK.B", "BRK-B"].includes(dataset.asset)

  const chartRef =
    useRef<HTMLDivElement | null>(
      null,
    )

  const analysis =
    useMemo(
      () => {
        const asset =
          dataset.asset_summary

        const benchmark =
          dataset.benchmark_summary

        return {
          asset,
          benchmark,

          assetTroughValue:
            valueAtTrough(
              asset.max_drawdown_pct,
            ),

          benchmarkTroughValue:
            valueAtTrough(
              benchmark.max_drawdown_pct,
            ),

          assetRecoveryGain:
            recoveryGain(
              asset.max_drawdown_pct,
            ),

          benchmarkRecoveryGain:
            recoveryGain(
              benchmark.max_drawdown_pct,
            ),
        }
      },
      [dataset],
    )

  useEffect(
    () => {
      const container =
        chartRef.current

      if (!container) {
        return
      }

      return renderDrawdownComparisonChart(
        container,
        {
          assetName:
            dataset.asset,

          benchmarkName:
            dataset.benchmark,

          data:
            dataset.data,

          height: 520,
        },
      )
    },
    [dataset],
  )

  const recoveryTimeline = (
      <div className="tni-leveraged-drawdown__timeline" id={dataset.asset === "AMD" ? "amd-recovery" : undefined} style={{scrollMarginTop:100}}>
        <div className="tni-leveraged-drawdown__timeline-heading">
          <span>{dataset.asset} DRAWDOWN HISTORY</span>
          <h3>From peak to recovery</h3>
          <p>
            The timeline of {dataset.asset}&apos;s {view === "recovery" ? "selected" : "deepest historical"} decline.
          </p>
        </div>

        <div className="tni-leveraged-drawdown__recovery-grid">
          <article>
            <span>Previous peak</span>
            <strong>{formatDate(analysis.asset.peak_date)}</strong>
          </article>

          <article>
            <span>{dataset.asset} drawdown low</span>
            <strong>{formatDate(analysis.asset.trough_date)}</strong>
          </article>

          <article>
            <span>Previous peak regained</span>
            <strong>
              {analysis.asset.recovery_date
                ? formatDate(analysis.asset.recovery_date)
                : 'Not yet recovered'}
            </strong>
          </article>
        </div>

        {(showStockRecovery || view === "recovery") && (
          <div className="tni-leveraged-drawdown__duration">
            <span>TIME FROM THE LOW TO RECOVERY</span>
            <div>
              <strong>
                {analysis.asset.calendar_days_trough_to_recovery === null
                  ? 'Ongoing'
                  : analysis.asset.calendar_days_trough_to_recovery.toLocaleString()}
              </strong>
              {analysis.asset.calendar_days_trough_to_recovery !== null && (
                <span>calendar days</span>
              )}
            </div>
          </div>
        )}

        <div className="tni-leveraged-drawdown__duration">
          <span>TOTAL TIME BELOW PREVIOUS PEAK</span>
          <div>
            <strong>
              {analysis.asset.total_calendar_days_underwater !== null
                ? analysis.asset.total_calendar_days_underwater.toLocaleString()
                : 'Ongoing'}
            </strong>
            {analysis.asset.total_calendar_days_underwater !== null && (
              <span>calendar days</span>
            )}
          </div>
        </div>

        <div className="tni-leveraged-drawdown__perspective">
          <h3>Drawdown perspective</h3>
          <p>
            {dataset.asset} declined from its{' '}
            {formatDate(analysis.asset.peak_date)} peak
            to its lowest point on{' '}
            {formatDate(analysis.asset.trough_date)}.
            {analysis.asset.recovery_date
              ? (
                  <>
                    {' '}It regained that previous high on{' '}
                    {formatDate(analysis.asset.recovery_date)},
                    completing a decline-and-recovery cycle
                    of{' '}
                    <strong>
                      {analysis.asset.total_calendar_days_underwater?.toLocaleString()}
                      {' '}calendar days
                    </strong>.
                  </>
                )
              : (
                  <>
                    {' '}{dataset.asset} had not regained its
                    previous peak by the end of the
                    comparison period.
                  </>
                )}
          </p>
        </div>
      </div>
  )

  if (view === "recovery") return (
    <section className="tni-leveraged-drawdown">
      {recoveryTimeline}
      <h3>Daily path from peak to recovery</h3>
      <p>The chart follows {dataset.asset} through the selected decline. At zero, {dataset.asset} has regained its previous {dataset.price_basis === "close" ? "closing high on a price-return basis" : "high with distributions reinvested"}. The gray line shows the S&amp;P 500 price index relative to its own running peak on the same dates.</p>
      <div className="tni-leveraged-drawdown__chart" ref={chartRef} />
    </section>
  )

  return (
    <section className="tni-leveraged-drawdown">
      <div className="tni-leveraged-drawdown__header">
        <span className="tni-leveraged-drawdown__eyebrow">
          DRAWDOWN &amp; RECOVERY
        </span>

        <h2>
          {dataset.asset} vs {dataset.benchmark} Drawdowns
        </h2>

        <p className="tni-leveraged-drawdown__lede">
          {dataset.price_basis === "close" && dataset.asset_type === "stock" ? (
            <>Both lines show the decline from each series’ own closing high on common trading days. The stock prices reflect splits. Both series exclude dividends.</>
          ) : dataset.asset_type === "index" ? (
            <>Each line shows how far the index closed below its own previous high. At −20%, the index is one-fifth below that high. At zero, it has recovered. Compare the two lines on the same date to see which index fell further.</>
          ) : dataset.asset === "SPY" ? <>SPY uses daily closes adjusted for reinvested distributions. The S&amp;P 500 price index excludes dividends. Each line measures the distance below its own previous closing high. A return to zero marks recovery.</> : isBerkshire ? (
            <>
              Compare Berkshire Hathaway with the S&amp;P 500 during
              market declines. Drawdown measures the loss from each
              investment&apos;s previous peak. The chart shows the depth
              of losses over the same dates; the recovery timeline
              tracks Berkshire&apos;s deepest decline.
            </>
          ) : showStockRecovery ? (
            <>
              Compare {stockName} with the S&amp;P 500 during market declines.
              Drawdown measures the loss from each investment&apos;s previous peak.
              The chart compares losses over the same dates. The recovery
              timeline follows {stockName}&apos;s deepest decline within this dataset.
            </>
          ) : (
            <>
              Drawdown measures the decline from a previous
              investment peak. For a daily leveraged ETF,
              drawdown helps show how leverage, volatility and
              compounding can change the depth of losses and the
              time required to recover.
            </>
          )}
        </p>
      </div>

      <div className="tni-leveraged-drawdown__cards">
        <article className="tni-leveraged-drawdown__card is-asset">
          <span>
            {dataset.asset} MAX DRAWDOWN
          </span>

          <strong>
            {formatPercent(
              analysis.asset.max_drawdown_pct,
            )}
          </strong>

          <small>
            {formatDate(
              analysis.asset.peak_date,
            )}
            {' → '}
            {formatDate(
              analysis.asset.trough_date,
            )}
          </small>
        </article>

        <article className="tni-leveraged-drawdown__card">
          <span>
            {dataset.benchmark} MAX DRAWDOWN
          </span>

          <strong>
            {formatPercent(
              analysis.benchmark.max_drawdown_pct,
            )}
          </strong>

          <small>
            {formatDate(
              analysis.benchmark.peak_date,
            )}
            {' → '}
            {formatDate(
              analysis.benchmark.trough_date,
            )}
          </small>
        </article>
      </div>

      <div className="tni-leveraged-drawdown__severity">
        <h3>
          How severe can a {dataset.asset} drawdown be?
        </h3>

        <p>
          In this synchronized {dataset.asset}–{dataset.benchmark}
          {' '}dataset, {dataset.asset}'s maximum {dataset.price_basis === "close" ? "closing-price" : "adjusted-close"}{' '}
          drawdown was{' '}
          <strong>
            {formatPercent(
              analysis.asset.max_drawdown_pct,
            )}
          </strong>
          , compared with{' '}
          <strong>
            {formatPercent(
              analysis.benchmark.max_drawdown_pct,
            )}
          </strong>
          {' '}for {dataset.benchmark}.
        </p>

        <p>
          A hypothetical {formatCurrency(STARTING_VALUE)}
          {' '}investment made at {dataset.asset}'s prior peak
          would have fallen to approximately{' '}
          <strong>
            {formatCurrency(
              analysis.assetTroughValue,
            )}
          </strong>
          {' '}at the trough. Recovering from that loss requires
          a subsequent gain of approximately{' '}
          <strong>
            {formatPercent(
              analysis.assetRecoveryGain,
              0,
            )}
          </strong>
          {' '}just to return to the previous peak.
        </p>

        <>
          <p>
            The same comparison for {dataset.benchmark} would
            reduce {formatCurrency(STARTING_VALUE)} to approximately{' '}
            <strong>
              {formatCurrency(
                analysis.benchmarkTroughValue,
              )}
            </strong>
            , requiring roughly{' '}
            <strong>
              {formatPercent(
                analysis.benchmarkRecoveryGain,
                0,
              )}
            </strong>
            {' '}to recover. This illustrates why the magnitude
            of a percentage loss matters: the gain required to
            recover becomes increasingly large as drawdowns deepen.</p>

          {!isBerkshire && dataset.asset_type !== "index" && (
          <p>
            For a different long-term equity perspective, see
            TNI&apos;s{" "}
            <a href="/look-berkshire-hathaway-stock-brk-b-berkshire-hathaway-performance-vs-sp-500/">
              Berkshire Hathaway historical returns
            </a>
            .
          </p>
          )}
        </>
      </div>

      {showStockRecovery && recoveryTimeline}

      <div
        className="tni-leveraged-drawdown__chart"
        ref={chartRef}
      />

      {dataset.asset === 'SOXL' &&
        dataset.benchmark === 'SMH' && (
          <figure
            style={{
              margin: '32px 0',
              padding: '20px',
              border: '1px solid #d7e0ea',
              borderRadius: '16px',
              background: '#ffffff',
            }}
          >
            <img
              src="/images/social/soxl-vs-smh-drawdown.png"
              alt="SOXL vs SMH historical drawdowns showing SOXL maximum drawdown of 90.46% compared with 45.30% for SMH"
              width="1200"
              height="630"
              loading="lazy"
              style={{
                display: 'block',
                width: '100%',
                height: 'auto',
                borderRadius: '10px',
              }}
            />

            <figcaption
              style={{
                marginTop: '14px',
                color: '#5b6c80',
                fontSize: '0.9rem',
                lineHeight: 1.5,
              }}
            >
              TNI comparison of synchronized SOXL and SMH
              running-peak drawdowns using daily adjusted-close
              observations from 2010 through 2026.
            </figcaption>

            <a
              href="/images/social/soxl-vs-smh-drawdown.png"
              download="TNI-SOXL-vs-SMH-Historical-Drawdowns.png"
              style={{
                display: 'inline-block',
                marginTop: '14px',
                padding: '10px 16px',
                border: '1px solid #1a6fd6',
                borderRadius: '8px',
                color: '#1a6fd6',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Download TNI Chart
            </a>
          </figure>
        )}

      {!showStockRecovery && view === "combined" && recoveryTimeline}

      <p className="tni-leveraged-drawdown__methodology">
        Source: {dataset.source}. Drawdowns are calculated
        from synchronized daily {dataset.price_basis === "close" ? "closing levels" : "adjusted-close observations"}{' '}
        from {dataset.range.first_date} through{' '}
        {dataset.range.last_date}. Each series is measured
        from its own running peak over the identical comparison
        period.
        {isBerkshire && (
          <>
            {" "}Benchmark note: this comparison uses the S&amp;P 500
            price index as a market benchmark proxy for SPY, not
            actual SPY ETF returns. The index series excludes
            reinvested dividends and does not include SPY fund
            expenses or tracking differences. Each maximum drawdown
            is measured from that series&apos; own peak and may span
            different dates. Data through{" "}
            {formatDate(dataset.range.last_date)}.
          </>
        )}
        {showStockRecovery && (
          <>
            {" "}{stockName} uses adjusted closing prices. The S&amp;P 500 benchmark
            is a price index and excludes reinvested dividends. Each maximum
            drawdown uses its own peak and trough dates. Recovery means the
            first daily close at or above the prior peak. Durations count
            calendar days, including weekends and holidays.
          </>
        )}
        {" "}Past performance does not guarantee future results.
      </p>
    </section>
  )
}
