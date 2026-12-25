// Share the same section names and anchors between the article and its JSON-LD.
export function chartSections(symbol){
 const key=symbol.toLowerCase()
 const sections=[
  ['recovery-values','When did each investment recover?',symbol+' balances at the peak, the low and both recovery dates, with and without reinvestment.'],
  ['recovery-days','Does a smaller loss mean a faster recovery?',symbol+' total return drawdowns and calendar days from each high to the first close back at that level.'],
  ['price-values','What does the price chart measure?',symbol+' starting prices, closing dates and cumulative price changes, excluding dividends.'],
  ['investment-values','How much did dividends and inflation change the result?',symbol+' and SPY ending values and compound annual returns for the same $10,000 investment.'],
  ['risk-values','How much did the two funds fluctuate?',symbol+' and SPY volatility, drawdowns and risk-adjusted returns over the same year.']
 ]
 return sections.map(([slug,title,description])=>({id:key+'-'+slug,title,description}))
}

export function recoveryValues(fund,study){
 const dates=[study.peak,study.low,study.total,study.price]
 const selected=new Map(fund.filter(([d])=>dates.includes(d)).map(r=>[r[0],r]))
 const start=selected.get(study.peak)
 return dates.map(d=>{
  const row=selected.get(d)
  if(!start||!row)throw Error('Missing recovery close on '+d)
  return {day:d,price:10000*row[1]/start[1],total:10000*row[2]/start[2]}
 })
}

