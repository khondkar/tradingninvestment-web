import {cloneElement,useMemo,useState} from 'react'
import {requestPage} from '../../../components/home/homeLinks'
import {MarketTools} from '../../../components/research/MarketTools'
import {stock} from '../../../research/nvdaStudy'
import {declines} from '../../../research/nvdaDrawdowns'
import qqq from '../../../data/charts/qqqReturnMethods.json'
import {investorYears} from '../investment.mjs'
import {createInvestment} from '../Investment.jsx'
import {Growth} from './Growth'
import NvdaExposure from './NvdaExposure'
import {Recovery,Versus,Years} from './Sections'
import {Icon} from './ChartTools'
import {routes as studyRoutes} from './researchLinks.mjs'
import {StudyToolbar,ResearchApps,ToolHeader,useCompact,useTabPress,useStudyLocation,jump,primary} from './StudyToolbar'
import './study.css'
import './next.css'
import './guide.css'
import './etf.css'
import './crisis.css'

const fund=stock.map(p=>[p.date,p.price,p.nvda])
const peaks=declines.slice(0,2).map(d=>d.first.date)
const recoveryLine=declines[1].path.filter((_,i,path)=>i%18===0||i===path.length-1)
 .map(p=>[2+76*(Date.parse(p.date)-Date.parse(peaks[1]))/(declines[1].elapsed*86400000),34-30*p.value/10000].map(n=>n.toFixed(1)).join(',')).join(' ')
const overview=['holdings','growth','years','recovery-study','versus','chart-data','returns-faq-heading']
const stockTools={
 compare:['Compare','NVDA, SMH, SOXX, XLK, QQQ, SPY and DIA'],
 holdings:['Holdings','NVIDIA exposure across funds and indexes'],
 'recovery-study':['Recovery','Compare the 2002 and 2007 declines'],
 quote:['Price chart','Daily closes since 1999'],
 'dividend-adjusted-return':['Calculator','Compare completed years with QQQ'],
 video:['Videos','NVIDIA and semiconductor research'],
 fundamentals:['Stock facts','Price history and research dates','data-dates'],
 'crisis-test':['Early history','Test the dot-com and 2008 declines'],
 versus:['NVDA vs. QQQ','Rolling ten-year results'],
 'trade-plan':['Trading Lab','Test entry and exit rules','trading-lab'],
 'return-drawdown-recovery-faq-heading':['Questions','How the study works','returns-faq-heading']
}
const routes=studyRoutes.map(route=>{
 const [name,hint,id=route.id]=stockTools[route.id]??[route.name,route.hint]
 return {...route,id,name,hint,href:'#nvda-'+id}
})
const byId=Object.fromEntries(routes.map(r=>[r.id,r]))
function resolveHash(){
 const anchor=location.hash.slice(1)
 if(!anchor||anchor==='board'||anchor==='article')return 'holdings'
 if(anchor==='intro')return 'quote'
 const id=anchor.replace(/^nvda-/,'')
 if(id==='data-dates')return 'other'
 if(Object.hasOwn(byId,id))return id
 if(['price-return','inflation-adjusted-return','strategy-lab'].includes(id))return id
 const target=document.getElementById(anchor)
 if(target?.closest('#nvda-quote'))return 'quote'
 return target?.closest('#nvda-workspace')?'nested':'other'
}

