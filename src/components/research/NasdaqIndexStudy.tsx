import { useMemo, useState } from 'react'
import { common } from '../../research/annual-returns/indexHistory'
import { riskSeries } from '../../research/leveraged-etf/fundRisk'
import snapshot from '../../data/market/nasdaq/holdings.json'
import annual from '../../data/charts/nasdaqAnnualReturns.json'
import MarketRiskPanel from './MarketRiskPanel'
import IndexComparison from './IndexComparison'
import type { PeriodProps } from './SoxlSeries'

const page = 'nasdaq-historical-annual-returns'
const {prices,total,rates} = common

export function NasdaqRiskStats(props:PeriodProps) {
  const [basis, setBasis] = useState<'price'|'total'>('price')
  const price = basis === 'price'
  const points = useMemo(()=>price ? riskSeries(prices,'nasdaq',rates) : riskSeries(total,'xcmp',rates),[price])
  const end = points.at(-1)!.date
  const ytd = Number(end.slice(0,4)) > annual.summary.end_year || end.slice(5,7) !== '12' || end < snapshot.through
  return <MarketRiskPanel {...props} points={points} basis={basis} ytd={ytd} treasuryThrough={snapshot.treasuryThrough}
    asset="Nasdaq Composite" prefix="nasdaq" page={page}
    source={<>
      <p>Price returns use the <a href="https://finance.yahoo.com/quote/%5EIXIC/history/">Nasdaq Composite closing level</a>. Total returns use the <a href="https://fred.stlouisfed.org/series/NASDAQXCMP">Nasdaq Composite Total Return Index (XCMP)</a>, which reinvests dividends. Daily risk figures can extend beyond the monthly inflation cutoff used in the annual total and real return tables.</p>
      <p>Before September 1981 we convert the <a href="https://fred.stlouisfed.org/series/DTB3">three-month Treasury bill discount rate</a> to an investment yield using a 91-day bill and a 365-day year.</p>
    </>}
    comparison={<a href="#nasdaq-compare">Compare price returns and risk with the Dow and S&amp;P 500 →</a>}
    note="Annualized measures use 252 trading days. Treasury rates and XCMP come from FRED. Nasdaq price history comes from Yahoo Finance.">
    <div className="soxl-choices nasdaq-basis">
      <div role="group" aria-label="Risk return type">
        <button type="button" aria-pressed={price} onClick={()=>setBasis('price')}>Price return</button>
        <button type="button" aria-pressed={!price} onClick={()=>setBasis('total')}>Total return</button>
      </div>
      <span>{price ? 'From 1971 · Excludes dividends' : 'From September 2003 · Reinvests dividends'}</span>
    </div>
  </MarketRiskPanel>
}

export function NasdaqComparison(props:PeriodProps) {
  return <IndexComparison {...props} market="nasdaq" page={page} prices={prices} rates={rates} />
}
