import type { StockStudy } from '../../research/annual-returns/stockDataRegistry'
import type { ReturnMethodRow } from '../charts/DividendCompoundingExplorer'
import { pct } from './IndexReturnControls'
import { date } from './IndexRiskSections'
import SoxlDownloads from './SoxlDownloads'

export default function FundAnnualDownloads({ticker,page,study,methods}:{
  ticker:string, page:string, study:StockStudy, methods:ReturnMethodRow[]
}) {
  const {risk} = study
  const annual = methods.map(row => ({...row, adjusted:study.real.find(real => real.year === row.year)}))
  const year = (row:typeof annual[number]) => String(row.year) + (row.is_ytd ? ' YTD' : '')
  return <SoxlDownloads page={page} filename={ticker+'-annual-returns-' + risk.through}
    report={()=>({
      title:ticker+'   /   Annual returns',
      subtitle:'All years   /   Prices through ' + date(risk.through) + '   /   Inflation through ' + date(study.real.at(-1)!.date),
      table:[['Year','Price return','Total return','Inflation','Real total return'], ...annual.slice().reverse().map(row=>
        [year(row),pct(row.price_return),pct(row.total_return),pct(row.adjusted?.inflation),pct(row.adjusted?.real)])],
      widths:[.17,.19,.2,.19,.25],
      note:'Total returns reinvest distributions. Real returns use U.S. CPI-U. Sources include Yahoo Finance and FRED.',
    })}
    data={()=>[
      ['Year','Close date','Price return (%)','Total return (%)','CPI matched date','Inflation (%)','Real total return (%)'],
      ...annual.map(row=>[year(row),row.data_through ?? '',row.price_return ?? '',row.total_return ?? '',row.adjusted?.date ?? '',row.adjusted?.inflation ?? '',row.adjusted?.real ?? '']),
    ]} />
}
