import snapshot from '../data/ant-options.json' with { type: 'json' }

export type Side = 'call' | 'put'
export type Entry = 'bid' | 'mid' | 'ask' | 'paid'
export type Contract = {
  at:string; exp:string; kind:Side; k:number; s:number; rate:number
  bid:number; ask:number; entered:boolean; volume?:number; oi?:number
}
export type Priced = ReturnType<typeof quoteMath>
export type QuoteInput = Pick<Contract,'at'|'exp'|'kind'> & Record<'k'|'s'|'bid'|'ask'|'rate',string|number>

// Spot and premiums are USD per share. Volatility and rates are fractions.
function valueAtExpiry(spot:number, strike:number, side:Side) {
  return Math.max(side === 'call' ? spot-strike : strike-spot, 0)
}

// Recombining equal-probability tree under the risk-neutral measure.
// (up+down)/2 = exp(r dt). Compare continuation and exercise at each node.
function optionTree(spot:number, strike:number, years:number, vol:number, rate:number, side:Side, steps:number) {
  const dt=years/steps, jump=vol*Math.sqrt(dt), discount=Math.exp(-rate*dt)/2
  const down=Math.exp(rate*dt-jump)/Math.cosh(jump), stride=Math.exp(2*jump)
  const v=new Float64Array(steps+1)
  const sign=side==='call'?1:-1
  let left=spot*Math.pow(down,steps), current=left
  for(let j=0;j<=steps;j++,current*=stride)v[j]=Math.max(0,sign*(current-strike))
  for(let i=steps-1;i>=0;i--){
    left/=down
    current=left
    for(let j=0;j<=i;j++,current*=stride)
      v[j]=Math.max((v[j]+v[j+1])*discount,sign*(current-strike))
  }
  return Math.max(valueAtExpiry(spot,strike,side),v[0])
}
export function optionValue(s:number,k:number,days:number,vol:number,rate:number,side:Side) {
  if(days===0)return valueAtExpiry(s,k,side)
  const t=days/365
  const floor=side==='call'?Math.max(0,s-k*Math.exp(-rate*t)):Math.max(0,k-s)
  if(vol===0)return floor
  const a=optionTree(s,k,t,vol,rate,side,320)
  const b=optionTree(s,k,t,vol,rate,side,321)
  return Math.min(side==='call'?s:k,Math.max(floor,(a+b)/2))
}
export function solveIV(s:number,k:number,days:number,price:number,rate:number,side:Side){
  const loPrice=optionValue(s,k,days,0,rate,side)
  const hiPrice=side==='call'?s:k
  if(days<=0||price<=loPrice+1e-8||price>=hiPrice)return null
  let lo=0,hi=5
  if(optionValue(s,k,days,hi,rate,side)<price)return null
  for(let i=0;i<31;i++){
    const mid=(lo+hi)/2
    if(optionValue(s,k,days,mid,rate,side)>price)hi=mid
    else lo=mid
  }
  return (lo+hi)/2
}

// Strike, then bid/ask/volume/open interest for the call, then the put.
export const closeBook: Record<string,number[][]>=snapshot.book
export const {asOf:asOfClose,spot:stockDefault,rate:defaultRate,rateDate}=snapshot
export const contractCount=Object.values(closeBook).reduce((sum,rows)=>sum+2*rows.length,0)
export const closeSource=(e:string)=>e==='2027-01-15'?['Market Chameleon','https://marketchameleon.com/Overview/ANT/OptionChain/']
  : ['Optionistics','https://www.optionistics.com/quotes/stock-option-chains/ANT']
