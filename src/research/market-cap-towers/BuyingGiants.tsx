import { useState } from 'react'
import { monthEnds, ranking, type Leader, type Period } from './history'
import styles from './giants.css?raw'

const image = '/research-media/market-cap-towers/TNI-Buying-Americas-Giants.png'
const title = 'Buying America’s giants'
const money = (gain: number) => '$' + (100 + gain).toFixed(2)
const pct = (gain: number) => (gain > 0 ? '+' : '−') +
  (Math.round(Math.abs(gain) * 10 + 1e-8) / 10).toFixed(1) + '%'
function company(row: Leader) {
  if (row.name === 'Facebook') return 'Facebook (Meta)'
  if (row.name === 'America Online (AOL)') return 'America Online'
  return row.name
}

// Match the published artwork's shared $0–400 scale and 60 monthly intervals.
const x = (month: number) => 76 + 526 * month / 60
const y = (value: number) => 325 - 325 * value / 400
function line(period: Period) {
  return monthEnds(period).map(([,gain], i) =>
    (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(100 + Number(gain)).toFixed(2)).join(' ')
}

function series(year: number) {
  return ranking(year).map(row => ({
    rank: row.rank, name: company(row),
    data: row.after && { gain:row.after.gain, path:line(row.after) },
  }))
}
const panels = [1999, 2019].map(year => ({year, rows:series(year)}))

type Row = typeof panels[number]['rows'][number]
function covered(row: Row): row is Row & {data: NonNullable<Row['data']>} {
  return row.data !== null
}

function GiantsPanel({year, rows}: typeof panels[number]) {
  const available = rows.filter(covered)
  const wins = available.filter(row => row.data.gain > 0).length
  const losses = available.filter(row => row.data.gain < 0).length
  const [pick, setPick] = useState(() => available.find(r => r.name === 'Microsoft') ?? available[0])
  const gain = pick.data.gain
  const interval = 'Dec ' + year + ' → Dec ' + (year + 5)
  return <section className="giants-panel" aria-label={interval}>
    <div className="giants-years">{interval}</div>
    <h3 className={losses > wins ? 'giants-loss' : 'giants-gain'}>
      {losses > wins ? losses + ' of ' + available.length + ' lost money'
        : wins + ' of ' + available.length + ' gained'}
    </h3>
    <div className="giants-view">
      <svg className="giants-plot" viewBox="-4 -17 638 392" role="img"
        aria-label={'Month-end value of $100, ' + interval + '. ' + pick.name + ' is highlighted in blue.'}>
        {[400,300,200,100,0].map(v => <g key={v}>
          <path d={'M76 '+y(v)+'H602'} stroke={v === 100 ? '#576b77' : '#d4dcd9'}
            strokeWidth={v === 100 ? 2.1 : 1.3} strokeDasharray={v === 100 ? '7 5' : undefined}/>
          <text x="62" y={y(v)+7} textAnchor="end" fontSize="22" fontWeight={v===100 ? 700 : 400}
            fill={v===100 ? '#10283c' : '#4d6270'}>${v}</text>
        </g>)}
        {[0,1,2,3,4,5].map(i => <text key={i} x={x(i*12)} y="359" textAnchor="middle"
          fontSize="21" fontWeight="500" fill="#4d6270">{year+i}</text>)}
        <g fill="none" strokeLinejoin="round">
          {available.map(r => <path key={r.rank} d={r.data.path} strokeWidth="3.4"
            stroke={r.data.gain > 0 ? '#4faa8a' : '#d68a73'} opacity=".73"/>)}
          <path d={pick.data.path} stroke="#204ad0" strokeWidth="5.8" strokeLinecap="round"/>
          <circle cx="602" cy={y(100+gain)} r="8" fill="#204ad0" stroke="#faf9f3" strokeWidth="2.5"/>
        </g>
      </svg>
      <div className="giants-result" aria-live="polite" aria-atomic="true">
        <span>{pick.name}</span><span>$100 → {money(gain)}</span>
      </div>
    </div>
    <div className="giants-columns" aria-hidden="true"><span>Rank / Company</span><span>Return</span><span>Value</span></div>
    <div role="group" aria-label={'Select a company from '+year}>
      {rows.map(row => {
        const rank = <span className="giants-number">{String(row.rank).padStart(2,'0')}</span>
        if (!covered(row)) return <div key={row.rank} className="giants-row giants-unavailable">
          {rank}<span>{row.name}</span><span>—</span><span>—</span>
        </div>
        const change = pct(row.data.gain), value = money(row.data.gain)
        return <button type="button" className="giants-row" key={row.rank} aria-pressed={row===pick}
          aria-label={row.name+', rank '+row.rank+' in '+year+', five-year return '+change+', ending value '+value}
          onClick={()=>setPick(row)}>
          {rank}<span>{row.name}</span>
          <strong className={row.data.gain<0?'giants-loss':'giants-gain'}>{change}</strong>
          <span>{value}</span>
        </button>
      })}
    </div>
  </section>
}

export function BuyingGiants() {
  return <figure id="buying-americas-giants" className="giants" aria-labelledby="giants-title">
    <style>{styles}</style>
    <figcaption>
      <span>Select a company in either table to highlight its history.</span>
      <a href={image} download="TNI-Buying-Americas-Giants.png">Download PNG ↓</a>
    </figcaption>
    <div className="giants-paper">
      <div className="giants-brand"><span><b>TNI</b> TradingNInvestment</span><span>U.S. Market History &nbsp; / &nbsp; 01</span></div>
      <h2 id="giants-title">{title}</h2>
      <p className="giants-question">What happened to $100 invested in each of the 10 largest U.S. companies?</p>
      <div className="giants-pair">{panels.map(panel => <GiantsPanel key={panel.year} {...panel}/>)}</div>
      <div className="giants-notes">
        <p>Each line tracks one stock at month-end with dividends reinvested. Companies are ranked by market value at the start.</p>
        <p>Lucent and AOL lack verified five-year histories. The 1999 counts cover eight stocks. Both periods exclude taxes and fees.</p>
        <div><a href="#return-method">Source &nbsp;/&nbsp; TNI market cap rankings and Yahoo Finance adjusted closes</a>
          <strong>tradingninvestment.com</strong></div>
      </div>
    </div>
  </figure>
}
