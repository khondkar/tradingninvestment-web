import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { EntryStudy } from './EntryStudy'
import { EtfMarketLinks, EtfSpotlight } from '../components/research/EtfSpotlight'
import { paydayPublication } from '../research/tqqq-payday/publication'
import { backtestPublication } from '../research/qqq-qld-tqqq/publication'
import { scannerResearchProfiles as profiles } from './scannerResearchProfiles'
import { dateLabel, dailyFunds, filters, matches, session, snapshotTime, toCsv, universe, type Fund, type Screen, type SortKey } from './scannerUniverse'
import { formatTarget } from './leveragedTargets'
import ScannerFundDetails from './ScannerFundDetails'
import snxx from '../data/charts/snxxSndkMonthlyComparison.json'
import './ScannerFundDetails.css'
import './EtfComparison.css'
import './EtfDesk.css'

const Performance=lazy(()=>import('./PriceComparison').then(m=>({default:m.PriceComparison})))
const Compare=lazy(()=>import('./EtfComparison'))
const chartThrough=universe.map(f=>f.preview?.to??'').sort().at(-1)
const small=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2})
const amount=(n:number|null,unit='')=>n==null?'—':unit+small.format(n)
const percent=(n:number|null)=>n==null?'—':(n>0?'+':'')+n.toFixed(2)+'%'
const price=(n:number|null)=>n==null?'—':'$'+n.toFixed(2)
const targets=[...new Set(dailyFunds.map(f=>Math.abs(f.target!)))].sort((a,b)=>a-b)
const groups=[...new Set(dailyFunds.map(f=>f.group))].sort()
const issuers=[...new Set(dailyFunds.map(f=>f.issuer))].sort()
const pageSize=15
const sortLabels:Record<SortKey,string>={research:'Research first',ticker:'Ticker',price:'Close',change:'1-day change',volume:'Volume',aum:'Assets',target:'Daily target',exposure:'Exposure',issuer:'Issuer',name:'Name',fee:'Fee'}
const icons={
  search:'M20.5 20.5 16 16 M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15',
  filter:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5', right:'m9 6 6 6-6 6', close:'M6 6l12 12M18 6 6 18',
  book:'M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
  link:'M10 14l4-4M8 10l-3 3a4.2 4.2 0 0 0 6 6l3-3M16 14l3-3a4.2 4.2 0 0 0-6-6l-3 3',
  chart:'M4 20V4m0 16h16M8 15v-4m5 4V6m5 9V9'
}
function Icon({name}:{name:keyof typeof icons}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]}/></svg>
}
function fromUrl(){
  const url=new URLSearchParams(location.search)
  const state={...filters}
  for(const k of ['q','factor','side','group','issuer','pool','minVol','minAssets'] as const)state[k]=url.get(k)||filters[k]
  if(!['daily','all'].includes(state.pool))state.pool='daily'
  if(!['All','Long','Inverse'].includes(state.side))state.side='All'
  if(!groups.includes(state.group))state.group=''
  if(!issuers.includes(state.issuer))state.issuer=''
  if(!targets.map(String).includes(state.factor))state.factor=''
  state.current=url.get('current')==='true'
  state.covered=url.get('covered')==='true'
  state.desc=url.get('desc')!=='false'
  const sort=url.get('sort') as SortKey
  if(Object.hasOwn(sortLabels,sort))state.sort=sort
  return state
}
function writeUrl(state:Screen,selected:string[]){
  const loc = new URL(location.href)
  for(const k of Object.keys(filters) as (keyof Screen)[]){
    if(state[k]===filters[k])loc.searchParams.delete(k)
    else loc.searchParams.set(k,String(state[k]))
  }
  if(selected.length) loc.searchParams.set('compare',selected.join(','))
  else loc.searchParams.delete('compare')
  if(location.protocol!=='file:')history.replaceState(history.state,'',loc)
  return loc.href
}
function download(rows:Fund[]){
  const url=URL.createObjectURL(new Blob([toCsv(rows)],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download='TNI-ETF-screen-'+session+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),10000)
}
function Target({fund}:{fund:Fund}){
  return fund.target?<span className={fund.target<0?'ed-badge ed-minus':'ed-badge'}>{formatTarget(fund.target)}</span>:<span title="No daily target in this screen">—</span>
}
function MiniChart({fund,onOpen}:{fund:Fund;onOpen:()=>void}){
  if(!fund.preview)return <span title="History pending">—</span>
  const {from,to,values}=fund.preview
  const valid=values.filter((v):v is number=>v!=null)
  const lo=Math.min(...valid),hi=Math.max(...valid)
  const y=(value:number)=>hi===lo?18:32-28*(value-lo)/(hi-lo)
  const path=values.map((v,i)=>v==null?'':(values[i-1]==null?'M':'L')+(2+i*92/(values.length-1)).toFixed(2)+' '+y(v).toFixed(2)).join('')
  const delta=valid.at(-1)!-valid[0]
  return <button type="button" className="ed-spark" aria-label={'Open one-month chart for '+fund.ticker}
      title={fund.ticker+' · '+dateLabel(from,true)+' – '+dateLabel(to,true)} onClick={onOpen}>
    <svg viewBox="0 0 98 36" width="98" height="36" aria-hidden="true" style={{color:delta>0?'#008369':delta<0?'#bc4054':'#607783'}}>
      <path d={'M2 '+y(valid[0])+' H94'} stroke="#bfced1" strokeDasharray="3 3" fill="none"/>
      <path d={path} stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" strokeLinecap="round" fill="none"/>
      <circle cx="94" cy={y(valid.at(-1)!)} r="2.7" fill="currentColor"/>
    </svg>
  </button>
}
function FundDialog({fund:f,close,period}:{fund:Fund;close:()=>void;period:string}){
  const [overview,setOverview]=useState(false)
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    dialog.showModal()
    return ()=>{dialog.close();document.body.style.overflow=overflow}
  },[])
  const fields=[
    ['Closing price',price(f.price),f.date],['Session change',percent(f.change),f.date],['Assets',amount(f.aum,'$'),f.assetsAsOf],
    ['Shares traded',amount(f.volume),f.volumeAsOf],['Expense ratio',f.fee==null?'—':f.fee.toFixed(2)+'%',f.feeAsOf],
    ['Avg. volume '+(f.extra?.avgVolumePeriod||''),f.extra?.avgVolumeMillion==null?'—':amount(f.extra.avgVolumeMillion*1e6),f.extra?.asOf]
  ]
  const last=snxx.months.at(-1)
  return <dialog ref={ref} className="ed-dialog" aria-labelledby="ed-dialog-t" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div><button className="ed-close" onClick={close} aria-label="Close details"><Icon name="close"/></button>
      <div className="ed-eyebrow">Fund details</div>
      <h2 id="ed-dialog-t">{f.ticker} <Target fund={f}/></h2>
      <p>{f.name} {f.source && <>· <a href={f.source} target="_blank" rel="noreferrer">{f.issuer} objective ↗</a></>}</p>
      {f.archive?<p className="ed-archive">Archived {f.archive.kind} · Prices through {dateLabel(f.preview.to,true)} · <a href={f.archive.notice} target="_blank" rel="noreferrer">Issuer notice ↗</a></p>:<p>{f.target?f.exposure+' · '+f.group+' · Daily reset':'Directory candidate. A daily leveraged or inverse target has not been established.'}</p>}
      <div className="ed-fund-tabs" role="group" aria-label="Fund view">
        <button aria-pressed={!overview} onClick={()=>setOverview(false)}>Performance</button>
        <button aria-pressed={overview} onClick={()=>setOverview(true)}>Overview</button>
      </div>
      {!overview?<Suspense fallback={<p role="status">Loading chart…</p>}><Performance tickers={[f.ticker]} initialPeriod={period}/></Suspense>:<>
      <dl className="ed-facts">{fields.map(([key,value,asOf])=><div key={key}><dt>{key}</dt><dd>{value}</dd>
        <small>{value==='—'?'Unavailable':dateLabel(asOf,true)}</small></div>)}</dl>
      </>}
      {f.research&&<a className="ed-btn ed-primary" href={f.research}>Open {f.ticker} research ↗</a>}
      {['TQQQ','QLD'].includes(f.ticker)&&<p><a href={paydayPublication.path}>Explore all 82 rolling backtests →</a></p>}
      {overview&&f.ticker==='SNXX'&&last&&<p>Last recorded month ({last.month}) · SNXX {percent(last.snxx_return_pct)} versus SNDK {percent(last.sndk_return_pct)}. {snxx.months.length} months in this study.</p>}
      <details><summary>Market data sources</summary><a href={f.archive?.source??'https://finance.yahoo.com/quote/'+f.ticker+'/'} target="_blank" rel="noreferrer">{f.archive?'Archived closes':'Yahoo Finance'} ↗</a>
      {f.extra?.sources.map((url,i)=><p key={url}><a href={url}>Additional source {i+1} ↗</a></p>)}</details>
      {overview&&profiles[f.ticker]&&<ScannerFundDetails ticker={f.ticker} profileOnly/>}
    </div>
  </dialog>
}
export function EtfDesk({previewPair}:{previewPair?:string[]}={}){
  const [study,setStudy]=useState(false)
  useEffect(()=>{
    function route(){
      setStudy(location.hash==='#entry-test')
      if(location.hash==='#entry-test'||location.hash==='#scanner')window.scrollTo(0,0)
    }
    route()
    window.addEventListener('hashchange',route)
    return ()=>window.removeEventListener('hashchange',route)
  },[])
  const [screen,setScreen]=useState(filters)
  const [selected,setSelected]=useState<string[]>([])
  const [page,setPage]=useState(0)
  const [more,setMore]=useState(false)
  const [active,setActive]=useState<Fund|null>(null)
  const [chartPeriod,setChartPeriod]=useState('1Y')
  const [compare,setCompare]=useState(false)
  const top=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    function read(){
      const state=fromUrl()
      if(document.body.dataset.etfDirectory==='all')state.pool='all'
      setScreen(state);setPage(0)
      setMore(!!(state.issuer||state.minVol||state.minAssets||state.current))
      const params=new URLSearchParams(location.search)
      const list=previewPair??(params.get('compare')||'').toUpperCase().split(',')
      const chosen=[...new Set(list)].filter(t=>universe.some(f=>f.ticker===t)).slice(0,4)
      setSelected(chosen)
      if(chosen.length===1&&previewPair)setActive(universe.find(f=>f.ticker===chosen[0])??null)
      if(chosen.length>1&&(previewPair||params.get('view')==='performance')){
        setCompare(true)
      }
    }
    read()
    if(location.protocol==='file:')return
    window.addEventListener('popstate',read)
    return ()=>window.removeEventListener('popstate',read)
  },[previewPair])
  const rows=useMemo(()=>matches(screen),[screen])
  const pages=Math.ceil(rows.length/pageSize)
  const start=page*pageSize
  const patch=(delta:Partial<Screen>)=>{
    const state={...screen,...delta}
    setScreen(state);setPage(0);writeUrl(state,selected)
  }
  const reset=()=>{patch(filters);setMore(false)}
  const select=(symbols:string[])=>{setSelected(symbols);writeUrl(screen,symbols)}
  const toggle=(ticker:string)=>select(selected.includes(ticker)?selected.filter(t=>t!==ticker):selected.length<4?[...selected,ticker]:selected)
  const sort=(key:SortKey)=>patch({sort:key,desc:screen.sort===key?!screen.desc:!['ticker','name','exposure','issuer','fee'].includes(key)})
  const go=(i:number)=>{setPage(i);top.current?.scrollIntoView({block:'start'});top.current?.focus({preventScroll:true})}
  const th=(key:SortKey,name:string,cls='')=><th className={cls} scope="col" aria-sort={screen.sort===key?screen.desc?'descending':'ascending':'none'}>
    <button onClick={()=>sort(key)}>{name} <span aria-hidden="true">{screen.sort===key?screen.desc?'↓':'↑':'↕'}</span></button></th>
  const dropdown=(key:'group'|'issuer'|'factor'|'minVol'|'minAssets'|'pool',label:string,items:string[],format:(x:string)=>string=x=>x)=>
    <select aria-label={label} value={screen[key]} onChange={e=>patch({[key]:e.target.value})}>
      {key!=='pool'&&<option value="">{label}</option>}
      {items.map(i=><option key={i} value={i}>{format(i)}</option>)}
    </select>
  const sessionSummary=dateLabel(session,true)
  const extraCount=[screen.minVol,screen.minAssets,screen.issuer,screen.current].filter(Boolean).length
  if(study)return <main className="etf-desk tni-les"><div className="ed-inner"><EntryStudy back={()=>{location.hash='scanner'}}/></div></main>
  return <main className={'etf-desk tni-les'+(selected.length?' ed-selected':'')}>
    <div className="ed-inner">
      <header className="ed-lead">
        <div><nav aria-label="Breadcrumb"><a href="/research/">Research</a> / <a href="/research/etfs/leveraged/">Leveraged ETFs</a></nav>
          <h1>Leveraged ETF Scanner</h1>
          <p>Compare long and inverse funds by exposure, daily target and trading volume.</p>
          <a className="ed-trial" href="#entry-test"><Icon name="chart"/> What if you missed the dip? <span>→</span></a>
          <div className="ed-asof"><span/> Latest close · {sessionSummary} <i/> Charts through {dateLabel(chartThrough,true)}</div>
        </div>
        <EtfSpotlight/>
      </header>
      <EtfMarketLinks />
      <div className="ed-work" ref={top} tabIndex={-1}>
        <div className="ed-top">
          <div className="ed-tabs" role="group" aria-label="ETF direction">{['All','Long','Inverse'].map(v=>
            <button key={v} aria-pressed={screen.side===v} onClick={()=>patch({side:v})}>{v==='All'?'All directions':v}</button>)}</div>
          <div className="ed-actions">
            <button onClick={()=>patch({covered:!screen.covered})} aria-pressed={screen.covered}><Icon name="book"/>With research</button>
            <button onClick={()=>download(rows)} disabled={!rows.length}><Icon name="down"/>Export CSV</button>
          </div>
        </div>
        <div className="ed-tools">
          <label className="ed-find"><Icon name="search"/><input type="search" id="tni-les-search" aria-label="Search ETFs" value={screen.q} placeholder="Ticker, index, sector or issuer" onChange={e=>patch({q:e.target.value})}/></label>
          {dropdown('factor','Leverage',targets.map(String),n=>n+'×')}
          {dropdown('group','Asset class',groups)}
          <button className="ed-btn" aria-expanded={more} onClick={()=>setMore(!more)}><Icon name="filter"/>Filters {extraCount||''}</button>
          <button className="ed-clear" onClick={reset}>Reset</button>
        </div>
        {more&&<div className="ed-more">
          {dropdown('issuer','Issuer',issuers)}
          {dropdown('minVol','Min. volume',['100000','1000000','5000000','10000000'],s=>amount(+s)+'+ shares')}
          {dropdown('minAssets','Min. assets',['100000000','1000000000','5000000000'],s=>amount(+s,'$')+'+ assets')}
          <label><input type="checkbox" checked={screen.current} onChange={e=>patch({current:e.target.checked})}/> {sessionSummary} prices only</label>
        </div>}
        <div className="ed-status">
          <strong role="status">{rows.length} {screen.pool==='all'?'matches':rows.length===1?'ETF':'ETFs'}</strong>
          {dropdown('pool','Universe',['daily','all'],v=>v==='daily'?'Daily targets ('+dailyFunds.length+')':'All candidates ('+universe.length+')')}
          <div className="ed-sort">
            <select aria-label="Sort funds" value={screen.sort} onChange={e=>sort(e.target.value as SortKey)}>{Object.entries(sortLabels).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select>
            <button aria-label="Reverse sort" onClick={()=>patch({desc:!screen.desc})}>{screen.desc?'↓':'↑'}</button>
          </div>
        </div>
        {screen.pool==='all'&&<p className="ed-caution">Includes non-daily funds, ETNs and historical listings. Archive charts end at the last available close. A dash means unavailable.</p>}
        <table className="ed-results" aria-label="ETF scanner results">
          <thead><tr><th scope="col" aria-label="Select to compare"/>{th('ticker','Fund','ed-first')}{th('target','Target')}{th('price','Close')}{th('change','1D %')}<th className="ed-trend" scope="col">1M chart</th>{th('volume','Volume','ed-vol')}{th('aum','Assets','ed-assets')}{th('fee','Fee','ed-fee')}<th scope="col">Research</th><th scope="col" aria-label="Details"/></tr></thead>
          <tbody>{rows.slice(start,start+pageSize).map(f=>{
            const checked=selected.includes(f.ticker)
            return <tr key={f.ticker} className={checked?'ed-picked':''}>
              <td><input type="checkbox" checked={checked} disabled={!checked&&selected.length===4} aria-label={'Compare '+f.ticker} onChange={()=>toggle(f.ticker)}/></td>
              <th scope="row"><button title={f.name} onClick={()=>setActive(f)}>{f.ticker}{f.archive&&<span className="ed-archive-tag">Archive</span>}<small>{f.target?f.exposure:f.name===f.ticker?f.exposure:f.name}</small></button></th>
              <td><Target fund={f}/></td>
              <td>{price(f.price)}<small className={f.date!==session?'ed-old':''}>{dateLabel(f.date,!!f.archive)}</small></td>
              <td className={(f.change??0)>0?'ed-up':(f.change??0)<0?'ed-loss':''}>{percent(f.change)}</td>
              <td className="ed-trend"><MiniChart fund={f} onOpen={()=>{setChartPeriod('1M');setActive(f)}}/></td>
              <td className="ed-vol" title={dateLabel(f.volumeAsOf,true)}>{amount(f.volume)}</td>
              <td className="ed-assets" title={dateLabel(f.assetsAsOf,true)}>{amount(f.aum,'$')}</td>
              <td className="ed-fee" title={dateLabel(f.feeAsOf,true)}>{f.fee==null?'—':f.fee.toFixed(2)+'%'}</td>
              <td>{f.research?<a href={f.research} aria-label={f.ticker+' research'}><Icon name="book"/><span>Study</span></a>:'—'}</td>
              <td><button aria-label={'Details for '+f.ticker} onClick={()=>setActive(f)}><Icon name="right"/></button></td>
            </tr>
          })}</tbody>
        </table>
        {!rows.length&&<div className="ed-none">No funds match this screen. <button onClick={reset}>Reset filters</button>
          {screen.pool==='daily'&&<button onClick={()=>patch({...filters,q:screen.q,pool:'all'})}>Search all candidates</button>}</div>}
        {pages>0&&<div className="ed-pages"><span>{start+1}–{Math.min(start+pageSize,rows.length)} of {rows.length}</span>
          <button disabled={!page} onClick={()=>go(page-1)}>← Previous</button>
          <span>{page+1} / {pages}</span>
          <button disabled={page+1>=pages} onClick={()=>go(page+1)}>Next →</button></div>}
      </div>
      <p className="ed-footnote">Tap a mini chart to expand the last available month, or a ticker for longer periods. Select up to four tickers to compare. Prices are saved closes by session. An earlier date appears in amber. A dash means unavailable. <a href="#scanner-guide">Sources &amp; guide</a></p>

      <section className="ed-library" aria-labelledby="ed-reading">
        <div><h2 id="ed-reading">ETF research</h2><a href="/research/etfs/leveraged/">All studies →</a></div>
        <div className="ed-articles">
          <a href={paydayPublication.path}><small>01 / TQQQ</small>How did a single dip account for all 14 wins?<span>Read the study ↗</span></a>
          <a href={backtestPublication.path}><small>02 / QQQ · QLD · TQQQ</small>Monthly investing or a lump sum?<span>Compare time periods ↗</span></a>
          <a href="/sqqq-etf/"><small>03 / SQQQ · −3×</small>When did SQQQ lose money as the Nasdaq-100 fell?<span>Explore SQQQ ↗</span></a>
          <a href="/qqqm-stock/"><small>04 / QQQM · 1×</small>How did an unleveraged Nasdaq-100 fund recover?<span>Explore QQQM ↗</span></a>
        </div>
      </section>
      <section className="ed-guide" id="scanner-guide">
        <details className="tni-les-guide-toggle"><summary>How to use the leveraged ETF scanner</summary>
          <p>Search for a ticker, issuer or exposure. Choose a daily target or direction, then filter by volume or assets. Click the ticker for dated details and a link to the issuer. Export CSV includes the entire filtered result.</p>
          <h3>Try it: compare TQQQ and SOXL</h3>
          <p>Select each ticker using the checkbox. The selection stays visible across searches. Choose Compare to chart returns over the same period. Open Overview for fund details.</p>
          <button className="ed-btn" onClick={()=>{select(['TQQQ','SOXL']);setCompare(true)}}>Compare TQQQ and SOXL</button>
        </details>
        <details><summary>Data sources and coverage</summary>
          <p>Current listings use saved Yahoo Finance data. Archived charts use Stock Analysis and Investing.com daily closes through the last date displayed. Open a chart for its source. Snapshot saved {new Date(snapshotTime).toISOString().slice(0,16).replace('T',' ')} UTC. {dailyFunds.filter(f=>f.price!=null&&f.date===session).length} of {dailyFunds.length} daily targets have a close for {sessionSummary}. Earlier observations retain their original session dates.</p>
          <p>Each daily target has an issuer reference in the fund details. The full directory includes {universe.length-dailyFunds.length} other candidates. They may include inactive products, notes or funds without daily leverage. Fee dates can differ. Confirm current terms in the prospectus.</p>
        </details>
        <details><summary>What does a daily target mean?</summary><p>A 3× fund seeks three times the benchmark’s return for one day before costs. Compounding, volatility and expenses can produce a very different result over several days. Leveraged and inverse funds can lose value rapidly. <a href="https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-alerts/sec">Read the SEC investor bulletin ↗</a></p></details>
      </section>
      <nav className="ed-links" aria-label="Related market research">
        <a href="/sp-500-monthly-returns/">S&amp;P 500 Monthly Returns</a>
      </nav>
    </div>
    {!!selected.length&&<aside className="ed-tray" aria-label="Selected ETFs">
      <strong role="status">{selected.length} / 4</strong>
      <div>{selected.map(t=><button key={t} onClick={()=>toggle(t)} aria-label={'Remove '+t}>{t} ×</button>)}</div>
      <button onClick={()=>select([])}>Clear</button>
      <button className="ed-btn ed-primary" onClick={()=>selected.length===1?setActive(universe.find(f=>f.ticker===selected[0])??null):setCompare(true)}>{selected.length===1?'View chart →':'Compare ('+selected.length+') →'}</button>
    </aside>}
    {active&&<FundDialog fund={active} period={chartPeriod} close={()=>{setActive(null);setChartPeriod('1Y')}}/>}
    {compare&&<Suspense fallback={<p className="ed-tray" role="status">Loading comparison… <button onClick={()=>setCompare(false)}>Cancel</button></p>}><Compare tickers={selected} onClose={()=>setCompare(false)}/></Suspense>}
  </main>
}
