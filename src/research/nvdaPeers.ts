import peerCsv from '../data/market/nvda/peers.csv?raw'
import session from '../data/market/nvda/session.json'
import {stock} from './nvdaStudy'

export const benchmarks=[
  {key:'nvda',ticker:'NVDA',label:'NVIDIA',color:'#00685e'},
  {key:'smh',ticker:'SMH',label:'Semiconductors',color:'#2056bf'},
  {key:'soxx',ticker:'SOXX',label:'Semiconductors',color:'#c04724'},
  {key:'xlk',ticker:'XLK',label:'Technology',color:'#b42355'},
  {key:'qqq',ticker:'QQQ',label:'Nasdaq-100',color:'#6544bc'},
  {key:'spy',ticker:'SPY',label:'S&P 500',color:'#946700'},
  {key:'dia',ticker:'DIA',label:'Dow 30',color:'#297b9d'},
] as const
type Key=typeof benchmarks[number]['key']
type Point={date:string}&Record<Key,number>
const [header,...lines]=peerCsv.trim().split(/\r?\n/)
const matched=stock.filter(p=>p.date>='2010-03-11')
if(header!==['Date',...benchmarks.map(a=>a.ticker)].join(',') ||
    !matched.length || lines.length!==matched.length || session.through!==matched.at(-1)?.date ||
    session.latest.nvda!==matched.at(-1)?.price || session.next<=session.through)
  throw Error('NVDA comparison session mismatch')
const data=lines.map((line,i)=>{
  const [date,...values]=line.split(',')
  if(date!==matched[i].date || +values[0]!==matched[i].nvda || values.length!==benchmarks.length ||
      values.some(n=>!(Number.isFinite(+n)&&+n>0))) throw Error('Incomplete NVDA comparison on '+date)
  const levels=Object.fromEntries(benchmarks.map(({key},j)=>[key,+values[j]])) as Record<Key,number>
  return {date,...levels} satisfies Point
})
export const comparison={data,first_date:data[0].date,through:session.through,next_session:session.next,
  daily_observations:data.length,latest_close:session.latest}
