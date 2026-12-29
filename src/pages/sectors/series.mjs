// Same aligned sessions for the research tables, simulation and rendered artwork.
export function sectorHistory(data){
 const {symbol,key,peers}=data.profile
 const benchmark=data.profile.benchmark??'SPY'
 const tickers=[benchmark,...peers]
 const series=tickers.map(t=>new Map(data[t].map(([d,,value])=>[d,value])))
 const daily=data[symbol].map(([date,price,total])=>{
  const row={date,price,[key]:total}
  tickers.forEach((t,i)=>row[t.toLowerCase()]=series[i].get(date))
  return row
 })
 const shared=daily.filter(r=>tickers.every(t=>r[t.toLowerCase()]))
 const labels=[symbol,peers[1],benchmark,'Cash']
 return {daily,shared,labels,keys:labels.slice(0,3).map(t=>t.toLowerCase())}
}
