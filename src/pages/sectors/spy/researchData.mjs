import {observations,links,modelLimit,ruleLimit} from './agentData.mjs'
import {episode} from './study.mjs'
import {historicalDeclines, purchasePath} from './episodes.mjs'
import {checked, estimate} from './fees.mjs'
import {investmentOutcome} from '../investment.mjs'

export const reportPath='/data/spy-research.json'
export const annualPath='/data/spy-yearly-returns.csv'
const round=(number, precision=2)=>Number(number.toFixed(precision))

// The date trigger uses the closing price. Measure what the purchase was worth
// with dividends reinvested, using the same series as the interactive view.
export function researchData(data){
 const {profile,stocks,history,SPY}=data
 const periods=Object.values(historicalDeclines(SPY)).map(({peak,correction,drop})=>{
  const atPeak=episode(SPY,peak,2)
  const [afterDrop]=purchasePath(SPY,correction,10000).results
  return {
   peak, low:atPeak.low.date, total_drawdown_pct:round(atPeak.low.rate),
   recovered:atPeak.end.date, days_from_peak:atPeak.end.day,
   entry:correction, price_change_at_entry_pct:round(drop),
   entry_low:afterDrop.low.date, further_loss_pct:round(100*afterDrop.rate),
   entry_recovered:afterDrop.back?.date??null, days_from_entry:afterDrop.days,
  }
 })
 const costs=['SPY','VOO','IVV','SPYM'].map(ticker=>{
  const {annual,percent,source}=estimate(ticker,10000)
  return {ticker,expense_ratio_pct:percent,annual_cost_usd:round(annual),source}
 })
 const annual=history.map(({year,partial,awaitingDecember,from,through,rates})=>({
  year,period:awaitingDecember?'full year (CPI pending)':partial?'YTD':'full year',start_close:from,price_through:through[0],
  total_through:through[1],real_through:through[2],price_return_pct:round(rates[0],4),
  total_return_pct:round(rates[1],4),real_total_return_pct:rates[2]===null?null:round(rates[2],4)
 }))
 return {
  schema_version:1, symbol:profile.symbol, name:profile.name,
  url:'https://tradingninvestment.com/'+profile.slug+'/',
  as_of:{...observations(data),expenses:checked},links:links(data),
  simulation:{sample:data.charts.sample,paths:data.charts.checkpoints.count,seed:43210,initial_usd:10000,
   monthly_deposit_usd:0,horizon_years:10,block_months:6,below_initial:data.charts.checkpoints.below,limitation:modelLimit,
   default_sample:'full',shared_sample:data.charts.sharedSample,observed_spy_windows:data.charts.observed},
  crossover_limitations:ruleLimit,
  definitions:{
   market:'The close, nominal returns, comparisons and risk measures share one completed US session. CPI, holdings, valuation, fees and yields have independent observation dates.',
   daily:'USD closing prices and a dividend-reinvested index rebased to 100 on the first date. Earlier and later adjusted series are linked on their shared January 2015 close.',
   calculation:'Interactive URLs restore inputs in a browser. The static article contains default examples. Download the investment factors or daily levels for custom calculations without JavaScript.',
   annual:'Price excludes distributions. Total reinvests distributions. Real total adjusts total return for US CPI-U. YTD is a partial period.',
   periods:'Two selected declines. Entry is the first closing price at least 10% below the stated peak. Recovery days are calendar days from purchase to the first adjusted close at or above the starting value after the subsequent low, with distributions reinvested.',
   costs:'Estimated annual expenses in USD at a constant $10,000 balance. Fund returns already reflect operating expenses.',
   holdings:'Largest positions by portfolio weight, in percent. Share classes are separate.'
  },
  sources:{history:'https://finance.yahoo.com/quote/SPY/history/',inflation:'https://fred.stlouisfed.org/series/CPIAUCNS',holdings:profile.source},
  example:{start_year:2016,end_year:2025,initial_usd:10000,with_distributions_usd:round(investmentOutcome(history,10000,2016,2025)[1].balance)},
  annual,periods,costs,holdings:stocks.map(({ticker,name,weight})=>({ticker,name,weight_pct:weight}))
 }
}
export function annualCsv(annual){
 const keys=Object.keys(annual[0])
 return [keys.join(','),...annual.map(row=>keys.map(key=>row[key]).join(','))].join('\n')+'\n'
}
