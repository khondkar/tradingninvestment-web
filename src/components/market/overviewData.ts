import type { MarketRecord, MarketTodaySnapshot } from '../../hooks/useMarketTodaySnapshot'
import universe from '../../data/market-today/constituents.json'
import { pct, stamp } from './sectorData'

export type Stock = Pick<MarketRecord,'ticker'|'company'|'sector'|'price'|'previous_close'|'change_pct'> & {bar_start_et?:string}
export type Listing = Pick<Stock,'ticker'|'company'|'sector'>
export type Filter = 'all'|'up'|'flat'|'down'|'missing'
export const marketPath='https://tradingninvestment.com/stock-market-today/'
export const money=(n:number)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:4})
export function percent(v:number){
  if(!Number.isFinite(v))return '—'
  if(v!==0 && Math.abs(v)<.005)return (v<0?'−':'+')+Number(Math.abs(v).toPrecision(2))+'%'
  return pct(v)
}
export function barTime(s:Stock){
  if(!s.bar_start_et)return ''
  const clock=(t:number)=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})
  const start=Date.parse(s.bar_start_et)
  return clock(start).replace(/ [AP]M$/,'')+'–'+clock(start+300000)+' ET'
}
// Match the fixed sector colors in the S&P 500 holdings graphic, even after sorting.
const palette:Record<string,string>={
  'Industrials':'#007869','Financials':'#225fa5','Information Technology':'#6151ad',
  'Health Care':'#ae4a7c','Consumer Discretionary':'#d4693e','Consumer Staples':'#ba881c',
  'Utilities':'#638634','Real Estate':'#219aa0','Materials':'#5375b2',
  'Communication Services':'#844699','Energy':'#364b65',
}
export function summarize(rows:Pick<Stock,'change_pct'>[]){
  const up=rows.filter(r=>r.change_pct>0).length
  const down=rows.filter(r=>r.change_pct<0).length
  const n=rows.length
  return {up,down,flat:n-up-down,n,avg:n?rows.reduce((s,r)=>s+r.change_pct,0)/n:NaN}
}
function quotes(list:Stock[]){
  return new Map(list.filter(s=>Number.isFinite(s.change_pct)&&Number.isFinite(s.price)&&s.price>0&&
    Number.isFinite(s.previous_close)&&s.previous_close>0).map(r=>[r.ticker,r]))
}
export function overviewData(snapshot:MarketTodaySnapshot,pre:boolean){
  const pm=snapshot.premarket
  const regular=quotes(snapshot.constituents??[])
  const early=quotes(pm?.constituents??[])
  const current=pre?early:regular
  const time=pre?pm?.updated_at_et:snapshot.generated_at_et
  const listed=new Map<string,Listing>(universe.constituents.map(r=>[r.ticker,r]))
  for(const stock of [...regular.values(),...early.values()])listed.set(stock.ticker,stock)
  const stocks=[...current.values()].sort((a,b)=>b.change_pct-a.change_pct||a.ticker.localeCompare(b.ticker))
  const expected=pre&&pm?.sectors?.length?pm.sectors.reduce((s,r)=>s+r.expected,0):snapshot.coverage.expected
  const sectors=[...new Set([...listed.values()].map(s=>s.sector))].map(name=>{
    const rows=stocks.filter(r=>r.sector===name)
    const size=(pre?pm?.sectors?.find(s=>s.sector===name)?.expected:null)??[...listed.values()].filter(s=>s.sector===name).length
    return {name,rows,...summarize(rows),size,color:palette[name]??'#53667a'}
  }).sort((a,b)=>b.size-a.size||a.name.localeCompare(b.name))
  const label=pre?'Premarket':'Regular session'
  return {pre,time,label,source:pre?pm?.source:snapshot.source,stamp:time?stamp(time):'',
    current,early,regular,listed,stocks,expected,sectors,...summarize(stocks)}
}
export type MarketView=ReturnType<typeof overviewData>
export type Sector=MarketView['sectors'][number]
export type Inspect=(options:{side?:Filter;sector?:string;ticker?:string;search?:boolean;top?:boolean})=>void
export const shareBase=(v:MarketView)=>marketPath+(v.pre?'?session=premarket':'')
export const figureAttrs=(v:MarketView,id:string)=>({
  id,'data-share-base':shareBase(v),'data-metric':v.label+' vs. previous close',
  className:'sh-figure ov-figure',
})
