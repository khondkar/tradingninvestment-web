export const futyProfile={fee:0.084,source:'https://institutional.fidelity.com/app/proxy/content?literatureURL=%2F9585935.PDF'}
export const vpuProfile={fee:0.09,source:'https://workplace.vanguard.com/assets/corp/fund_communications/pdf_publish/us-products/fact-sheet/F0960.pdf'}

// Match the rebased total-return paths on each shared close. The first is a tie.
export function balanceGap(sample,a,b,amount){
 const first=sample[0]
 return sample.map(r=>amount*r[a]/first[a]-amount*r[b]/first[b])
}

export function holdingContrast(stocks){
 const ordered=stocks.slice().sort((a,b)=>b.weight-a.weight)
 const largest=ordered[0],small=ordered.slice(-8)
 const sum=rows=>rows.reduce((s,r)=>s+r.weight,0)
 return {ordered,largest,small,total:sum(ordered),combined:sum(small)}
}
// Each rectangle represents a stock. The box omits non-equity assets.
export function holdingTiles(contrast){
 const {largest,ordered,total,small}=contrast
 const sum=rows=>rows.reduce((n,r)=>n+r.weight,0)
 const tiles=[]
 function stack(groups,x,y,w,h){
  const net=sum(groups.flat())
  for(const group of groups){
   const weight=sum(group),rh=h*weight/net
   let left=x
   for(const stock of group){
    const rw=w*stock.weight/weight
    const first=stock===largest,last=small.includes(stock)
    const size=first?50:Math.floor(Math.min(28,rw*.91/(stock.ticker.length*.74+.2),rh*(contrast.alphabet ? .56 : .48)))
    tiles.push({stock,x:left,y,w:rw,h:rh,size,fill:first?'#007d69':last?'#3c5ec2':'#dce7ee',text:first||last?'white':'#435e73'})
    left+=rw
   }
   y+=rh
  }
 }
 // In XLC, place both Alphabet share classes together below Meta.
 if(contrast.alphabet){
  const width=470,left=width*sum(ordered.slice(0,3))/total,height=4.68*total
  stack([[largest],ordered.slice(1,3)],0,0,left,height)
  stack([[3,6],[6,9],[9,12],[12,15],[15,18],[18,ordered.length]].map(([a,b])=>ordered.slice(a,b)),left,0,width-left,height)
  return tiles
 }
 const width=470,left=width*sum(ordered.slice(0,6))/total,height=4.68*total
 stack([[largest],ordered.slice(1,3),ordered.slice(3,6)],0,0,left,height)
 stack([[6,9],[9,12],[12,15],[15,18],[18,22],[22,26],[26,ordered.length]].map(([a,b])=>ordered.slice(a,b)),left,0,width-left,height)
 return tiles
}

// Each share and distribution is expressed on the same post-split basis.
// Count a payment only if the purchaser qualified and cash was payable by the close.
// Year-end observations shared by all four funds. The first one sets the base.
export function peerReturns(data){
 const symbols=['XLU','VPU','FUTY','SPY']
 const through=data.profile.through
 const yr=Number(through.slice(0,4))
 const levels=symbols.map(t=>new Map(data[t].filter(([d])=>d.slice(0,4)>=String(yr-5)&&d<=through).map(([d,,v])=>[d,v])))
 const seen=new Map()
 for(const day of levels[0].keys()){
  if(levels.every(m=>m.has(day)))seen.set(day.slice(0,4),day)
 }
 const days=[...seen.values()]
 if(days.length!==6||days.at(-1)!==through)throw Error('Check XLU and peer year-end closes')
 const from=days[0],last=days.at(-1)
 const annual=days.slice(1).map((day,i)=>{
  const rates=Object.fromEntries(symbols.map((t,k)=>[t,100*(levels[k].get(day)/levels[k].get(days[i])-1)]))
  return {day,from:days[i],rates}
 })
 const funds=Object.fromEntries(symbols.map((t,k)=>{
  const ratio=levels[k].get(last)/levels[k].get(from)
  return [t,{value:10000*ratio,total:100*(ratio-1),annualized:100*(Math.pow(ratio,1/annual.length)-1)}]
 }))
 const wins=annual.filter(({rates:r})=>r.XLU>r.VPU&&r.XLU>r.FUTY).length
 return {symbols,from,last,funds,annual,wins}
}

