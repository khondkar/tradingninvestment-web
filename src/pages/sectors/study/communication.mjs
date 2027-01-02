import {utilitiesStudy,vpuProfile,futyProfile} from './utilities.mjs'
import {completeRates,investmentOutcome} from '../investment.mjs'
export const sectorPaths=key=>({reportPath:'/data/'+key+'-research.json',annualPath:'/data/'+key+'-yearly-returns.csv'})
export const {reportPath,annualPath}=sectorPaths('xlc')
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
function requireYears(history,symbol){
 if(!history.length)throw Error('Missing '+symbol+' annual history')
 for(const [i,row] of history.entries()){
  if(!Number.isInteger(row.year)||(i>0&&row.year!==history[i-1].year+1))throw Error('Nonconsecutive '+symbol+' years at '+row.year)
  if(!completeRates(row.rates))throw Error('Incomplete '+symbol+' returns for '+row.year)
  if(!completeRates(row.spyRates))throw Error('Incomplete SPY returns for '+row.year)
 }
}

// Fail the publication before the comparison, downloads or examples can disagree.
function checkedSeries(data,ticker,start){
 const fund=data[data.profile.symbol].filter(([date])=>date>=start)
 const prices=data[ticker]?.filter(row=>!row?.[0]||row[0]>=start)
 for(const [i,row] of fund.entries()){
  const day=row?.[0],quote=prices?.[i]
  if(!day||(i>0&&day<=fund[i-1][0])||quote?.[0]!==day||
     !Number.isFinite(quote[1])||quote[1]<=0||!Number.isFinite(quote[2])||quote[2]<=0){
   throw Error('Missing or invalid '+ticker+' close on '+(day||'row '+i))
  }
 }
 if(prices.length!==fund.length)throw Error('Unmatched '+ticker+' trading dates')
 return prices
}
export function fundCosts(data){
 const {symbol,through:end,fee,source}=data.profile
 const fund=data[symbol]
 if(!fund?.length)throw Error('Missing '+symbol+' daily prices')
 if(fund.at(-1)?.[0]!==end)throw Error('Missing '+symbol+' close on '+end)
 // FUTY has the shortest history. Keep its first trading date fixed so a missing row cannot silently shorten the sample.
 const start=symbol==='XLU'?'2013-10-24':fund[0][0]
 const peers=symbol==='XLU'?[
  ['VPU',vpuProfile.fee,vpuProfile.source],
  ['FUTY',futyProfile.fee,futyProfile.source]
 ]:[
  ['VOX',0.09,'https://workplace.vanguard.com/assets/corp/fund_communications/pdf_publish/us-products/fact-sheet/F0959.pdf'],
  ['FCOM',0.084,'https://institutional.fidelity.com/app/proxy/content?literatureURL=%2F9868341.PDF'],
 ]
 return [
  [symbol,parseFloat(fee),source],...peers,
  ['SPY',0.0945,'https://www.ssga.com/us/en/individual/etfs/state-street-spdr-sp-500-etf-trust-spy']
 ].map(([ticker,fee,source])=>{
  const prices=checkedSeries(data,ticker,start),first=prices[0],last=prices.at(-1)
  return {ticker,expense_ratio_pct:fee,annual_cost_usd:round(100*fee),start,end,total_return_pct:round(100*(last[2]/first[2]-1)),source}
 })
}
export function reportFor(data,history){
 requireYears(history,data.profile.symbol)
 const {profile,stocks}=data, fund=data[profile.symbol]
 const annual=history.map(({year,partial,from,through,rates})=>({
  year,period:partial?(through[0].endsWith('-12-31')&&through[2]!==through[0]?'full year (CPI pending)':'YTD'):'full year',start_close:from,price_through:through[0],total_through:through[1],
  real_through:through[2],price_return_pct:round(rates[0]),total_return_pct:round(rates[1]),real_total_return_pct:round(rates[2])
 }))
 const {peak,low,total,price,lag,balance}=profile.study
 const utility=profile.symbol==='XLU'?utilitiesStudy(data):null
 return {
  schema_version:1,symbol:profile.symbol,name:profile.sector+' Select Sector SPDR ETF',
  url:'https://tradingninvestment.com/'+profile.slug+'/',
  as_of:{daily_start:fund[0][0],daily_end:fund.at(-1)[0],real_returns:annual.at(-1).real_through,holdings:profile.holdDate,expenses:profile.through},
  definitions:{
   annual:'Annual closing returns in percent. Price excludes distributions, total reinvests them and real total adjusts for CPI-U. The first full year was '+annual[0].year+'. Use each series’ own cutoff. YTD is partial.',
   holdings:'Equities as a percentage of fund assets. Company weights combine share classes. Cash and derivatives are excluded. Weights are not rescaled.',
   costs:'Annual expense estimates assume a constant $10,000. Total returns already reflect expenses. SPY is the broad market benchmark.'
  },
  sources:{history:'https://finance.yahoo.com/quote/'+profile.symbol+'/history/',inflation:'https://fred.stlouisfed.org/series/CPIAUCNS',holdings:profile.holdings,...(utility?{distributions:profile.distributionSource,split:profile.splitSource,issuer:profile.source}:{})},
  annual,costs:fundCosts(data),holdings:stocks.map(({ticker,name,weight})=>({ticker,name,weight_pct:weight})),
  companies:companies(stocks).map(({name,tickers,weight})=>({name,tickers,weight_pct:round(weight)})),
  ...(utility?{cash_study:{basis:'USD on $10,000. Cash counted on payable dates, without interest. Pre-split payments divided by two.',cash_recovery:utility.cashDate,days_after_reinvestment:utility.days,balances:utility.snapshots,distributions:data.distributions.filter(([ex,pay])=>ex>peak&&pay<=price).map(([ex_date,pay_date,usd_per_share])=>({ex_date,pay_date,usd_per_share}))},income_2026:{shares:100,price_change_usd:round(utility.priceChange),cash_dividends_usd:round(utility.income),net_usd:round(utility.net),distribution_per_share:utility.dividends}}:{}),
  recovery:{peak,low,drawdown_pct:round(balance/100-100),reinvested_recovery:total,price_recovery:price,calendar_days_saved:lag}
 }
}

