import {completeRates,investmentOutcome} from '../investment.mjs'
export const reportPath='/data/xlc-research.json'
export const annualPath='/data/xlc-yearly-returns.csv'

// Retain exact fund weights. Cash and derivatives are outside the equity list.
export function companies(stocks){
 const aliases={GOOG:'GOOGL',FOX:'FOXA',NWS:'NWSA'}
 const names={META:'Meta Platforms',GOOGL:'Alphabet',FOXA:'Fox',NWSA:'News Corp'}
 const groups=new Map()
 for(const {ticker,name,weight} of stocks){
  const key=aliases[ticker]??ticker
  if(!groups.has(key))groups.set(key,{ticker:key,name:names[key]??name,tickers:[],weight:0})
  const company=groups.get(key)
  company.tickers.push(ticker)
  company.weight+=weight
 }
 return [...groups.values()].sort((a,b)=>b.weight-a.weight)
}
const round=n=>Number(n.toFixed(4))
function requireYears(history){
 if(!history.length)throw Error('Missing XLC annual history')
 for(const [i,row] of history.entries()){
  if(!Number.isInteger(row.year)||(i>0&&row.year!==history[i-1].year+1))throw Error('Nonconsecutive XLC years at '+row.year)
  if(!completeRates(row.rates))throw Error('Incomplete XLC returns for '+row.year)
  if(!completeRates(row.spyRates))throw Error('Incomplete SPY returns for '+row.year)
 }
}

// Fail the publication before the comparison, downloads or examples can disagree.
function checkedSeries(data,ticker){
 const prices=data[ticker]
 for(const [i,row] of data.XLC.entries()){
  const day=row?.[0],quote=prices?.[i]
  if(!day||(i>0&&day<=data.XLC[i-1][0])||quote?.[0]!==day||
     !Number.isFinite(quote[1])||quote[1]<=0||!Number.isFinite(quote[2])||quote[2]<=0){
   throw Error('Missing or invalid '+ticker+' close on '+(day||'row '+i))
  }
 }
 if(prices.length!==data.XLC.length)throw Error('Unmatched '+ticker+' trading dates')
 return prices
}
export function fundCosts(data){
 if(!data.XLC?.length)throw Error('Missing XLC daily prices')
 if(data.XLC.at(-1)?.[0]!==data.profile.through)throw Error('Missing XLC close on '+data.profile.through)
 const start=data.XLC[0][0],end=data.XLC.at(-1)[0]
 return [
  ['XLC',parseFloat(data.profile.fee),data.profile.source],
  ['VOX',0.09,'https://workplace.vanguard.com/assets/corp/fund_communications/pdf_publish/us-products/fact-sheet/F0959.pdf'],
  ['FCOM',0.084,'https://institutional.fidelity.com/app/proxy/content?literatureURL=%2F9868341.PDF'],
  ['SPY',0.0945,'https://www.ssga.com/us/en/individual/etfs/state-street-spdr-sp-500-etf-trust-spy']
 ].map(([ticker,fee,source])=>{
  const prices=checkedSeries(data,ticker),first=prices[0],last=prices.at(-1)
  return {ticker,expense_ratio_pct:fee,annual_cost_usd:round(100*fee),start,end,total_return_pct:round(100*(last[2]/first[2]-1)),source}
 })
}
export function reportFor(data,history){
 requireYears(history)
 const {profile,XLC,stocks}=data
 const annual=history.map(({year,partial,from,through,rates})=>({
  year,period:partial?'YTD':'full year',start_close:from,price_through:through[0],total_through:through[1],
  real_through:through[2],price_return_pct:round(rates[0]),total_return_pct:round(rates[1]),real_total_return_pct:round(rates[2])
 }))
 const {peak,low,total,price,lag,balance}=profile.study
 return {
  schema_version:1,symbol:'XLC',name:'Communication Services Select Sector SPDR ETF',
  url:'https://tradingninvestment.com/'+profile.slug+'/',
  as_of:{daily_start:XLC[0][0],daily_end:XLC.at(-1)[0],real_returns:annual.at(-1).real_through,holdings:profile.holdDate,expenses:profile.through},
  definitions:{
   annual:'Annual closing returns in percent. Price excludes distributions, total reinvests them and real total adjusts for CPI-U. The first full year was 2019. YTD is partial.',
   holdings:'Equities as a percentage of fund assets. Company weights combine share classes. Cash and derivatives are excluded. Weights are not rescaled.',
   costs:'Annual expense estimates assume a constant $10,000. Total returns already reflect expenses. SPY is the broad market benchmark.'
  },
  sources:{history:'https://finance.yahoo.com/quote/XLC/history/',inflation:'https://fred.stlouisfed.org/series/CPIAUCNS',holdings:profile.holdings},
  annual,costs:fundCosts(data),holdings:stocks.map(({ticker,name,weight})=>({ticker,name,weight_pct:weight})),
  companies:companies(stocks).map(({name,tickers,weight})=>({name,tickers,weight_pct:round(weight)})),
  recovery:{peak,low,drawdown_pct:round(balance/100-100),reinvested_recovery:total,price_recovery:price,calendar_days_saved:lag}
 }
}

// Every downloaded example uses the same data and rounding as its interactive control.
export function xlcExamples(data,history,charts){
 requireYears(history)
 const amount='25000'
 const dollars=(n,places=0)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:places,maximumFractionDigits:places})
 const {profile,stocks,XLC}=data
 const exposure=companies(stocks).slice(0,2).reduce((sum,row)=>sum+row.weight,0)
 const investment=investmentOutcome(history,Number(amount),2020,2025)?.[1]
 if(!investment)throw Error('Incomplete XLC investment example for 2020–2025')
 const last=XLC.at(-1)[0]
 const through=XLC.findLast(([date])=>date.slice(0,7)<profile.nextSession.slice(0,7))[0]
 return [
  {path:'/data/xlc-holdings-example.json',as_of:profile.holdDate,examples:{
   exposure:{inputs:{amount},result:dollars(Number(amount)*exposure/100)}
  }},
  {path:'/data/xlc-performance-examples.json',as_of:last,examples:{
   fees:{inputs:{amount},result:dollars(Number(amount)*fundCosts(data)[0].expense_ratio_pct/100,2)},
   investment:{inputs:{amount,start:'2020',end:'2025',basis:investment.id},result:dollars(investment.balance)},
   backtest:{inputs:{preset:'balanced',from:'2019-12-31',to:'2025-12-31',mcStart:'10000',mix:'50,0,50',deposit:'0',every:'0'},result:dollars(charts.lab.balance)},
   optimizer:{inputs:{fitThrough:'2022',maxDrop:'30'},result:charts.lab.allocation},
   recovery:{inputs:{purchase:profile.study.peak},result:profile.study.total}
  }},
  {path:'/data/xlc-simulation-example.json',as_of:through,examples:{
   simulation:{inputs:{sample:'shared',mcStart:'10000',deposit:'0',mix:'100,0,0',every:'1',years:'10',block:'6',seed:'43210'},result:dollars(charts.checkpoints.steps.at(-1)[2])}
  }}
 ]
}
