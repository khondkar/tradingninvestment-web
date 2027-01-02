import {useEffect,useId,useMemo,useRef,useState} from 'react'
import {date} from '../../../components/research/IndexRiskSections'

const choices={XLU:{VPU:'Vanguard utilities',FUTY:'Fidelity utilities',XLE:'Energy',SPY:'S&P 500',Custom:'Up to 5 tickers'},
 XLC:{VOX:'Vanguard',FCOM:'Fidelity',XLK:'Technology',SPY:'S&P 500',Custom:'Up to 5 tickers'}}
const money=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2})

export function UtilitiesPairs({list}){
 const symbol=list.tickers[0],pairs=choices[symbol],peers=Object.keys(pairs)
 const pairId=t=>symbol.toLowerCase()+'-compare-'+t.toLowerCase()
 const [notice,warn]=useState('')
 const current=useRef(list)
 current.current=list
 const chosen=list.editing?'Custom':list.tickers.length===2?list.tickers[1]:null
 async function select(peer){
  const active=current.current
  warn('')
  if(!peer||active.pending)return
  if(peer==='Custom'){active.setEditing(true);return}
  if(!active.editing&&active.tickers.length===2&&active.tickers[1]===peer)return
  try{await active.change([symbol,peer],undefined,true)}
  catch{warn('Could not load '+peer+'. The chart still shows the previous selection.')}
 }
 useEffect(()=>{
  const follow=()=>select(peers.find(t=>'#'+pairId(t)===location.hash))
  follow()
  window.addEventListener('hashchange',follow)
  return ()=>window.removeEventListener('hashchange',follow)
 },[])
 return <>
  <nav className="xup-pairs" aria-label={'Compare '+symbol+' with another fund'}>
   {peers.map(t=><a key={t} href={'#'+pairId(t)} id={pairId(t)} aria-current={chosen===t?'true':undefined}
    aria-disabled={!!list.pending} onClick={e=>{
      if(e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)return
      if(list.pending){e.preventDefault();return}
      if(location.hash===e.currentTarget.hash){e.preventDefault();select(t)}
    }}>{t==='Custom'?'Custom':symbol+' vs '+t}<small>{pairs[t]}</small></a>)}
  </nav>
  {(notice||list.pending)&&<div className="xup-note" role="status">{notice||'Loading '+list.pending+'…'}</div>}
 </>
}

