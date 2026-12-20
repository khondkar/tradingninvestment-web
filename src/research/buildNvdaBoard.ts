import qqq from '../data/charts/tqqqQldQqqComparison.json'
import sector from '../data/market/soxl/daily.csv?raw'
import qqqm from '../data/market/qqqm/snapshot.json'
import tqqq from '../data/market/tqqq/portfolio.json'
import dow from '../data/market/dow/holdings.json'
import nasdaq from '../data/market/nasdaq/holdings.json'
import { earlyInvestment, matchedMarket, periods, stock, symbols } from './nvdaStudy'
import {stockExamples} from './stockExamples'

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
  const weight=(items:{ticker:string,weight:number}[])=>items.find(s=>s.ticker==='NVDA')?.weight??null
  const holdings=[
    {name:'QQQM',weight:weight(qqqm.holdings),date:qqqm.asOf,path:'/qqqm-stock/'},
    {name:'TQQQ',weight:weight(tqqq.stocks),date:tqqq.asOf,path:'/tqqq-returns/#tqqq-holdings'},
    {name:'Nasdaq Composite',weight:weight(nasdaq.holdings),date:nasdaq.asOf,path:'/nasdaq-historical-annual-returns/#nasdaq-holdings'},
    {name:'Dow Jones',weight:weight(dow.holdings),date:dow.asOf,path:'/stock-market-historical-returns/#dow-holdings'},
  ].filter(row=>row.weight!==null)
  return {peers,nextSession,holdings,examples:stockExamples(symbols,through,sessions,periods,earlyInvestment)}
}