export function utilitiesStudy(data){
 const {profile,XLU,distributions}=data
 const {peak,price,low,total,lag}=profile.study
 const sample=XLU.filter(([d])=>d>=peak&&d<=price)
 const [start,p0,a0]=sample[0]
 const payments=distributions.filter(([ex])=>ex>start).sort((a,b)=>a[1].localeCompare(b[1]))
 let collected=0,i=0
 const path=sample.map(([day,p,a])=>{
  while(payments[i]?.[1]<=day)collected+=payments[i++][2]
  return {day,price:10000*p/p0,cash:10000*(p+collected)/p0,total:10000*a/a0}
 })
 const recovery=field=>path.slice(1).find(r=>r[field]>=10000)?.day
 const cashDate=recovery('cash')
 if(recovery('total')!==total||recovery('price')!==price||!cashDate)throw Error('Invalid XLU recoveries')
 const days=Math.round((Date.parse(cashDate)-Date.parse(total))/86400000)
 const snapshots=[peak,low,total,cashDate,price].map(day=>path.find(r=>r.day===day))
 const end=XLU.at(-1),prior=XLU.findLast(r=>r[0]<'2026')
 const paid=distributions.filter(([ex,pay])=>ex>prior[0]&&pay<=end[0])
 const dividends=paid.reduce((s,r)=>s+r[2],0)
 const priceChange=100*(end[1]-prior[1]),income=100*dividends,net=income+priceChange
 const rate=100*(end[2]/prior[2]-1),change=100*(end[1]/prior[1]-1)
 const usd=n=>'$'+n.toFixed(2)
 const {largest,small,combined,ordered}=holdingContrast(data.stocks)
 const sumWeights=rows=>rows.reduce((sum,row)=>sum+row.weight,0)
 const top2=sumWeights(ordered.slice(0,2)),top25=sumWeights(ordered.slice(0,25)),bottom5=sumWeights(ordered.slice(25))
 const ten=ordered.slice(0,10)
 const topTen=sumWeights(ten)
 const [exDate,payDate,payment]=paid.at(-1)
 const date=day=>new Date(day+'T12:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'})
 const year=end[0].slice(0,4)
 const yieldPct=100*dividends/end[1]
 const lead=largest.name+' made up '+largest.weight.toFixed(2)+'% of XLU on '+date(profile.holdDate)+'. That one stock outweighed the fund’s eight smallest stocks combined ('+combined.toFixed(2)+'%).'
 const peer=peerReturns(data)
 const {funds,annual,wins}=peer
 const dollars=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'})
 const windowText=date(peer.from)+' to '+date(peer.last)
 const exception=annual.find(({rates:r})=>Math.max(r.VPU,r.FUTY)>=r.XLU)??annual.at(-1)
 const answers=[
  ['xlu-fund','What is XLU?', 'The XLU ticker identifies the State Street Utilities Select Sector SPDR ETF. It trades like a stock and tracks the Utilities Select Sector Index. Its holdings include electric, gas and water utilities in the S&P 500.',profile.source,'XLU Utilities Select Sector SPDR ETF'],
  ['xlu-price','What was the XLU stock price at the end of '+year+'?', 'XLU closed at '+usd(end[1])+' per share on '+date(end[0])+', down from '+usd(prior[1])+' on '+date(prior[0])+'. These are historical closing prices before dividend reinvestment.','https://finance.yahoo.com/quote/XLU/history/','Historical closing prices'],
  ['xlu-quote','Where can I check the XLU stock price today per share?', 'For a current XLU stock quote, check the timestamp and trading session on the quote page. An XLU premarket trade can differ from the regular close because fewer shares may be available to trade. This study uses closing prices through '+date(end[0])+'.','https://www.marketwatch.com/investing/fund/xlu','XLU MarketWatch quote'],
  ['xlu-nav','Why can the XLU ETF price differ from net asset value?', 'The XLU ETF stock price is what buyers and sellers agree to on an exchange. Net asset value is the value of the portfolio after liabilities, divided by shares outstanding. Compare the two at the same close to measure a premium or discount.',profile.source,'XLU price and NAV'],
  ['xlu-index','Which companies are in the XLU index?', 'The XLU utilities ETF tracks the Utilities Select Sector Index. The index weights S&P 500 utilities by market value, with limits on how much a single company can represent. XLU stock holdings are concentrated in the largest companies. The XLU holdings list contained '+ordered.length+' stocks on '+date(profile.holdDate)+'.',profile.source,'XLU components and weights'],
  ['xlu-largest','What is the largest holding in XLU?',largest.name+' ('+largest.ticker+') accounted for '+largest.weight.toFixed(2)+'% of XLU on '+date(profile.holdDate)+'. That was more than the '+combined.toFixed(2)+'% held in the eight smallest stock positions combined ('+small.map(s=>s.ticker).join(', ')+').',profile.holdings,'State Street holdings'],
  ['xlu-top-ten','What were the XLU top 10 holdings?', 'On '+date(profile.holdDate)+', XLU’s ten largest holdings accounted for '+topTen.toFixed(2)+'% of fund assets. In descending order they were '+ten.map(s=>s.ticker+' ('+s.weight.toFixed(2)+'%)').join(', ')+'. The total uses unrounded weights.','#xlu-holdings','Explore all '+ordered.length+' stocks'],
  ['xlu-top-25','How concentrated are the XLU top 25 holdings?', 'The 25 largest positions accounted for '+top25.toFixed(2)+'% of XLU’s assets on '+date(profile.holdDate)+'. The five smallest stocks accounted for '+bottom5.toFixed(2)+'%. These percentages use all fund assets as the denominator. The stock list excludes the fund’s other assets.','#xlu-holdings','Explore XLU top holdings'],
  ['xlu-dividend','How much was the XLU dividend per share in '+year+'?', 'XLU paid four quarterly dividends totaling $'+dividends.toFixed(6)+' per share in '+year+'. Holding 100 shares for all four payments generated '+usd(income)+' before taxes. Future payouts can change.',profile.distributionSource,'State Street distribution history'],
  ['xlu-yield','What was the XLU dividend yield at year-end?', 'XLU’s trailing dividend yield was '+yieldPct.toFixed(2)+'% on '+date(end[0])+'. We divided $'+dividends.toFixed(6)+' in dividends per share over the previous 12 months by the '+usd(end[1])+' closing price. This calculation uses the market price. The issuer’s distribution yield uses net asset value.','#xlu-income','Check the four payments'],
  ['xlu-ex-dividend','When was the last XLU ex-dividend date in '+year+'?', 'XLU traded ex-dividend on '+date(exDate)+' for a distribution of $'+payment.toFixed(6)+' per share. The payment date was '+date(payDate)+'. Shares purchased on the ex-dividend date did not qualify for that payment.',profile.distributionSource,'State Street payment records'],
  ['xlu-return','Why did XLU gain when its share price fell in '+year+'?', 'XLU’s share price fell '+Math.abs(change).toFixed(2)+'% in '+year+'. Four dividends more than covered the decline, bringing the total return with reinvestment to '+rate.toFixed(2)+'%. An investor who held 100 shares and kept the cash gained '+usd(net)+' before taxes and trading costs.','#xlu-income','See the four payments'],
  ['xlu-fee','What is the XLU expense ratio?', 'At the end of '+year+', XLU’s annual expense ratio was '+profile.fee+', or about $'+(100*parseFloat(profile.fee)).toFixed(0)+' on a constant $10,000 balance. Fund returns already reflect these expenses.',profile.source,'State Street fees'],
  ['xlu-vs-vpu','XLU vs VPU · What is the difference in fees?', 'XLU tracks utilities in the S&P 500. Vanguard’s VPU also covers smaller US utilities. At the end of '+year+', XLU charged '+profile.fee+' annually and VPU charged '+vpuProfile.fee+'%. On a constant $10,000 balance, that is a difference of $'+(100*Math.abs(vpuProfile.fee-parseFloat(profile.fee))).toFixed(0)+' per year. The funds can own many of the same companies.','#xlu-compare','Compare XLU, VPU, FUTY and SPY'],
  ['xlu-vs-futy','XLU vs FUTY · How much do fees differ?', 'At year-end '+year+', XLU charged '+profile.fee+' a year and Fidelity’s FUTY charged '+futyProfile.fee+'%. At a constant $10,000 balance that comes to '+usd(100*parseFloat(profile.fee))+' and '+usd(100*futyProfile.fee)+' respectively. Portfolio differences can have a larger effect than this fee gap.','#xlu-compare','Compare reinvested returns'],
  ['xlu-vs-xle','XLU vs XLE · Do the two funds hold the same sector?', 'XLU holds utilities such as electric and gas companies. XLE holds energy companies such as oil producers and refiners. Compare returns on shared trading dates, since the two price histories can end on different days.','https://www.ssga.com/us/en/individual/etfs/state-street-energy-select-sector-spdr-etf-xle','State Street energy holdings'],
  ['xlu-split','When did XLU split its shares?', 'The two-for-one XLU stock split took effect for trading on December 5, 2025. An investor with 50 shares then held 100. The split itself left the value of the investment unchanged.',profile.splitSource,'State Street split notice'],
  ['xlu-investment','Is XLU a good investment for diversification?', 'XLU adds a concentrated utilities position. On '+date(profile.holdDate)+', its two largest companies accounted for '+top2.toFixed(2)+'% of assets. If you already own an S&P 500 fund, buying XLU increases exposure to companies you already hold. Check the dollar exposure before deciding.','#xlu-holdings','Calculate your exposure'],
  ['xlu-outlook','Is XLU a buy based on past performance?', 'An XLU buy or sell decision depends on your existing sector exposure and time horizon. For the '+year+' calendar year, the XLU price return was '+change.toFixed(2)+'% while reinvesting dividends produced '+rate.toFixed(2)+'%. An XLU stock forecast requires assumptions about future earnings and the multiple investors will pay. Interest rates, valuation and dividend changes can all affect the outcome.','#xlu-fundamentals','Check forward earnings and valuation'],
  ['xlu-sources','Where can I verify an XLU chart or an online claim?', 'Check the XLU stock chart for its dates, split adjustments and treatment of dividends. If an XLU Reddit discussion cites a return, check whether it includes dividends. Verify weights and cash payments against the issuer’s records.','#xlu-chart-data','XLU stock price history and annual returns'],
  ['xlu-three-funds','XLU vs VPU vs FUTY · Which utilities ETF earned the most?', 'From '+windowText+', $10,000 with dividends reinvested grew to '+dollars(funds.XLU.value)+' in XLU, '+dollars(funds.VPU.value)+' in VPU and '+dollars(funds.FUTY.value)+' in FUTY. XLU led the three funds in '+wins+' of the five calendar years. The starting date affects the result.','#xlu-peer-study','See the five-year comparison'],
  ['xlu-annualized','What was the five-year annualized return for each utilities ETF?', 'For '+windowText+', XLU returned '+funds.XLU.annualized.toFixed(2)+'% a year, VPU '+funds.VPU.annualized.toFixed(2)+'% and FUTY '+funds.FUTY.annualized.toFixed(2)+'%, with distributions reinvested. We divide the ending balance by the starting balance, take the fifth root and subtract one.','#xlu-peer-study','Check the annualized returns'],
  ['xlu-vs-spy','XLU vs SPY · What did the broader market return?', 'From '+windowText+', SPY gained '+funds.SPY.total.toFixed(2)+'% and XLU gained '+funds.XLU.total.toFixed(2)+'% with dividends reinvested. On $10,000, SPY ended '+dollars(funds.SPY.value-funds.XLU.value)+' ahead. SPY tracks the broader S&P 500, while XLU concentrates on utilities.','#xlu-peer-study','Compare ending balances'],
  ['xlu-year-leader','Did XLU outperform VPU and FUTY every year?', (wins===annual.length?'Yes. In ':'No. In ')+exception.day.slice(0,4)+', VPU returned '+exception.rates.VPU.toFixed(2)+'%, FUTY returned '+exception.rates.FUTY.toFixed(2)+'% and XLU returned '+exception.rates.XLU.toFixed(2)+'%, including reinvested distributions. A five-year result can conceal changes in the annual leader.','#xlu-peer-years','Check each calendar year'],
  ['xlu-custom-help','How do I compare XLU with up to four other tickers?', 'Open Custom to start with XLU, VPU and FUTY. XLU and VPU stay in place. Replace or remove FUTY and choose up to three stocks or funds alongside the two fixed ETFs. The five-ticker limit includes XLU. Each line starts with the full amount you enter. The chart compares separate investments.','#xlu-peer-study','Read the comparison method'],
  ['xlu-shared-dates','Why did my XLU return change after I added a ticker?', 'Each line uses the same starting and ending closes. A later inception or earlier last price can shorten the shared period and change the return for every ticker. Check the dates above the chart before comparing two results. If the requested period is unavailable, the chart shows all shared dates.','#xlu-peer-study','Check dates and calculations'],
  ['xlu-drawdown-method','How does the comparison chart measure drawdown?', 'At each close, divide the current reinvested balance by its highest value so far in the selected period, subtract one and multiply by 100. The most negative result is the maximum drawdown. A recovery requires a later close at or above the earlier peak.','#xlu-peer-study','See the low and recovery dates'],
  ['xlu-cash-date','How much faster did XLU recover with dividends reinvested?', 'For a purchase of XLU at the December 10, 2007 close, reinvestment restored the initial $10,000 on June 14, 2012. That was '+days+' days before the same shares plus saved cash broke even and '+lag+' days before the share price recovered.','#xlu-three-paths','Compare all three balances']
 ]
 return {lead,answers,peer,path,snapshots,cashDate,days,prior:prior[1],last:end[1],priceChange,income,net,rate,change,dividends}
}
