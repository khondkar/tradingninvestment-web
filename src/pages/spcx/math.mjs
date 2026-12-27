import raw from './sessions.json' with {type:'json'}
export const keys=['SPCX','SPY','QQQ','TSLA','NVDA'],cpi=[333.952,333.918,334.980,336.94,337.511,336.04]
const div={SPY:{'2026-06-18':1.90352,'2026-09-18':1.88883,'2026-12-18':2.33653},QQQ:{'2026-06-22':.81349,'2026-09-21':.75143,'2026-12-21':1.18121},NVDA:{'2026-09-10':.25,'2026-12-02':.25}}
const units=Object.fromEntries(keys.map(k=>[k,1]))
export const data=raw.map((r,i)=>{
 const out={...r,i,cpi:cpi[+r.day.slice(5,7)-6]}
 for(const k of keys){
   units[k]*=1+(div[k]?.[r.day]||0)/r[k]
   out[k+'TR']=r[k]*units[k]
 }
 return out
})
export const end=data.length-1,last=data[end],realEnd=data.findLastIndex(d=>d.cpi),D=(i)=>data[i].day
export const priceData={...last,through:last.day,symbol:'SPCX',rows:data.map(r=>[r.day,r.SPCX])}
export const tradingCsv='Date,Open,High,Low,Close\n'+data.map(r=>[r.day,r.open,r.high,r.low,r.SPCX].join(',')).join('\n')
export const ipo=[['IPO allocation',135],['Opening trade',150],['First close',160.95]]
export const usd=(v,n=0)=>(v<0?'−':'')+'$'+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n})
export const pct=x=>x==null?'—':(x>0?'+':x<0?'−':'')+Math.abs(x*100).toFixed(2)+'%'
export const date=(i,year=true)=>new Date(D(i)+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',...(year?{year:'numeric'}:{}),timeZone:'UTC'})
export const quoteUrl='https://chartexchange.com/symbol/nasdaq-spcx/historical/'
export const levels=(key='SPCX',method=1,a=0,b=end)=>data.slice(a,b+1).map(r=>r[key+(method?'TR':'')]*(method===2?data[a].cpi/r.cpi:1))
export function stats(series){
 let peak=0, high=0, low=0, worst=0,loss=[],returns=[]
 for(let i=0;i<series.length;i++){
  if(series[i]>series[peak])peak=i
  const delta=series[i]/series[peak]-1
  loss.push(delta)
  if(delta<worst){high=peak;low=i;worst=delta}
  if(i>0)returns.push(series[i]/series[i-1]-1)
 }
 const mean=returns.reduce((a,b)=>a+b,0)/returns.length
 const stdev=returns.length>1?Math.sqrt(returns.reduce((s,r)=>s+(r-mean)**2,0)/(returns.length-1)):null
 const recovered=series.findIndex((v,i)=>i>low&&v>=series[high])
 return {peak,high,low,worst,recovered,current:loss.at(-1),loss,returns,stdev,gain:series.at(-1)/series[0]-1}
}
export const risk=stats(levels())
export function outcomes(k,method,a,b,amt){
 const s=stats(levels(k,method,a,b))
 return {ticker:k,gain:s.gain*amt,finish:(1+s.gain)*amt,change:s.gain,loss:s.worst}
}
export const months=Array.from({length:7},(_,j)=>data.findLastIndex(d=>+d.day.slice(5,7)===6+j))
export const entries=(capital,b=end)=>ipo.map(([key,x])=>({key,x,return:data[b].SPCX/x-1,balance:capital*data[b].SPCX/x}))
export const amountValue=str=>/^\d+(\.\d{0,2})?$/.test(str)&&+str>0&&+str<=1e9?+str:null
export const move=(t,months)=>{const start=new Date(D(t)+'T12:00Z');start.setUTCMonth(start.getUTCMonth()-months);const d=start.toISOString().slice(0,10);return Math.max(0,data.findLastIndex(r=>r.day<=d))}
export const palette=['#007561','#3266a5','#a75b14','#7c4d9c','#a32957']
export function simulation(days){
 const returns=risk.returns
 let seed=14237
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 let paths=[]
 for(let j=0;j<2000;j++){
   const path=[1]
   for(let i=0;i<days;i+=5){
    const start=Math.floor(random()*(returns.length-4))
    for(let n=0;n<5&&i+n<days;n++)path.push(path.at(-1)*(1+returns[start+n]))
   }
   paths.push(path)
 }
 return Array.from({length:days+1},(_,i)=>{
 const values=paths.map(p=>p[i]).sort((a,b)=>a-b)
 return [values[199],(values[999]+values[1000])/2,values[1799],values.filter(v=>v<1).length]
 })
}
