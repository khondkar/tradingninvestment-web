import {amountLabel} from './amount'
import {spoken} from './compoundMath'
import {summarize} from './math'
import {complete,pct} from './report'

export const buyingPower=(n:number)=>'$'+n.toFixed(2)
export function inflationStory(first:number,last:number,amount:number){
  const rows=complete.filter(r=>r.year>=first&&r.year<=last)
  const n=rows.length
  const period=n===1?String(first):first+'–'+last
  const nominal=summarize(rows,'total_return'),real=summarize(rows,'real_total_return')
  let balance=amount,adjusted=amount,cpi=1
  const initial={year:first-1,balance,adjusted,power:100}
  // Chain the three published columns separately so the investment values match
  // the rest of the article even when the annual inputs have been rounded.
  const points=[initial,...rows.map(r=>{
    balance*=1+r.total_return/100
    adjusted*=1+r.real_total_return/100
    cpi*=1+r.inflation/100
    return {year:r.year,balance,adjusted,power:100/cpi}
  })]
  const power=buyingPower(points[n].power)
  const startMoney=amountLabel(amount)
  const statement='At the end of '+last+', $100 bought as much as '+power+' at the start of '+first+'.'
  const title=nominal.multiple>1&&real.multiple<1?
    'Stocks rose '+pct((nominal.multiple-1)*100)+'. Buying power fell '+pct((1-real.multiple)*100)+'.':
    'How inflation changed U.S. stock returns'
  const summary=statement
  const rates=period+' · Stocks returned '+pct(nominal.cagr)+' a year with dividends reinvested, or '+pct(real.cagr)+' after inflation.'
  const description=rates+' '+statement+' An investment of '+startMoney+' ended at '+spoken(balance)+', worth '+spoken(adjusted)+' in starting dollars.'
  const note='Sources · '+(first<=1927?'Shiller, ':'')+(first<=2022&&last>=1928?'NYU Stern, ':'')+(last>=2023?'Yahoo Finance, BLS via FRED, ':'')+'annual data. Dividends reinvested. '+(first<1957?'Reconstructed before 1957. ':'')+'No fees or taxes.'
  return {first,last,period,amount,startMoney,n,rows,points,nominal,real,statement,title,summary,description,note}
}
export type InflationStory=ReturnType<typeof inflationStory>
export function inflationCsv({first,rows,amount,points}:InflationStory){
  const fields=['start_year','initial_usd','year_end','total_return_pct','real_total_return_pct','inflation_pct','balance_usd','balance_in_starting_dollars','buying_power_per_100_in_starting_dollars']
  const lines=rows.map((r,i)=>{
    const p=points[i+1]
    return [first,amount,r.year,r.total_return,r.real_total_return,r.inflation,p.balance.toFixed(2),p.adjusted.toFixed(2),p.power.toFixed(6)].join(',')
  })
  return 'data:text/csv;charset=utf-8,'+encodeURIComponent([fields.join(','),...lines].join('\r\n'))
}