// Compare only calendar years covered by both series. The current year
// can have different cutoffs for the two assets and for CPI.
export function nvdaYears(methods,real){
 return investorYears(methods,real,fund).map(row=>{
  const peer=qqq.data.find(r=>r.year===row.year&&!r.is_ytd)
  if(row.partial||!peer)return row
  const inflation=real.find(r=>r.year===row.year).inflation
  const adjusted=100*((1+peer.total_return/100)/(1+inflation/100)-1)
  return {...row,benchmarkRates:[peer.price_return,peer.total_return,adjusted]}
 })
}
const questions=[
 ['years','How often did NVDA lose money over a full year?'],
 ['recovery-study','Which decline took longer to recover from?'],
 ['versus','How often did NVDA beat QQQ over a decade?'],
 ['compare','How did NVDA compare with six ETFs?'],
 ['risk','How volatile was NVDA compared with SMH and QQQ?'],
 ['calculator','What was the worst loss between two purchase and sale dates?'],
 ['drawdown','How far did NVDA fall from its previous high?']
]
function Guide({start}){
 const [choice,choose]=useState(start)
 const [id,text]=questions[choice]
 return <div className="gf-pair"><aside className="sr-ui gf-next">
  <a href={'#nvda-'+id}><span><small>Explore next</small><strong aria-live="polite">{text}</strong></span><i><Icon name="right" size={21}/></i></a>
  <button type="button" aria-label="Another question" onClick={()=>choose((choice+1)%questions.length)}><Icon name="reset" size={17}/></button>
 </aside><a className="gf-crisis" href="#nvda-study"><svg viewBox="0 0 80 36" aria-hidden="true" fill="none" strokeWidth="1.8" strokeLinejoin="round">
   <polyline points={recoveryLine} stroke="#007966"/>
  </svg><span><small>Three NVIDIA peaks</small><strong>2002, 2007 and 2021</strong></span><Icon name="right" size={21}/></a></div>
}

export default function NvdaStudy({config,methods,real,series,details,dates,board,price,children}){
 const {symbol,seo,name,slug,canonicalPath:path}=config
 const compact=useCompact()
 const tabPress=useTabPress()
 const history=useMemo(()=>nvdaYears(methods,real),[methods,real])
 const Investment=useMemo(()=>createInvestment({symbol,name,slug,benchmark:'QQQ'},history),[history,symbol,name,slug])
 const {selection,select,where,active,main,tool,horizon,adjust,recoveryBasis,changeRecovery,copied,copyView,prev}=useStudyLocation({
  history,overview,byId,resolveHash,prefix:'nvda-',path,defaultRecovery:1
 })
 const apps=<ResearchApps ticker={symbol}/>
 const shared={symbol,history,selection,compact,set:select,signal:action=>{
  if(action.type==='year')select({start:action.year,end:action.year})
 }}
 return <main className="tni-annual-page xlf-page dow-board ix-fund sr-page nvda-study">
  <div><article id="article" data-spy-study="" className="sr-article" {...tabPress} onClick={e=>{
   const target=e.target.closest('a[href^="#"]')
   if(target&&primary(e)&&target.hash===location.hash){e.preventDefault();jump(target.hash)}
  }}>
   <StudyToolbar title={seo.h1} active={main?active:where} {...{symbol,series,details,compact,where,apps,routes,copyView,copied}}/>
   {dates}
   <div id="board">
    <div className="sr-story" data-no-chart-share="" hidden={!main}>
     <NvdaExposure {...shared}/>
     <div className="sr-ui">
     <Growth {...shared}/>
     <Guide start={0}/>
     <Years {...shared} horizon={horizon} adjust={adjust}/>
     <Guide start={1}/>
     <Recovery {...shared} fund={fund} peaks={peaks} mode={recoveryBasis} choose={changeRecovery}/>
     <Guide start={2}/>
     <Versus {...shared}/>
     <Guide start={3}/>
     </div>
    </div>
    <div id="nvda-workspace" hidden={main}>
     <div className="sr-workhead sr-ui">
      <a className="sr-back" href={'#nvda-'+prev.current}><Icon name="back" size={16}/>Back to study</a>
      {compact&&where==='compare'?apps:<span>{byId[where]?.hint}</span>}
     </div>
     <div id="nvda-quote" className="sf-start" hidden={where!=='quote'}><div id="intro">{price}</div></div>
     <div className="sr-advanced" hidden={!tool}>
      {cloneElement(board,{Menu:ToolHeader,Investment:(tab,onMethod)=>
       <Investment method={tab} onMethod={onMethod} spyFrom={fund[0][0]}/>})}
     </div>
     {!main&&<Guide key={where} start={where==='risk'?5:4}/>}
    </div>
    <aside className="sf-signup" aria-label="TNI research tools and free trial">
     <MarketTools detailed ticker={symbol}/>
     <div className="sf-trial">
      <a href={requestPage} target="_blank" rel="noopener">Start free trial <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9h14m-6-6 6 6-6 6"/></svg></a>
      <span>15 days · No credit card</span>
     </div>
    </aside>
    <div className="sr-reference">{children}</div>
   </div>
  </article></div>
 </main>
}
