import { useState } from 'react'
import featureStyles from './TqqqFeaturedVideo.css?raw'
import entryStudy from '../../research/tqqq-payday/entry-study.json'
import dataset from '../../data/charts/tqqqQldQqqComparison.json'
import { compareInvestment } from '../../research/leveraged-etf/tqqqHub'
import { selectPairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { backtestPublication, backtestVideo } from '../../research/qqq-qld-tqqq/publication'
import { paydayPublication, paydayVideo } from '../../research/tqqq-payday/publication'
import { pct } from './IndexReturnControls'
import { date } from './IndexRiskSections'
import { dollars, tone } from './TqqqHoldings'

const featuredVideo = {
  title:'$10,000 in TQQQ vs. QQQ',
  url:'https://www.youtube.com/watch?v=VyQn9NH37tw',
  embedUrl:'https://www.youtube-nocookie.com/embed/VyQn9NH37tw',
  poster:'https://i.ytimg.com/vi/VyQn9NH37tw/maxresdefault.jpg',
  fallback:'https://i.ytimg.com/vi/VyQn9NH37tw/hqdefault.jpg',
}

const studies=[
  {title:'Monthly investing vs. buying the dip',detail:'82 rolling ten-year tests',path:paydayPublication.path,
    text:'Why did all 14 winning dip strategies make their first purchase on the same day?',video:paydayVideo},
  {title:'QQQ vs. QLD vs. TQQQ',detail:'40 backtests across five time horizons',path:backtestPublication.path,
    text:'How did the ten-year winner finish last over five years?',video:backtestVideo},
  {title:'$12,000 in QQQ vs. TQQQ',detail:'Lump sum vs. monthly',path:'/qqq-vs-tqqq-dca-vs-buy-and-hold/',
    text:'When did buying $100 a month beat investing the full amount upfront?',
    video:featuredVideo},
]

export function TqqqVideos({visible}:{visible:boolean}) {
  const [selected,setSelected]=useState(0)
  const active=studies[selected]
  const title=active.video===featuredVideo?featuredVideo.title:active.title
  return <section id="tqqq-video" className="tq-content">
    <h2 id="tqqq-video-title">TQQQ video research</h2>
    <p className="tq-muted">Three studies with the charts, assumptions and full backtests below.</p>
    {visible&&window.location.protocol!=='file:'&&<iframe className="tq-player" title={title} src={active.video.embedUrl}
      referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen/>}
    {studies.map((study,i)=>{
      const featured=study.video===featuredVideo
      const label=featured?featuredVideo.title:study.title
      return <article key={study.path} className="tq-film">
        {visible&&window.location.protocol==='file:'?<a href={study.video.url} target="_blank" rel="noopener">▶ {label}</a>:
          <button type="button" aria-pressed={i===selected} onClick={()=>setSelected(i)}>▶ {label}</button>}
        <p>{featured?'Ten years of buying and holding each ETF.':study.detail+' · '+study.text}</p>
        <a href={study.path}>{featured?'Related $12,000 study':'Open full study'} →</a> · <a href={study.video.url} target="_blank" rel="noopener">YouTube ↗</a>
      </article>
    })}
  </section>
}

const tests=entryStudy.rows.find(row=>row.symbol==='TQQQ')!.tests
const excluded=entryStudy.periods.indexOf('2018-12')
const originalWinners=tests.filter(row=>row.dip>Math.max(row.monthly,row.trend))
const example=tests.find(row=>row.from==='2016-12-01')!
const whole=(value:number)=>'$'+Math.round(value).toLocaleString('en-US')

function DipTest(){
  const [skip,setSkip]=useState(false)
  const balance=skip?example.without[excluded]:example.dip
  const gap=balance-example.monthly
  const wins=skip?tests.filter(r=>r.without[excluded]>Math.max(r.monthly,r.trend)).length:originalWinners.length
  return <section className="tq-content tq-experiment" id="tqqq-dip-test">
    <h2>Did one day explain all {originalWinners.length} TQQQ dip wins?</h2>
    <p>In our {tests.length} rolling ten-year backtests, every winning dip strategy first bought TQQQ on <b>{date(originalWinners[0].first)}</b>. See what happens when you skip both December 2018 buy signals.</p>
    <div className="tq-switch">
      <button type="button" aria-pressed={!skip} onClick={()=>setSkip(false)}>Original strategy</button>
      <button type="button" aria-pressed={skip} onClick={()=>setSkip(true)}>Skip December 2018</button>
    </div>
    <div aria-live="polite">
      <p className="tq-note"><strong>{wins} of {tests.length} wins</strong> for buying the 20% QQQ dip. For the decade ending {date(example.to)}, the dip buyer finished <b>{whole(Math.abs(gap))} {gap>=0?'ahead of':'behind'} monthly investing.</b></p>
      <div className="tq-scroll"><table className="tq-table">
        <caption>{date(example.from)} to {date(example.to)} · $500 a month · $60,000 contributed</caption>
        <thead><tr><th>TQQQ strategy</th><th>Ending balance</th></tr></thead>
        <tbody>{[['Buy monthly',example.monthly],['Buy the 20% dip',balance],['Buy above the 200-day average',example.trend]].map(([label,value])=>
          <tr key={label}><th scope="row">{label}</th><td>{whole(+value)}<i style={{width:(100*Number(value)/Math.max(example.dip,example.trend,example.monthly,balance))+'%'}}/></td></tr>)}</tbody>
      </table></div>
      <p>First qualifying dip purchase in this example <b>{date(skip?example.next[excluded]:example.first)}</b>. Idle cash earned an assumed 3% annually. Only the eligible purchase dates change. All prices and deposits stay the same.</p>
    </div>
    <p className="tq-muted">Adjacent tests share 119 of 120 months. This checks how sensitive the result is to the entry date. It cannot establish a repeatable advantage. <a href={paydayPublication.path}>Read the full study →</a></p>
  </section>
}

function FeaturedVideo(){
  const [playing,setPlaying]=useState(false)
  const [poster,setPoster]=useState(featuredVideo.poster)
  return <article className="tq-feature" aria-labelledby="tqqq-feature-title">
    <header>
      <small>Featured video · 10 years</small>
      <a href={featuredVideo.url} target="_blank" rel="noopener">YouTube ↗</a>
    </header>
    <h3 id="tqqq-feature-title">{featuredVideo.title}</h3>
    {playing?<iframe className="tq-player" title={featuredVideo.title} src={featuredVideo.embedUrl+'?autoplay=1&playsinline=1'}
      referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/>:
      <a href={featuredVideo.url} target="_blank" rel="noopener" className="tq-poster"
        aria-label={'Play '+featuredVideo.title+' · Ten-year backtest'}
        onClick={e=>{
          if(window.location.protocol==='file:'||e.button!==0||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return
          e.preventDefault()
          setPlaying(true)
        }}>
        {poster&&<img src={poster} width="1280" height="720" loading="lazy" alt="TQQQ and QQQ ten-year backtest"
          onError={()=>setPoster(poster===featuredVideo.poster?featuredVideo.fallback:'')}/>}
        <svg aria-hidden="true" viewBox="0 0 72 52"><rect width="72" height="52" rx="13" fill="#e71926"/><path d="M30 13L51 26L30 39Z" fill="white"/></svg>
      </a>}
  </article>
}

export function TqqqLibrary(){
  return <section className="tq-library" aria-labelledby="tqqq-studies">
    <h2 id="tqqq-studies">TQQQ strategy backtests</h2>
    <style>{featureStyles}</style>
    <div className="tq-watch-grid" id="tqqq-featured-video">
      <FeaturedVideo/>
      <div className="tq-study-list">{studies.map(study=><a key={study.path} href={study.path}>
        <small>{study.detail}</small><strong>{study.title} ↗</strong><span>{study.text}</span>
      </a>)}</div>
    </div>
    <p>These backtests use different assumptions. Overlapping periods share price history and cannot count as independent trials.</p>
    <nav aria-label="Related market research">
      <a href="#tqqq-video">Watch all three videos</a>
      <a href="/stock-market-historical-returns/">Dow Jones returns by year</a>
      <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">Dow Jones 100-year history chart</a>
      <a href="/qqq-returns/">QQQ returns</a>
      <a href="/sqqq-etf/">SQQQ research</a>
      <a href="/research/etfs/leveraged/">Leveraged ETFs</a>
      <a href="/research/scanners/leveraged-etf/">ETF scanner</a>
    </nav>
    <DipTest/>
  </section>
}

export function InvestmentCalculator(){
  const {data,through,first_date:first}=dataset
  const [amount,setAmount]=useState('10000')
  const [start,setStart]=useState(()=>selectPairRange(data,'5Y')[0].date)
  const [end,setEnd]=useState(through)
  const result=compareInvestment(data,start,end,Number(amount))
  const tqqq=result?.funds[0]
  return <section className="tq-content" id="tqqq-calculator">
    <h2>TQQQ investment calculator</h2>
    <p className="tq-muted">What would a single purchase have been worth, and how much could it have lost along the way?</p>
    <div className="tq-inputs">
      <label>Amount in USD<input value={amount} min="0.01" step="0.01" type="number" onChange={e=>setAmount(e.target.value)}/></label>
      <label>Buy date<input value={start} min={first} max={through} type="date" onChange={e=>setStart(e.target.value)}/></label>
      <label>End date<input value={end} min={first} max={through} type="date" onChange={e=>setEnd(e.target.value)}/></label>
    </div>
    <div className="tq-switch">{(['YTD','1Y','3Y','5Y','10Y','ALL'] as const).map(range=>{
      const from=selectPairRange(data,range)[0].date
      return <button type="button" key={range} aria-pressed={start===from&&end===through} onClick={()=>{setStart(from);setEnd(through)}}>{range==='ALL'?'All':range}</button>
    })}</div>
    {result&&tqqq?<div aria-live="polite">
      <div className="tq-scroll"><table className="tq-table">
        <caption>From {date(result.start)} through {date(result.end)} · Distributions reinvested</caption>
        <thead><tr><th>Fund</th><th>Ending value</th><th>Total return</th><th>Max drawdown</th></tr></thead>
        <tbody>{result.funds.map(f=><tr key={f.symbol}><th scope="row">{f.symbol}</th><td>{dollars(f.value)}
          <i style={{width:(100*f.value/Math.max(...result.funds.map(v=>v.value)))+'%'}}/></td>
          <td className={tone(f.change)}>{pct(f.change)}</td><td className={tone(f.loss)}>{pct(f.loss)}</td></tr>)}</tbody>
      </table></div>
      <p className="tq-note">{tqqq.loss<0?<>At its deepest drawdown in this period, the TQQQ position lost <strong>{dollars(tqqq.lost)} ({pct(tqqq.loss)})</strong> from {date(tqqq.peak)} to {date(tqqq.low)}. {tqqq.recovery?'It regained that peak on '+date(tqqq.recovery)+'.':'It was still below that peak at the end of the period.'}</>:'TQQQ had no closing decline over this period.'}</p>
    </div>:<p role="alert">Enter a positive amount and a range with at least two trading days between {date(first)} and {date(through)}.</p>}
    <p className="tq-muted">This calculation uses the first and last available closes inside your date range. It assumes fractional shares, reinvested distributions and no trading costs or taxes. Drawdown measures the largest percentage fall from a closing high within the period.</p>
    <a href="#nasdaq-growth">Explore the three growth curves →</a>
  </section>
}
