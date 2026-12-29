import ArticlePrice from './components/research/ArticlePrice'
import {date} from './components/research/IndexRiskSections'
import {pct} from './components/research/IndexReturnControls'
import {loadQuoteSeries,savedQuote,type QuoteSeries} from './research/annual-returns/quoteSeries'
import {stockHistory} from './research/stockBoard'
import {getStockResearchData,loadResearchData} from './performance/researchData'

const daily=import.meta.glob<string>('./data/market/{mu,ba,wmt,nvda,dis,hd,ko,csco,avgo,meta,unh,cvx,v}/daily.csv',{query:'?raw',import:'default'})
const sessions=import.meta.glob<Omit<QuoteSeries,'rows'>>('./data/market/{mu,ba,wmt,dis,hd,ko,csco,avgo,meta,unh,cvx,v}/session.json',{import:'default'})

export async function priceEmbed(key:string,symbol:string){
  if(symbol.startsWith('^')){
    await loadQuoteSeries(symbol)
    if(!savedQuote(symbol)) throw Error('Missing index price history')
    return <ArticlePrice symbol={symbol}/>
  }
  const dir='./data/market/'+key+'/'
  const [csv,session]=await Promise.all([
    daily[dir+'daily.csv'](),
    key==='nvda'?loadQuoteSeries(symbol).then(()=>savedQuote(symbol)):sessions[dir+'session.json'](),
    loadResearchData('stock',symbol)
  ])
  const data=getStockResearchData(symbol)
  const last=data?.returnMethods?.at(-1)
  const risk=data?.study?.risk
  if(!session||!last||!risk) throw Error('Missing stock history')
  const rows=stockHistory(csv,key).filter(p=>p.date<=session.through).map(p=>[p.date,p.price] as [string,number])
  const quote=rows.at(-1)?.[0]===session.through?{...session,rows}:savedQuote(symbol)
  if(!quote) throw Error('No matching close')
  const stamp=risk.through===session.through?'':' · '+date(risk.through)
  return <ArticlePrice symbol={symbol} series={quote}>
    <div><dt>{last.is_ytd?'YTD':last.year} total return{stamp}</dt><dd>{pct(last.total_return)}</dd></div>
    <div><dt>From peak (price){stamp}</dt><dd>{pct(risk.currentDrawdown)}</dd></div>
  </ArticlePrice>
}
