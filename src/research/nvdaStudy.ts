import daily from '../data/market/nvda/daily.csv?raw'
import {stockHistory,stockScenario,matchStockPeers} from './stockBoard'
export {investment} from './stockBoard'

const keys=["nvda","smh","qqq"] as const
export const symbols=["NVDA","SMH","QQQ"] as const
export const riskOrder=["qqq","smh","nvda"] as const
export const stock=stockHistory(daily,keys[0])
export const periods=[
  {label:'Dot-com crash',from:'1999-12-31',to:'2002-12-31'},
  {label:'2008 crisis',from:'2007-12-31',to:'2008-12-31'},
  {label:'Full period',from:stock[0].date,to:'2009-12-31'},
]

export const earlyInvestment=(period:typeof periods[number],amount:number)=>stockScenario(stock,keys[0],period,amount)
type Peer={date:string,smh:number,qqq:number}
export const matchedMarket=(peers:Peer[],nextSession:string)=>matchStockPeers(stock,keys,peers,nextSession)
