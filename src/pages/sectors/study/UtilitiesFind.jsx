import {useEffect,useRef,useState} from 'react'

// Match common ways readers describe a chart or a fund. Each intent points to one answer.
const aliases={
 'xlu-fund':['stock','ticker','etf','utilities etf','utilities select sector spdr','what is xlu','fact sheet','what is xlu stock','what is xlu etf'],
 'xlu-index':['index','components','composition'],
 'xlu-price':['price','stock price','etf price','etf stock price','closing price'],
 'xlu-quote':['quote','stock quote','today','stock price today','stock price today per share','premarket','marketwatch','yahoo finance'],
 'xlu-nav':['nav','premium','discount'],
 'xlu-largest':['top holdings','largest holding','biggest holdings'],
 'xlu-top-ten':['stock top 10 holdings','top 10 holdings','top 10'],
 'xlu-top-25':['top 25 holdings','top 25'],
 'xlu-dividend':['dividend','stock dividend','etf dividend','dividend history','stock dividend history','distribution'],
 'xlu-yield':['dividend yield','yield','etf yield','etf dividend yield'],
 'xlu-ex-dividend':['ex dividend date','ex date','dividend pay date','dividend schedule'],
 'xlu-fee':['fees','expense ratio','etf expense ratio','stock expense ratio','cost'],
 'xlu-split':['stock split','split','when did xlu split'],
 'xlu-outlook':['stock forecast','buy or sell','is xlu a buy','forecast','outlook'],
 'xlu-investment':['is xlu a good investment','diversification','is xlu a good long term investment'],
 'xlu-sources':['reddit','morningstar','source'],
 'xlu-annualized':['annualized return','cagr','five year annualized return'],
 'xlu-year-leader':['annual leader','best utilities etf'],
 'xlu-drawdown-method':['drawdown formula','maximum drawdown'],
 'xlu-shared-dates':['shared dates','dates changed'],
 'xlu-custom-help':['how to compare','ticker limit','custom help'],
 'xlu-return':['2026 return','reinvested dividends'],
 'xlu-cash-date':['recovery','break even']
}
const charts=[
 ['xlu-compare-custom','Custom comparison · XLU, VPU and FUTY',['custom','custom comparison','compare tickers','compare funds','vs vpu vs futy','vs vpu and futy','five tickers','add ticker','compare stocks']],
 ['xlu-holdings','Explore the holdings and their weights',['holdings','etf holdings','holdings list','stock holdings','holdings full list','etf holdings list','companies']],
 ['xlu-annual-table','See stock price history and annual returns',['stock price history','history','performance','etf performance','annual returns','total return','returns by year']],
 ['xlu-price-return','Open the price chart',['stock chart','chart','etf chart']],
 ['xlu-fundamentals','Compare valuation and earnings growth',['fundamentals','earnings','pe','pe ratio','forward pe']],
 ...['VPU','FUTY','XLE','SPY'].map(t=>['xlu-compare-'+t.toLowerCase(),'XLU vs '+t,['vs '+t,'vs '+t+' etf',t]])
]
const normal=s=>s.toLowerCase().replace(/[’']s\b/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const term=s=>normal(s).replace(/^xlu /,'')
export function UtilitiesFind({study,plain}){
 const [query,type]=useState('')
 const menu=useRef(null),field=useRef(null)
 useEffect(()=>{
  function close(e){if(!menu.current?.contains(e.target)&&menu.current)menu.current.open=false}
  document.addEventListener('pointerdown',close)
  return ()=>document.removeEventListener('pointerdown',close)
 },[])
 const q=term(query)
 const answers=study.answers.map(([id,title])=>[id,title,aliases[id]||[]])
 const options=[...charts,...answers].map(([id,title,tags])=>{
  const words=[title,...tags].map(term)
  const score=words.includes(q)?3:words.some(s=>s.startsWith(q))?2:words.some(s=>s.includes(q))?1:0
  return {id,title,score}
 })
 const hits=q&&q!=='xlu'?options.filter(o=>o.score).sort((a,b)=>b.score-a.score).slice(0,6):
  ['xlu-fund','xlu-holdings','xlu-yield','xlu-compare-vpu','xlu-compare-futy','xlu-compare-xle','xlu-compare-spy','xlu-compare-custom','xlu-annual-table'].map(k=>options.find(o=>o.id===k))
 const target=id=>plain&&id==='xlu-compare-custom'?'#xlu-peer-study':plain&&id==='xlu-compare-xle'?'#xlu-vs-xle':plain&&id.startsWith('xlu-compare-')?'#xlu-compare':'#'+id
 function close(){menu.current.open=false}
 return <div className="xuf">
  <details ref={menu} onToggle={e=>{if(e.currentTarget.open)field.current?.focus({preventScroll:true});else type('')}}
    onKeyDown={e=>{if(e.key==='Escape'){close();menu.current.querySelector('summary').focus()}}}>
   <summary><svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><path d="m12 12 6 6"/></svg>Find an answer</summary>
   <div className="xuf-panel">
    {!plain&&<input ref={field} type="search" placeholder="Try holdings, yield or XLU vs VPU" aria-label="Search XLU research" autoComplete="off" value={query}
      onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&hits.length){e.preventDefault();menu.current.querySelector('.xuf-hits a').click()}}}/>}
    <div className="xuf-hits">{hits.map(({id,title})=><a key={id} href={target(id)} onClick={close}>{title}<span aria-hidden="true">→</span></a>)}
     {!hits.length&&<a href="#xlu-fund" onClick={close}>Browse questions and sources →</a>}
    </div>
   </div>
  </details>
  <a className="xuf-shortcut" href={target('xlu-compare-vpu')}>XLU vs VPU →</a>
 </div>
}
