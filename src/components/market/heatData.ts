import type { MarketTodaySnapshot } from '../../hooks/useMarketTodaySnapshot'
import { overviewData, summarize, type Listing, type MarketView } from './overviewData'
import { periods, stamp, type Period } from './sectorData'

export type Interval = Period | 'premarket'
export const timeframes = [{key:'premarket',label:'Premarket',range:'Premarket'}, ...periods] as const
export type HeatRow = Listing & { change_pct:number }
export const heatPath='https://tradingninvestment.com/stock-market-today/heatmap/'
export const strongest=(a:HeatRow,b:HeatRow)=>Math.abs(b.change_pct)-Math.abs(a.change_pct)||a.ticker.localeCompare(b.ticker)
const scales = {premarket:2,daily:3,weekly:6,monthly:10,ytd:40}
export function heatStyle(n:number,period:Interval) {
  const f=Math.abs(n)/scales[period]
  const tone=f<.08?0:f<.17?1:f<.34?2:f<.5?3:f<.67?4:f<1?5:6
  const ramp=n<0?['#ffe9ec','#ffcfd7','#ffacb9','#f48699','#c53456','#ab2148','#851836']:
    ['#e1f7ef','#bdf0df','#87ddc3','#4ac8a4','#087961','#006552','#004c42']
  return {background:n===0?'#e9eff2':ramp[tone],color:tone>=4?'#fff':n<0?'#451428':'#082a2b'}
}

export function readMap(snapshot:MarketTodaySnapshot,period:Interval){
  const pre=period==='premarket', short=pre||period==='daily'
  const v=overviewData(snapshot,pre)
  const sector=period==='premarket'?undefined:snapshot.sector_horizons?.[period]
  const h=sector?.returns_by_sector?sector:sector?.listing_snapshot
  const time=short?v.time:h?.updated_at_et
  const label=timeframes.find(p=>p.key===period)!.range
  const rows:HeatRow[]=short?v.stocks.slice():Object.entries(h?.returns_by_sector??{}).flatMap(([sector,stocks])=>
    Object.entries(stocks).filter(([,n])=>Number.isFinite(n)).map(([ticker,change_pct])=>({
      sector,ticker,change_pct,company:v.listed.get(ticker)?.company||ticker
    })))
  rows.sort(strongest)
  const bySymbol=new Map(rows.map(r=>[r.ticker,r]))
  const groups=v.sectors.map(g=>{
    const members=rows.filter(r=>r.sector===g.name)
    return {...g,rows:members,...summarize(members)}
  }).sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name))
  return {groups,rows,bySymbol,v,period,label,time,short,pre,scale:scales[period],date:time?stamp(time):'Time unavailable'}
}
export type MapData=ReturnType<typeof readMap>
export type Block=MapData['groups'][number]
export const flowLabels=['Stayed up','Turned down','Turned up','Stayed down']
export function pairStocks(v:MarketView,pm?:string,day?:string){
  const pairs:HeatRow[][]=[[],[],[],[]]
  const match=!!pm&&!!day&&pm.slice(0,10)===day.slice(0,10)&&Date.parse(day)>=Date.parse(pm)
  if(match)for(const r of v.regular.values()){
    const p=v.early.get(r.ticker)
    if(!p||p.previous_close!==r.previous_close||!p.change_pct||!r.change_pct)continue
    pairs[(p.change_pct<0?2:0)+(r.change_pct<0?1:0)].push(r)
  }
  return pairs
}