export const daysApart=(to:string,from:string)=>Math.round((Date.parse(to)-Date.parse(from))/86400000)
export const moveDays=(day:string,num:number)=>new Date(Date.parse(day)+num*86400000).toISOString().slice(0,10)
export const tidyNum=(n:number,places=2)=>Number(n.toFixed(places))
export const validNum=(n:string|number,l:number,h:number)=>n!=null&&String(n).trim()!==''&&Number.isFinite(+n)&&+n>=l&&+n<=h
// Choose the available expiration closest to four weeks and a near-the-money strike.
const distance=(exp:string)=>Math.abs(daysApart(exp,asOfClose)-28)
export const defaultExpiry=Object.keys(closeBook).reduce((a,b)=>distance(a)<=distance(b)?a:b)
export const defaultStrike=(exp:string)=>closeBook[exp].map(row=>row[0])
  .reduce((a,b)=>Math.abs(a-stockDefault)<=Math.abs(b-stockDefault)?a:b)
export function quoteRow(row:number[],kind:Side,exp:string):Contract{
  const [bid,ask,volume,oi]=row.slice(kind==='call'?1:5)
  return {kind,exp,k:row[0],at:asOfClose,s:stockDefault,bid,ask,volume,oi,rate:defaultRate,entered:false}
}
export function quoteMath(q:Contract){
  const {k,s,at,exp,bid,ask,rate,kind}=q, days=daysApart(exp,at), r=rate/100,mid=tidyNum((bid+ask)/2,3)
  const iv=solveIV(s,k,days,mid,r,kind)
  return {...q,mid,days,r,iv}
}
export function calcGreeks(q:Priced){
  const {k,s,days,iv,r,kind}=q
  if(!iv)return null
  const price=(price:number,vol=iv,term=days)=>optionValue(price,k,term,vol,r,kind)
  const p=price(s),step=Math.max(s*.005,s*iv*Math.sqrt(days/365/320))
  const hi=price(s+step),lo=price(s-step)
  return [(hi-lo)/(2*step),(hi+lo-2*p)/(step*step),price(s,iv,days-1)-p,price(s,iv+.01)-p]
}
export function exitPL(q:Priced,cost:number,n:number,target:number,remain:number,iv:number){
  const option=remain===0?valueAtExpiry(target,q.k,q.kind):optionValue(target,q.k,remain,iv,q.r,q.kind)
  const value=tidyNum(option+1e-10,remain===0?3:2)
  return {value,net:tidyNum((value-cost)*100*n)}
}
export function checkQuote(a:QuoteInput){
  if(!a.at||!a.exp||a.at<'2000-01-01'||a.at>'2099-12-31'||!Number.isFinite(daysApart(a.exp,a.at))||daysApart(a.exp,a.at)<1||daysApart(a.exp,a.at)>1095)return 'Choose a quote date and an expiration 1 to 1,095 days later.'
  if(!validNum(a.s,.01,50000)||!validNum(a.k,.01,50000))return 'Enter the stock price and strike in dollars.'
  if(!validNum(a.bid,0,50000)||!validNum(a.ask,.01,50000)||+a.ask<+a.bid)return 'Enter both quotes. Ask must be positive and at least equal to bid.'
  if([a.s,a.k,a.bid,a.ask].some(t=>tidyNum(+t,2)!==+t))return 'Use dollars and cents for the stock, strike, bid and ask.'
  if(!validNum(a.rate,0,25))return 'Enter a rate between 0% and 25%.'
  return ''
}
export function makeEntered(a:QuoteInput){
  const parsed={...a,s:+a.s,k:+a.k,bid:+a.bid,ask:+a.ask,rate:+a.rate,entered:true}
  return quoteMath(parsed)
}
export const entryCost=(q:Priced,which:Entry,paid:string)=>which==='paid'?Number(paid):q[which]
export const entryBE=(q:Priced,cost:number)=>q.kind==='call'?q.k+cost:q.k-cost
export const acChartSize=(q:Priced,be:number)=>{const step=q.s>30?5:q.s>.5 ? .5 : .01
  return [Math.max(0,Math.floor(Math.min(q.s*.78,q.k*.93,be*.93)/step)*step),Math.ceil(Math.max(q.s*1.22,q.k*1.07,be*1.07)/step)*step]}
