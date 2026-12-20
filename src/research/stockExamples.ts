import { labDefaults, money, monthFactors, optimize, replay, simulate, type Day, type Mix } from './leveraged-etf/tqqqStrategies'

export function stockExamples(symbols:readonly string[],through:string,sessions:Day[],periods:{label:string,from:string,to:string}[],
  earlyInvestment:(period:typeof periods[number],amount:number)=>{ending:number,worst:number,low:string}){
  const allocation=(weights:Mix)=>weights.map((v,i)=>v?v+'% '+([...symbols,'Cash'][i]):'').filter(Boolean).join(' / ')
  const loss=(n:number)=>(-100*n).toFixed(2)+'%'
  const {plan,from,simulation,fit}=labDefaults
  const period=sessions.filter(row=>row.date>=from)
  const backtest=replay(period,plan,false)
  const crash=earlyInvestment(periods[0],plan.start)
  const {years,block,seed,count}=simulation
  const paths=simulate(monthFactors(sessions),plan,years,block,seed,count)
  const test=optimize(sessions,fit.year+'-12-31',fit.cap)
  if(!test)throw Error('No '+symbols[0]+' mix met the drawdown limit')
  return {
    through,start:money(plan.start),deposit:money(plan.deposit),mix:allocation(plan.mix),
    crash:{...periods[0],ending:money(crash.ending),drop:loss(crash.worst),low:crash.low},
    backtest:{from:period[0].date,paid:money(backtest.paid),ending:money(backtest.balance),drop:loss(backtest.worst)},
    monte:{years,block,count,below:paths.below,paid:money(paths.paid),median:money(paths.final[0])},
    optimizer:{...fit,count:test.count,mix:allocation(test.winner.mix),drop:loss(test.winner.worst),later:loss(test.results[0].worst)},
  }
}
