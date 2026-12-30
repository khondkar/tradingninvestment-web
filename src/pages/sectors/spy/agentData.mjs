export const dailyPath='/data/spy-daily.csv'
export const periodsPath='/data/spy-investment-periods.csv'
export const simulationPath='/data/spy-simulation.json'
export const guidePath='/data/spy/'
export const origin='https://tradingninvestment.com'
export {modelLimit} from './scenarios.ts'
export const ruleLimit='Signals can overlap. The test counts each trade separately, excludes taxes and dividends, and does not model a portfolio with limited cash.'
export function observations(data){
 const market=data.SPY.at(-1)[0]
 return {
  market,market_close_utc:data.profile.marketClose,close_usd:Number(data.SPY.at(-1)[1].toFixed(2)),daily_end:market,
  daily_start:data.early?.[0]?.[0]??data.SPY[0][0],trading_tools_start:data.SPY[0][0],
  purchase_start:data.early?.[0]?.[0]??data.SPY[0][0],purchase_last:data.SPY.at(-2)[0],
  real_returns:data.real.at(-1).date,holdings:data.profile.holdDate,
  valuation:data.profile.valuationDate??'2026-12-24',treasury:data.rates.trim().split('\n').at(-1).split(',')[0],
  simulation_months:data.charts.sample
 }
}
export function links(data){
 const home=origin+'/'+data.profile.slug+'/'
 return {
  annual_example:home+'?amount=50000&start=2016&end=2025&view=total#spy-growth',
  purchase_example:home+'?amount=10000&buy=2008-09-15#spy-crisis-test',
  fees:home+'#spy-expense-data',peer_example:home+'?versus=VOO&period=5Y#spy-compare',
  simulation_example:home+'?mcStart=10000&deposit=250&years=10&block=6&seed=43210&mix=100,0,0&every=1#spy-monte-carlo',
  crossovers:home+'#spy-crossovers',data_guide:origin+guidePath,daily:origin+dailyPath,
  investment_periods:origin+periodsPath,simulation:origin+simulationPath
 }
}
