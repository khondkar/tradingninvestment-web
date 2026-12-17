import { selectPairRange, type PairRange } from '../leveraged-etf/uproTqqqComparison.ts'

export const peers = [
  {ticker:'QQQ', color:'#245ca4', fee:0.18, name:'Invesco QQQ ETF', approach:'Nasdaq-100',
    url:'https://www.invesco.com/qqq-etf/en/home.html'},
  {ticker:'QQQM', color:'#08715b', fee:0.15, name:'Invesco NASDAQ 100 ETF', approach:'Nasdaq-100',
    url:'https://www.invesco.com/us/en/financial-products/etfs/invesco-nasdaq-100-etf.html'},
  {ticker:'IQQQ', color:'#ad4318', fee:0.55, name:'ProShares Nasdaq-100 High Income ETF', approach:'Nasdaq-100 with an options income strategy',
    url:'https://www.proshares.com/our-etfs/strategic/iqqq'},
  {ticker:'VUG', color:'#78489c', fee:0.03, name:'Vanguard Morningstar Growth ETF', approach:'U.S. growth stocks',
    url:'https://advisors.vanguard.com/investments/products/vug/vanguard-morningstar-growth-etf'},
  {ticker:'SCHG', color:'#946400', fee:0.04, name:'Schwab U.S. Large-Cap Growth ETF', approach:'U.S. large-cap growth stocks',
    url:'https://www.schwabassetmanagement.com/products/schg'},
] as const

export type Ticker = typeof peers[number]['ticker']
type Point = { date:string, price:number, total:number }
export type Histories = Record<Ticker, Point[]>
export function histories(csv:string):Histories {
  const [head,...lines] = csv.trim().split(/\r?\n/)
  const fields = head.split(',')
  const series = {} as Histories
  for (const {ticker} of peers) series[ticker]=[]
  let previous=''
  for(const line of lines){
    const cols=line.split(',')
    const date=cols[0]
    if (date<=previous || !Number.isFinite(Date.parse(date)) || cols.length!==fields.length)
      throw Error('Invalid QQQM calendar on '+date)
    previous=date
    for(const {ticker} of peers){
      const price=+cols[fields.indexOf(ticker)],total=+cols[fields.indexOf(ticker+'Adjusted')]
      if(ticker==='IQQQ' && date<'2024-03-20' && price===0 && total===0) continue
      if(!(price>0 && total>0 && Number.isFinite(price+total)) || (ticker==='QQQM' && price!==+cols[1]))
        throw Error('Invalid '+ticker+' price on '+date)
      series[ticker].push({date,price,total})
    }
  }
  return series
}

// Every displayed line has the same base close. A younger ETF never gets
// a shorter return in a column headed 3Y or 5Y.
export function comparisonWindow(series:Histories, range:PairRange) {
  const common = peers.map(p=>series[p.ticker][0].date).sort().at(-1)!
  const anchor = range==='ALL' ? series.QQQM.filter(r=>r.date>=common) : selectPairRange(series.QQQM,range)
  if(!anchor.length) throw Error('Not enough QQQM history for '+range)
  const funds = peers.flatMap(fund=>{
    const history=series[fund.ticker]
    if(history[0].date>anchor[0].date)return []
    const rows=history.slice(-anchor.length)
    if(rows.length!==anchor.length || rows.some((r,i)=>r.date!==anchor[i].date))
      throw Error('Inconsistent trading sessions for '+fund.ticker)
    return [{...fund,rows}]
  })
  return {anchor,funds}
}
