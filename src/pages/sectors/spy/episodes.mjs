import {episode} from './study.mjs'

export function historicalDeclines(prices,peaks=['2020-02-19','2022-01-03']){
 const cases={}
 for(const peak of peaks){
  const period=episode(prices,peak,1)
  if(!period)continue
  const correction=period.series.find(row=>row.rate<=-10)
  if(!correction)continue
  const bottom=period.series.indexOf(period.low)
  const points=period.series.map(({rate},i)=>[3+74*i/(period.series.length-1),4+rate/period.low.rate*27].map(v=>v.toFixed(1)).join(','))
  const year=peak==='2007-10-09'?'2008':String(period.year)
  cases[year]={year,peak,correction:correction.date,low:period.low.date,through:period.end.date,
   drop:correction.rate,down:points.slice(0,bottom+1).join(' '),up:points.slice(bottom).join(' ')}
 }
 return cases
}

export function purchasePath(prices,entry,amount){
 const first=prices.findIndex(r=>r[0]>=entry)
 if(!entry||first<0||first>=prices.length-1||entry<prices[0][0])return null
 const start=prices[first]
 const path=prices.slice(first).map(row=>({date:row[0],rates:[2,1].map(k=>row[k]/start[k]-1)}))
 const results=[0,1].map(i=>{
  const low=path.reduce((a,b)=>b.rates[i]<a.rates[i]?b:a)
  const below=path.findIndex(r=>r.rates[i]<0)
  const firstBack=below<0?null:path.find((r,j)=>j>below&&r.rates[i]>=0)
  const back=below<0?null:path.find(r=>r.date>low.date&&r.rates[i]>=0)
  const days=back?Math.round((Date.parse(back.date)-Date.parse(start[0]))/86400000):null
  return {low,rate:low.rates[i],balance:amount*(1+low.rates[i]),firstBack,back,days}
 })
 return {path,results}
}
