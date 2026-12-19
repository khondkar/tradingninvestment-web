import { useState } from 'react'
import portfolio from '../../data/market/tqqq/portfolio.json'
import { dailyMove } from '../../research/leveraged-etf/tqqqHub'
import { date } from './IndexRiskSections'
import { pct } from './IndexReturnControls'

export const dollars=(n:number)=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
export const change=(n:number)=>(n<0?'−':n>0?'+':'')+dollars(Math.abs(n))
export const tone=(n:number)=>n>0?'tq-up':n<0?'tq-down':''
const number=(n:number)=>n.toLocaleString('en-US')
const {stocks,derivatives,dates,asOf,through}=portfolio
const quotes:Record<string,number[]>=portfolio.quotes
const leaders=stocks.slice(0,10).map(row=>({...row,move:quotes[row.ticker]?dailyMove(quotes[row.ticker]):null}))
const total=(rows:{weight:number}[])=>dollars(rows.reduce((sum,r)=>sum+r.weight,0))
const modes=['Top 10','All stocks ('+stocks.length+')','Swaps & futures'] as const

export function Trace({series,wide=false}:{series:number[],wide?:boolean}) {
  const min=Math.min(...series),span=Math.max(...series)-min
  const points=series.map((n,i)=>[i*160/(series.length-1),span?42-38*(n-min)/span:23].join(',')).join(' ')
  return <svg className={'tq-trace '+(wide?'':tone(series.at(-1)!-series[0]))} viewBox="0 0 160 46" aria-hidden="true" preserveAspectRatio="none">
    <path d={'M0 46 L'+points+' L160 46 Z'} fill="currentColor" opacity=".09"/>
    <polyline points={points} stroke="currentColor" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>
  </svg>
}

function Stock({row}:{row:typeof leaders[number]}) {
  const [open,setOpen]=useState(false)
  const {ticker,name,weight,shares,marketValue,move}=row
  const series=quotes[ticker]
  return <>
    <tr>
      <th scope="row"><button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>
        <span aria-hidden="true">{open?'−':'+'}</span><strong>{ticker}</strong><small>{name}</small>
      </button></th>
      <td>{weight.toFixed(2)}%<i style={{width:(weight/leaders[0].weight*100)+'%'}}/></td>
      <td className="tq-history">{series?<Trace series={series}/>:'—'}</td>
      <td className="tq-prior">{move?dollars(move.previous):'—'}</td>
      <td><b>{move?dollars(move.close):'—'}</b></td>
      <td className={'tq-day-usd '+tone(move?.change??0)}>{move?change(move.change):'—'}</td>
      <td className={tone(move?.change??0)}>{move?pct(move.percent):'—'}
        {move&&<span className="tq-stacked-usd">{change(move.change)}</span>}
      </td>
    </tr>
    {open&&<tr className="tq-detail"><td colSpan={7}>
      <b>{name}</b> · {number(shares)} shares worth {dollars(marketValue)} on {date(asOf)}.
      {series&&<>
        <div className="tq-wide"><Trace series={series} wide/></div>
        <div>{date(dates[0])} to {date(through)} · {dollars(series[0])} to {dollars(series.at(-1)!)} ({pct((series.at(-1)!/series[0]-1)*100)})</div>
        <div>Previous close {dollars(move!.previous)} on {date(dates.at(-2)!)} · <a href={'https://finance.yahoo.com/quote/'+ticker+'/history/'}>Check prices ↗</a></div>
      </>}
    </td></tr>}
  </>
}

function exportPrices(){
  const lines=[['Ticker','Exposure %','Holdings date','Previous session','Previous USD','Session','Close USD','Change USD','Change %'],
    ...leaders.map(({ticker,weight,move})=>[ticker,weight,asOf,dates.at(-2),move?.previous,through,move?.close,move?.change,move?.percent.toFixed(4)])]
  return 'data:text/csv;charset=utf-8,'+encodeURIComponent(lines.map(line=>line.join(',')).join('\r\n'))
}

