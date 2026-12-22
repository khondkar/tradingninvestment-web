import daily from '../data/market/wmt/daily.csv?raw'
import peerCsv from '../data/market/wmt/peers.csv?raw'
import session from '../data/market/wmt/session.json'
import {stockHistory,matchStockPeers,stockScenario} from './stockBoard'

export const symbols=['WMT','DIA','SPY'] as const
export const riskOrder=['spy','dia','wmt'] as const
export const stock=stockHistory(daily,'wmt')
export const periods=[
  {label:'Financial crisis',from:'2007-10-09',to:'2009-03-09'},
  {label:'1987 crash',from:'1986-12-31',to:'1987-12-31'},
  {label:'Dot-com crash',from:'1999-12-31',to:'2002-12-31'},
  {label:'Full period',from:stock[0].date,to:'2009-12-31'},
]
export const earlyInvestment=(period:typeof periods[number],amount:number)=>stockScenario(stock,'wmt',period,amount)

export const benchmarks=[
  {key:'wmt',ticker:'WMT',label:'Walmart',color:'#00685e'},
  {key:'spy',ticker:'SPY',label:'S&P 500',color:'#2056bf'},
  {key:'dia',ticker:'DIA',label:'Dow 30',color:'#c04724'},
  {key:'xrt',ticker:'XRT',label:'Retail',color:'#b42355'},
  {key:'iwd',ticker:'IWD',label:'Russell 1000 Value',color:'#6544bc'},
  {key:'iwn',ticker:'IWN',label:'Russell 2000 Value',color:'#946700'},
  {key:'xlp',ticker:'XLP',label:'Consumer staples',color:'#297b9d'},
] as const
export type WmtKey=typeof benchmarks[number]['key']
const [header,...lines]=peerCsv.trim().split(/\r?\n/)
if(header!==['Date',...benchmarks.map(f=>f.ticker)].join(','))throw Error('Incorrect WMT peer columns')
const matched=stock.filter(r=>r.date>='2006-06-22')
const data=lines.map((line,i)=>{
  const [date,...values]=line.split(',')
  const [wmt,spy,dia,xrt,iwd,iwn,xlp]=values.map(Number)
  if(date!==matched[i]?.date||wmt!==matched[i].wmt||values.length!==7||values.some(v=>!(+v>0&&Number.isFinite(+v))))
    throw Error('Invalid Walmart comparison for '+date)
  return {date,wmt,spy,dia,xrt,iwd,iwn,xlp}
})
if(data.length!==matched.length||session.through!==data.at(-1)?.date||session.latest.wmt!==stock.at(-1)?.price)
  throw Error('WMT chart, quote and daily history disagree')
export const comparison={data,through:session.through,first_date:data[0].date,
  next_session:session.next,daily_observations:data.length,latest_close:session.latest}
// Use the same rate-backed portfolio window as the TQQQ lab.
export const market=matchStockPeers(stock,['wmt','dia','spy'] as const,
  data.filter(r=>r.date>='2010-02-11').map(({date,dia,spy})=>({date,dia,spy})),session.next)
export const crisis=data.filter(p=>p.date>='2007-12-31'&&p.date<='2008-12-31')
export const crisisAssets=benchmarks.filter(f=>['wmt','spy','xrt'].includes(f.key)).map(asset=>{
  const values=crisis.map(row=>10000*row[asset.key]/crisis[0][asset.key])
  return {...asset,values,ending:values.at(-1)!}
})

// Roll the original stakes forward through the rebound. Each annual return
// uses the previous year-end, while both balances keep the 2007 cost basis.
const rebound=data.filter(p=>p.date>='2009-01-01'&&p.date<='2009-12-31')
const yearEnd=crisis.at(-1)!
const finish=rebound.at(-1)!
if(crisis[0].date!=='2007-12-31'||yearEnd.date!=='2008-12-31'||finish.date!=='2009-12-31')
  throw Error('Missing year-end close for the Walmart retail comparison')
function raceLeg(key:'wmt'|'xrt'){
  const initial=crisis[0][key]
  return {
    crashReturn:100*(yearEnd[key]/initial-1),
    reboundReturn:100*(finish[key]/yearEnd[key]-1),
    balance:10000*finish[key]/initial,
  }
}
export const retailRace={
  wmt:raceLeg('wmt'),xrt:raceLeg('xrt'),
  firstPass:rebound.find(row=>row.xrt/crisis[0].xrt>row.wmt/crisis[0].wmt)?.date,
}
