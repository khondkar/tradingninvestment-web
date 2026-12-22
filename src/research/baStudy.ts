import daily from '../data/market/ba/daily.csv?raw'
import peerCsv from '../data/market/ba/peers.csv?raw'
import session from '../data/market/ba/session.json'
import {stockHistory,matchStockPeers,stockScenario} from './stockBoard'

export const symbols=['BA','DIA','SPY'] as const
export const riskOrder=['spy','dia','ba'] as const
export const stock=stockHistory(daily,'ba')
export const periods=[
  {label:'Financial crisis',from:'2007-10-09',to:'2009-03-09'},
  {label:'1987 crash',from:'1986-12-31',to:'1987-12-31'},
  {label:'Dot-com crash',from:'1999-12-31',to:'2002-12-31'},
  {label:'Full period',from:stock[0].date,to:'2009-12-31'},
]
export const earlyInvestment=(period:typeof periods[number],amount:number)=>stockScenario(stock,'ba',period,amount)

export const benchmarks=[
  {key:'ba',ticker:'BA',label:'Boeing',color:'#00685e'},
  {key:'spy',ticker:'SPY',label:'S&P 500',color:'#2056bf'},
  {key:'dia',ticker:'DIA',label:'Dow 30',color:'#c04724'},
  {key:'xli',ticker:'XLI',label:'Industrials',color:'#b42355'},
  {key:'ita',ticker:'ITA',label:'iShares aerospace & defense',color:'#6544bc'},
  {key:'xar',ticker:'XAR',label:'SPDR aerospace & defense',color:'#946700'},
  {key:'ppa',ticker:'PPA',label:'Invesco aerospace & defense',color:'#297b9d'},
] as const
export type BaKey=typeof benchmarks[number]['key']
const [header,...lines]=peerCsv.trim().split(/\r?\n/)
if(header!==['Date',...benchmarks.map(f=>f.ticker)].join(','))throw Error('Incorrect BA peer columns')
const matched=stock.filter(r=>r.date>='2011-09-29')
const data=lines.map((line,i)=>{
  const [date,...values]=line.split(',')
  const [ba,spy,dia,xli,ita,xar,ppa]=values.map(Number)
  if(date!==matched[i]?.date||ba!==matched[i].ba||values.length!==7||values.some(v=>!(+v>0&&Number.isFinite(+v))))
    throw Error('Invalid Boeing comparison for '+date)
  return {date,ba,spy,dia,xli,ita,xar,ppa}
})
if(data.length!==matched.length||session.through!==data.at(-1)?.date||session.latest.ba!==stock.at(-1)?.price)
  throw Error('BA chart, quote and daily history disagree')
export const comparison={data,through:session.through,first_date:data[0].date,
  next_session:session.next,daily_observations:data.length,latest_close:session.latest}
export const market=matchStockPeers(stock,['ba','dia','spy'] as const,
  data.map(({date,dia,spy})=>({date,dia,spy})),session.next)

// Retrospective price study. All limits are closing prices. The end date
// is determined by the first qualifying close, not a chosen rally peak.
const peak=stock.filter(r=>r.date.startsWith('2019-')).reduce((a,b)=>a.price>b.price?a:b)
const low=stock.filter(r=>r.date.startsWith('2020-')).reduce((a,b)=>a.price<b.price?a:b)
const twice=stock.find(r=>r.date>low.date&&r.date<='2020-12-31'&&r.price>=2*low.price)
if(!twice)throw Error('Missing Boeing rebound')
const path=stock.slice(stock.indexOf(peak),stock.indexOf(twice)+1)
const stake=10000
const balance=(price:number)=>stake*price/peak.price
const change=(a:number,b:number)=>100*(b/a-1)
export const rebound={
  stake,peak,low,twice,path,balance,
  sessions:stock.indexOf(twice)-stock.indexOf(low),
  fall:change(peak.price,low.price),gain:change(low.price,twice.price),
  remaining:change(peak.price,twice.price),needed:change(twice.price,peak.price),
  lowBuyer:stake*twice.price/low.price,
  withDividends:stake*twice.ba/peak.ba,
}
