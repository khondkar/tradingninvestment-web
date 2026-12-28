import {holdingResults as horizons,start,end} from './report'
import {amountLabel} from './amount'
import {spoken} from './compoundMath'

export type LossRow = typeof horizons[number]
export type Sample = LossRow['periods'][number]
export const yearsLabel=(n:number)=>n+(n===1?' year':' years')
export const dates=(r:Sample)=>r.start===r.end?String(r.start):r.start+'–'+r.end
export const frequency=(losses:number,count:number)=>100*losses/count
export const rate=(losses:number,count:number)=>losses?(losses*100/count).toFixed(2)+'%':'0%'
export const balance=(amount:number,annual:number,n:number)=>amount*(1+annual/100)**n
export const history=start+'–'+end
export const lastLoss=Math.max(0,...horizons.filter(r=>r.realLosses||r.nominalLosses).map(r=>r.years))
export const tail=horizons.slice(lastLoss)
export const observed=horizons.reduce((total,r)=>total+r.count,0)
const href=(rows:string[])=>'data:text/csv;charset=utf-8,'+encodeURIComponent(rows.join('\r\n'))
export const frequencyFile=href(['years_held,periods,dollar_losses,dollar_loss_pct,buying_power_losses,buying_power_loss_pct,median_total_cagr_pct,worst_real_cagr_pct,worst_real_first_year,worst_real_last_year',
  ...horizons.map(r=>[r.years,r.count,r.nominalLosses,frequency(r.nominalLosses,r.count).toFixed(6),r.realLosses,
    frequency(r.realLosses,r.count).toFixed(6),r.medianTotal.toFixed(6),r.worstReal.real_total_return.toFixed(6),r.worstReal.start,r.worstReal.end].join(','))])
export function periodsFile(rows:LossRow[],amount:number){
  return href(['years_held,start_year,end_year,initial_usd,end_usd,buying_power_start_usd,nominal_loss,real_loss,total_cagr_pct,real_cagr_pct',
    ...rows.flatMap(r=>r.periods.map(p=>[r.years,p.start,p.end,amount,
      balance(amount,p.total_return,r.years).toFixed(2),balance(amount,p.real_total_return,r.years).toFixed(2),
      Number(p.total_return<0),Number(p.real_total_return<0),p.total_return.toFixed(6),p.real_total_return.toFixed(6)].join(',')))])
}
export function lossStory(row:LossRow,p:Sample,amount:number){
  const {years:n,nominalLosses:cash,realLosses:real,count}=row
  const money=balance(amount,p.total_return,n)
  const buying=balance(amount,p.real_total_return,n)
  const title='How often did U.S. stocks lose money?'
  const summary='Of '+count+' periods lasting '+yearsLabel(n)+', '+cash+' lost dollars and '+real+' lost buying power.'
  const desc=summary+' '+dates(p)+' turned '+amountLabel(amount)+' into '+spoken(money)+', worth '+spoken(buying)+' in starting dollars.'
  const note='Dividends reinvested. Colored tiles mark losses. January starts, overlapping periods, no fees or taxes. Pre-1957 returns include reconstructions. Future losses are possible. Sources · Shiller, NYU Stern, Yahoo Finance and BLS / FRED.'
  return {title,summary,desc,note,row,p,amount,money,buying,download:'TNI-loss-frequency-'+n+'y-'+p.start}
}
export type LossStory=ReturnType<typeof lossStory>
