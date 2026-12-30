import {spyHistory,sharedLimit} from '../src/pages/sectors/spy/simulation.ts'
import {guidePath,origin,modelLimit,ruleLimit} from '../src/pages/sectors/spy/agentData.mjs'
import {annualCsv,reportPath,annualPath} from '../src/pages/sectors/spy/researchData.mjs'
import {investmentOutcome} from '../src/pages/sectors/investment.mjs'
import {purchasePath} from '../src/pages/sectors/spy/episodes.mjs'
import {sectorHistory} from '../src/pages/sectors/series.mjs'
import {portfolioDays,monthFactors} from '../src/research/leveraged-etf/tqqqStrategies.ts'

export function filesForSpy(data,report){
 const {as_of:a,links:l}=report
 const days=[...data.early,...data.SPY]
 const prices='date,close_usd,total_return_index\n'+days.map(([d,p,v])=>[d,p.toFixed(6),(100*v/days[0][2]).toFixed(8)].join(',')).join('\n')+'\n'
 const periods=[]
 for(const {year:start} of data.history){
  for(const {year:end,partial,awaitingDecember,through} of data.history){
   if(end<start)continue
   const [price,total,real]=investmentOutcome(data.history,1,start,end)
   periods.push({first_year:start,last_year:end,period:awaitingDecember?'full years (CPI pending)':partial?'YTD':'full years',start_close:price.begin,
    nominal_through:total.through,real_through:real.through,price_factor:price.balance.toFixed(10),
    total_factor:total.balance.toFixed(10),real_total_factor:through[2]===null?'':real.balance.toFixed(10)})
  }
 }
 const {shared,keys,labels}=sectorHistory(data)
 const sessions=portfolioDays(shared,keys,data.rates,data.profile.nextSession)
 const dates=sessions.filter(r=>r.monthEnd).slice(1)
 const months=monthFactors(sessions)
 if(dates.length!==months.length)throw Error('SPY month mismatch')
 const full=spyHistory(data.early,data.SPY,data.profile.nextSession)
 if(full.sample!==report.simulation.sample||full.rows.at(-1).through!==dates.at(-1).date)throw Error('SPY simulation inputs disagree')
 const simulation={...report.simulation,schema_version:2,asset_order:labels,
  full_spy:full,shared_limitation:sharedLimit,
  inputs:'Default 100% SPY uses full_spy.rows, one monthly total-return growth factor per month after the base close. Other allocations or sample=shared use monthly_growth_factors in asset_order. Each six-month block starts at a uniformly sampled valid month, with replacement. Contributions follow each month. Observed windows overlap and use the full SPY history without resampling.',
  monthly_growth_factors:months.map((m,i)=>({through:dates[i].date,factors:m})),
  percentiles_usd:data.charts.checkpoints.steps.map(([year,p10,median,p90])=>({year,p10,median,p90}))}
 const buy='2008-09-15'
 const [example,priceOnly]=purchasePath(days,buy,10000).results
 const ten=periods.find(p=>p.first_year===2016&&p.last_year===2025)
 const cash=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2})
 const url=s=>s.replaceAll('&','&amp;')
 // A static host cannot compute arbitrary query combinations on the server.
 // Offer every annual pair as factors and every eligible daily observation.
 const guide='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<title>SPY data and calculator links | TradingNInvestment</title><link rel="canonical" href="'+origin+guidePath+'">'+
 '<style>body{max-width:48rem;margin:clamp(16px,6vw,5rem) auto;padding:0 18px;font:18px/1.55 system-ui;color:#102338}h1,h2{line-height:1.16;letter-spacing:-.035em;margin-top:1.6em}a{color:#006b5a}code{overflow-wrap:anywhere;font-size:.88em}</style><body><main>'+
 '<a href="'+report.url+'">← SPY research</a><h1>SPY data and calculator links</h1>'+
 '<p>Market close <time datetime="'+a.market_close_utc+'">'+a.market+'</time> · '+cash(a.close_usd)+' USD. Holdings '+a.holdings+' · Valuation '+a.valuation+' · CPI through '+a.real_returns+'.</p>'+
 '<p><a href="'+reportPath+'">Research JSON</a> · <a href="'+annualPath+'">Annual returns CSV</a></p>'+
 '<p>These files work without JavaScript. Interactive links restore the inputs in a browser. The article HTML shows the published defaults.</p>'+
 '<h2>Investment growth</h2><p><a href="'+l.investment_periods+'">All '+periods.length+' annual date pairs (CSV)</a>. Multiply the initial USD amount by the price, total or real total factor. The starting point is the last close before the first year. Real returns use US CPI-U. Blank real fields mean CPI is pending.</p>'+
 '<p><a href="'+url(l.annual_example)+'">$50,000 with dividends reinvested, 2016–2025</a> grew to '+cash(50000*ten.total_factor)+'. Use <code>amount</code>, <code>start</code>, <code>end</code> and <code>view=price|total|real</code> for complete calendar years.</p>'+
 '<h2>Buying during a decline</h2><p><a href="'+l.daily+'">Daily closes and total return index (CSV)</a> from '+a.purchase_start+'. For any two sessions, multiply the investment by the ending level divided by the starting level in the same column. Use the next trading day for weekend purchases.</p>'+
 '<p><a href="'+url(l.purchase_example)+'">$10,000 on September 15, 2008</a> fell to '+cash(priceOnly.balance)+' on price alone or '+cash(example.balance)+' with distributions reinvested. After that low, the investment broke even on '+priceOnly.back.date+' on price alone or '+example.back.date+' with distributions reinvested. Set <code>buy=YYYY-MM-DD</code> and <code>amount</code>.</p>'+
 '<h2>Fund fees and taxes</h2><p><a href="'+l.fees+'">Issuer fees</a> · <a href="'+url(l.peer_example)+'">SPY vs VOO</a>. Published total returns already include fund expenses. Taxes and transaction costs are excluded.</p>'+
 '<h2>Monte Carlo</h2><p><a href="'+l.simulation+'">Monthly inputs and default percentiles (JSON)</a> · <a href="'+url(l.simulation_example)+'">Try $250 monthly deposits</a>.</p>'+
 '<p>Use <code>mcStart</code> for the initial USD balance, <code>deposit</code> for month-end contributions, <code>years</code> (1, 3, 5, 10 or 20), <code>block</code> (1, 3, 6 or 12 months), <code>seed</code> (positive integer), <code>mix</code> (SPY, IWM and QQQ percentages with residual cash) and <code>every</code> (0 for never or 1, 3 or 12 months between rebalances).</p>'+
 '<p>SPY alone uses '+a.simulation_months+' by default. '+modelLimit+'</p>'+
 '<p>Choose <code>sample=shared</code> to compare '+report.simulation.shared_sample+'. Portfolios with IWM, QQQ or cash always use those matched dates. '+sharedLimit+'</p><h2>Trading rules</h2><p><a href="'+l.crossovers+'">Moving average crossovers</a>. '+ruleLimit+'</p></main></body></html>'
 return {guide,prices,periods:annualCsv(periods),simulation:JSON.stringify(simulation)}
}
