import { Fragment, useState } from 'react'
import snapshot from '../../data/charts/soxlTopStocks.json'
import { date } from './IndexRiskSections'
import { pct } from './IndexReturnControls'
import SoxlDownloads from './SoxlDownloads'
import './SoxlHoldings.css'

const {holdings, asOf, through, baseline} = snapshot
const totalWeight = holdings.reduce((sum, stock) => sum + stock.weight, 0)
const names: Record<string, string> = {
  AMD: 'Advanced Micro Devices', AVGO: 'Broadcom', MU: 'Micron Technology', INTC: 'Intel',
  NVDA: 'NVIDIA', TXN: 'Texas Instruments', ADI: 'Analog Devices', QCOM: 'Qualcomm',
  MPWR: 'Monolithic Power Systems', NXPI: 'NXP Semiconductors',
}
const measures = {weight: 'Fund weight', gain: 'Gain to peak', dd: 'Loss from peak', ytd: 'YTD return'}
type Measure = keyof typeof measures
const keys = Object.keys(measures) as Measure[]
const price = (n: number) => n.toLocaleString('en-US', {style:'currency', currency:'USD'})

export default function SoxlHoldings() {
  const [selected, select] = useState<string | null>(null)
  const [metric, change] = useState<Measure>('weight')
  const limit = Math.max(...holdings.map(stock => Math.abs(stock[metric])), 0.01)
  return <section id="soxl-holdings" className="dow-adjust-panel soxl-holdings" aria-labelledby="soxl-stock-holdings">
    <div className="soxl-holdings-title">
      <div>
        <h2 id="soxl-stock-holdings">SOXL’s top 10 stock holdings</h2>
        <span>Weights on <time dateTime={asOf}>{date(asOf)}</time> · Prices through <time dateTime={through}>{date(through)}</time></span>
      </div>
      <div className="soxl-weight-total"><strong>{totalWeight.toFixed(2)}%</strong> of fund assets</div>
    </div>
    <p>SOXL uses swaps to target three times the <strong>daily</strong> move of the NYSE Semiconductor Index.
      These weights cover only shares held directly, excluding swaps and cash.</p>
    <p className="dow-adjust-note">Select a column to compare the bars. Select a stock to see its prices and peak date.</p>
    <SoxlDownloads filename={'SOXL-top-10-' + asOf + '-' + metric} report={() => ({
      title:'SOXL’s top 10 stock holdings',
      subtitle:'Weights on ' + date(asOf) + '   /   Prices through ' + date(through) + '   /   ' + totalWeight.toFixed(2) + '% of fund assets',
      note:'Direct stocks only. Gain to peak starts at the ' + date(baseline) + ' close. Sources include Direxion and Yahoo Finance.',
      table:[['Stock','Weight','Gain to peak','Loss from peak','YTD return','Peak date'], ...holdings.map((s,i) =>
        [(i+1) + '.  ' + s.ticker + '   ' + (names[s.ticker] ?? s.name), s.weight.toFixed(2)+'%',pct(s.gain),pct(s.dd),pct(s.ytd),date(s.date)])],
      widths:[.32,.105,.14,.155,.12,.16],
      bars:{column:1+keys.indexOf(metric), values:holdings.map(s=>s[metric])},
    })} data={() => [
      ['Rank','Ticker','Company','Weight date','Fund weight (%)','Prior year-end','Prior close ($)','Peak date','Peak close ($)','Closing date','Close ($)','Gain to peak (%)','Loss from peak (%)','YTD return (%)'],
      ...holdings.map((s,i)=>[i+1,s.ticker,names[s.ticker] ?? s.name,asOf,s.weight,baseline,s.base,s.date,s.peak,through,s.end,s.gain,s.dd,s.ytd]),
    ]} />
    <div className="soxl-holdings-grid">
      <table aria-label="Top ten SOXL stocks by direct weight with price gains and losses">
        <thead><tr>
          <th scope="col">Stock</th>
          {keys.map(key => <th key={key} scope="col" data-active={key === metric}>
            <button type="button" aria-pressed={metric === key} onClick={() => change(key)}>{measures[key]}</button>
          </th>)}
        </tr></thead>
        <tbody>
          {holdings.map((stock, index) => {
            const name = names[stock.ticker] ?? stock.name
            const open = selected === stock.ticker
            const toggle = () => select(open ? null : stock.ticker)
            const shade = metric === 'weight' ? 'weight' : stock[metric] < 0 ? 'down' : 'up'
            return <Fragment key={stock.ticker}>
              <tr className="soxl-row" data-open={open} onClick={toggle}>
                <th scope="row">
                  <button type="button" aria-label={stock.ticker + ' · ' + name + ' closing prices'} aria-expanded={open}>
                    <span className="soxl-rank">{index+1}</span>
                    <span className="soxl-equity"><strong>{stock.ticker}</strong><span>{name}</span></span>
                    <span aria-hidden="true" className="soxl-toggle">{open ? '−' : '+'}</span>
                    <span aria-hidden="true" className="soxl-track"><i className={shade} style={{width: Math.abs(stock[metric])/limit*100 + '%'}} /></span>
                  </button>
                </th>
                {keys.map(key => <td key={key} data-active={metric === key} className={key === 'weight' ? 'weight' : stock[key] < 0 ? 'down' : 'up'}>
                  {key === 'weight' ? stock.weight.toFixed(2) + '%' : pct(stock[key])}
                </td>)}
              </tr>
              {open && <tr className="soxl-detail"><td colSpan={5}>
                <strong>{name}</strong> · <a href={'https://finance.yahoo.com/quote/' + stock.ticker + '/history/'}>{stock.ticker} price history ↗</a>
                <dl>
                  <div><dt>{date(baseline)}</dt><dd>{price(stock.base)}</dd></div>
                  <div><dt>Peak · {date(stock.date)}</dt><dd>{price(stock.peak)}</dd></div>
                  <div><dt>{date(through)}</dt><dd>{price(stock.end)}</dd></div>
                </dl>
              </td></tr>}
            </Fragment>
          })}
        </tbody>
      </table>
    </div>
    <p className="dow-adjust-note">Gain to peak runs from the {date(baseline)} close to the highest closing price in {through.slice(0,4)}.
      Loss from peak measures the decline from that high to {date(through)}. YTD compares the two closing dates.
      The largest move sets the bar scale. Stock returns reflect splits and exclude dividends.</p>
    <p className="dow-adjust-note">Sources · <a href="https://www.direxion.com/holdings/SOXL.csv">Direxion holdings (CSV)</a>
      {' · '}<a href="https://www.direxion.com/product/daily-semiconductor-bull-bear-3x-etfs">Fund objective</a>
      {' · '}Yahoo Finance closing prices</p>
    <a className="dow-adjust-back" href="#soxl-return-measures">Back to return measures ↑</a>
  </section>
}
