import {compareAssets} from '../../../research/leveraged-etf/tqqqHub'

const swatches=['#007967','#365ec7','#b26712','#8054ae','#bc3556','#108297','#617723']
export const colors=keys=>keys.map((ticker,i)=>swatches[i])
export const elapsed=(from,to)=>Math.round((Date.parse(to)-Date.parse(from))/86400000)
export const shortMoney=n=>'$'+new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(n)

export function compareSeries(sample,keys,amount){
 const first=sample[0].date,last=sample.at(-1).date
 const {funds}=compareAssets(sample,keys,first,last,amount)
 const colorsByKey=colors(keys)
 return funds.map((f,i)=>{
  const ticker=keys[i],base=sample[0][ticker]
  let peak=base
  const points=sample.map(row=>{
   const v=row[ticker]
   peak=Math.max(v,peak)
   return {value:amount*v/base,change:100*(v/base-1),loss:100*(v/peak-1),gap:amount*(v/base-row[keys[0]]/sample[0][keys[0]])}
  })
  return {...f,ticker,points,color:colorsByKey[i],fall:elapsed(f.peak,f.low),days:elapsed(f.peak,f.recovery||last)}
 })
}
export function grid(min,max,n){
 const rough=(max-min)/n||1
 const power=10**Math.floor(Math.log10(rough))
 const step=power*[1,1.5,2,2.5,3,4,5,6,8,10].find(f=>power*f>=rough)
 const low=Math.floor(min/step+1e-10)*step
 const high=Math.max(low+step,Math.ceil(max/step-1e-10)*step)
 return {low,high,ticks:Array.from({length:1+Math.round((high-low)/step)},(_,i)=>low+step*i)}
}
// Keep a label tied to its series even when several finish at the same value.
export function separate(lines,top,bottom,spacing){
 const order=lines.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v)
 let edge=top
 for(const r of order){r.y=Math.max(edge,r.v);edge=r.y+spacing}
 edge=bottom
 for(const r of order.reverse()){r.y=Math.min(edge,r.y);edge=r.y-spacing}
 return order.sort((a,b)=>a.i-b.i).map(r=>r.y)
}
export function dataRows(sample,series){
 return [['Date',...series.map(s=>s.ticker+' growth (USD)'),...series.map(s=>s.ticker+' drawdown (%)'),...series.map(s=>s.ticker+' vs SPY (USD)')],
  ...sample.map((r,i)=>[r.date,...series.map(s=>s.points[i].value.toFixed(2)),...series.map(s=>s.points[i].loss.toFixed(4)),...series.map(s=>s.points[i].gap.toFixed(2))])]
}
export function monthCloses(sample,series,monthly){
 if(!monthly)return {sample,series}
 const indices=[]
 sample.forEach((r,i)=>{
  if(i===0||r.date.slice(0,7)!==sample[i+1]?.date.slice(0,7))indices.push(i)
 })
 return {sample:indices.map(i=>sample[i]),series:series.map(f=>({...f,points:indices.map(i=>f.points[i])}))}
}
export function axisTicks(sample,count){
 const n=sample.length-1
 const longRange=elapsed(sample[0].date,sample[n].date)>366
 const size=Math.min(count,n)
 const fmt=new Intl.DateTimeFormat('en-US',longRange?{month:'short',year:'2-digit',timeZone:'UTC'}:{month:'short',day:'numeric',timeZone:'UTC'})
 // When the opening month has both a starting balance and a month-end close,
 // anchor labels to the calendar so the extra mark doesn't shift later years.
 const first=Date.parse(sample[0].date),span=Date.parse(sample[n].date)-first
 return Array.from({length:size+1},(_,i)=>{
  let index=Math.round(n*i/size)
  if(longRange&&n>=3*size&&i>0&&i<size){
   const target=first+span*i/size
   const distance=k=>Math.abs(Date.parse(sample[k].date)-target)
   if(distance(index+1)<distance(index))index++
   else if(distance(index-1)<distance(index))index--
  }
  const day=sample[index].date
  const text=fmt.format(new Date(day)).replace(',','')
  return {index,label:longRange?text.replace(' ',' ’'):text}
 })
}
