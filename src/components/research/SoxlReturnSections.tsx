import type { ReactNode } from 'react'
import type { SoxlStudy } from '../../research/annual-returns/leveragedEtfDataRegistry'
import type { AnnualReturnsAssetConfig } from '../../research/annual-returns/types'
import type { ReturnMethodRow } from '../charts/DividendCompoundingExplorer'
import { IndexNavigation, pct } from './IndexReturnControls'
import { IndexDrawdown, IndexRecovery, date } from './IndexRiskSections'
import { AdjustedSection } from './StockReturnSections'
import SoxlHoldings from './SoxlHoldings'
import SoxlRecoveryComparison from './SoxlRecoveryComparison'
import SoxlFundComparison from './SoxlFundComparison'

type Props = {
  config: AnnualReturnsAssetConfig
  study: SoxlStudy
  methods: ReturnMethodRow[]
  children?: ReactNode
}

export default function SoxlReturnSections({config, study, methods, children}: Props) {
  const {risk} = study
  const windows = risk.windows.filter(w => w.firstDate > risk.firstDate)
  const shared = {prefix: 'soxl', name: 'SOXL', shortName: 'SOXL', risk: {...risk, windows}}
  const history = <a href="https://finance.yahoo.com/quote/SOXL/history/">SOXL daily closes</a>
  const basis = <p className="dow-adjust-note">Based on split-adjusted {history} from {date(risk.firstDate)} through {date(risk.through)}, excluding distributions.</p>
  const crisis = risk.events.find(e => e.trough === '2022-10-14')
  const back = <a className="dow-adjust-back" href="#soxl-return-measures">Back to return measures ↑</a>
  return <div className="dow-adjust dow-holdings-first">
    <IndexNavigation prefix="soxl" name="SOXL" holdings compare="SMH · SOXL · USD" />
    <aside className="dow-price-snapshot" aria-label="SOXL closing price">
      <strong>SOXL close · ${risk.currentClose.toFixed(2)} · {pct(methods.at(-1)!.price_return)} YTD</strong>
      <span>Market close on <time dateTime={risk.through}>{risk.through}</time> · <a href="https://finance.yahoo.com/quote/SOXL/">Yahoo Finance</a></span>
    </aside>
    <SoxlHoldings />
    <section id="soxl-price-return" aria-label="Price return">
      {children}
    </section>
    <AdjustedSection config={config} study={study} methods={methods} method="total" />
    <AdjustedSection config={config} study={study} methods={methods} method="real" />
    <IndexDrawdown {...shared} basis={<>{basis}
      <p><a href="#soxl-recovery">Compare recovery times with SMH and the Nasdaq Composite →</a></p>{back}</>} />
    <IndexRecovery {...shared} basis={<>
      {basis}
      {crisis?.recovery && <p>After the October 2022 low, SOXL recovered on <strong>February 25, 2026</strong> with distributions reinvested.
        The share price alone regained its high on <strong>{date(crisis.recovery)}</strong>.</p>}
      <SoxlRecoveryComparison />
      <section aria-labelledby="soxl-video-title">
        <h2 id="soxl-video-title">Why the 2023 rebound left SOXL below its peak</h2>
        <iframe title="SOXL returns, drawdowns and recovery compared with SMH and the Nasdaq"
          src="https://www.youtube-nocookie.com/embed/-L0TU7_usDY"
          loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen
          style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', height: 'auto', border: 0 }} />
        <p><a href="https://youtu.be/-L0TU7_usDY">Watch on YouTube (8:12)</a></p>
      </section>
      {back}
    </>} />
    <SoxlFundComparison history={study.comparison} />
    <p><a href="/#prediction-lab">Prediction Lab</a> · <a href="https://app.tradingninvestment.com/live/news">News Agent</a> · <a href="/nasdaq-historical-annual-returns/">Nasdaq returns</a></p>
  </div>
}