// A separate zero line makes small differences legible when growth paths overlap.
export function GapChart({sample,chosen,gaps}){
 const [a,b]=chosen
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,'')
 const end=gaps.length-1
 const [selected,inspect]=useState(end)
 const index=Math.min(selected,end),gap=gaps[index]
 const chart=useMemo(()=>{
  let low=0,high=0,ahead=0
  for(let i=1;i<gaps.length;i++){
   if(gaps[i]>gaps[high])high=i
   if(gaps[i]<gaps[low])low=i
   if(gaps[i]>0)ahead++
  }
  const span=Math.max(.01,gaps[high]-gaps[low])
  const y=v=>8+84*(gaps[high]-v)/span
  const path='M'+gaps.map((v,i)=>(1000*i/end).toFixed(2)+','+y(v).toFixed(2)).join('L')
  return {path,low,high,zero:y(0),ahead,y}
 },[gaps,end])
 const {path,low,high,zero,ahead,y}=chart
 const label=Math.abs(gap)<.005?'Even to the nearest cent':(gap>0?a:b)+' ahead by '+money(Math.abs(gap))
 const signed=v=>(v<0?'−':v>0?'+':'')+money(Math.abs(v))
 const moment=date(sample[index].date)
 return <figure className="xup-gap">
  <figcaption>
   <strong>Which fund was ahead?</strong>
   <span>{a} led {b} on {ahead.toLocaleString('en-US')} of {end.toLocaleString('en-US')} shared closes after the start.</span>
  </figcaption>
  <div className="xup-readout"><span>{moment}</span><b style={{color:gap>=0?'#006855':'#275fa8'}}>{label}</b></div>
  <div className="xup-plot">
   <svg viewBox="0 0 1000 100" preserveAspectRatio="none" role="img" aria-label={a+' minus '+b+' in dollars. Low of '+signed(gaps[low])+' on '+date(sample[low].date)+'. High of '+signed(gaps[high])+' on '+date(sample[high].date)+'.'}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
     <stop offset={zero+'%'} stopColor="#007362"/><stop offset={zero+'%'} stopColor="#2f64af"/>
    </linearGradient></defs>
    <path d={path+'L1000,'+zero+'Z'} fill={'url(#'+id+')'} opacity=".15"/>
    <path d={'M0,'+zero+'H1000'} stroke="#7691a3" strokeDasharray="4 3" vectorEffect="non-scaling-stroke"/>
    <path d={path} fill="none" stroke={'url(#'+id+')'} strokeWidth="1.8" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
   </svg>
   <i style={{left:index*100/end+'%'}}/><b style={{left:index*100/end+'%',top:y(gap)+'%',background:gap>=0?'#007362':'#2f64af'}}/>
   <input type="range" aria-label="Inspect the difference in dollar balances by date" min="0" max={end} step="1" value={index} aria-valuetext={moment+', '+label} onChange={e=>inspect(+e.target.value)}/>
  </div>
  <div className="xup-scale"><span>{date(sample[0].date)}</span><span>Dashed line = $0</span><span>{date(sample[end].date)}</span></div>
  <div className="xup-range"><span>Low {signed(gaps[low])} · {date(sample[low].date)}</span><span>High {signed(gaps[high])} · {date(sample[high].date)}</span></div>
 </figure>
}

export function GroupFinding({results,loss,first,last,through,amount}){
 const sorted=results.funds.slice().sort((a,b)=>loss?b.loss-a.loss:b.value-a.value)
 const lead=sorted[0],tail=sorted.at(-1)
 const spread=loss?lead.loss-tail.loss:lead.value-tail.value
 const tie=spread<.005,leaders=sorted.filter(f=>(loss?lead.loss-f.loss:lead.value-f.value)<.005)
 const names=leaders.map(f=>f.symbol).join(' and ')
 return <div className="xup-result" aria-live="polite">
  <strong>{tie?(loss?'All maximum declines were equal to two decimal places.':'All balances finished within one cent.'):loss?
    names+' had the smallest decline at '+Math.abs(lead.loss).toFixed(2)+'%.':
    names+' finished '+money(spread)+' ahead of '+tail.symbol+'.'}</strong>
  <small>{date(first)} – {date(last)} · {loss?'Maximum drawdowns':money(amount)+' per ticker'} · Dividends reinvested</small>
  {last<through&&<small>Shared prices end on {date(last)}. Later dates are excluded for all tickers.</small>}
 </div>
}

export function PairFinding({results,amount,loss,last,through}){
 const [a,b]=results.funds
 if(results.funds.length!==2||!b||!amount)return null
 const diff=loss?a.loss-b.loss:a.value-b.value
 const magnitude=loss?Math.abs(diff).toFixed(2)+' percentage points':money(Math.abs(diff))
 const tie=Math.abs(diff)<.005
 return <div className="xup-result" aria-live="polite">
  <strong>{loss?
   (tie?'The funds had the same maximum drawdown.':a.symbol+'’s worst decline was '+magnitude+(diff>0?' smaller':' larger')+' than '+b.symbol+'’s.'):
   (tie?'The ending balances were equal.':a.symbol+' finished '+magnitude+(diff>0?' ahead of ':' behind ')+b.symbol+'.')}</strong>
  <span>{[a,b].map(f=><span key={f.symbol}>{f.symbol} <b>{loss?f.loss.toFixed(2)+'%':money(f.value)}</b></span>)}</span>
  {last<through&&<small>Shared prices end on {date(last)}. Later dates are excluded for both funds.</small>}
 </div>
}
