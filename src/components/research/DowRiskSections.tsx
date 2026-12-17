import risk from '../../data/charts/dowRisk.json'
import { IndexDrawdown, IndexRecovery, date } from './IndexRiskSections'
import { declineDownloads } from './MarketTools'

function Basis() {
  return <><p className="dow-adjust-note">Calculated from daily Dow closing levels through {date(risk.through)}, excluding dividends and inflation. The 1919 closing high anchors the decline already underway when the chart begins in 1921. The 1- to 20-year views plot every daily close. Earlier chart segments show monthly drawdown extremes and each episode’s turning points. Dates and statistics use the full daily history.</p>
    <p className="dow-adjust-note">Sources include the <a href="https://svmiller.com/stevedata/reference/DJIA.html">historical DJIA daily series</a> through 1991 and <a href="https://finance.yahoo.com/quote/%5EDJI/history/">Yahoo Finance daily closes</a> from 1992.</p>
    <a className="dow-adjust-back" href="#dow-return-measures">Back to return measures ↑</a></>
}

const props = { risk, prefix: 'dow', name: 'Dow Jones', shortName: 'Dow', basis: <Basis />,
  downloads: declineDownloads('Dow', 'stock-market-historical-returns') } as const
export function DowDrawdown() { return <IndexDrawdown {...props} /> }
export function DowRecovery() { return <IndexRecovery {...props} /> }
