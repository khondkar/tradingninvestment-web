import {stock} from './nvdaStudy'
import {day} from './industryCase'

const days=(from:string,to:string)=>(Date.parse(to)-Date.parse(from))/86400000
export const count=(n:number)=>n.toLocaleString('en-US')

// Measure each completed drawdown in split-adjusted closing prices. Including
// cash dividends would give a different recovery date for the 2007 high.
function episode(year:number) {
  const peak=stock.filter(p=>p.date.startsWith(year+'-')).reduce((a,b)=>b.price>a.price?b:a)
  const i=stock.indexOf(peak)
  const j=stock.findIndex((p,k)=>k>i && p.price>=peak.price)
  if(j<0 || stock.slice(0,i).some(p=>p.price>peak.price)) throw Error('Invalid NVDA peak or recovery in '+year)
  const path=stock.slice(i,j+1).map(p=>({
    date:p.date,value:10000*p.price/peak.price,total:10000*p.nvda/peak.nvda,
  }))
  const low=path.reduce((a,b)=>b.value<a.value?b:a)
  const first=path[0],last=path.at(-1)!
  return {year,first,low,last,path,drop:(100-low.value/100).toFixed(2),
    down:days(first.date,low.date),up:days(low.date,last.date),elapsed:days(first.date,last.date)}
}

export const declines=[episode(2002),episode(2007),episode(2021)]
const [early,crisis,recent]=declines
export const extraDays=crisis.elapsed-early.elapsed
export const summary='NVIDIA fell '+early.drop+'% from its 2002 peak and took '+count(early.elapsed)+' days to recover. The smaller '+crisis.drop+'% decline from '+day(crisis.first.date)+' took '+count(crisis.elapsed)+' days. A buyer at the 2007 peak waited '+count(extraDays)+' extra days to break even.'
export const graphicAlt='NVDA price recovery from three peaks. '+declines.map(d=>d.year+' peak, down '+d.drop+'%, '+count(d.elapsed)+' days to recover.').join(' ')
export const speed='After the '+day(recent.low.date)+' low, NVIDIA regained its previous high in '+count(recent.up)+' days. The recovery from the '+day(crisis.low.date)+' low took '+count(crisis.up)+' days.'
