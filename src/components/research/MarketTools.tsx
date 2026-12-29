import SoxlDownloads from './SoxlDownloads'
import { date } from './IndexRiskSections'
import type { markets } from '../home/homeLinks'

export function MarketTools({ticker,detailed=false, miniLabTicker, miniLabLabel = 'Mini Prediction Lab', publicMiniLab = false, showMiniLab = Boolean(miniLabTicker), label = 'TNI market tools'}:{
  detailed?: boolean
  ticker?: string
  miniLabTicker?: (typeof markets)[number]['ticker']
  miniLabLabel?: string
  publicMiniLab?: boolean
  showMiniLab?: boolean
  label?: string
}) {
  const labHome = publicMiniLab ? 'https://tradingninvestment.com/' : '/'
  const labQuery = miniLabTicker ? '?ticker=' + miniLabTicker : ''
  return (
    <nav className={showMiniLab ? 'soxl-tools with-mini-lab' : 'soxl-tools'} aria-label={label}>
      {showMiniLab && (
        <a className="mini-lab-link" href={labHome + labQuery + '#prediction-lab'}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 3h6M10 3v6L4 19a1.4 1.4 0 0 0 1.2 2h13.6a1.4 1.4 0 0 0 1.2-2L14 9V3M7 14h10" /></svg>
          {miniLabLabel}{miniLabTicker && ' · ' + miniLabTicker}
        </a>
      )}
      <a target={detailed?"_blank":undefined} rel={detailed?"noopener":undefined} href={'https://app.tradingninvestment.com/prediction-lab' + (ticker ? '?ticker='+encodeURIComponent(ticker) : '')}>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4v16h18M6 15l5-6 4 3 6-8m-5 0h5v5" /></svg>
{detailed?<span className="sf-product"><strong>Prediction Lab<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg></strong><small>See the {ticker} outlook</small></span>:'Prediction Lab'}      </a>
      <a target={detailed?"_blank":undefined} rel={detailed?"noopener":undefined} href="https://app.tradingninvestment.com/live/news">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 20h14a2 2 0 0 0 2-2V8h-4M5 20a2 2 0 0 1-2-2V4h14v14a2 2 0 0 0 2 2M7 8h6M7 12h6M7 16h3" /></svg>
{detailed?<span className="sf-product"><strong>News Agent<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg></strong><small>Track market news</small></span>:'News Agent'}      </a>
    </nav>
  )
}

export function declineDownloads(asset:'XLF'|'DIS'|'KO'|'HD'|'CSCO'|'MU'|'AVGO'|'META'|'V'|'CVX'|'UNH'|'BA'|'WMT'|'CAT'|'NVDA'|'TQQQ'|'SOXL'|'Nasdaq'|'QQQM'|'SQQQ'|'Dow', page?:string) {
  const index = asset === 'Nasdaq' || asset === 'Dow'
  const name = asset === 'Nasdaq' ? 'Nasdaq Composite' : asset === 'Dow' ? 'Dow Jones Industrial Average' : asset
  return function riskDownloads(points:[string, number, number][], base?:number) {
    const first = points[0], last = points[points.length-1]
    const title = base ? 'Recovery' : 'Drawdown'
    const measure = base ? 'Share of selected peak' : 'Drawdown'
    const value = (row:typeof first) => base ? row[1]/base*100 : row[2]
    const low = points.reduce((a,b)=>value(b)<value(a) ? b : a)
    const summary = [['Milestone','Date','Close',measure],
      ...[first,low,last].map((row,i)=>[['Start','Low','End'][i],date(row[0]),(index ? '' : '$')+row[1].toFixed(2),value(row).toFixed(asset==='SQQQ'?5:2)+'%'])]
    return <SoxlDownloads page={page} filename={asset+'-'+title+'-'+first[0]+'-'+last[0]} report={()=>({
      title:asset+'   /   ' + title,
      subtitle:date(first[0])+' – '+date(last[0])+'   /   '+measure,
      chart:{dates:points.map(p=>p[0]),lines:[{label:asset,color:base ? '#08715b' : '#ab372d',values:points.map(value)}]},
      table:summary,
      note:index ? name+' price index. Earlier periods use plotted extremes and turning points. Sources · TNI and Yahoo Finance.' : 'Split-adjusted prices exclude distributions. Source · Yahoo Finance.',
    })} data={()=>[
      ['Date',index ? name+' close' : asset+' close ($)',measure+' (%)'],
      ...points.map(row=>[row[0],row[1],+value(row).toFixed(6)]),
    ]} />
  }
}
