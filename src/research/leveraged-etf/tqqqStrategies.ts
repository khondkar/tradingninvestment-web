import { parseTreasury, riskSeries } from './fundRisk.ts'

export const names = ['TQQQ', 'QLD', 'QQQ', 'Cash'] as const
export type Mix = [number,number,number,number] // percentage weights
export type Plan = { start:number, deposit:number, mix:Mix, every:number }
// Shared by the build-time examples and the interactive lab's initial view.
export const labDefaults = {
  plan:{start:10000,deposit:500,every:1,mix:[40,0,60,0]} satisfies Plan,
  from:'2021-12-31',
  dotCom:{from:'1999-12-31',to:'2002-12-31',fee:.95,spread:.5},
  simulation:{years:5,block:6,seed:43210,count:2000},
  fit:{year:2020,cap:50},
}
export type Mark = { label:string, values:number[], quartiles?:number[] }
export type Day = { date:string, gross:Mix, monthEnd:boolean }
export type IndexStep = {date:string, change:number, funding:number}
export type Quote = {date:string,tqqq:number,qld:number,qqq:number}
const days = (a:string,b:string)=>(Date.parse(b)-Date.parse(a))/86400000
const month = (day:string)=>day.slice(0,7)
export const tqqqOnly:Mix = [100,0,0,0]
export const qqqOnly:Mix = [0,0,100,0]
const whole = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const cents = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
export const money=(n:number)=>n>0 && n<.01?'<$0.01':(n<100?cents:whole).format(n)

type Allocation = Omit<Plan,'mix'> & {mix:number[]}
type Session = Omit<Day,'gross'> & {gross:number[]}

export function checkPlan(plan:Allocation) {
  const {mix,start,deposit,every}=plan
  if (!Number.isFinite(start) || start<1 || start>1e8) return 'Enter a starting amount from $1 to $100 million.'
  if (!Number.isFinite(deposit) || deposit<0 || deposit>1e6) return 'Enter a monthly deposit from $0 to $1 million.'
  if (mix.some(x=>!Number.isFinite(x)||x<0||x>100) || Math.abs(mix.reduce((a,b)=>a+b,0)-100)>1e-8)
    return 'Use 0–100% per asset. Combined weights cannot exceed 100%.'
  if (![0,1,3,12].includes(every)) return 'Choose a rebalancing interval.'
  return ''
}

export function actualDays(rows:Quote[],rateCsv:string,nextSession:string):Day[] {
  return portfolioDays(rows,['tqqq','qld','qqq'],rateCsv,nextSession)
}

export function portfolioDays<K extends string>(rows:({date:string}&Record<K,number>)[],keys:readonly [K,K,K],rateCsv:string,nextSession:string):Day[]{
  const history = riskSeries(rows,keys[2],parseTreasury(rateCsv))
  if (!rows.length || !nextSession || nextSession<=rows.at(-1)!.date) throw Error('Missing next session')
  return rows.map((row,i)=>{
    const {date}=row
    const [a,b,c]=keys
    const prev = rows[i-1] ?? rows[i]
    const cash = history[i].cash
    if (i && cash===null) throw Error('Missing Treasury rate for '+date)
    if (!keys.every(key=>Number.isFinite(row[key])&&row[key]>0)) throw Error('Invalid price on '+date)
    return {date, monthEnd:month(date)!==month(rows[i+1]?.date??nextSession),
      gross:[row[a]/prev[a],row[b]/prev[b],row[c]/prev[c],1+(cash??0)]}
  })
}

export function parseIndex(text:string):IndexStep[] {
  const [header,...lines]=text.trim().split(/\r?\n/)
  if (header!=='date,indexChange,overnightCost' || lines.length!==2751) throw Error('Incomplete index history')
  return lines.map((line,i)=>{
    const [date,change,funding]=line.split(',')
    if (!Number.isFinite(Date.parse(date)) || (i && date<=lines[i-1].slice(0,10))
      || !change || !funding || !(Math.abs(+change)<.25) || !(+funding>=0 && +funding<.01))
      throw Error('Invalid model inputs on '+date)
    return {date,change:+change,funding:+funding}
  })
}

export function prelaunch(rows:IndexStep[],start:number,fee:number,spread:number) {
  if (rows.length<2 || ![fee,spread].every(v=>Number.isFinite(v)&&v>=0&&v<=5) || !(start>=1&&start<=1e8))
    throw Error('Invalid model settings')
  let index=start, value=start, peak=start, worst=0, bottom=rows[0].date
  const points = rows.map(({date,change,funding},i)=>{
    if (i) {
      const elapsed=days(rows[i-1].date,date)
      // Two extra dollars financed per dollar of equity, daily reset at the close.
      const cost=2*(funding+spread/100*elapsed/360)+fee/100*elapsed/365
      value*=Math.max(0,1+3*change-cost)
      index*=1+change
      peak=Math.max(peak,value)
      if (value/peak-1<worst) {worst=value/peak-1;bottom=date}
    }
    return {label:date,values:[value,index]}
  })
  return {points, value, index, worst, bottom}
}

const allocate=(amount:number,w:number[])=>w.map(weight=>amount*weight/100)
function advance(holdings:number[],returns:number[]) {
  let total=0
  for (let k=0;k<holdings.length;k++) total+=(holdings[k]*=returns[k])
  return total
}
function fund(holdings:number[],plan:Allocation,n:number,total:number) {
  const reset=plan.every>0 && n%plan.every===0
  for (let k=0;k<holdings.length;k++) holdings[k]=(reset?0:holdings[k])+plan.mix[k]*(reset?total:plan.deposit)/100
}

