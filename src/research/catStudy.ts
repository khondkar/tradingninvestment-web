import daily from '../data/market/cat/daily.csv?raw'
import {stockHistory,stockScenario,matchStockPeers} from './stockBoard'
export {investment} from './stockBoard'

const keys=["cat","xli","dia"] as const
export const symbols=["CAT","XLI","DIA"] as const
export const riskOrder=["dia","xli","cat"] as const
export const stock=stockHistory(daily,keys[0])
export const periods=[
  {label:'Financial crisis',from:'2007-07-19',to:'2009-12-31'},
  {label:'1987 crash',from:'1986-12-31',to:'1987-12-31'},
  {label:'Dot-com crash',from:'1999-12-31',to:'2002-12-31'},
  {label:'Full period',from:stock[0].date,to:'2009-12-31'},
]

export const earlyInvestment=(period:typeof periods[number],amount:number)=>stockScenario(stock,keys[0],period,amount)
type Peer={date:string,xli:number,dia:number}
export const matchedMarket=(peers:Peer[],nextSession:string)=>matchStockPeers(stock,keys,peers,nextSession)
