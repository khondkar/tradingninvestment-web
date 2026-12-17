import { useMemo } from 'react'
import type { SoxlStudy } from '../../research/annual-returns/leveragedEtfDataRegistry'
import { riskSeries } from '../../research/leveraged-etf/fundRisk'
import { date } from './IndexRiskSections'
import type { PeriodProps } from './SoxlSeries'
import MarketRiskPanel from './MarketRiskPanel'

type Props = PeriodProps & {study:SoxlStudy, ytd:boolean}
export default function SoxlRisk({study, ...props}:Props) {
  const points = useMemo(()=>riskSeries([...study.earlyCloses, ...study.comparison], 'soxl', study.treasury),[study])
  return <MarketRiskPanel {...props} points={points} asset="SOXL" prefix="soxl" basis="total" treasuryThrough={study.treasury.at(-1)![0]}
    source={<p>We use daily total returns from <a href="https://finance.yahoo.com/quote/SOXL/history/">Yahoo Finance adjusted closes</a>.</p>}
    comparison={<>You can <a href="#soxl-compare">compare SOXL with SMH and USD</a> from their first shared close on {date(study.comparison[0].date)}.</>}
    note="Annualized measures use 252 trading days. Calmar excludes partial years. Sources include Yahoo Finance and FRED (DGS3MO)." />
}