// Calculate close-to-close unit returns before bringing new money in.
// This keeps deposits out of drawdown and time-weighted annualized returns.
export function replay(rows:Session[],plan:Allocation,trace=true) {
  const error=checkPlan(plan)
  if (error || rows.length<2) throw Error(error||'Select at least two closing dates.')
  const {start,deposit,mix}=plan
  const held=allocate(start,mix)
  let balance=start, unit=1, peak=1, worst=0, n=0, low=rows[0].date
  const values=trace?[start]:[]
  for(let i=1;i<rows.length;i++) {
    const row=rows[i]
    if(row.gross.length!==mix.length) throw Error('Missing returns on '+row.date)
    const next=advance(held,row.gross)
    if(!(next>0&&Number.isFinite(next))) throw Error('Invalid portfolio value on '+row.date)
    unit*=next/balance
    peak=Math.max(peak,unit)
    if (unit/peak-1<worst) { worst=unit/peak-1; low=row.date }
    balance=next
    if(row.monthEnd){
      balance+=deposit
      fund(held,plan,++n,balance)
    }
    if(trace) values.push(balance)
  }
  const years=days(rows[0].date,rows.at(-1)!.date)/365.25
  return {values,balance,paid:start+deposit*n,worst,low,cagr:years>=.999?unit**(1/years)-1:null}
}

export function backtest(rows:Day[], plan:Plan) {
  const results=[plan.mix,tqqqOnly,qqqOnly].map(mix=>replay(rows,{...plan,mix}))
  const points=rows.map(({date},i)=>({label:date,values:results.map(r=>r.values[i])}))
  return {points,results}
}

// Use only returns between two confirmed month ends. Keep each month's four
// returns together, including the rate earned during that same period.
export function monthFactors(rows:Day[]) {
  const result:Mix[]=[]
  let factor:Mix|undefined
  for(const row of rows) {
    if(factor) advance(factor,row.gross)
    if(row.monthEnd) {
      if(factor) result.push(factor)
      factor=[1,1,1,1]
    }
  }
  return result
}

export function simulate(months:Mix[],plan:Plan,years:number,block:number,seed:number,count=2000) {
  const error=checkPlan(plan)
  if(error || !Number.isInteger(years)||years<1||years>30 || !Number.isInteger(count)||count<1||count>10000
    || !Number.isInteger(block)||block<1||block>months.length) throw Error(error||'Invalid simulation settings')
  const size=12*years, paid=plan.start+size*plan.deposit
  const samples=Array.from({length:size},()=>new Float64Array(count))
  let below=0, state=seed>>>0
  // Fixed seed for reproducible comparisons when only the weights change.
  const random=()=>{
    state=(state+0x6d2b79f5)>>>0
    let t=Math.imul(state^(state>>>15),1|state)
    t^=t+Math.imul(t^(t>>>7),61|t)
    return ((t^(t>>>14))>>>0)/4294967296
  }
  for(let path=0;path<count;path++){
    const holdings=allocate(plan.start,plan.mix)
    let first=0
    for(let m=0;m<size;m++){
      if(m%block===0) first=Math.floor(random()*(months.length-block+1))
      const balance=advance(holdings,months[first+m%block])+plan.deposit
      samples[m][path]=balance
      fund(holdings,plan,m+1,balance)
    }
    if(samples[size-1][path]<paid) below++
  }
  const points:Mark[]=[{label:'Start',quartiles:[plan.start,plan.start],values:[plan.start,plan.start,plan.start,plan.start]}]
  samples.forEach((row,m)=>{
    row.sort()
    const q=(p:number)=>row[Math.round((count-1)*p)]
    points.push({label:'Month '+(m+1),quartiles:[q(.25),q(.75)],values:[q(.5),q(.1),q(.9),plan.start+plan.deposit*(m+1)]})
  })
  return {points,paid,below,count,final:points.at(-1)!.values}
}

// Fit only on the earlier sample. Do not use later returns even to break ties.
export function optimize(rows:Day[],split:string,limit:number) {
  const pivot=rows.findLastIndex(r=>r.date<=split)
  if(pivot<252 || pivot>=rows.length-252 || !Number.isFinite(limit) || limit<0 || limit>100)
    throw Error('Select a valid split and drawdown limit.')
  const early=rows.slice(0,pivot+1), later=rows.slice(pivot)
  const plan={start:10000,deposit:0,every:1}
  const options:{mix:Mix, worst:number, cagr:number}[]=[]
  let count=0
  for(let a=0;a<=100;a+=10)for(let b=0;b<=100-a;b+=10)for(let c=0;c<=100-a-b;c+=10){
    const mix:Mix=[a,b,c,100-a-b-c]
    const {worst,cagr}=replay(early,{...plan,mix},false)
    count++
    if(-100*worst<=limit+1e-9 && cagr!==null)options.push({mix,worst,cagr})
  }
  options.sort((a,b)=>b.cagr-a.cagr||b.worst-a.worst)
  const winner=options[0]
  if(!winner) return null
  return {winner,count,eligible:options.length,split:later[0].date,...backtest(later,{...plan,mix:winner.mix})}
}
