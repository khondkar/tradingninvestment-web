import {complete, end, pct} from './report'
import {median,summarize,type Measure} from './math'
import {amountLabel} from './amount'
import {spoken} from './compoundMath'

export const horizons=[10,20,30,100]
export const metrics:Record<Measure,string>={
  total_return:'Total return',real_total_return:'After inflation',price_return:'Price only'
}
const methods:Record<Measure,string>={
  total_return:'Dividends reinvested',real_total_return:'Dividends reinvested, in starting-year dollars',price_return:'Dividends excluded'
}
export const endings=complete.slice(Math.max(...horizons)-1).map(r=>r.year).reverse()

export function trailingTable(last=end){
  const through=complete.filter(r=>r.year<=last)
  return [...new Set([1,2,3,5,10,15,20,30,50,100,150,through.length])]
    .filter(n=>n<=through.length).map(n=>{
      const data=through.slice(-n)
      return {n,first:data[0].year,price:summarize(data,'price_return'),
        total:summarize(data,'total_return'),real:summarize(data,'real_total_return')}
    })
}
export function horizonData(last:number,mode:Measure){
  const through=complete.filter(r=>r.year<=last)
  return horizons.map(n=>{
    const dots=through.slice(n-1).map(({year},i)=>{
      const stats=summarize(through.slice(i,i+n),mode)
      return {first:year-n+1,last:year,rate:stats.cagr,multiple:stats.multiple}
    })
    const selected=dots[dots.length-1]
    const lower=dots.filter(r=>r.rate<selected.rate).length
    return {dots,n,selected,lower,median:median(dots.map(r=>r.rate))}
  })
}
export type Horizon=ReturnType<typeof horizonData>[number]
export type WindowPoint=Horizon['selected']
export function horizonStory(rows:Horizon[],mode:Measure,amount:number){
  const ten=rows[0]
  const {first,last,rate}=ten.selected
  const span=first+'–'+last
  const summary=span+' beat '+ten.lower+' of '+(ten.dots.length-1)+' earlier 10-year periods.'
  const title='U.S. stock returns over 10, 20, 30 and 100 years'
  const subtitle=metrics[mode]+' · '+summary
  const description=rows.map(r=>r.n+' years ending in '+last+' returned '+pct(r.selected.rate)+' per year vs. a median of '+pct(r.median)+'. '+amountLabel(amount)+' ended at '+spoken(amount*r.selected.multiple)+'.').join(' ')
  const note=methods[mode]+'. Annualized before fees and taxes. Each dot represents one period. Overlapping periods start a year apart. Pre-1957 data include reconstructions. Sources · Shiller, NYU Stern'+(last>=2023?', Yahoo Finance and BLS / FRED':'')+'.'
  const download='TNI-trailing-'+mode+'-'+last
  const header='years_held,first_year,last_year,measure,annualized_pct,median_annualized_pct,start_usd,end_usd,selected'
  const csv='data:text/csv;charset=utf-8,'+encodeURIComponent([header,...rows.flatMap(r=>r.dots.map(d=>
    [r.n,d.first,d.last,mode,d.rate.toFixed(6),r.median.toFixed(6),amount,(amount*d.multiple).toFixed(2),d.last===last?1:0].join(',')
  ))].join('\r\n'))
  return {title,summary,subtitle,description,note,download,csv,span,rate}
}
