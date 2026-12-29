// Stable IDs are independent of headlines and chart coordinates. The same entries
// can be scored by a trained ranker later without changing destinations.
export const routes=[
 ['growth','Growth','Change the amount or dates','returns'],
 ['compare','Compare','Add funds or stocks','portfolio'],
 ['holdings','Holdings','Top positions and dollar exposure','portfolio'],
 ['years','By year','Every year and holding period','returns'],
 ['recovery-study','Recovery','Compare the 2020 and 2022 declines','risk'],
 ['risk','Risk','Volatility and risk-adjusted returns','risk'],
 ['quote','Price chart','Daily closes since 2015','returns'],
 ['dividend-adjusted-return','Calculator','Try exact years against QQQ','returns'],
 ['video','Dividends','Distributions per share','returns'],
 ['fundamentals','Fund facts','Fees and valuation','portfolio'],
 ['drawdown','Drawdowns','Declines from prior highs','risk'],
 ['recovery','Recovery dates','Select a decline and find its low','risk'],
 ['calculator','Risk calculator','Measure a purchase and its worst loss','risk'],
 ['crisis-test','Crisis test','Buy at a peak or a low','risk'],
 ['versus','SPY vs. QQQ','Rolling ten-year results','portfolio'],
 ['custom-backtest','Backtest','Test a portfolio','strategy'],
 ['optimizer','Optimizer','Explore portfolio weights','strategy'],
 ['monte-carlo','Monte Carlo','Simulate a range of outcomes','strategy'],
 ['trade-plan','Trade plan','Set an entry, stop and target','trading'],
 ['crossovers','Moving averages','Test a crossover','trading'],
 ['cup-handle','Cup with handle','Examine past breakouts','trading'],
 ['trade-simulation','Trade simulation','Simulate trading results','trading'],
 ['chart-data','Data & sources','Tables, downloads and methods','reference'],
 ['return-drawdown-recovery-faq-heading','Questions','How the study works','reference']
].map(([id,name,hint,topic])=>({id,name,hint,topic,href:'#spy-'+id}))
export const byId=Object.fromEntries(routes.map(r=>[r.id,r]))
const candidates=[
 ['years','How often did SPY lose money over ten years?',5,'You’re looking at long-term returns.'],
 ['recovery-study','Which decline took longer to recover from?',4,'A year-end balance can hide a deep decline.'],
 ['versus','How often did SPY beat QQQ over a decade?',3,'Compare the same investment across different starting years.'],
 ['holdings','How much of your investment is in the top ten holdings?',2,'See which companies account for the largest share of SPY.'],
 ['video','How much did SPY distribute per share?',1,'The distribution history separates payouts from price changes.'],
 ['chart-data','How are real returns calculated?',1,'Real returns use reinvested dividends and CPI-U.'],
 ['compare','How did SPY compare with other funds?',1,'Compare growth and losses over matching dates.'],
 ['crisis-test','What if you bought SPY at a market peak?',1,'Test a purchase date against a later recovery.']
]
// Rank research questions, never securities. Only deliberate choices in this tab count.
export function rankQuestions({basis,start,end},viewed,signal,latest){
 const n=end-start+1
 const list=candidates.map(([id,title,base,reason])=>{
  const route=byId[id]
  let score=base
  if(id==='years'){
   title='How often did SPY lose money over '+(n===1?'one year':n+' years')+'?'
   reason='You chose a '+n+'-year period. Compare every complete window of that length.'
   if(n>=30){title='Which starting years led to a loss over ten years?';reason='The full history includes shorter periods with different outcomes.'}
  }
  if(signal?.type==='window' && id==='years' && n>1 && end<latest){
   return {...byId.growth,title:'What if you started one year later, in '+(start+1)+'?',reason:'You picked '+start+'–'+end+'. Shift both dates by one year and keep the amount and return basis fixed.',score:30,selection:{start:start+1,end:end+1}}
  }
  if(basis===2&&id==='chart-data')score+=10
  if(basis===0&&id==='video')score+=10
  if(n===10&&id==='versus')score+=6
  if(signal?.type==='year' && id==='recovery-study' && [2020,2022].includes(signal.year)){
   title='Which took longer to recover, 2020 or 2022?'
   reason='You selected '+signal.year+'. The daily chart shows the full path back to the peak.'
   score+=16
  }
  if(signal?.type==='year'&&id==='years'&&n>1&&![2020,2022].includes(signal.year)){
   return {...byId.growth,title:'What did a one-year investment return in '+signal.year+'?',reason:'You selected '+signal.year+'. Isolate that year with the same amount and return basis.',score:30,selection:{start:signal.year,end:signal.year}}
  }
  if(signal?.type==='recovery'&&id==='crisis-test')score+=16
  if(signal?.type==='comparison'&&id==='compare')score+=16
  if(viewed.has(id))score-=8
  if(signal?.type==='visit'&&byId[signal.id]?.topic===route.topic){
   score+=6
   reason='Related to '+byId[signal.id].name.toLowerCase()+', which you opened in this tab.'
  }
  if(signal?.id==='holdings'&&id==='compare'){
   title='How did SPY compare with other funds?'
   reason='You explored portfolio concentration. Compare growth and drawdowns against other funds.'
   score+=8
  }
  if(signal?.type==='window'&&n===1&&id==='recovery-study'&&[2020,2022].includes(start))score+=18
  return {...route,title,reason,score}
 })
 return list.filter(r=>r.id!==signal?.id).sort((a,b)=>b.score-a.score)
}
