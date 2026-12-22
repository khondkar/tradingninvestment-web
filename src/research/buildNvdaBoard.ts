import {comparison} from './nvdaPeers'
import qqqm from '../data/market/qqqm/snapshot.json'
import tqqq from '../data/market/tqqq/portfolio.json'
import dow from '../data/market/dow/holdings.json'
import nasdaq from '../data/market/nasdaq/holdings.json'
import { earlyInvestment, matchedMarket, periods, symbols } from './nvdaStudy'
import {stockExamples} from './stockExamples'

export function buildNvdaBoard(){
  const {through,sessions}=matchedMarket(comparison.data,comparison.next_session)
  const weights={XLK:11.029127,SPYG:11.005724,EFIV:9.209275,SPYX:5.51361,SPY:5.383984,SPYM:5.3751,SPTM:4.976745,DIA:1.687513}
  const weight=(items:{ticker:string,weight:number}[])=>items.find(s=>s.ticker==='NVDA')?.weight??null
  const holdings=[
    {name:'QQQM',weight:weight(qqqm.holdings),date:qqqm.asOf,path:'/qqqm-stock/'},
    {name:'TQQQ',weight:weight(tqqq.stocks),date:tqqq.asOf,path:'/tqqq-returns/#tqqq-holdings'},
    ...Object.entries(weights).map(([name,weight])=>({name,weight,date:'2026-12-21',
      path:'https://www.ssga.com/us/en/intermediary/library-content/products/fund-data/etfs/us/holdings-daily-us-en-'+name.toLowerCase()+'.xlsx'})),
    {name:'Nasdaq Composite',weight:weight(nasdaq.holdings),date:nasdaq.asOf,path:'/nasdaq-historical-annual-returns/#nasdaq-holdings'},
    {name:'Dow Jones',weight:weight(dow.holdings),date:dow.asOf,path:'/stock-market-historical-returns/#dow-holdings'},
  ].filter(row=>row.weight!==null)
  return {firstDate:comparison.first_date,holdings,examples:stockExamples(symbols,through,sessions,periods,earlyInvestment)}
}
