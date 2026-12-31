import type {MarketTodaySnapshot} from '../../hooks/useMarketTodaySnapshot'
import type {Stock} from './overviewData'
import {direction} from './sectorData'

export type ChartMove = Stock & {prior:number; delta:number}
export type QuoteMove = ChartMove & {fromBar:string; toBar:string}
export type ChangeFilter = {title:string; sinceUpdate:boolean; test:(r:ChartMove)=>boolean}

export function updateClock(iso:string){
  return new Date(iso).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})
}

// Five-minute bars are time-stamped at the start. Only a later observation
// counts as flat. A repeated bar or prior-day fallback is not a new reading.
function barTime(raw:string|null,cutoff:string,pre:boolean,closed=false){
  if(!raw)return NaN
  const date=cutoff.slice(0,10)
  if(!pre && closed && raw.startsWith(date) && /[ T]00:00:00/.test(raw))return Date.parse(cutoff)
  const time=Date.parse(raw.replace(' ','T'))
  if(!Number.isFinite(time)||!/(Z|[+-]\d\d:\d\d)$/.test(raw))return NaN
  const zone=cutoff.match(/[+-]\d\d:\d\d$/)?.[0]
  if(!zone)return NaN
  const start=Date.parse(date+(pre?'T04:00:00':'T09:30:00')+zone)
  const end=Date.parse(date+(pre?'T09:30:00':'T16:00:00')+zone)
  return time>=start && time<end && time<=Date.parse(cutoff)?time:NaN
}

export function compareUpdates(snapshot:MarketTodaySnapshot,pre:boolean){
  const source=pre?snapshot.premarket:snapshot
  const ref=source?.previous_update
  const start=ref?.updated_at_et, end=pre?snapshot.premarket?.updated_at_et:snapshot.generated_at_et
  if(!start||!end||start.slice(0,10)!==end.slice(0,10)||!(Date.parse(end)>Date.parse(start)))return
  const previous=new Map(ref.quotes.map(q=>[q.ticker,q]))
  const moves=new Map<string,QuoteMove>()
  const stale=new Set<string>()
  for(const row of source?.constituents??[]){
    const before=previous.get(row.ticker)
    if(!before||!Number.isFinite(before.price)||before.price<=0||
       !Number.isFinite(row.price)||row.price<=0||!Number.isFinite(row.change_pct)||!(row.previous_close>0))continue
    const current='bar_start_et' in row?row.bar_start_et:row.price_timestamp
    const old=barTime(before.bar,start,pre)
    const now=barTime(current,end,pre,snapshot.market_status==='closed')
    if(!Number.isFinite(old))continue
    if(!(now>old)){stale.add(row.ticker);continue}
    moves.set(row.ticker,{...row,prior:before.price,delta:100*(row.price-before.price)/before.price,
      fromBar:before.bar!,toBar:current!})
  }
  return {moves,start,end,stale,replay:!!ref.replay}
}
export type Comparison=NonNullable<ReturnType<typeof compareUpdates>>

// Choose one baseline for the whole selection. Never mix intraday changes
// with daily returns, or manufacture a timestamp for a prior close.
export function chartMoves(stocks:Stock[],comparison?:Comparison){
  const matched=comparison?stocks.flatMap(r=>comparison.moves.get(r.ticker)??[]):[]
  if(matched.length)return {comparison,list:matched}
  const list=stocks.map(r=>({...r,prior:r.previous_close,delta:r.change_pct}))
  return {comparison:undefined,list}
}
export const drift=(sign:'up'|'flat'|'down',sector?:string)=>(r:ChartMove)=>
  (!sector||sector===r.sector)&&direction(r.delta)===sign
