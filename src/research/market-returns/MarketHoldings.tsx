import { useEffect, useMemo, useRef, useState } from 'react'
import TableDisclosure from '../../components/research/TableDisclosure'
import list from '../../data/market-today/constituents.json'
import studies from '../generated/market-studies.json'
import { SectorRing, HoldingsPrint, fraction } from './HoldingsArt'
import { WriterButtons, toolsFor } from './WriterTools'
import './Holdings.css'

// Match a specific share class, including vendor spellings like BRK-B.
const tickerKey = (ticker: string) => ticker.toUpperCase().replaceAll('-', '.')
const bySymbol = new Map(studies.map(item => [tickerKey(item.symbol), item]))
const stocks = [...list.constituents].sort((a, b) => a.ticker.localeCompare(b.ticker, 'en'))
  .map(stock => {
    const item = bySymbol.get(tickerKey(stock.ticker))
    return { ...stock, articles: item?.type === 'Stock' ? item.articles : [] }
  })
const sectorSymbols: Record<string, string> = {
  'Communication Services': 'XLC', 'Consumer Discretionary': 'XLY', 'Consumer Staples': 'XLP',
  Energy: 'XLE', Financials: 'XLF', 'Health Care': 'XLV', Industrials: 'XLI',
  'Information Technology': 'XLK', Materials: 'XLB', 'Real Estate': 'XLRE', Utilities: 'XLU',
}
const sectorFund = (name: string) => bySymbol.get(sectorSymbols[name])
const nameKey = (s:string) => s.toUpperCase().replace(/\bAND\b|[^A-Z0-9]/g,'')
const research = studies.map(item => {
  const stock = item.type==='Stock' ? stocks.find(s=>tickerKey(s.ticker)===tickerKey(item.symbol)) : undefined
  const sector=stock?.sector ?? Object.keys(sectorSymbols).find(name=>sectorSymbols[name]===item.symbol) ?? ''
  const industry=stock?.industry ?? ''
  const terms=[item.symbol,item.name,stock?.company ?? '',sector,industry].map(nameKey)
  return {...item, sector, industry, terms}
})
const stockCount = research.filter(r=>r.type==='Stock').length
const fundCount = research.length-stockCount
const colors=['#007869','#225fa5','#6151ad','#ae4a7c','#d4693e','#ba881c','#638634','#219aa0','#5375b2','#844699','#364b65']
const sectors=[...new Set(stocks.map(r=>r.sector))]
  .map(name=>({name,size:stocks.filter(r=>r.sector===name).length,symbol:sectorSymbols[name]}))
  .sort((a,b)=>b.size-a.size).map((s,i)=>({...s,color:colors[i]}))
const companies=new Set(stocks.map(r=>r.company.replace(/ \(Class [A-Z]\)$/,''))).size
const total=stocks.length
const leaders=sectors.slice(0,3).reduce((a,b)=>a+b.size,0)
const headline='The three largest sectors by count represent '+fraction(leaders,total)+' of securities.'
const modes=['Stocks','TNI research','Sectors'] as const
const dated='Sep 16, 2026'
const note='Each dot represents one security. Source · Wikipedia, List of S&P 500 companies, '+dated+'.'
const description=sectors.map(s=>s.name+' '+s.size).join(', ')+'.'
function makeCSV(rows:(string|number)[][]){
  const text=rows.map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n')
  return 'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+text)
}
function stockCSV(data:typeof stocks){
  return makeCSV([['Ticker','Company','Sector','Industry'],...data.map(r=>[r.ticker,r.company,r.sector,r.industry])])
}
const allCSV=stockCSV(stocks)
function researchCSV(data:typeof research){
  return makeCSV([['Ticker','Name','Type','Sector','Industry','Coverage','Article','URL'],
    ...data.flatMap(r=>r.articles.map(a=>[r.symbol,r.name,r.type,r.sector,r.industry,
      r.comparison?'Comparison':'Direct',a.title,'https://tradingninvestment.com'+a.path]))])
}
const sectorsCSV=makeCSV([['Sector','ETF','Securities','Share of securities (%)'],...sectors.map(s=>[s.name,s.symbol,s.size,(100*s.size/total).toFixed(4)])])
const chartProps={sectors,total,companies}
function SectorLink({name}:{name:string}){
  const fund=sectorFund(name)
  return fund?<a className="mh-fund" href={fund.articles[0].path} title={fund.name} aria-label={fund.symbol+' ETF research for '+name}>{fund.symbol} ↗</a>:
    <span className="mh-fund">{sectorSymbols[name]}</span>
}
function StockName({stock}:{stock:typeof stocks[number]}){
  const [primary,...related]=stock.articles
  const content=<><strong>{stock.ticker}{primary?' ↗':''}</strong><span>{stock.company}</span></>
  return <>
    {primary?<a className="mh-symbol" href={primary.path} title={primary.title}>{content}</a>:<span className="mh-symbol">{content}</span>}
    {related.map(a=><a className="mh-related" key={a.path} href={a.path}>{a.title}</a>)}
  </>
}

