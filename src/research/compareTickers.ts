import type {HistorySeries} from './customPortfolio.ts'
import {pairRanges,selectPairRange,type PairRange} from './leveraged-etf/uproTqqqComparison.ts'

const colors=['#8343ad','#a4500c','#10788e','#ba286d','#526216']
export const maxExtras=colors.length
export type PeerKey=`peer${number}`
export type Peer={key:PeerKey,ticker:string,color:string,label:string,prices:Map<string,number>}
export type Compared<T>=T & Record<PeerKey,number>
export type ChartAsset<K extends string>={key:K,ticker:string,color:string,label:string}

export function makePeer(series:HistorySeries, defaults:readonly string[], peers:Peer[]):Peer {
  const ticker=series.symbol
  if(peers.length>=maxExtras)throw Error('Remove a ticker to add another.')
  if(ticker==='CASH'||defaults.includes(ticker)||peers.some(p=>p.ticker===ticker))throw Error('Choose a different stock or ETF.')
  const slot=colors.findIndex(color=>!peers.some(p=>p.color===color))
  return {key:`peer${slot}`,ticker,label:ticker==='USD'?'Ultra Semiconductors':'',color:colors[slot],prices:new Map(series.levels)}
}

// Each ticker retains its own price scale. No forward fills or estimates on missing sessions.
export function commonCloses<T extends {date:string}>(base:T[], peers:Peer[]):Compared<T>[] {
  if(!peers.length)return base as Compared<T>[]
  const rows:Compared<T>[]=[]
  for(const row of base){
    if(!peers.every(p=>p.prices.has(row.date)))continue
    const values:Record<PeerKey,number>={}
    for(const p of peers)values[p.key]=p.prices.get(row.date)!
    rows.push({...row,...values})
  }
  if(rows.length<2)throw Error('No shared trading period. Choose a different ticker.')
  return rows
}

export function comparisonWindow<T extends {date:string}>(common:T[],range:PairRange) {
  const available=pairRanges.filter(period=>selectPairRange(common,period).length>=2)
  const active=available.includes(range)?range:'ALL'
  return {available,active,rows:selectPairRange(common,active)}
}
