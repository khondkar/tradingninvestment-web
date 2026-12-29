export type Close = [day:string, price:number]
export type QuoteSeries = {
  recentBars?: Record<string,number[]>
  symbol:string, through:string, rows:Close[], open:number, high:number, low:number, volume:number
}
const loaders=import.meta.glob<QuoteSeries>('../../data/article-prices/*.json',{import:'default'})
const cache=new Map<string,QuoteSeries>()

export async function loadQuoteSeries(symbol:string){
  const load=loaders['../../data/article-prices/'+symbol.replace(/^\^/,'')+'.json']
  if(!load||cache.has(symbol))return
  const data=await load()
  if(data.symbol===symbol&&data.rows.at(-1)?.[0]===data.through)cache.set(symbol,data)
}

export const savedQuote=(symbol:string)=>cache.get(symbol)
