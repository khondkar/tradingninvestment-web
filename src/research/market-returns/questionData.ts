import dailyText from '../../data/market/sp500/daily.csv?raw'
import { complete, decadeSeries, end } from './report'
import { rolling, summarize, type Measure } from './math'

const fraction = (n:number) => n/100
export const frequency = (hits:number, all:number) => (100*hits/all).toFixed(1)+'%'
export const formatYear = (start:number, last:number) => start===last ? String(start) : start+'–'+last
export function outcomes(n:number, key:Measure) {
  return rolling(complete,n).map(r=>({start:r.start, end:r.end, multiple:(1+r[key]/100)**n, rate:r[key]}))
}
export const targetWindows = [1,10,20,30].map(n=>({n,rows:outcomes(n,'total_return')}))
export const decades = targetWindows[1].rows
export const worstReal = decadeSeries.reduce((a,b)=>a.real_total_return<b.real_total_return?a:b)
export const unkeptGains = decadeSeries.filter(r=>r.total_return>0 && r.real_total_return<0)
export const followLoss = complete.flatMap((year,i)=>{
  const next=complete[i+1]
  if(year.total_return>=0||!next) return []
  const back=(1+fraction(year.total_return))*(1+fraction(next.total_return))>=1
  return [{year:year.year, following:next.year, state:back ? 0 : next.total_return>0 ? 1 : 2}]
})
// Longer winning streaks may generate more than one qualifying three-year window.
export const afterThree=complete.filter((_,i)=>i>=3&&complete.slice(i-3,i).every(y=>y.total_return>0))
export const twentyLoss=(from:number)=>(['price_return','total_return','real_total_return'] as const).map(key=>{
  const list=outcomes(20,key).filter(w=>w.start>=from)
  return {count:list.length, loss:list.filter(r=>r.multiple<1).length, worst:Math.min(...list.map(w=>w.multiple))}
})
export const thirty=complete.slice(-30)
export const recentStart=thirty[0].year
export const buyHold=summarize(thirty,'total_return').multiple
export const purchasing=summarize(thirty,'real_total_return').multiple
export const fiveBest=thirty.slice().sort((a,b)=>b.total_return-a.total_return).slice(0,5)
export const missed=summarize(thirty.filter(y=>!fiveBest.includes(y)),'total_return').multiple
export const retirementYears=complete.filter(y=>y.year>=1929).slice(0,30)
export function retirement(reverse:boolean,withdraw:number) {
  const series=reverse ? retirementYears.slice().reverse() : retirementYears
  const path=[1]
  for(const yr of series) path.push(Math.max(0,path.at(-1)!-withdraw/100)*(1+fraction(yr.real_total_return)))
  return path
}

// Use only complete daily years. Each test begins at the preceding December close.
type Day={date:string;month:string;close:number}
const years=new Map<number,Day[]>()
const months=new Map<string,number>()
for (const line of dailyText.trim().split(/\r?\n/).slice(1)) {
  const cells=line.split(',',5)
  const year=Number(cells[0].slice(0,4))
  if(year>end) break
  const month=cells[0].slice(0,7), close=Number(cells[4])
  if (!Number.isFinite(close)||close<=0) throw Error('Invalid price on '+cells[0])
  if (!years.has(year)) years.set(year,[])
  years.get(year)!.push({date:cells[0],month,close})
  months.set(month,close)
}
function dec(y:number) { return months.get(y+'-12')! }
const firstDaily=Number(months.keys().next().value!.slice(0,4))+1
const lastDaily=Number([...months.keys()].at(-1)!.slice(0,4))
export const marketSpan=formatYear(firstDaily,lastDaily)
export const dailyByYear=Array.from({length:lastDaily-firstDaily+1},(_,i)=>{
  const year=firstDaily+i
  const days=years.get(year)!
  const opening=dec(year-1)
  const monthEnds=Array.from({length:12},(_,j)=>months.get(year+'-'+String(j+1).padStart(2,'0'))!)
  if(!opening||!monthEnds.every(Boolean))throw Error('Missing close in '+year)
  let high=opening, drop=0
  for(const day of days){
    high=Math.max(high,day.close)
    drop=Math.max(drop,1-day.close/high)
  }
  // Initial purchase at prior December close. Eleven remaining installments at Jan–Nov closes.
  const units=[opening,...monthEnds.slice(0,11)].reduce((units,p)=>units+1/p,0)/12
  return {year,drop,days,monthEnds,opening,openingDate:years.get(year-1)!.at(-1)!.date,nowWins:1/opening>units,tie:1/opening===units}
})
export function dailyStats(from:number,dip:number) {
const entries=dailyByYear.filter(r=>r.year>=from)
const annualDrops=entries.map(y=>y.drop)
const entryWins=entries.filter(r=>r.nowWins).length
const gradualWins=entries.filter(r=>!r.nowWins&&!r.tie).length
// A drawdown of the chosen size from the running high since the start, including the starting close.
// The waiting alternative remains cash at 0% if no trigger occurs by the end.
const delays=entries.slice(0,-9).map(({opening,year},i)=>{
  let high=opening, trigger=0
  outer: for (const y of entries.slice(i,i+10)) {
    for (const {close} of y.days) {
      high=Math.max(high,close)
      if(close<=high*(1-dip/100)) {trigger=close; break outer}
    }
  }
  const last=dec(year+9)
  return {year, entered:trigger>0, immediate:last/opening, waiting:trigger?last/trigger:1}
})
return {annualDrops,entryWins,gradualWins,delays}
}
export const monthlyStart=lastDaily-49
const monthPrices=dailyByYear.slice(-50).flatMap(r=>r.monthEnds)
let units=0
// Wealth in units of one fixed monthly deposit. Deposits use that month's closing price.
export const monthlyWealth=monthPrices.map(p=>{ units+=1/p; return p*units })
export const latestSaving=[10,20,30].map(n=>{
  const deposits=n*12
  const shares=monthPrices.slice(-deposits).reduce((acc,p)=>acc+1/p,0)
  return {deposits,factor:shares*monthPrices.at(-1)!}
})