function ResearchTable({results,clear}:{results:typeof research;clear:()=>void}){
  return <div className="mh-scroll" tabIndex={0} role="region" aria-label="Stock and ETF research">
    <table className="mh-table mh-research">
      <thead><tr><th aria-live="polite">Ticker &amp; name ({results.length})</th><th>Type</th></tr></thead>
      <tbody>{results.map(r=>{
        const [primary,...other]=r.articles
        return <tr key={r.symbol}>
          <th scope="row">
            <a className="mh-symbol" href={primary.path} title={primary.title}>
              <strong>{r.symbol} ↗</strong><span>{r.name}</span>
            </a>
            {other.length>0&&<details className="mh-related-studies">
              <summary>{other.length} more {other.length===1?'study':'studies'}</summary>
              {other.map(a=><a className="mh-related" key={a.path} href={a.path}>{a.title} ↗</a>)}
            </details>}
          </th>
          <td><b>{r.type}</b>{r.comparison?<span>Comparison only</span>:r.sector&&<span>{r.sector}</span>}</td>
        </tr>
      })}</tbody>
    </table>
    {!results.length&&<div role="status" className="mh-empty">No matches. <button type="button" onClick={clear}>Clear filters</button></div>}
  </div>
}

function SectorChart({sector,drill}:{sector:string;drill:(v:string)=>void}){
  const [hover,point]=useState('')
  const current=sectors.find(s=>s.name===sector)
  const active=hover||sector
  const summary=current?current.name+' accounts for '+current.size+' of '+total+' securities ('+fraction(current.size,total)+').':headline
  const choose=(name:string)=>{point('');drill(name===sector?'':name)}
  const paper=useMemo(()=><>
    <div hidden className="mh-print"><HoldingsPrint {...chartProps} active={sector}/></div>
    <div hidden className="mh-email"><HoldingsPrint {...chartProps} active={sector} narrow/></div>
  </>,[sector])
  return <>
    <div className="mh-heading">
      <h2 id="mh-title">S&amp;P 500 holdings</h2>
      <a href={list.source_url} aria-label={'Constituent list, '+dated}>Constituents · {dated} ↗</a>
    </div>
    <figure className="mh-figure" data-title="S&amp;P 500 holdings by sector" data-summary={summary}
      data-description={summary+' '+description} data-period={dated} data-note={note}
      data-download={'TNI-SP500-holdings-'+(current?.symbol||'by-sector')}>
      <div className="mh-wheel">
        <svg viewBox="0 0 400 400" aria-hidden="true" className="mh-ring" data-filtered={!!sector}>
          <SectorRing {...chartProps} active={active} onPoint={point} onPick={choose}/>
        </svg>
        <div className="mh-caption">1 dot = 1 security</div>
      </div>
      <div className="mh-insight">
        <div className="mh-idea"><strong>{fraction(leaders,total)}</strong> of securities are in three sectors</div>
        <div className="mh-leaders" aria-label="Largest sectors by number of securities" role="group">
          {sectors.slice(0,3).map(({name,color})=>
            <button key={name} type="button" aria-pressed={sector===name} aria-controls="mh-results"
              aria-label={name} onClick={()=>choose(name)}
              onPointerEnter={e=>{if(e.pointerType==='mouse')point(name)}} onPointerLeave={()=>point('')}>
              <i style={{background:color}}/>{name==='Information Technology'?'Technology':name}
            </button>)}
        </div>
        <TableDisclosure label={'All '+sectors.length+' sectors and ETFs'}>
          <div className="mh-list">
            <div className="mh-cols"><span>{sectors.length} sectors</span><span>Count</span><span>Share</span><span>ETF</span></div>
            {sectors.map(({name,size,color})=>
              <div key={name} className="mh-key" data-hot={name===active} data-selected={name===sector}
                onPointerEnter={e=>{if(e.pointerType==='mouse')point(name)}} onPointerLeave={()=>point('')}>
                <button type="button" aria-pressed={name===sector} onClick={()=>choose(name)} aria-controls="mh-results"
                  aria-label={name+', '+size+' securities, '+fraction(size,total)}>
                  <span><i style={{background:color}}/>{name}</span>
                  <b>{size}</b><strong>{fraction(size,total)}</strong>
                </button>
                <SectorLink name={name}/>
              </div>)}
          </div>
        </TableDisclosure>
      </div>
      {paper}
    </figure>
    <div className="mh-actions">
      {sector?<button className="mh-clear" type="button" onClick={()=>choose('')}>Clear ×</button>:<span>Sectors by security count</span>}
      <button type="button" className="mh-share" onClick={e=>toolsFor(e.currentTarget.closest('#sp500-holdings')!.querySelector('.mh-figure')!,false,true)}>Share</button>
      <WriterButtons scope="#sp500-holdings" target=".mh-figure"/>
    </div>
  </>
}
export default function Holdings(){
  const directory=useRef<HTMLDetailsElement>(null)
  const [mode,select]=useState<typeof modes[number]>('Stocks')
  const [query,setQuery]=useState('')
  const [sector,setSector]=useState('')
  const [type,setType]=useState('')
  const search=tickerKey(query.trim())
  const isSectors=mode==='Sectors'
  const isResearch=mode==='TNI research'
  const matches=useMemo(()=>stocks.filter(r=>(!sector||r.sector===sector)&&
    tickerKey([r.ticker,r.yahoo_symbol,r.company,r.industry].join(' ')).includes(search)),[sector,search])
  const results=useMemo(()=>{
    const term=nameKey(search)
    const rows=research.filter(r=>(!sector||r.sector===sector)&&(!type||r.type===type)&&
      (!term||r.terms.some(value=>value.includes(term))))
    // Place exact ticker matches first, especially one-letter symbols like V.
    return rows.sort((a,b)=>Number(nameKey(b.symbol)===term)-Number(nameKey(a.symbol)===term))
  },[type,sector,search])
  const filtered=matches.length!==total
  const download=useMemo(()=>isSectors?sectorsCSV:isResearch?researchCSV(results):filtered?stockCSV(matches):allCSV,
    [isSectors,isResearch,results,filtered,matches])
  function changeMode(next:typeof modes[number]){
    if(next!==mode && (isResearch||next==='TNI research')){
      setQuery('')
      setType('')
      setSector('')
    }
    select(next)
  }
  useEffect(()=>{
    function follow(){
      if(location.hash!=='#tni-research')return
      select('TNI research')
      setType('')
      setQuery('')
      setSector('')
      if(directory.current)directory.current.open=true
    }
    follow()
    window.addEventListener('hashchange',follow)
    return ()=>window.removeEventListener('hashchange',follow)
  },[])
  function drill(name:string){
    if(isSectors)select('Stocks')
    setType('')
    setSector(name)
    setQuery('')
    if(name && directory.current) directory.current.open=true
  }
  return <section id="sp500-holdings" className="mh-study" data-no-chart-share="" aria-labelledby="mh-title">
    <SectorChart sector={isSectors?'':sector} drill={drill}/>
    <div id="tni-research">
    <TableDisclosure detailsRef={directory} label={isSectors?'Sector table · '+sectors.length+' sectors':
      isResearch?'TNI research · '+stockCount+' stocks and '+fundCount+' ETFs':
      filtered?mode+' · '+matches.length+' of '+total:'Search all '+total+' securities · TNI research'}>
      <div className="mh-controls" data-research={isResearch}>
        <div className="mh-tabs" role="group" aria-label="Holdings view">
          {modes.map(m=><button type="button" key={m} aria-pressed={mode===m} onClick={()=>changeMode(m)}>{m}</button>)}
        </div>
        {!isSectors&&<>
          <label className="mh-search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
            <input type="search" value={query} onChange={e=>setQuery(e.target.value)}
              aria-label={isResearch?'Search research by ticker, company or ETF name':'Search holdings by ticker, company or industry'}
              placeholder={isResearch?'Ticker or name':'Find a stock'}/>
          </label>
          <select value={type||sector} aria-label={isResearch?'Filter research by type or sector':'Filter holdings by sector'}
            onChange={e=>{
              const value=e.target.value
              const category=value==='ETF'||value==='Stock'
              setType(category?value:'')
              setSector(category?'':value)
            }}>
            <option value="">{isResearch?'All research':'All sectors'}</option>
            {isResearch&&<><option value="Stock">Stocks ({stockCount})</option><option value="ETF">ETFs ({fundCount})</option></>}
            <optgroup label="Sectors">{sectors.map(s=><option key={s.name} value={s.name}>{s.name}</option>)}</optgroup>
          </select>
        </>}
        <a className="mh-csv" download={isSectors?'sp500-sectors.csv':isResearch?'tni-research.csv':filtered?'sp500-selection.csv':'sp500-constituents.csv'}
          href={download} aria-label={isSectors?'Download '+sectors.length+' sectors as CSV':isResearch?'Download matching research links as CSV':'Download '+matches.length+' matching securities as CSV'}>CSV ↓</a>
      </div>
      <div id="mh-results">
        {isResearch?<ResearchTable key={type+':'+sector+':'+query} results={results} clear={()=>drill('')}/>:isSectors?<div className="mh-scroll">
          <table className="mh-table mh-sectors">
            <thead><tr><th>Sector</th><th>ETF</th><th>Count</th><th>Share</th></tr></thead>
            <tbody>{sectors.map(({name,size})=><tr key={name}>
              <th scope="row"><button type="button" onClick={()=>drill(name)}>{name}</button></th>
              <td><SectorLink name={name}/></td><td>{size}</td><td>{fraction(size,total)}</td>
            </tr>)}</tbody>
          </table>
        </div>:<div className="mh-scroll" key={mode+':'+sector+':'+query} tabIndex={0} role="region" aria-label="Matching securities">
          <table className="mh-table mh-stocks">
            <thead><tr><th aria-live="polite">Stock ({matches.length})</th><th>Sector</th><th>Industry</th></tr></thead>
            <tbody>{matches.map(r=><tr key={r.ticker}>
              <th scope="row"><StockName stock={r}/></th><td>{r.sector}</td><td>{r.industry}</td>
            </tr>)}</tbody>
          </table>
          {!matches.length&&<div role="status" className="mh-empty">No matches. <button type="button" onClick={()=>{select('Stocks');drill('')}}>Clear filters</button></div>}
        </div>}
        {!isResearch&&(filtered||isSectors)?<a className="mh-full" href={allCSV} download="sp500-constituents.csv">All {total} securities · CSV ↓</a>:null}
      </div>
    </TableDisclosure>
    </div>
  </section>
}
