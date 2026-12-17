import { useMemo, useState } from 'react'
import { common, treasuryThrough } from '../../research/annual-returns/indexHistory'
import { dowStudy, parseDia } from '../../research/annual-returns/dowStudy'
import { riskSeries } from '../../research/leveraged-etf/fundRisk'
import snapshot from '../../data/market/dow/holdings.json'
import diaHistory from '../../data/market/dow/dia.csv?raw'
import annual from '../../data/charts/dowAnnualReturns.json'
import MarketRiskPanel from './MarketRiskPanel'
import IndexComparison from './IndexComparison'
import type { PeriodProps } from './SoxlSeries'

const page = 'stock-market-historical-returns'
const prices = dowStudy(common.prices, snapshot.recent, snapshot.through)
const dia = parseDia(diaHistory, snapshot.through)

export function DowRiskStats(props:PeriodProps) {
  const [basis,setBasis] = useState<'price'|'total'>('price')
  const price = basis === 'price'
  const points = useMemo(()=>price ? riskSeries(prices,'dow',common.rates)
    : riskSeries(dia,'dia',common.rates),[price])
  const end = points.at(-1)!.date
  const ytd = Number(end.slice(0,4)) > annual.summary.end_year || end.slice(5,7) !== '12'
  return <MarketRiskPanel {...props} points={points} basis={basis} ytd={ytd}
    treasuryThrough={treasuryThrough} asset={price ? 'Dow Jones' : 'DIA ETF'} prefix="dow" page={page}
    source={<>
      <p>Daily price risk uses <a href="https://finance.yahoo.com/quote/%5EDJI/history/">Dow Jones Industrial Average closes</a> from the same dates as the comparison. The dividend view uses <a href="https://finance.yahoo.com/quote/DIA/history/">DIA adjusted closes</a> from January 1998. The annual Total Return tab uses the index’s own dividend history.</p>
      <p>Before September 1981 we convert the <a href="https://fred.stlouisfed.org/series/DTB3">three-month Treasury bill discount rate</a> to an investment yield using a 91-day bill and a 365-day year.</p>
    </>}
    comparison={<a href="#dow-compare">Compare Dow, Nasdaq and S&amp;P 500 price risk →</a>}
    note={price ? 'Dow price returns exclude dividends. Sources · TNI, Yahoo Finance and FRED.' : 'DIA ETF adjusted closes include distributions and fund expenses. Sources · Yahoo Finance and FRED.'}>
    <div className="soxl-choices nasdaq-basis">
      <div role="group" aria-label="Risk return type">
        <button type="button" aria-pressed={price} onClick={()=>setBasis('price')}>Dow price return</button>
        <button type="button" aria-pressed={!price} onClick={()=>setBasis('total')}>DIA ETF total return</button>
      </div>
      <span>{price ? 'From 1971 · Excludes dividends' : 'From 1998 · Reinvests distributions'}</span>
    </div>
    {!price && <p className="dow-adjust-note">The <a href="https://www.ssga.com/us/en/individual/etfs/state-street-spdr-dow-jones-industrial-average-etf-trust-dia">DIA ETF</a> tracks the Dow. Its returns include fund expenses and can differ from the Dow’s total return.</p>}
  </MarketRiskPanel>
}

export function DowComparison(props:PeriodProps) {
  return <IndexComparison {...props} market="dow" page={page} prices={prices} rates={common.rates} />
}
