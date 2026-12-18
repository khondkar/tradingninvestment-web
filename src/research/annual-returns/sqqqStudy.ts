import { selectPairRange, type PairRange } from '../leveraged-etf/uproTqqqComparison.ts'

const issuer = 'https://www.proshares.com/our-etfs/leveraged-and-inverse/'
export const peers = [
  {ticker:'SQQQ', color:'#ae342d',fee:0.94,name:'ProShares UltraPro Short QQQ', target:'−3×', url:issuer+'sqqq'},
  {ticker:'PSQ', color:'#865aa2',fee:0.95,name:'ProShares Short QQQ', target:'−1×', url:issuer+'psq'},
  {ticker:'QID', color:'#b45e04',fee:0.95,name:'ProShares UltraShort QQQ', target:'−2×', url:issuer+'qid'},
  {ticker:'QQQ', color:'#155daf',fee:0.18,name:'Invesco QQQ ETF', target:'1×', url:'https://www.invesco.com/qqq-etf/en/home.html'},
  {ticker:'TQQQ', color:'#00775c',fee:0.78,name:'ProShares UltraPro QQQ', target:'3×', url:issuer+'tqqq'},
] as const
export type Fund = typeof peers[number]['ticker']
export type Quote = {date:string,price:number,total:number}
export type Observation = Quote & {ndx:number}

export function parseSessions(csv:string) {
  const [header,...rows]=csv.trim().split(/\r?\n/)
  if(header!=='Date,Close,SQQQAdjusted,NDX,PSQ,PSQAdjusted,QID,QIDAdjusted,QQQ,QQQAdjusted,TQQQ,TQQQAdjusted')
    throw Error('Invalid SQQQ history columns')
  const series = Object.fromEntries(peers.map(f=>[f.ticker,[]])) as unknown as Record<Fund,Quote[]>
  let prior=''
  const observations=rows.map(row=>{
    const [date,...fields]=row.split(',')
    const prices=fields.map(Number)
    if(date<=prior || !Number.isFinite(Date.parse(date)) || prices.length!==11 || prices.some(n=>!Number.isFinite(n)||n<=0))
      throw Error('Invalid fund record on '+date)
    prior=date
    peers.forEach(({ticker},i)=>{
      const k=i===0?0:i*2+1
      series[ticker].push({date,price:prices[k],total:prices[k+1]})
    })
    return {date,price:prices[0],total:prices[1],ndx:prices[2]}
  })
  return {series,observations}
}
export type History = ReturnType<typeof parseSessions>
export function comparisonWindow(history:History,range:PairRange) {
  const anchor=selectPairRange(history.observations,range)
  if(anchor.length<2)throw Error('Missing comparison window')
  return {anchor,funds:peers.map(f=>({...f,rows:history.series[f.ticker].slice(-anchor.length)}))}
}

export function fallingWindows(rows:Observation[],days:number) {
  if(!Number.isInteger(days)||days<1 || days>=rows.length)throw Error('Invalid holding period')
  const declines=[]
  for(let i=days;i<rows.length;i++){
    const from=rows[i-days], to=rows[i]
    if(to.ndx>=from.ndx)continue
    declines.push({start:from.date,end:to.date,index:100*(to.ndx/from.ndx-1),
      fund:100*(to.total/from.total-1),offset:i-days})
  }
  const losses=declines.filter(r=>r.fund<0)
  return {days,declines,losses,share:declines.length?losses.length/declines.length*100:null}
}

// Fixed historical dates so the article, chart and social card use the same basis throughout a refresh.
export function yearEndStory(rows:Observation[],basis:'price'|'total') {
  const path=rows.filter(r=>r.date>='2021-12-31' && r.date<='2023-12-29')
  const turn=path.findIndex(r=>r.date==='2022-12-30')
  if(path[0]?.date!=='2021-12-31' || turn<1 || path.at(-1)?.date!=='2023-12-29')
    throw Error('Missing SQQQ year-end prices')
  const balance=path.map(r=>10000*r[basis]/path[0][basis])
  const high=balance[turn], end=balance.at(-1)!
  return {path,turn,balance,high,end,firstReturn:100*(high/10000-1),secondReturn:100*(end/high-1),change:100*(end/10000-1)}
}
