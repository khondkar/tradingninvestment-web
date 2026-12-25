import {sma, outcomes} from '../../../research/annual-returns/tradingLab.ts'
export function rsi(closes) {
  let up=0,down=0
  return closes.map((p,i)=>{
    if(!i)return NaN
    const diff=p-closes[i-1],gain=Math.max(0,diff),loss=Math.max(0,-diff)
    if(i<=14){up+=gain/14; down+=loss/14}
    else {up=(13*up+gain)/14; down=(13*down+loss)/14}
    return i<14?NaN:up+down===0?50:100*up/(up+down)
  })
}
function enrich(series,periods){
  const means=periods.map(n=>sma(series.map(d=>d.close),n))
  return series.map((d,i)=>({...d,ma:means.map(a=>a[i])}))
}
export function history(rows,ranges,volume,spy){
  const c=rows.map(r=>r[1]),rv=sma(volume,20),strength=rsi(c)
  const daily=enrich(rows.map(([date,close],i)=>({
    date,close,...ranges[i],volume:volume[i],rvol:volume[i]/rv[i-1],rsi:strength[i],
    volatility:100*ranges[i].atr/close,
    gap:100*(close/c[i-20]-spy[i]/spy[i-20])
  })),[20,50,200])
  const weeks=[]
  for(const d of daily){
    const k=Math.floor((Date.parse(d.date)/86400000+3)/7)
    const w=weeks.at(-1)
    if(w?.k===k){
      w.date=d.date;w.close=d.close;w.high=Math.max(d.high,w.high)
      w.low=Math.min(d.low,w.low);w.volume+=d.volume
    }else weeks.push({k,date:d.date,open:d.open,close:d.close,high:d.high,low:d.low,volume:d.volume})
  }
  const weekly=enrich(weeks,[10,40])
  const last=daily.at(-1),prev=daily.slice(-21,-1)
  const high=Math.max(...prev.map(d=>d.high)),low=Math.min(...prev.map(d=>d.low))
  // All screens use only observations through the candidate close.
  const candidates=[]
  for(let i=199;i<c.length-1;i++){
    const d=daily[i]
    if((d.close>=d.ma[2])===(last.close>=last.ma[2]) &&
       Math.abs(d.rsi-last.rsi)<=10 && Math.abs(d.volatility-last.volatility)<=.5 &&
       Math.abs(d.rvol-last.rvol)<=.5)candidates.push(i)
  }
  return {daily,weekly,last,high,low,candidates,c,ranges,spy}
}
export function defaults(last){
  const entry=last.close.toFixed(2)
  return {account:'50000',risk:'1',entry,stop:(+entry-1.5*last.atr).toFixed(2),target:(+entry+3*last.atr).toFixed(2),bps:'5'}
}
export function calculate(fields){
  const {account,risk,entry,stop,target,bps}=Object.fromEntries(Object.entries(fields).map(([k,x])=>[k,x===''?NaN:+x]))
  if(![account,risk,entry,stop,target,bps].every(Number.isFinite))return {error:'Complete all six inputs.'}
  if(account<=0||account>1e9||risk<=0||risk>100)return {error:'Enter a positive account up to $1 billion and risk above 0% through 100%.'}
  if(Math.min(entry,stop,target)<.01||Math.max(entry,stop,target)>1e7||stop>=entry||target<=entry)return {error:'For a long position, set a positive stop below entry and a target above it.'}
  if(bps<0||bps>100)return {error:'Slippage must be between 0 and 100 basis points per side.'}
  const impact=bps/10000,buy=entry*(1+impact),loss=buy-stop*(1-impact),gain=target*(1-impact)-buy
  if(gain<=0)return {error:'The target does not cover modeled slippage. Increase the target or reduce slippage.'}
  const budget=account*risk/100
  const shares=Math.min(Math.floor(budget/loss+1e-9),Math.floor(account/buy+1e-9))
  const money=shares*buy
  return {loss,gain,shares,money,planned:loss*shares,reward:gain*shares,ratio:gain/loss,budget,entry,stop,target,bps,
    capped:Math.floor(account/buy)<Math.floor(budget/loss)}
}
const median=arr=>{
  const v=arr.slice().sort((a,b)=>a-b)
  return v.length?(v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2:null
}
export function compare(h,plan){
  if(plan.error)return []
  const {c,candidates,spy,ranges,daily}=h,{entry,stop,target,bps}=plan
  const impact=bps/1e4
  const net=(a,b)=>100*(b*(1-impact)/(a*(1+impact))-1)
  return [5,10,20,60].map(n=>{
    const signals=[]
    let next=0
    for(const at of candidates){
      if(at<next || at+1+n>=c.length)continue
      signals.push({at})
      next=at+n+2
    }
    const study=outcomes(c,signals,199,n,{type:'percent',value:100*(entry-stop)/entry,ranges},
      {type:'percent',value:100*(target-entry)/entry,ranges},bps)
    const events=study.events.map(ev=>{
      const start=ev.at+1,end=start+n
      let peak=c[start],dd=0
      for(let i=start+1;i<=end;i++){peak=Math.max(peak,c[i]);dd=Math.min(dd,100*(c[i]/peak-1))}
      return {...ev,date:daily[ev.at].date,spy:net(spy[start],spy[end]),dd}
    })
    return {n,events,count:events.length,wins:study.holdWins,median:median(events.map(e=>e.unprotected)),
      spy:median(events.map(e=>e.spy)),worst:events.length?Math.min(...events.map(e=>e.dd)):null,
      targets:study.targets,stops:study.hits,net:study.median}
  })
}
