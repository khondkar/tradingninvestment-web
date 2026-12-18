import raw from './leveraged-etf-traces.json?raw'
import { performancePeriods, type Annual } from './scannerReturns'

type Series={offset:number;closes:(number|null)[]}
const {dates,funds}=JSON.parse(raw) as {dates:string[];funds:Record<string,Series>}
const endOf=(t:string)=>funds[t].offset+funds[t].closes.length-1
const indices=new Map(dates.map((d,i)=>[d,i]))
const close=(t:string,i:number)=>funds[t]?.closes[i-funds[t].offset]??null
const session=(iso:string)=>dates.findLastIndex(d=>d<=iso)
function monthsBack(end:number,n:number){
  const d=new Date(dates[end]+'T12:00Z')
  const day=d.getUTCDate()
  d.setUTCMonth(d.getUTCMonth()-n)
  if(d.getUTCDate()!==day)d.setUTCDate(0)
  return session(d.toISOString().slice(0,10))
}
export type GraphRow={date:string;values:(number|null)[]}
export type Interval={name:string;start:number;end:number}
export function chartOptions(symbols:string[],history:Annual={}){
  const available=symbols.filter(t=>funds[t]?.closes.length>1 && close(t,endOf(t))!=null)
  const missing=symbols.filter(t=>!available.includes(t))
  const {annual}=performancePeriods(available,history)
  const shared=(n:number)=>n>=0&&available.every(t=>close(t,n)!=null)
  let first=available.length?Math.max(...available.map(t=>funds[t].offset)):0
  let last=available.length?Math.min(...available.map(endOf)):-1
  while(first<last&&!shared(first))first++
  while(last>first&&!shared(last))last--
  if(first>=last)return {available,missing,ranges:[],yearly:[],years:[]}
  const ranges:Interval[]=[]
  for(const [name,months] of [['1M',1],['3M',3],['6M',6],['YTD',0],['1Y',12],['3Y',36],['5Y',60],['10Y',120]] as const){
    let start=months?monthsBack(last,months):session((Number(dates[last].slice(0,4))-1)+'-12-31')
    const initial=start
    while(start>=first && !shared(start) && initial-start<3)start--
    if(start>=first && start<last && shared(start))ranges.push({name,start,end:last})
  }
  ranges.push({name:'Max',start:first,end:last})
  const yearly:GraphRow[]=annual.filter(r=>r.values.every(v=>v!=null)).reverse().map(r=>({date:r.label,values:r.values}))
  const years:Interval[]=annual.map(r=>({name:r.label,start:indices.get(r.from)??-1,end:indices.get(r.to)??-1}))
    .filter(r=>r.start>=first&&r.end<=last&&r.end>r.start&&shared(r.start)&&shared(r.end))
  return {available,missing,ranges,yearly,years}
}
export function pricePath(symbols:string[],window?:Interval):GraphRow[]{
  if(!window||!symbols.length)return []
  const {start,end}=window
  const initial=symbols.map(t=>close(t,start))
  if(initial.some(v=>!v))return []
  return dates.slice(start,end+1).map((date,i)=>({
    date,values:symbols.map((t,j)=>{
      const value=close(t,start+i)
      return value===null?null:(value/initial[j]!-1)*100
    })
  }))
}

export function axisScale(rows:GraphRow[],count=5){
  let lo=0,hi=0
  for(const r of rows)for(const v of r.values)if(v!=null){lo=Math.min(lo,v);hi=Math.max(hi,v)}
  if(hi===lo){lo=-1;hi=1}
  const raw=(hi-lo)/count
  const unit=10**Math.floor(Math.log10(raw))
  const step=([1,1.5,2,2.5,3,4,5,7.5,10].find(v=>v*unit>=raw)??10)*unit
  const lower=Math.floor(lo/step)
  const upper=Math.ceil(hi/step)
  const ticks=Array.from({length:upper-lower+1},(_,i)=>(lower+i)*step)
  return {ticks,lo:lower*step,hi:upper*step}
}
