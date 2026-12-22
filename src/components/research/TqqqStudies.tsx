import { useState } from 'react'
import featureStyles from './TqqqFeaturedVideo.css?raw'
import entryStudy from '../../research/tqqq-payday/entry-study.json'
import dataset from '../../data/charts/tqqqQldQqqComparison.json'
import PurchaseCalculator from './PurchaseCalculator'
import { backtestPublication, backtestVideo } from '../../research/qqq-qld-tqqq/publication'
import { paydayPublication, paydayVideo } from '../../research/tqqq-payday/publication'
import { date } from './IndexRiskSections'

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
  return <PurchaseCalculator data={dataset.data} keys={['tqqq','qld','qqq']} link="#nasdaq-growth" action="Explore the three growth curves →"/>
}
