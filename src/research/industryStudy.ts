import {stockHistory,matchStockPeers,stockScenario} from './stockBoard'
import {ciscoCase} from './ciscoCase'
import {micronCase} from './micronCase'
import {industryCase,cocaColaCase} from './industryCase'
import {stockProfile,type IndustryTicker} from './annual-returns/industryStocks'
import type {QuoteSeries} from './annual-returns/quoteSeries'

type Session=Omit<QuoteSeries,'rows'>&{next:string,latest:Record<string,number>}
type Point={date:string}&Record<string,number>
export function buildIndustryStudy(symbol:IndustryTicker,daily:string,peerCsv:string,session:Session){
  const profile=stockProfile(symbol)
  const key=symbol.toLowerCase()
  const peer=profile.peers[1],peerKey=peer.toLowerCase()
  const symbols=[symbol,peer,'SPY'] as const
  const riskOrder=['spy',peerKey,key] as const
  const stock=stockHistory(daily,key)
  const periods=symbol==='META'?[
    {label:'IPO close to year-end',from:profile.stockStart,to:'2012-12-31'},
    {label:'First year',from:profile.stockStart,to:'2013-05-17'},
    {label:'2021 peak to 2022 low',from:'2021-09-07',to:'2022-11-03'},
    {label:'Recovery from the low',from:'2022-11-03',to:'2024-01-19'},
  ]:symbol==='AVGO'?[
    {label:'First close to year-end',from:profile.stockStart,to:'2009-12-31'},
    {label:'First month',from:profile.stockStart,to:'2009-09-08'},
    {label:'Q4 2009',from:'2009-09-30',to:'2009-12-31'},
  ]:symbol==='V'?[
    {label:'Financial crisis',from:profile.stockStart,to:'2009-03-09'},
    {label:'First year',from:profile.stockStart,to:'2009-03-19'},
    {label:'2009 rebound',from:'2009-03-09',to:'2009-12-31'},
    {label:'Full period',from:profile.stockStart,to:'2009-12-31'},
  ]:[
    {label:'Financial crisis',from:'2007-10-09',to:'2009-03-09'},
    {label:'1987 crash',from:'1986-12-31',to:'1987-12-31'},
    {label:'Dot-com crash',from:'1999-12-31',to:'2002-12-31'},
    {label:'Full period',from:stock[0].date,to:'2009-12-31'},
  ]
  const earlyInvestment=(period:typeof periods[number],amount:number)=>stockScenario(stock,key,period,amount)
  const labels=[profile.name,'S&P 500',peer==='QQQ'?'Nasdaq-100':'Dow 30',...profile.fundLabels]
  const colors=['#00685e','#2056bf','#c04724','#b42355','#6544bc','#946700','#297b9d']
  const benchmarks=[symbol,...profile.peers].map((ticker,i)=>({ticker,key:ticker.toLowerCase(),label:labels[i],color:colors[i]}))
  const [header,...lines]=peerCsv.trim().split(/\r?\n/)
  if(header!==['Date',...benchmarks.map(f=>f.ticker)].join(','))throw Error('Incorrect peer columns for '+symbol)
  const matched=stock.filter(r=>r.date>=profile.commonStart)
  const data=lines.map((line,i)=>{
    const [date,...values]=line.split(',')
    if(date!==matched[i]?.date||+values[0]!==matched[i][key]||values.length!==benchmarks.length||
      values.some(v=>!(+v>0&&Number.isFinite(+v))))throw Error('Invalid '+symbol+' comparison on '+date)
    return Object.assign({date},Object.fromEntries(benchmarks.map((b,j)=>[b.key,+values[j]]))) as Point
  })
  if(stock[0].date!==profile.stockStart||session.symbol!==symbol||data[0].date!==profile.commonStart||
    data.length!==matched.length||session.through!==data.at(-1)?.date||session.latest[key]!==stock.at(-1)?.price)
    throw Error(symbol+' quote, history and comparison disagree')
  const comparison={data,through:session.through,first_date:data[0].date,
    next_session:session.next,daily_observations:data.length,latest_close:session.latest}
  const market=matchStockPeers(stock,[key,peerKey,'spy'] as const,
    data.filter(p=>p.date>='2010-02-11').map(p=>Object.assign({date:p.date},{[peerKey]:p[peerKey],spy:p.spy})),session.next)
  const common={key,symbols,profile,session,stock,periods,earlyInvestment,benchmarks,comparison,market,riskOrder}
  if(symbol==='MU')return {...common,symbol,story:micronCase(stock.map(p=>({date:p.date,price:p.price,adjusted:p[key]})))} as const
  if(symbol==='CSCO')return {...common,symbol,story:ciscoCase(stock.map(p=>({date:p.date,price:p.price,adjusted:p[key]})))} as const
  if(symbol==='KO')return {...common,symbol,story:cocaColaCase(stock.map(p=>({date:p.date,price:p.price,adjusted:p[key]})))} as const
  const story=industryCase(symbol,data.map((p,i)=>({date:p.date,price:matched[i].price,adjusted:p[key],
    spy:p.spy,sector:p[benchmarks[3].key]})))
  return {...common,symbol,story} as const
}
export type IndustryStudy=ReturnType<typeof buildIndustryStudy>
