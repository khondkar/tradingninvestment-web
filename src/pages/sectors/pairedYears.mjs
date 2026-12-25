import {annualReturns,inflationAdjusted,investorYears} from './investment.mjs'

export function pairedYears(data,cpi){
 const {symbol}=data.profile
 const fund=data[symbol]
 const spyByDate=new Map(data.SPY.map(r=>[r[0],r]))
 const spy=fund.map(([day])=>{
   const row=spyByDate.get(day)
   if(!row)throw Error('Missing SPY close on '+day)
   return row
 })
 function years(prices){
   const nominal=annualReturns(prices)
   return investorYears(nominal,inflationAdjusted(nominal,prices,cpi),prices)
 }
 const benchmark=years(spy)
 return years(fund).map((r,i)=>({...r,spyRates:benchmark[i].rates}))
}