export default function TqqqHoldings({source}:{source:string}) {
  const [mode,setMode]=useState(0)
  const [search,setSearch]=useState('')
  const filtered=stocks.filter(row=>(row.ticker+' '+row.name).toLowerCase().includes(search.trim().toLowerCase()))
  const ranked=leaders.filter(row=>row.move).sort((a,b)=>b.move!.percent-a.move!.percent)
  const up=ranked.filter(r=>r.move!.change>0).length
  return <section id="tqqq-holdings" className="tq-content">
    <div className="tq-heading"><h2>TQQQ holdings</h2><a href={source+'#Holdings'}>ProShares · {date(asOf)} ↗</a></div>
    <p className="tq-muted">For every $100 in net assets, TQQQ holds <b>{total(stocks)} in stocks</b> and gets <b>{total(derivatives)} of exposure</b> through swaps and futures.</p>
    <div className="tq-tools">
      <div className="tq-switch">{modes.map((label,i)=><button type="button" key={label} aria-pressed={i===mode} onClick={()=>setMode(i)}>{label}</button>)}</div>
      {mode===0&&<a download={'TQQQ-top-10-'+through+'.csv'} href={exportPrices()}>↓ CSV</a>}
      {mode===1&&<input type="search" aria-label="Search stock holdings" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Ticker or company"/>}
    </div>
    {mode===0&&<>
      <div className="tq-scroll"><table className="tq-table tq-leaders">
        <caption>Top 10 direct stocks by exposure · Price changes from {date(dates.at(-2)!)} to {date(through)}</caption>
        <thead><tr><th>Stock</th><th>Exposure</th><th className="tq-history">21 closes</th><th className="tq-prior">Previous</th><th>Close</th><th className="tq-day-usd">Day $</th><th>Day %</th></tr></thead>
        <tbody>{leaders.map(row=><Stock key={row.name} row={row}/>)}</tbody>
      </table></div>
      {ranked.length>0&&<p className="tq-note"><b>{up} of {ranked.length} rose</b> on {date(through)}. Best performer <strong>{ranked[0].ticker} {pct(ranked[0].move!.percent)}</strong> · Weakest <strong>{ranked.at(-1)!.ticker} {pct(ranked.at(-1)!.move!.percent)}</strong>.</p>}
      <p className="tq-muted">Select a stock to see its share count, market value and price history. Daily moves use each stock’s own closing prices from Yahoo Finance. Each percentage measures a stock’s own return. TQQQ also holds derivatives.</p>
    </>}
    {mode===1&&<div className="tq-scroll tq-long"><table className="tq-table">
      <caption>{filtered.length} matching stock positions as of {date(asOf)}</caption>
      <thead><tr><th>Company</th><th>Exposure</th><th>Shares</th><th>Market value</th></tr></thead>
      <tbody>{filtered.map(row=><tr key={row.name}><th scope="row">{row.ticker}<small>{row.name}</small></th><td>{row.weight.toFixed(2)}%</td><td>{number(row.shares)}</td><td>{dollars(row.marketValue)}</td></tr>)}</tbody>
    </table></div>}
    {mode===2&&<div className="tq-scroll"><table className="tq-table">
      <caption>Nasdaq-100 contracts as of {date(asOf)} · Notional measures the exposure of each contract.</caption>
      <thead><tr><th>Contract</th><th>Exposure</th><th>Notional</th></tr></thead>
      <tbody>{derivatives.map(row=><tr key={row.name}><th scope="row">{row.name}</th><td>{row.weight.toFixed(2)}%</td><td>{dollars(row.notional)}</td></tr>)}</tbody>
    </table></div>}
    <p className="tq-muted">Exposure weights come from ProShares, rounded to two decimal places. Cash and collateral are excluded from this view. <a href="#tqqq-compare">Compare TQQQ with QLD and QQQ →</a></p>
  </section>
}
