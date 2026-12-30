import {investmentOutcome} from '../investment.mjs'

export const teal='#007966', navy='#0b2137', rose='#bd3955', blue='#4164bd', amber='#ae6719', ink='#52667a'
export const bases=[
 {name:'Price only',note:'Excludes dividends',color:blue},
 {name:'Total return',note:'Dividends reinvested',color:teal},
 {name:'Real return',note:'After inflation',color:amber}
]
export const format=(v,n=0)=>v.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n})
export const money=(v,n=0)=>(v<0?'−':'')+'$'+format(Math.abs(v),n)
export const pc=(v,n=2)=>(v>0?'+':v<0?'−':'')+format(Math.abs(v),n)+'%'
export const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
export function growth(history,amount,start,end){
 const selected=history.filter(r=>r.year>=start&&r.year<=end&&!r.partial)
 const result=investmentOutcome(selected,amount,start,end)
 if(!result)return null
 const points=[{year:start-1,balances:[amount,amount,amount],date:selected[0].from}]
 for(const r of selected){
  const last=points.at(-1).balances
  points.push({year:r.year,date:r.through[1],rates:r.rates,balances:r.rates.map((v,i)=>last[i]*(1+v/100))})
 }
 return {amount,start,end,result,points}
}
export function windows(history,n,index=1){
 const full=history.filter(r=>!r.partial)
 return full.slice(n-1).map((end,i)=>{
  const start=full[i]
  const period=full.slice(i,i+n)
  const rate=key=>100*(Math.pow(period.reduce((v,r)=>v*(1+r[key][index]/100),1),1/n)-1)
  return {start:start.year,end:end.year,rate:rate('rates'),qqq:period.every(r=>r.benchmarkRates)?rate('benchmarkRates'):null}
 })
}
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
export function episode(fund,peak,basis=2){
 const idx=fund.findIndex(r=>r[0]===peak)
 if(idx<0)return null
 const first=fund[idx][basis]
 const recovered=fund.findIndex((r,i)=>i>idx&&r[basis]>=first)
 if(recovered<0)return null
 const series=fund.slice(idx,recovered+1).map(row=>({day:days(peak,row[0]),date:row[0],rate:100*(row[basis]/first-1)}))
 const low=series.reduce((a,b)=>b.rate<a.rate?b:a)
 const end=series.at(-1)
 return {year:peak.slice(0,4),peak,low,series,end}
}
export const presets=[5,10,20]
export function readSelection(history,query){
 const full=history.filter(r=>!r.partial),last=full.at(-1).year,first=full[0].year
 const q=new URLSearchParams(query)
 const amount=Number(q.get('amount'))
 const a=Number(q.get('start')),b=Number(q.get('end'))
 const valid=Number.isInteger(a)&&Number.isInteger(b)&&a>=first&&b<=last&&a<=b
 const m=['price','total','real'].indexOf(q.get('view'))
 return {amount:amount>=.01&&amount<=1e9?Math.round(amount*100)/100:10000,start:valid?a:first,end:valid?b:last,basis:m<0?1:m}
}
export function studyUrl({amount,start,end,basis},search=location.search,hash=location.hash,path='/spy-return-drawdown-recovery/'){
 const q=new URLSearchParams(search)
 for(const [k,v] of Object.entries({amount,start,end,view:['price','total','real'][basis]}))if(v!=null)q.set(k,String(v))
 return path+'?'+q+hash
}
