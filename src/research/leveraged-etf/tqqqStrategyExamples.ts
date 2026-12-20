// Build only. The article imports the small JSON result so reading it never
// starts a simulation or downloads the pre-launch series.
import data from '../../data/charts/tqqqQldQqqComparison.json'
import rates from '../../data/market/sqqq/rates.csv?raw'
import prelaunchCsv from '../../data/market/tqqq/prelaunch.csv?raw'
import {
  actualDays, labDefaults, money, monthFactors, names, optimize, parseIndex,
  prelaunch, replay, simulate, type Mix,
} from './tqqqStrategies'

const mixName=(weights:Mix)=>weights.map((w,i)=>w?w+'% '+names[i]:'').filter(Boolean).join(' / ')
const loss=(drawdown:number)=>(-100*drawdown).toFixed(2)+'%'

export function buildStrategyExamples(){
  const {plan,from,dotCom,simulation,fit}=labDefaults
  const sessions=actualDays(data.data,rates,data.next_session)
  if(sessions.at(-1)?.date!==data.through)throw Error('TQQQ strategy data is out of date')
  const period=sessions.filter(row=>row.date>=from)
  const history=replay(period,plan,false)
  const model=prelaunch(parseIndex(prelaunchCsv).filter(row=>row.date>=dotCom.from&&row.date<=dotCom.to),
    plan.start,dotCom.fee,dotCom.spread)
  const {years,block,seed,count}=simulation
  const paths=simulate(monthFactors(sessions),plan,years,block,seed,count)
  const test=optimize(sessions,fit.year+'-12-31',fit.cap)
  if(!test)throw Error('No TQQQ portfolio met the sample drawdown limit')
  return {
    through:data.through, start:money(plan.start), deposit:money(plan.deposit), mix:mixName(plan.mix),
    crash:{...dotCom,ending:money(model.value),index:money(model.index)},
    backtest:{from:period[0].date,paid:money(history.paid),ending:money(history.balance),drop:loss(history.worst)},
    monte:{years,block,count,below:paths.below,paid:money(paths.paid),median:money(paths.final[0])},
    optimizer:{...fit,count:test.count,mix:mixName(test.winner.mix),drop:loss(test.winner.worst),later:loss(test.results[0].worst)},
  }
}
