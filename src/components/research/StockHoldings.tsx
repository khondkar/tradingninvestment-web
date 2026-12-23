import { Fragment, useState } from 'react'
import { dowSorts, rankDowHoldings } from '../../research/annual-returns/dowHoldings'
import { date } from './IndexRiskSections'
import { pct } from './IndexReturnControls'
import SoxlDownloads from './SoxlDownloads'
import './SoxlHoldings.css'
import './StockHoldingsTable.css'

type Holding = {
  name:string, ticker:string, weight:number, gain:number, dd:number, ytd:number|null,
  base:number, peak:number, end:number, date:string, start?:string, since?:number
}
type Props = {
  snapshot:{holdings:Holding[], baseline:string, asOf:string, through:string, membersAsOf?:string}
  market:'soxl'|'nasdaq'|'qqqm'|'dow'
  names?:Record<string,string>
}
const measures = {weight: 'Fund weight', gain: 'Gain to peak', dd: 'Loss from peak', ytd: 'YTD return'}
type Measure = keyof typeof measures
const keys = Object.keys(measures) as Measure[]
const price = (n: number) => n.toLocaleString('en-US', {style:'currency', currency:'USD'})

export default function StockHoldings({snapshot, market, names = {}}:Props) {
  const {holdings, asOf, through, baseline} = snapshot
  const totalWeight = holdings.reduce((sum, stock) => sum + stock.weight, 0)
  const dow = market === 'dow'
  const index = dow || market === 'nasdaq'
  const qqqm = market === 'qqqm'
  const weightLabel = index ? 'Index weight' : 'Fund weight'
  const title = dow ? 'Dow Jones Industrial Average · All 30 stocks' : index ? 'Nasdaq Composite top 10 holdings' : market.toUpperCase()+'’s top 10 stock holdings'
  const listing = holdings.filter(stock=>stock.ytd == null)
  const scope = index ? ' of the index' : ' of fund assets'
  const [selected, select] = useState<string | null>(null)
  const [metric, change] = useState<Measure>('weight')
  const [ascending, setAscending] = useState(false)
  const order = dowSorts.find(option => option.metric === metric && option.ascending === ascending)!
  const ranked = dow ? rankDowHoldings(holdings, metric, ascending) : holdings
  function chooseColumn(key: Measure) {
    if (dow) setAscending(key === metric ? !ascending : key === 'dd')
    change(key)
  }
  const limit = Math.max(...holdings.map(stock => Math.abs(stock[metric] ?? 0)), 0.01)
  return <section id={market+'-holdings'} className="dow-adjust-panel soxl-holdings" aria-labelledby={market+'-stock-holdings'}>
    <div className="soxl-holdings-title">
      <div>
        <h2 id={market+'-stock-holdings'}>{title}</h2>
        <span>Weights on <time dateTime={asOf}>{date(asOf)}</time> · Prices through <time dateTime={through}>{date(through)}</time></span>
      </div>
      <div className="soxl-weight-total"><strong>{totalWeight.toFixed(2)}%</strong>{scope}</div>
    </div>
    {dow ? <p>The Dow gives more weight to higher-priced shares. At the latest close, <strong>{holdings[0].name}</strong> had the largest weight at <strong>{holdings[0].weight.toFixed(2)}%</strong>. The ten highest-priced stocks accounted for <strong>{holdings.slice(0,10).reduce((sum,s)=>sum+s.weight,0).toFixed(2)}%</strong> of the Dow.</p> : qqqm ? <p>The Invesco NASDAQ 100 ETF tracks the Nasdaq-100. The weights below show each stock’s share of fund assets. Stock returns measure the individual shares, not their contribution to QQQM.</p> : index ? <p>Nasdaq ranks Alphabet’s two share classes separately. Weights follow Nasdaq’s fact sheet. Prices update after each trading session.</p> : <p>SOXL uses swaps to target three times the <strong>daily</strong> move of the NYSE Semiconductor Index.
      These weights cover only shares held directly, excluding swaps and cash.</p>}
    {listing.map(stock=><p key={stock.ticker} className="dow-adjust-note">{stock.ticker} returned <strong>{pct(stock.since)}</strong> since its first close on {date(stock.start!)}. It has no prior year-end close for YTD.</p>)}
    {dow && <label className="dow-stock-sort">
      Sort Dow 30
      <select value={order.label} onChange={event => {
        const next = dowSorts[event.currentTarget.selectedIndex]
        change(next.metric)
        setAscending(next.ascending)
      }}>
        {dowSorts.map(option => <option key={option.label} value={option.label}>{option.label}</option>)}
      </select>
    </label>}
    <p className="dow-adjust-note">{dow
      ? 'Select a column to sort, then select it again to reverse the order. Select a stock for prices and peak date.'
      : 'Select a column to change the bars or a stock to see its prices and peak date.'}</p>
    <SoxlDownloads page={dow ? 'stock-market-historical-returns' : index ? 'nasdaq-historical-annual-returns' : qqqm ? 'qqqm-stock' : 'soxl-etf'} filename={(dow ? 'Dow-30-' : index ? 'Nasdaq-top-10-' : market.toUpperCase()+'-top-10-') + asOf + '-' + metric + (dow ? (ascending ? '-asc' : '-desc') : '')} report={() => ({
      title: dow ? 'Dow 30 · ' + order.label : title,
      subtitle:'Weights on ' + date(asOf) + '   /   Prices through ' + date(through) + '   /   ' + totalWeight.toFixed(2) + '%' + scope,
      note:dow ? 'Price weights use the 30 closing prices. Individual stock returns exclude dividends. Sources · State Street and Yahoo Finance.' : qqqm ? 'Source · ETFIQ and Yahoo Finance. A dash indicates no prior year-end close. Stock returns exclude dividends.' : index ? 'Nasdaq COMP weights and Yahoo Finance prices. A dash indicates a new listing without a prior year-end close.' : 'Direct stocks only. Gain to peak starts at the ' + date(baseline) + ' close. Sources include Direxion and Yahoo Finance.',
      table:[['Stock','Weight','Gain to peak','Loss from peak','YTD return','Peak date'], ...ranked.map((s,i) =>
        [(i+1) + '.  ' + s.ticker + '   ' + (names[s.ticker] ?? s.name), s.weight.toFixed(2)+'%',pct(s.gain),pct(s.dd),pct(s.ytd ?? undefined),date(s.date)])],
      widths:[.32,.105,.14,.155,.12,.16],
      bars:{column:1+keys.indexOf(metric), values:ranked.map(s=>s[metric] ?? 0)},
    })} data={() => [
      ['Rank','Ticker','Company','Weight date',weightLabel+' (%)','Starting date','Starting close ($)','Peak date','Peak close ($)','Closing date','Close ($)','Gain to peak (%)','Loss from peak (%)','YTD return (%)',...((!dow && index || qqqm) ? ['Return since starting close (%)'] : [])],
      ...ranked.map((s,i)=>[i+1,s.ticker,names[s.ticker] ?? s.name,asOf,s.weight,s.start ?? baseline,s.base,s.date,s.peak,through,s.end,s.gain,s.dd,s.ytd ?? '',...((!dow && index || qqqm) ? [s.since ?? ''] : [])]),
    ]} />
    <div className="soxl-holdings-grid">
      <table aria-label={dow ? title + ' · ' + order.label : title+' by weight with price gains and losses'}>
        <thead><tr>
          <th scope="col">Stock</th>
          {keys.map(key => <th key={key} scope="col" data-active={key === metric}
            aria-sort={dow && key === metric ? (ascending ? 'ascending' : 'descending') : undefined}>
            <button type="button" aria-pressed={metric === key} onClick={() => chooseColumn(key)}>
              {key === 'weight' ? weightLabel : measures[key]}
              {dow && key === metric && <span aria-hidden="true">{ascending ? ' ↑' : ' ↓'}</span>}
            </button>
          </th>)}
        </tr></thead>
        <tbody>
          {ranked.map((stock, index) => {
            const name = names[stock.ticker] ?? stock.name
            const open = selected === stock.ticker
            const toggle = () => select(open ? null : stock.ticker)
            const shade = metric === 'weight' ? 'weight' : (stock[metric] ?? 0) < 0 ? 'down' : 'up'
            return <Fragment key={stock.ticker}>
              <tr className="soxl-row" data-open={open} onClick={toggle}>
                <th scope="row">
                  <button type="button" aria-label={stock.ticker + ' · ' + name + ' closing prices'} aria-expanded={open}>
                    <span className="soxl-rank">{index+1}</span>
                    <span className="soxl-equity"><strong>{stock.ticker}</strong><span>{name}</span></span>
                    <span aria-hidden="true" className="soxl-toggle">{open ? '−' : '+'}</span>
                    <span aria-hidden="true" className="soxl-track"><i className={shade} style={{width: Math.abs(stock[metric] ?? 0)/limit*100 + '%'}} /></span>
                  </button>
                </th>
                {keys.map(key => <td key={key} data-active={metric === key} className={key === 'weight' ? 'weight' : (stock[key] ?? 0) < 0 ? 'down' : 'up'}>
                  {key === 'weight' ? stock.weight.toFixed(2) + '%' : pct(stock[key] ?? undefined)}
                </td>)}
              </tr>
              {open && <tr className="soxl-detail"><td colSpan={5}>
                <strong>{name}</strong> · <a href={'https://finance.yahoo.com/quote/' + stock.ticker + '/history/'}>{stock.ticker} price history ↗</a>
                <dl>
                  <div><dt>{date(stock.start ?? baseline)}</dt><dd>{price(stock.base)}</dd></div>
                  <div><dt>Peak · {date(stock.date)}</dt><dd>{price(stock.peak)}</dd></div>
                  <div><dt>{date(through)}</dt><dd>{price(stock.end)}</dd></div>
                </dl>
              </td></tr>}
            </Fragment>
          })}
        </tbody>
      </table>
    </div>
    <p className="dow-adjust-note">Gain to peak runs from the {date(baseline)} close{listing.length>0 && ' or the first close for a new listing'} to the highest closing price in {through.slice(0,4)}.
      Loss from peak measures the decline from that high to {date(through)}. YTD compares the two closing dates.
      The largest move sets the bar scale. Stock returns reflect splits and exclude dividends.</p>
    {dow ? <p className="dow-adjust-note">TNI divides each stock’s closing price by the sum of all 30 closing prices. We checked the constituent list against <a href="https://www.ssga.com/us/en/individual/etfs/state-street-spdr-dow-jones-industrial-average-etf-trust-dia">State Street’s DIA holdings</a> dated {date(snapshot.membersAsOf!)}. Weights follow the <a href="https://www.spglobal.com/spdji/en/indices/equity/dow-jones-industrial-average/">Dow’s price-weighted methodology</a>. Prices come from Yahoo Finance. The returns show how today’s members performed individually, including periods before they joined.</p> : qqqm ? <p className="dow-adjust-note">Sources · <a href="https://etfiq.com/funds/qqqm/holdings/">ETFIQ portfolio weights</a> · <a href="https://www.invesco.com/us/en/financial-products/etfs/invesco-nasdaq-100-etf.html">Invesco fund details</a> · Yahoo Finance closing prices</p> : index ? <p className="dow-adjust-note">Sources · <a href="https://indexes.nasdaq.com/docs/FS_COMP.pdf">Nasdaq Composite fact sheet (PDF)</a> · Yahoo Finance closing prices</p> : <p className="dow-adjust-note">Sources · <a href="https://www.direxion.com/holdings/SOXL.csv">Direxion holdings (CSV)</a>
      {' · '}<a href="https://www.direxion.com/product/daily-semiconductor-bull-bear-3x-etfs">Fund objective</a>
      {' · '}Yahoo Finance closing prices</p>}
    <a className="dow-adjust-back" href={'#'+market+'-return-measures'}>Back to return measures ↑</a>
  </section>
}
