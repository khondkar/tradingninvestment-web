import {complete,decadeSeries,pct} from './report'
import {amountLabel} from './amount'
import {dollars,spoken} from './compoundMath'

export type TenPoint={year:number;cash:number;real:number;prices:number}
export function decade(start:number){
  const years=complete.slice(start-complete[0].year,start-complete[0].year+10)
  const trail:TenPoint[]=[{year:start-1,cash:1,real:1,prices:1}]
  for(const r of years){
    const prev=trail[trail.length-1]
    trail.push({year:r.year,cash:prev.cash*(1+r.total_return/100),
      real:prev.real*(1+r.real_total_return/100),prices:prev.prices*(1+r.inflation/100)})
  }
  const last=trail[10]
  return {...last,start,end:last.year,span:start+'–'+last.year,trail}
}
export type TenYear=ReturnType<typeof decade>
export const rollingTen=decadeSeries.map(r=>decade(r.start))
export const calendarTen=rollingTen.filter(r=>r.start%10===0)
export const examples=[1911,1929,1965,2000,rollingTen.at(-1)!.start]
export const change=(v:number)=>(v>1?'+':'')+pct((v-1)*100)
export const annualized=(v:number)=>pct((v**.1-1)*100)
export const label=(d:TenYear,rolling:boolean)=>rolling?d.span:d.start+'s'
export const compactMoney=(v:number)=>dollars(v)
export const isLoss=(d:TenYear)=>d.cash<1||d.real<1
function describe(r:TenYear,amount:number){
  return r.span+' ended at '+spoken(amount*r.cash)+', worth '+spoken(amount*r.real)+' in starting-year dollars.'
}
function outcome(r:TenYear,amount:number){
  const verb=r.cash>=1?' grew to ':' fell to '
  return amountLabel(amount)+verb+spoken(r.cash*amount)+'. Buying power '+(r.real>=1?'rose ':'fell ')+pct(Math.abs(r.real-1)*100)+'.'
}
export function decadeStory(rolling:boolean,year:number|null,amount:number){
  const all=rolling?rollingTen:calendarTen
  const losses=all.filter(isLoss)
  const both=losses.filter(r=>r.cash<1&&r.real<1)
  const cashDown=losses.filter(r=>r.cash<1).length, realDown=losses.filter(r=>r.real<1).length
  const focus=all.find(r=>r.start===year)
  const show=focus?[focus]:rolling?all.filter(r=>examples.includes(r.start)):losses
  const span=all[0].start+'–'+all.at(-1)!.end
  const headline=rolling
    ?both.length+' of '+all.length+' rolling periods lost both dollars and buying power.'
    :both.length===1?'Only the '+both[0].start+'s lost both dollars and buying power.':
       both.length+' of '+all.length+' calendar decades lost both dollars and buying power.'
  const summary=focus?outcome(focus,amount):rolling?
    'Only '+both.map(r=>r.span).join(' and ')+' lost both dollars and buying power.':headline
  const note=(focus?'':rolling?'Adjacent periods share nine years. Chart lines use a log scale. ':'Complete calendar decades only. ')+
    'Dividends reinvested. CPI tracks consumer prices. Buying power is in starting-year dollars. Before taxes and fees. '+
    ((focus?.start??all[0].start)<1957?'Pre-1957 history includes reconstructed returns. ':'')+
    'Sources · '+[(focus?.start??all[0].start)<1928?'Shiller':'',(focus?.end??all.at(-1)!.end)>=1928&&(focus?.start??all[0].start)<=2022?'NYU Stern':'',
      (focus?.end??all.at(-1)!.end)>=2023?'Yahoo Finance and BLS / FRED':''].filter(Boolean).join(', ')+'.'
  const description=focus?describe(focus,amount):headline+' Of '+all.length+' periods, '+cashDown+' ended below the starting balance and '+realDown+' lost buying power. '+show.map(r=>describe(r,amount)).join(' ')
  const rows=focus?focus.trail.map((p,i)=>[i,i?p.year:'Start',amount,(amount*p.cash).toFixed(2),(amount*p.real).toFixed(2),((p.cash-1)*100).toFixed(5),((p.real-1)*100).toFixed(5),((p.prices-1)*100).toFixed(5)]):
    all.map(p=>[p.start,p.end,amount,(amount*p.cash).toFixed(2),(amount*p.real).toFixed(2),((p.cash-1)*100).toFixed(5),((p.real-1)*100).toFixed(5),((p.prices-1)*100).toFixed(5),((p.cash**.1-1)*100).toFixed(5),((p.real**.1-1)*100).toFixed(5)])
  const header=(focus?'years_held,year_end':'start_year,end_year')+',initial_usd,ending_usd,buying_power_start_usd,total_return_pct,real_total_return_pct,cumulative_inflation_pct'+(focus?'':',total_cagr_pct,real_cagr_pct')
  const csv='data:text/csv;charset=utf-8,'+encodeURIComponent([header,...rows.map(r=>r.join(','))].join('\r\n'))
  return {all,losses,both,cashDown,realDown,focus,show,span,headline,summary,description,note,csv,rolling,amount}
}
export type DecadeStory=ReturnType<typeof decadeStory>
