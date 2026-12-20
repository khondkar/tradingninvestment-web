import qqq from '../data/charts/tqqqQldQqqComparison.json'
import sector from '../data/market/soxl/daily.csv?raw'
import qqqm from '../data/market/qqqm/snapshot.json'
import tqqq from '../data/market/tqqq/portfolio.json'
import dow from '../data/market/dow/holdings.json'
import nasdaq from '../data/market/nasdaq/holdings.json'
import { earlyInvestment, matchedMarket, periods, stock, symbols } from './nvdaStudy'
import { labDefaults, money, monthFactors, optimize, replay, simulate, type Mix } from './leveraged-etf/tqqqStrategies'

const allocation=(weights:Mix)=>weights.map((v,i)=>v?v+'% '+([...symbols,'Cash'][i]):'').filter(Boolean).join(' / ')
const loss=(n:number)=>(-100*n).toFixed(2)+'%'

export function buildNvdaBoard(){
  const smh=new Map(sector.trim().split(/\r?\n/).slice(1).map(line=>{
    const values=line.split(',')
    return [values[0],+values[3]] as const
  }))
  const dates=[...smh.keys()]
  const end=[dates.at(-1)!,stock.at(-1)!.date,qqq.through].sort()[0]
  const peers=qqq.data.filter(p=>p.date>=dates[0]&&p.date<=end).map(({date,qqq})=>{
    const value=smh.get(date)
    if(!value)throw Error('Missing SMH session on '+date)
    return {date,qqq,smh:value}
  })
  const nextSession=qqq.data.find(p=>p.date>end)?.date??qqq.next_session
  const {through,sessions}=matchedMarket(peers,nextSession)
  if(through!==end||stock.filter(p=>p.date>=dates[0]&&p.date<=end).length!==peers.length)
    throw Error('Incomplete NVDA comparison history')
  const {plan,from,simulation,fit}=labDefaults
  const period=sessions.filter(row=>row.date>=from)
  const backtest=replay(period,plan,false)
  const crash=earlyInvestment(periods[0],plan.start)
  const {years,block,seed,count}=simulation
  const paths=simulate(monthFactors(sessions),plan,years,block,seed,count)
  const test=optimize(sessions,fit.year+'-12-31',fit.cap)
  if(!test)throw Error('No NVDA mix met the drawdown limit')
  const weight=(items:{ticker:string,weight:number}[])=>items.find(s=>s.ticker==='NVDA')?.weight??null
  const holdings=[
    {name:'QQQM',weight:weight(qqqm.holdings),date:qqqm.asOf,path:'/qqqm-stock/'},
    {name:'TQQQ',weight:weight(tqqq.stocks),date:tqqq.asOf,path:'/tqqq-returns/#tqqq-holdings'},
    {name:'Nasdaq Composite',weight:weight(nasdaq.holdings),date:nasdaq.asOf,path:'/nasdaq-historical-annual-returns/#nasdaq-holdings'},
    {name:'Dow Jones',weight:weight(dow.holdings),date:dow.asOf,path:'/stock-market-historical-returns/#dow-holdings'},
  ].filter(row=>row.weight!==null)
  return {peers,nextSession,holdings,examples:{
    through,start:money(plan.start),deposit:money(plan.deposit),mix:allocation(plan.mix),
    crash:{...periods[0],ending:money(crash.ending),drop:loss(crash.worst),low:crash.low},
    backtest:{from:period[0].date,paid:money(backtest.paid),ending:money(backtest.balance),drop:loss(backtest.worst)},
    monte:{years,block,count,below:paths.below,paid:money(paths.paid),median:money(paths.final[0])},
    optimizer:{...fit,count:test.count,mix:allocation(test.winner.mix),drop:loss(test.winner.worst),later:loss(test.results[0].worst)},
  }}
}
