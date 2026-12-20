import calendar from '../data/charts/tqqqQldQqqComparison.json'
import sector from '../data/market/xli/daily.csv?raw'
import broad from '../data/market/dow/dia.csv?raw'
import dow from '../data/market/dow/holdings.json'
import { earlyInvestment, matchedMarket, periods, stock, symbols } from './catStudy'
import {stockExamples} from './stockExamples'

function closes(csv:string,column:number){
  return new Map(csv.trim().split(/\r?\n/).slice(1).map(line=>{
    const values=line.split(',')
    return [values[0],Number(values[column])] as const
  }))
}

export function buildCatBoard(){
  const industrials=closes(sector,2), dowFund=closes(broad,1)
  // Use only the trading calendar for the shared 2010+ Treasury-rate period.
  const end=[[...industrials.keys()].at(-1)!,[...dowFund.keys()].at(-1)!,stock.at(-1)!.date,calendar.through].sort()[0]
  const peers=calendar.data.filter(p=>p.date<=end).map(({date})=>{
    const xli=industrials.get(date),dia=dowFund.get(date)
    if(!xli||!dia||xli<=0||dia<=0)throw Error('Missing industrials or Dow ETF close on '+date)
    return {date,xli,dia}
  })
  const nextSession=calendar.data.find(p=>p.date>end)?.date??calendar.next_session
  const {through,sessions}=matchedMarket(peers,nextSession)
  if(through!==end||stock.filter(p=>p.date>=peers[0].date&&p.date<=end).length!==peers.length)
    throw Error('Incomplete CAT comparison history')

  // State Street holdings workbooks, CUSIP 149123101. Weights are percentage
  // points. Keep the file date with the observation as the links roll daily.
  const funds=[
    {name:'XLI',weight:5.041119},
    {name:'DIA',weight:6.894762},
    {name:'SPY',weight:0.420773},
  ].map(row=>({...row,date:'2026-12-17',path:'https://www.ssga.com/us/en/intermediary/library-content/products/fund-data/etfs/us/holdings-daily-us-en-'+row.name.toLowerCase()+'.xlsx'}))
  const holdings=[
    ...funds,
    {name:'Dow Jones',weight:dow.holdings.find(r=>r.ticker==='CAT')!.weight,date:dow.asOf,path:'/stock-market-historical-returns/#dow-holdings'},
  ]
  return {peers,nextSession,holdings,examples:stockExamples(symbols,through,sessions,periods,earlyInvestment)}
}