// Every downloaded example uses the same data and rounding as its interactive control.
export function sectorExamples(data,history,charts){
 requireYears(history,data.profile.symbol)
 const amount='25000'
 const dollars=(n,places=0)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:places,maximumFractionDigits:places})
 const {profile,stocks}=data, fund=data[profile.symbol]
 const exposure=companies(stocks).slice(0,2).reduce((sum,row)=>sum+row.weight,0)
 const investment=investmentOutcome(history,Number(amount),2020,2025)?.[1]
 if(!investment)throw Error('Incomplete '+profile.symbol+' investment example for 2020–2025')
 const last=fund.at(-1)[0]
 const through=fund.findLast(([date])=>date.slice(0,7)<profile.nextSession.slice(0,7))[0]
 return [
  {path:'/data/'+profile.key+'-holdings-example.json',as_of:profile.holdDate,examples:{
   exposure:{inputs:{amount},result:dollars(Number(amount)*exposure/100)}
  }},
  {path:'/data/'+profile.key+'-performance-examples.json',as_of:last,examples:{
   fees:{inputs:{amount},result:dollars(Number(amount)*fundCosts(data)[0].expense_ratio_pct/100,2)},
   investment:{inputs:{amount,start:'2020',end:'2025',basis:investment.id},result:dollars(investment.balance)},
   backtest:{inputs:{preset:'balanced',from:'2019-12-31',to:'2025-12-31',mcStart:'10000',mix:'50,0,50',deposit:'0',every:'0'},result:dollars(charts.lab.balance)},
   optimizer:{inputs:{fitThrough:'2022',maxDrop:'30'},result:charts.lab.allocation},
   recovery:{inputs:{purchase:profile.study.peak},result:profile.study.total}
  }},
  {path:'/data/'+profile.key+'-simulation-example.json',as_of:through,examples:{
   simulation:{inputs:{sample:'shared',mcStart:'10000',deposit:'0',mix:'100,0,0',every:'1',years:'10',block:'6',seed:'43210'},result:dollars(charts.checkpoints.steps.at(-1)[2])}
  }}
 ]
}

export const xlcExamples=sectorExamples
