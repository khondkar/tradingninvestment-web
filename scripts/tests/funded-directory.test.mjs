import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const server=await createServer({configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,watch:null,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
after(()=>server.close())
const mod=await server.ssrLoadModule('/src/components/trading/fundedDirectory.ts')
const {research,allFields}=await server.ssrLoadModule('/src/components/trading/fundedMetrics.ts')
const {default:Page}=await server.ssrLoadModule('/src/pages/FundedAccountsPage.tsx')
const {evaluationScale}=await server.ssrLoadModule('/src/components/trading/FundedGuide.tsx')
const {firstSession,paymentCosts}=await server.ssrLoadModule('/src/components/trading/FundedTests.tsx')
const notes=JSON.parse(fs.readFileSync('src/components/trading/funded-guides.json','utf8'))
const programs=mod.filterPrograms(mod.emptyFilters)
const routes=JSON.parse(fs.readFileSync('src/components/trading/funded-routes.json','utf8'))
const select=f=>mod.filterPrograms({...mod.emptyFilters,...f})
const render=path=>renderToStaticMarkup(createElement(Page,{path}))
const {fundedData,parseRequest,featureField,features}=await server.ssrLoadModule('/src/components/trading/fundedAnswers.ts')
const {validScenario,initialScenario}=await server.ssrLoadModule('/src/components/trading/FundedTests.tsx')
const {proofRequest}=await server.ssrLoadModule('/src/components/trading/fundedAnswers.ts')
const {PayoutChart}=await server.ssrLoadModule('/src/components/trading/FundedPayouts.tsx')
const {guides,guideRows,guideByKey,questionGuide,pageData}=await server.ssrLoadModule('/src/components/trading/fundedTopics.ts')
const {attemptCost,shortlist,fitQuestion,termReview}=await server.ssrLoadModule('/src/components/trading/fundedDecisions.ts')
const {rankedListings,payoutPeriod,payoutFor}=await server.ssrLoadModule('/src/components/trading/payoutEvidence.ts')
const {reviewFor,reviewSearch,summarizeScores}=await server.ssrLoadModule('/src/components/trading/reviewEvidence.ts')
const {scoreBand,ScoreBars,BudgetCurve,OfferChart}=await server.ssrLoadModule('/src/components/trading/ScannerViews.tsx')
const {ProgramComparison}=await server.ssrLoadModule('/src/components/trading/ProgramComparison.tsx')
const {ComparisonPrompt}=await server.ssrLoadModule('/src/components/trading/ComparisonPrompt.tsx')
const trends=await server.ssrLoadModule('/src/components/trading/firmTrends.ts')
test('comparison prompt names the selection, launches the second picker and reports the limit',()=>{
  const names=['FTMO','Topstep','Alpha Futures','OneUp Trader']
  const prompt=(n,warning=false)=>renderToStaticMarkup(createElement(ComparisonPrompt,{
    names:names.slice(0,n),warning,trigger:null,clear:()=>{},compare:()=>{}
  }))
  assert.match(prompt(1),/FTMO.*1 of 4 selected.*Compare with…/)
  for(const n of [2,3,4])assert.ok(prompt(n).includes('Compare '+n))
  assert.match(prompt(4,true),/Remove a plan first/)
  const picker=renderToStaticMarkup(createElement(ProgramComparison,{
    chosen:[programs.find(p=>p.id==='ftmo')],start:{section:'Overview'},pickSecond:true,change:()=>{},close:()=>{}
  }))
  assert.match(picker,/Add a second plan/)
  assert.match(picker,/Compare with FTMO/)
  assert.match(picker,/Add program to comparison/)
})
const comparison=(ids,section,opts={})=>renderToStaticMarkup(createElement(ProgramComparison,{
  chosen:ids.map(id=>programs.find(p=>p.id===id)),start:{section,...opts},change:()=>{},close:()=>{}
}))
test('firm months reconcile counts, ordering and rounded dollars to their own dated reports',()=>{
  const {reports,historyFirms}=trends
  const ids=new Set(historyFirms.map(f=>f.id))
  assert.equal(ids.size,49)
  assert(ids.has('iq-capital'))
  let seen=0
  for(const [i,m] of reports.entries()){
    if(i>0)assert.equal(new Date(Date.parse(reports[i-1].month+'-01T00:00:00Z')+32*86400000).toISOString().slice(0,7),m.month)
    const rows=Object.entries(m.values)
    seen+=rows.length
    let dollars=0,count=0
    for(const [idx,[id,[usd,n,rank]]] of rows.entries()){
      assert(ids.has(id))
      assert(usd>0&&n>0)
      assert.equal(rank,idx+1)
      if(idx)assert(usd<=rows[idx-1][1][0])
      count+=n
      dollars+=usd
    }
    assert.equal(count,m.count)
    assert(Math.abs(dollars-m.usd)<=(rows.length+1)*.5)
  }
  assert(seen>=1134)
})
test('firm comparisons measure contiguous windows, preserve gaps, and isolate profile feeds',()=>{
  const {reports,firmPoint,difference,quarterChange}=trends
  const i=reports.findIndex(m=>m.month==='2026-11'),id='tradeify-futures'
  assert.equal(firmPoint(0,id),null)
  assert.equal(quarterChange(1,id,'usd'),null)
  assert.equal(quarterChange(i,'tradeify-fx','count'),null)
  const now=firmPoint(i,id),before=firmPoint(i-1,id)
  assert.equal(now.rank,2)
  assert.equal(now.mean,46020455/30294)
  assert.equal(now.share,100*46020455/195576411)
  assert.equal(difference(now,before,'usd').toFixed(1),'-8.5')
  assert.equal(difference(now,before,'share'),now.share-before.share)
  assert.equal(difference(null,before,'usd'),null)
  const a=(39898912+50273721+46020455)/(24158+31504+30294)
  const b=(35810555+38849671+36504238)/(22245+23135+21929)
  assert.equal(quarterChange(i,id,'mean'),100*(a/b-1))
  assert.equal(fundedData(select({query:'Topstep'})).trackedPayouts.firmHistory,undefined)
  const p=fundedData(select({query:'Tradeify'})).trackedPayouts.firmHistory
  assert.deepEqual(Object.keys(p.months[i].values).sort(),[id,'tradeify-fx'])
  const one=fundedData(programs.filter(plan=>plan.id==='tradeify')).trackedPayouts.firmHistory
  assert.deepEqual(Object.keys(one.months[i].values),[id])
})
test('rankings open a source-linked two-firm view including listings without a plan',()=>{
  const view=qs=>trends.trendView(new URLSearchParams('view=payouts&'+qs))
  assert.equal(view('trend=unknown'),false)
  assert.equal(view('history=1'),true)
  const pair=view('trend=tradeify-futures&peer=fundednext')
  assert.deepEqual(pair,{firm:'tradeify-futures',peer:'fundednext'})
  assert.equal(view('trend=vest&peer=vest').firm,'vest')
  assert.notEqual(view('trend=vest&peer=vest').peer,'vest')
  const renderChart=trends=>renderToStaticMarkup(createElement(PayoutChart,{rows:programs,clear:()=>{},trends,onTrends:()=>{}}))
  assert(renderChart(false).includes('See monthly trends for Vest'))
  const chart=renderChart(pair)
  for(const t of ['Tradeify Futures','FundedNext','Select comparison month','Download CSV','Tracked dollars','3 months vs prior 3'])assert(chart.includes(t))
  const csv=decodeURIComponent(chart.match(/data:text\/csv;charset=utf-8,([^"]+)/)[1])
  assert(csv.includes('2026-11,tradeify-futures,46020455,30294,'))
  assert(csv.includes('2023-10,tradeify-futures,,,,,,Payout Junction,'))
  for(const m of trends.reports)assert(csv.includes(trends.reportLink(m.month)))
})
test('aggregate history is attributed, machine-readable and kept out of individual plan data',()=>{
  const h=fundedData().trackedPayouts.monthlyHistory
  assert(h.frozen&&h.history_to_date.length>=38)
  assert.equal(fundedData(select({query:'Tradeify'})).trackedPayouts.monthlyHistory,undefined)
  const html=renderToStaticMarkup(createElement(PayoutChart,{rows:programs,clear:()=>{},trends:true,onTrends:()=>{}}))
  for(const s of [h.source,h.licence_url,'Monthly trends','Download CSV','Median','Average','All firms',h.top5[0].firm])assert(html.includes(s),s)
  for(const m of h.history_to_date)assert(html.includes('dateTime="'+m.month+'"')||html.includes('datetime="'+m.month+'"'),m.month)
  const csv=decodeURIComponent(html.match(/data:text\/csv;charset=utf-8,([^"]+)/)[1])
  assert(csv.includes(h.source)&&csv.includes(h.attribution)&&csv.includes(h.licence_url))
  assert.equal(csv.split('\r\n').length,h.history_to_date.length+1)
})
test('comparison distinguishes the first payment, a second try and the no-activation option',()=>{
  const pair=['topstep','tradeify']
  const first=comparison(pair,'Overview')
  assert.match(first,/Tradeify costs \$24 less/)
  assert.match(first,/With 2 payments, Topstep costs \$101 less/)
  const two=comparison(pair,'Budget',{attempts:2,budget:'300',size:'$50K'})
  assert.match(two,/\$53 left/)
  assert.match(two,/\$48 over/)
  assert.match(comparison(pair,'Budget',{budget:''}),/Any budget/)
  assert.match(comparison(pair,'Budget',{budget:'0'}),/\$198 over/)
  assert.match(comparison(pair,'Costs',{alternate:true}),/Topstep costs \$79 less/)
  const selected=comparison(pair,'Costs',{selections:{topstep:{size:'$100K',alternate:true},tradeify:{size:'$100K',alternate:false}}})
  assert.match(selected,/Topstep costs \$116 less/)
  assert.match(selected,/Real cost simulator/)
  assert.match(comparison(pair,'Risk',{alternate:true}),/No activation fee/)
  assert.doesNotMatch(comparison(pair,'Costs',{selections:{topstep:{size:'$100K',alternate:true}}}),/class="pc-insight"/)
  const missing=comparison(pair,'Costs',{size:'$2K'})
  assert.match(missing,/No \$2K quote/)
  assert.doesNotMatch(missing,/class="pc-insight"|costs \$[\d.,]+ less/)
  const partial=comparison(pair,'Costs',{size:'$100K'})
  if(partial.includes('No $100K quote'))assert.doesNotMatch(partial,/class="pc-insight"/)
  const different=comparison(['topstep','fundednext'],'Costs')
  assert.doesNotMatch(different,/class="pc-insight"/)
  assert.match(comparison(pair,'Risk'),/1\.50×/)
  assert.match(comparison(pair,'Rules'),/Trading platforms/)
  assert.match(comparison(pair,'Payouts'),/Payout Junction/)
  assert.match(comparison(pair,'Deals'),/Checkout hasn’t been tested/)
  assert.match(comparison(pair,'Reviews'),/Trustpilot/)
  assert.match(comparison([],'Overview'),/Example/)
})
test('comparison explains which source is downweighted and puts withdrawal rules before the split details',()=>{
  const ids=['topstep','tradeify']
  const view=comparison(ids,'Reviews')
  const review=reviewFor(programs.find(p=>p.id==='topstep'))
  for(const site of review.sources.filter(s=>s.weight>0&&s.weight<1)){
    assert.ok(view.includes(site.platform+' ('+site.count+(site.count===1?' review':' reviews')+') gets less weight'))
  }
  const payments=comparison(ids,'Payouts')
  assert.ok(payments.indexOf('Request conditions')>=0)
  assert.ok(payments.indexOf('Request conditions')<payments.indexOf('Profit share terms'))
})
test('every program renders in all eight comparison sections including sparse and legacy plans',()=>{
  for(let i=0;i<programs.length;i+=4){
    const group=programs.slice(i,i+4).map(p=>p.id)
    for(const section of ['Overview','Costs','Risk','Rules','Payouts','Deals','Budget','Reviews']){
      const html=comparison(group,section)
      assert.ok(html.includes('aria-label="'+section+' comparison"'),section)
      assert.equal((html.match(/class="pc-remove"/g)??[]).length,group.length)
      assert.doesNotMatch(html,/NaN|Infinity|undefined|Invalid Date/,section+' '+group.join(', '))
    }
  }
})
test('rating bands count each scored listing once and separate single-site ratings',()=>{
  const values=[null,2.99,3,3.49,3.5,3.99,4,4.49,4.5,5]
  assert.deepEqual(values.map(scoreBand),[-1,0,1,1,2,2,3,3,4,4])
  const scores=values.map((score,i)=>({score,sourceCount:score===null?0:i%2+1}))
  const html=renderToStaticMarkup(createElement(ScoreBars,{scores,band:4,select:()=>{}}))
  assert.match(html,/4 of 9/)
  assert.match(html,/4.5–5 stars, 2 listings, 1 with multiple sites and 1 with one site/)
  assert.doesNotMatch(html,/NaN|Infinity/)
})
test('offer squares identify individual deals with a single keyboard entry point',async()=>{
  const offers=['Verified','Not verified','Expired','Previously verified','Verified','Verified','Not verified'].map((status,i)=>({
    status,brand:'Firm '+(i%3),detail:'Deal '+i,code:i===0?'FIRST':null
  }))
  const html=renderToStaticMarkup(createElement(OfferChart,{offers,active:'All',choose:()=>{}}))
  assert.match(html,/3 of 7/)
  assert.match(html,/Firm 0, Verified, code FIRST, Deal 0/)
  assert.equal(html.match(/class="sv-square"/g).length,7)
  assert.equal(html.match(/tabindex="0"/gi).length,1)
  assert.match(html,/7 offers · 3 firms/)
  const {Deals}=await server.ssrLoadModule('/src/components/trading/FundedDealsView.tsx')
  const {dealData}=await server.ssrLoadModule('/src/components/trading/fundedDeals.ts')
  const renderDeals=query=>renderToStaticMarkup(createElement(Deals,{query}))
  assert.equal(renderDeals('').match(/class="sv-square"/g).length,dealData().offers.length)
  const code=dealData().offers.find(o=>o.code)?.code
  assert.ok(code)
  const byCode=renderDeals(code)
  assert.ok(byCode.includes('code '+code))
  assert.equal(byCode.match(/class="sv-square"/g).length,byCode.match(/class="fp-item"/g).length)
  assert.match(renderDeals('zzzz-nonexistent-offer'),/No matching offers/)
})
test('budget markers handle empty and tied totals',()=>{
  for(const totals of [[],[49],[50,50,99],[0,79,100.75]]){
    const count=totals.filter(n=>n<=50).length
    const chart=renderToStaticMarkup(createElement(BudgetCurve,{totals,budget:'50',count,change:()=>{}}))
    assert.doesNotMatch(chart,/NaN|Infinity|undefined/)
    if(totals.length)assert(chart.includes(count+' of '+totals.length))
    else assert(!chart.includes('type="range"'))
  }
})
test('small samples receive proportional weight, capped at 10 reviews per site',()=>{
  const base=[{score:3.5,count:15539},{score:4.4,count:145}]
  const calc=count=>summarizeScores([...base,{score:5,count}])
  assert.equal(summarizeScores(base).score,3.95)
  assert.deepEqual(calc(1).sources.map(s=>s.weight),[1,1,.1])
  assert.equal(calc(1).score,4)
  assert.equal(calc(5).score,4.16)
  assert.equal(calc(9).score,4.28)
  assert.equal(calc(10).score,4.3)
  assert.equal(calc(1000).score,4.3)
  assert.equal(summarizeScores([{score:2.1,count:1}]).score,2.1)
  assert.equal(summarizeScores([{score:2.1,count:1},{score:4.3,count:3}]).score,3.75)
  assert.equal(summarizeScores([{score:null,count:null}]).score,null)
  assert.equal(summarizeScores([...base,{score:null,count:null}]).score,3.95)
  assert.equal(summarizeScores([{score:4,count:4},{score:4.1,count:4}]).score,4.05)
})
test('reviews preserve separate markets and explicit source labels',()=>{
  const entry=id=>reviewFor(programs.find(p=>p.id===id))
  const t=entry('topstep')
  assert.deepEqual(t.sources.map(s=>s.platform),['Trustpilot','Prop Firm Match','Myfxbook'])
  assert(t.sources[2].source.includes('/topstep/'))
  assert.equal(entry('ftmo-one').id,'ftmo')
  assert.equal(entry('ftmo-futures').sources[2].source,null)
  assert.notEqual(entry('tradeify-fx').sources[0].source,entry('tradeify').sources[0].source)
  assert.equal(entry('blue-guardian').score,null)
  assert.equal(entry('blue-guardian').withheld,true)
  assert.equal(entry('e8-futures').sources[2].source,null)
  assert.equal(entry('hantec-trader').score,null)
  assert.equal(reviewSearch('Topstep Myfxbook reviews'),'Topstep')
  assert.equal(reviewSearch('What are the ratings for Topstep?'),'Topstep')
  assert.equal(reviewSearch('Topstep fees'),null)
})
test('customer reviews cover each scanner listing once and exports stay scoped to their own firms',()=>{
  const all=fundedData()
  for(const p of all.programs)assert.equal(all.customerReviews.records.filter(x=>x.id===p.customerReviewId).length,1)
  const single=fundedData(programs.filter(p=>p.id==='ftmo-one'))
  assert.equal(single.customerReviews.records.length,1)
  assert.equal(single.customerReviews.records[0].id,'ftmo')
  for(const r of all.customerReviews.records)for(const s of r.sources){
    if(s.source)assert.match(s.source,/^https:\/\/(?:(?:www|ca)\.trustpilot\.com\/review\/|propfirmmatch\.com\/|www\.myfxbook\.com\/reviews\/prop-trading-firms\/)/)
    assert.equal(s.weight,Math.min(s.count??0,10)/10)
    if(s.score!==null)assert(s.source&&s.count>0&&s.score<=5&&s.score>=1)
    else assert.equal(s.count,null)
  }
  const html=render(mod.root+'topstep/')
  const t=all.customerReviews.records.find(r=>r.id==='topstep')
  const weight=t.sources.reduce((total,s)=>total+s.weight,0)
  for(const s of t.sources)if(s.score!==null)assert(html.includes(s.count.toLocaleString('en-US')+' review'))
  if(t.sourceCount>1)for(const s of t.sources.filter(s=>s.weight))assert(html.includes((s.weight*100/weight).toFixed(1)+'% of rating'))
  if(t.sourceCount>1)assert(html.includes(t.score.toFixed(2)+' out of 5'))
  assert(!html.includes('"aggregateRating"'))
})
test('budget questions isolate the price, activation, market, instrument and size',()=>{
  const fit=fitQuestion('I have $200. I trade Nasdaq futures. I want a $50K account with no activation fee and end-of-day drawdown. Which accounts qualify?')
  assert.deepEqual(fit,{market:'Futures',size:'$50K',budget:'200',eod:true,nasdaq:true,zero:true,attempts:1})
  assert.deepEqual(fitQuestion('MNQ $50,000 futures EOD $0 activation up to $200'),fit)
  assert.deepEqual(fitQuestion('My budget is $1,000 for a $50K NQ account, EOD with $0 activation'),{...fit,budget:'1000'})
  assert.deepEqual(fitQuestion('NQ $50K account EOD, no activation, $2,000 budget for 3 tries'),{...fit,budget:'2000',attempts:3})
  assert.equal(fitQuestion('$50K futures, EOD drawdown, $0 activation'),null)
  assert.equal(fitQuestion('Topstep $100,000 fees'),null)
  const names=n=>shortlist(programs,{...fit,attempts:n}).eligible.map(x=>[x.p.id,x.total])
  assert.deepEqual(names(1),[['topstep',95],['ftmo-futures',119],['lucid-trading',128.43],['alpha-futures',149],['tradeify',174]])
  assert.deepEqual(names(2),[['topstep',190]])
  assert.deepEqual(names(3),[])
  assert(!shortlist(programs,fit).unpriced.some(p=>p.id==='lucid-trading'))
  assert(!mod.hasEod('tradeify-forge'))
})
test('fresh entries charge activation once and do not infer costs from unknown or recurring fees',()=>{
  assert.deepEqual(attemptCost('topstep','$50K').totals,[198,247,296])
  assert.deepEqual(attemptCost('topstep','$50K',true).totals,[95,190,285])
  assert.deepEqual(attemptCost('tradeify').totals,[174,348,522])
  assert.deepEqual(attemptCost('fundednext-futures').totals,[299.99,599.98,899.97])
  assert.deepEqual(attemptCost('tradeify','$100K').totals,[265,530,795])
  assert.equal(attemptCost('tradeify','$200K'),null)
  assert.deepEqual(attemptCost('lucid-trading').totals,[128.43,256.86,385.29])
  assert.deepEqual(attemptCost('apex-eod').totals,[341.70,544.40,747.10])
  assert.deepEqual(attemptCost('blue-guardian-futures').totals,[231.67,463.34,695.01])
  for(const id of ['blue-guardian','top-one-futures','elite-trader-funding-one','ftmo','fxify-direct','fundednext-instant'])assert.equal(attemptCost(id),null,id)
  const feed=fundedData()
  assert.deepEqual(feed.programs.find(p=>p.programId==='topstep').attemptCosts.map(x=>x.size),['$50K','$50K','$100K','$100K','$150K','$150K'])
  assert(feed.programs.find(p=>p.programId==='fundingpips').review.missing.includes('activation'))
  assert(!termReview('tradeify',Date.parse('2027-01-28')).overdue.includes('fee'))
  assert(termReview('tradeify',Date.parse('2027-01-29')).overdue.includes('fee'))
})
test('recent payout windows preserve dated listing amounts, unknown records and plan scope',()=>{
  const records=rankedListings('all')
  const input=JSON.parse(fs.readFileSync('src/components/trading/funded-payout-periods.json','utf8'))
  for(const window of ['7d','30d']){
    const expected=Object.values(input[window].records)
    const count=expected.length
    const recent=rankedListings(window)
    assert.equal(recent.length,count)
    assert.equal(recent[0].totalUSD,Math.max(...expected.map(r=>r.totalUSD)))
    assert.equal(new Set(recent.map(x=>x.id)).size,count)
    assert(recent.every((r,i)=>r.transactions>0&&(!i||r.totalUSD<=recent[i-1].totalUSD)))
    for(const item of records)assert.equal(payoutPeriod(item,window)?.totalUSD??null,input[window].records[item.brand]?.totalUSD??null)
  }
  assert.equal(payoutFor('tradeify').brand,'Tradeify Futures')
  assert(fundedData(select({query:'Topstep'})).trackedPayouts.recentWindows.every(w=>!w.records.length))
  assert(fundedData(select({query:'Tradeify'})).trackedPayouts.recentWindows.every(w=>w.records.every(r=>r.brand.startsWith('Tradeify'))))
})
test('current FTMO Growth purchases are distinct from grandfathered qualifying days',()=>{
  const html=render(mod.root+'ftmo/')
  assert(html.includes('December 22, 2026 at 4 am ET'))
  assert(html.includes('40% best-day'))
  assert(!html.includes('Growth: every 4 qualifying days'))
  assert.equal(attemptCost('ftmo-futures','$50K').totals[0],119)
})
test('question guides have discoverable static answers, dated sources and matching program feeds',()=>{
  const home=render(mod.root)
  const sitemap=fs.readFileSync('public/sitemap.xml','utf8')
  assert.equal(new Set(guides.map(g=>g.path)).size,14)
  assert.equal(new Set(guides.map(g=>g.metaTitle)).size,14)
  assert.equal(new Set(guides.map(g=>g.description)).size,14)
  for(const g of guides){
    const page=render(g.path),data=pageData(g.path),rows=guideRows(g)
    assert(home.includes('href="'+g.path+'"'),g.key)
    assert(sitemap.includes('<loc>'+data.url+'</loc>'),g.key)
    assert(page.includes('id="program-results"')&&page.includes('id="guide-questions"'),g.key)
    assert(page.includes('"@type":"ItemList"')&&page.includes(data.url+'programs.json'),g.key)
    assert(data.guide.faq.length>=3&&data.guide.sources.length>=2,g.key)
    for(const [q,a] of data.guide.faq)assert(page.includes(q.slice(0,9))&&a.length>30,g.key)
    if(g.key==='eod')assert(page.includes('$49,500')&&page.includes('closes flat'))
    if(g.key==='tier')assert(page.includes('$296')&&page.includes('$285'))
    for(const ref of data.guide.sources)assert(ref.url.startsWith('https://')&&/^\d{4}-\d\d-\d\d$/.test(ref.date),g.key)
    assert(rows.length>0)
    assert.deepEqual(rows.map(p=>p.id),data.programs.map(p=>p.programId))
    for(const p of rows)assert(page.includes('id="plan-'+p.id+'"'),p.id)
  }
})
test('navigates from account terms, common questions and instrument symbols',()=>{
  const intents={tier:['$50,000 account','50k evaluation costs with activation fees'],eod:['EOD','end-of-day drawdown','intraday trailing drawdown'],instant:['instant funding','no evaluation'],zero:['no activation fees'],once:['one-time payment'],fast:['fast payouts','on-demand withdrawals','weekly payouts'],futures:['NQ','MNQ'],forex:['XAU/USD','Gold','EURUSD','EUR/USD'],daily:['daily payouts'],versus:['Apex vs Topstep'],copying:['copy trading'],payouts:['verified payouts'],cost:['cheapest evaluations'],consistency:['no consistency rules']}
  for(const [k,requests] of Object.entries(intents))for(const q of requests)assert.equal(questionGuide(q)?.key,k,q)
  for(const key of ['futures','forex'])assert(render(guideByKey(key).path).includes('id="instruments"'))
})
test('quoted evaluation prices are scoped to the $50K tier',()=>{
  const {programs:rows}=pageData(guideByKey('tier').path)
  assert(rows.length>0&&rows.every(p=>p.selectedQuote.size==='$50K'&&p.selectedQuote.source&&/^\$\d/.test(p.selectedQuote.fee)&&
    (p.selectedQuote.fee.includes('$50K')||p.plan.includes('$50K'))))
  const maven=rows.find(p=>p.programId==='maven-trading')
  assert(maven.selectedQuote.fee.startsWith('$220')&&maven.selectedQuote.scope.includes('only'))
  assert(rows.every(p=>!p.plan.includes('Instant')))
})
test('payout ranking covers the entire dated source, including brands without plans',()=>{
  const {records}=fundedData().trackedPayouts
  assert.equal(records.length,49)
  assert.equal(records.filter(r=>r.programIds.length).length,34)
  assert.deepEqual(records.find(r=>r.brand==='IQ Capital').programIds,['iq-capital'])
  const saved=JSON.parse(fs.readFileSync('src/components/trading/funded-payouts.json','utf8'))
  assert.deepEqual(records,saved.records)
  const chart=props=>renderToStaticMarkup(createElement(PayoutChart,{rows:programs,clear:()=>{},...props}))
  const html=chart({})
  assert.equal(html.split('<li>').length-1,records.length)
  for(const r of records)assert(html.includes(r.profile))
  assert(!fundedData(select({query:'Topstep'})).trackedPayouts.records.length)
  const vest=chart({rows:[],query:'Vest'})
  const vestTotal='$'+records.find(r=>r.brand==='Vest').totalUSD.toLocaleString('en-US')
  assert(vest.includes(vestTotal)&&vest.includes('Source only'))
  assert.equal(chart({rows:select({query:'Vest'}),query:'Vest'}).split('<li>').length-1,1)
  for(const record of records){
    assert.equal(proofRequest(record.brand+' verified payouts'),record.brand)
    const match=chart({query:record.brand})
    assert.equal(match.split('<li>').length-1,1)
    assert(match.includes(record.profile))
  }
  assert(!chart({rows:[],planFilters:true}).includes(vestTotal))
  assert(chart({rows:[],query:'unknown firm'}).includes('Show all '+records.length+' payout listings'))
  assert(chart({rows:select({query:'Topstep'}),query:'Topstep'}).includes('No tracked listing'))
})
test('profit and payout questions do not become literal firm searches',()=>{
  for(const phrase of ['higest profit','highest profit','Who has the highest profit split?','best trader share']){
    assert.deepEqual(parseRequest(phrase),{query:'',topic:'share',size:''})
  }
  assert.equal(parseRequest('Topstep profit split').query,'Topstep')
  assert.equal(parseRequest('profit target').topic,'pass')
  assert.equal(proofRequest('highest payouts'),'')
  assert.equal(proofRequest('largest tracked payouts'),'')
})
test('payout evidence is grouped by listing and stays separate from plan eligibility',()=>{
  const feed=fundedData()
  const records=feed.trackedPayouts.records
  const ids=records.flatMap(r=>r.programIds)
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(new Set(records.map(r=>r.profile)).size,records.length)
  assert.equal(proofRequest('FundedNext verified payouts'),'FundedNext')
  assert.equal(proofRequest('When can I withdraw?'),undefined)
  const record=id=>feed.programs.find(r=>r.programId===id).payoutRecordId
  assert.equal(record('topstep'),null)
  assert.equal(record('tradeify-forge'),null)
  assert.equal(record('fundednext'),record('fundednext-instant'))
  assert.notEqual(record('tradeify'),record('tradeify-fx'))
  assert.notEqual(record('goat-instant'),record('goat-funded-futures'))
  for(const r of records){
    assert(r.transactions>0&&r.totalUSD>0&&r.profile.startsWith('https://payoutjunction.com/firms/'))
    for(const id of r.programIds)assert.equal(record(id),r.id)
  }
  for(const r of routes){
    const html=render(r.path)
    const family=feed.programs.filter(p=>p.url.split('#')[0].endsWith(r.path))
    assert.equal(html.split('Has this firm paid traders?').length-1,family.length)
    for(const p of family){
      const evidence=records.find(x=>x.id===p.payoutRecordId)
      assert(evidence?html.includes(evidence.totalUSD.toLocaleString('en-US')):html.includes('payment history is unknown'))
    }
  }
})
test('Elite ACCESS adds activation once and always matches the requested size',()=>{
  const record=fundedData().programs.find(p=>p.programId==='top-one-futures')
  assert.equal(attemptCost(record.programId,''),null)
  assert.equal(attemptCost(record.programId,'$200K'),null)
  assert.deepEqual(attemptCost(record.programId,'$50K').totals,[228,267,306])
  assert.equal(record.attemptCosts.length,4)
  for(const [size,total] of [['$25K',178],['$50K',228],['$100K',298],['$150K',398]]){
    assert.equal(record.attemptCosts.find(c=>c.size===size).totals[0],total)
  }
})
test('the timing of an end-of-day floor differs from the timing of failure',()=>{
  const records=fundedData().programs
  const item=id=>records.find(p=>p.programId===id)
  const elite=item('top-one-futures'),flex=item('ftuk-futures')
  assert.match(elite.terms.drawdown.value,/during the session/)
  assert.match(elite.consequences.find(x=>x.kind==='hard').result,/immediately/)
  assert.match(flex.consequences.find(x=>x.kind==='hard').trigger,/Close the day below/)
  assert(flex.consequences.some(x=>x.kind==='pause'))
  assert.equal(item('fundedhive').terms.payout,null)
  assert(item('fundedhive').coreGaps.includes('payout'))
})
test('prices, refunds and profit shares stay attached to the correct size and route',()=>{
  const records=fundedData().programs
  const item=id=>records.find(p=>p.programId===id)
  const quote=(id,size)=>item(id).tierQuotes.find(t=>t.size===size)?.quote
  assert.match(quote('cti-one','$50K'),/^\$299 /)
  assert.match(quote('fintokei','$50K'),/^\$329 /)
  assert.match(quote('velotrade','$50K'),/^\$419 /)
  assert.match(quote('bitfunded','$5K'),/^\$79 /)
  assert.match(quote('bitfunded-single','$5K'),/^\$99 /)
  assert.equal(quote('bitfunded','$50K'),undefined)
  assert.match(item('bitfunded').terms.refund.value,/third successful/)
  assert.match(item('bitfunded-single').terms.refund.value,/nonrefundable/)
  assert.match(item('sfx-funded').terms.split.value,/^85%/)
  assert.match(item('sfx-flex').terms.split.value,/^80%/)
  assert.equal(quote('sfx-funded','$50K'),undefined)
})
const {priceDefaults,priceList,readPriceFilters,updatePriceUrl}=await server.ssrLoadModule('/src/components/trading/quickPrices.ts')
test('price headers follow entry, activation and total for a plan with different charges',async()=>{
  const {QuickPrices}=await server.ssrLoadModule('/src/components/trading/QuickPrices.tsx')
  const html=renderToStaticMarkup(createElement(QuickPrices,{programs,filters:priceDefaults,query:'Top One Futures'}))
  assert.match(html,/fq-columns".*?>Entry<.*?>Activation<.*?>Total ↑<.*?fq-firm.*?\$39<.*?\$189<.*?\$228</s)
})
const {simulateCost}=await server.ssrLoadModule('/src/components/trading/fundedCostModel.ts')
test('scanner, budget and machine-readable options agree at every size and payment count',()=>{
  const feed=fundedData().programs
  const key=(id,c)=>[id,c.size,c.alternate].join('/')
  const rows=feed.flatMap(r=>r.attemptCosts.map(c=>({id:r.programId,c})))
  const keys=rows.map(r=>key(r.id,r.c))
  assert.equal(new Set(keys).size,keys.length)
  for(const {id,c} of rows){
    assert(c.size,id)
    assert.equal(c.fee,Number(c.fee))
    assert.deepEqual(c,attemptCost(id,c.size,c.alternate))
    assert(feed.find(r=>r.programId===id).tierQuotes.some(t=>t.size===c.size))
    assert.equal(feed.find(r=>r.programId===id).tierQuotes.find(t=>t.size===c.size).exclusion,null)
    assert(c.deferred===null||research[id].metrics.activation.value.includes('$'+c.deferred))
    if(c.resetAvailable!==null)assert(research[id].metrics.reset.source.startsWith('https://'),id)
    for(let i=0;i<3;i++)assert.equal(simulateCost(c,{purchases:i+1,renewals:0,resets:0}).total,c.totals[i])
  }
  for(const attempts of [1,2,3])for(const zero of [false,true]){
    const expected=rows.filter(({c})=>!zero||(!c.activation&&!c.deferred)).map(({id,c})=>[key(id,c),c.totals[attempts-1]]).sort()
    const priced=mod.sizes.flatMap(size=>priceList(programs,{...priceDefaults,market:'All',size,attempts,zero}).rows
      .filter(r=>r.cost).map(r=>[key(r.p.id,r.cost),r.total])).sort()
    const found=shortlist(programs,{budget:'',market:'',size:'',eod:false,nasdaq:false,attempts,zero}).eligible
      .map(r=>[key(r.p.id,r.cost),r.total]).sort()
    assert.deepEqual(priced,expected)
    assert.deepEqual(found,expected)
  }
  console.log('Cost coverage', rows.length, 'options',new Set(rows.map(r=>r.id)).size, 'programs',rows.filter(r=>r.c.resetFee!==null).length,'reset prices')
})
test('monthly bills, failed purchases, evaluation resets and activation stay distinct',()=>{
  const run=(id,size,alternate=false)=>simulateCost(attemptCost(id,size,alternate),{purchases:2,renewals:2,resets:1})
  assert.equal(run('topstep','$50K').total,394)
  assert.equal(run('topstep','$50K',true).total,475)
  assert.equal(run('tradeify','$50K').total,467)
  assert.equal(run('tradeify','$300K').total,null)
  assert.equal(run('take-profit-trader','$25K').total,859)
  assert.equal(run('take-profit-trader','$50K').total,1075)
  assert.equal(run('breakout','$50K').total,null)
  assert.equal(run('apex-eod','$50K').total,null)
  assert.equal(run('purdia-capital','$100K').total,null)
  assert.equal(attemptCost('elite-trader-funding-static','$10K').activationChoice,'one-time')
  assert.equal(attemptCost('elite-trader-funding-one','$50K').totals[0],374)
})
test('first checkout savings are in cents, never inferred from a coupon or deducted twice',()=>{
  const scenario={purchases:2,renewals:1,resets:1}
  const top=attemptCost('topstep','$50K')
  assert.equal(simulateCost(top,scenario,{discount:'20.02',extras:'9.01'}).total,333.99)
  for(const discount of ['-1','49.01','9e1','1000','0.001','abc'])assert.equal(simulateCost(top,scenario,{discount}).total,null)
  const missing=attemptCost('lucid-trading','$50K')
  assert.equal(simulateCost(missing,scenario).total,null)
  assert.equal(simulateCost(missing,scenario,{reset:'99.99'}).total,356.85)
  assert.equal(simulateCost(null,scenario,{reset:'0'}).total,null)
  assert.equal(simulateCost(attemptCost('purdia-capital','$100K'),scenario,{renewal:'92'}).total,719)
})
test('conditional fees remain separate and reset prices can track actual purchase cost',()=>{
  const cost=attemptCost('earn2trade','$50K')
  assert.equal(cost.deferred,139)
  assert.equal(cost.monthly,false)
  assert.equal(cost.resetFee,165)
  assert.equal(simulateCost(cost,{purchases:1,resets:1,renewals:3},{discount:'30'}).total,275)
  assert.equal(simulateCost(cost,{purchases:2,resets:1,renewals:0},{discount:'30'}).total,null)
  assert(!priceList(programs,{...priceDefaults,zero:true}).rows.some(x=>x.p.id==='earn2trade'))
  assert.equal(attemptCost('earn2trade','$100K').deferred,139)
})
test('quick comparison ranks matching totals without a budget cap',()=>{
  const result=priceList(programs,priceDefaults)
  assert.equal(result.lowest.p.id,'funderpro-futures')
  assert.equal(result.lowest.total,79)
  assert.equal(result.cheapestEntry.p.id,'top-one-futures')
  assert.equal(result.cheapestEntry.total,228)
  const both=priceList(programs,priceDefaults,'Topstep vs Apex')
  assert.deepEqual(both.rows.map(r=>r.total),[95,198,341.7,348])
  assert.equal(priceList(programs,{...priceDefaults,sort:'entry'}).rows[0].entry,39)
  assert.equal(priceList(programs,{...priceDefaults,attempts:2},'Apex').lowest.total,544.4)
  assert.equal(priceList(programs,{...priceDefaults,attempts:3},'Topstep').lowest.total,285)
  assert.equal(priceList(programs,{...priceDefaults,zero:true},'Topstep').complete,1)
  assert.deepEqual(priceList(programs,priceDefaults,'Apex, Missing Brand').unmatched,['Missing Brand'])
  const aqua=priceList(programs,priceDefaults,'AquaFunded')
  assert.equal(aqua.complete,1)
  assert.equal(aqua.rows[0].total,127)
  assert.equal(aqua.rows[0].activation,0)
  assert.equal(aqua.rows[0].entry,127)
  const unknown=priceList(programs,{...priceDefaults,market:'All'},'Maven Trading')
  assert.equal(unknown.complete,0)
  assert.equal(unknown.rows[0].total,null)
  assert(!result.rows.some(r=>r.p.id==='fxify-direct'))
  assert.equal(result.rows.find(r=>r.p.id==='the-trading-pit')?.total,228)
})
test('all extra size quotes agree with linked rates, cost model and exported plan tier',()=>{
  const metrics=JSON.parse(fs.readFileSync('src/components/trading/funded-metrics.json','utf8'))
  const data=fundedData().programs
  let n=0
  for(const [id,item] of Object.entries(metrics))for(const [size,price] of Object.entries(item.additionalPrices||{})){
    n++
    const cost=attemptCost(id,size)
    assert.equal(cost.monthly,price.billing==='monthly')
    assert.equal(cost.activation,price.activation)
    assert.equal(cost.fee,price.entry)
    const record=data.find(p=>p.programId===id)
    assert.equal(record.tierQuotes.find(t=>t.size===size).source,item.metrics.fee.source)
    assert.deepEqual(record.attemptCosts.find(x=>x.size===size),cost)
    assert(priceList(programs,{...priceDefaults,market:record.market,size}).rows.some(r=>r.p.id===id&&r.total===cost.totals[0]))
  }
  assert.equal(n,54)
  assert.deepEqual(attemptCost('the-trading-pit','$50K').totals,[228,327,426])
  assert.deepEqual(attemptCost('funded-family-one','$50K').totals,[149,298,447])
  assert.deepEqual(attemptCost('e8-futures','$50K').totals,[170,340,510])
  assert.deepEqual(attemptCost('funded-futures-network','$50K').totals,[229,458,687])
  assert.equal(attemptCost('iq-capital','$50K'),null)
  assert.deepEqual(attemptCost('oneup-trader','$100K').totals,[300,450,600])
  assert.equal(attemptCost('take-profit-trader','$100K'),null)
  assert.deepEqual(attemptCost('take-profit-trader','$25K').totals,[290,450,610])
})
test('shared price settings round trip and unsupported values fall back safely',()=>{
  const params=new URLSearchParams('view=prices')
  const f={market:'Forex/CFD',size:'$100K',attempts:2,sort:'entry',zero:true}
  updatePriceUrl(params,f,'Tradeify vs FTMO')
  assert.deepEqual(readPriceFilters(params),f)
  assert.equal(params.get('firms'),'Tradeify vs FTMO')
  assert.deepEqual(readPriceFilters(new URLSearchParams('size=000&tries=4&by=no&market=invalid')),priceDefaults)
})
test('costs use matching tier and are isolated from deals',()=>{
  const id='funderpro-futures'
  assert.equal(attemptCost(id),null)
  assert.equal(attemptCost(id,'$25K'),null)
  assert.deepEqual(attemptCost(id,'$100K').totals,[149,298,447])
  const program=fundedData().programs.find(p=>p.programId===id)
  assert.deepEqual(program.attemptCosts.map(x=>x.fee),[79,149,219])
  assert.match(program.terms.payout.value,/Five profitable days/)
  assert.deepEqual(attemptCost('top-one-futures','$50K').totals,[228,267,306])
  assert.match(render(mod.root+'top-one-futures/'),/\$263/)
})
test('offer sources, expiry and firm-level separation',async()=>{
  const {dealData}=await server.ssrLoadModule('/src/components/trading/fundedDeals.ts')
  const info=dealData(undefined,'2026-12-30')
  assert.equal(info.firms.length,fundedData().firmCount)
  assert.equal(info.offers.filter(o=>o.propScorer).length,30)
  for(const o of info.offers){
    assert(o.listing||o.official)
    if(o.firmId)assert(info.firms.some(f=>f.firmId===o.firmId))
    if(o.status==='Verified')assert.match(o.official,/^https:\/\//)
    if(!o.official)assert.equal(o.status,'Not verified')
  }
  const byCode=code=>info.offers.find(o=>o.code===code)
  assert.equal(byCode('2BILLION25').status,'Expired')
  assert.equal(byCode('BF40').status,'Expired')
  assert.equal(byCode('CLUB').status,byCode('CLUB').confirmation==='ended'?'Expired':byCode('CLUB').checkedAt>'2026-12-30'?'Not verified':byCode('CLUB').confirmation==='review'&&(!byCode('CLUB').lastAttemptAt||byCode('CLUB').lastAttemptAt<='2026-12-30')?'Previously verified':'Verified')
  assert.equal(byCode('LEGACY5PACK').status,'Not verified')
  const club=byCode('CLUB')
  const after=dealData(undefined,new Date(Math.max(Date.parse('2027-01-07'),Date.parse(club.checkedAt)+7*86400000)).toISOString().slice(0,10))
  assert.equal(after.offers.find(o=>o.code==='CLUB').status,club.confirmation==='ended'?'Expired':'Previously verified')
  assert.equal(after.offers.find(o=>o.code==='ALPHA20').status,'Expired')
  const only=fundedData(select({query:'Topstep'})).deals.offers
  assert(only.length&&only.every(o=>o.firmId==='topstep'))
})
test('five questions resolve to dated terms in HTML and the public JSON feed',()=>{
  const feed=fundedData()
  const html=render(mod.root)
  assert.equal(feed.programCount,programs.length)
  assert.equal(feed.firmCount,routes.length)
  assert.equal(features.length,5)
  for(const [key,,question] of features){
    assert.equal(parseRequest(question).topic,key)
    assert(html.includes(question))
    assert(feed.programs.some(r=>r.answerFields[key]))
  }
  for(const r of feed.programs){
    assert.deepEqual(r.unconfirmedFields,Object.keys(r.terms).filter(k=>!r.terms[k]))
    assert.equal(Object.keys(r.terms).length,allFields.length)
    for(const k of Object.values(r.answerFields))if(k){
      assert.match(r.terms[k].checkedAt,/^\d{4}-\d\d-\d\d$/)
      assert(html.includes(r.terms[k].source.replaceAll('&','&amp;')))
    }
  }
  const item=id=>feed.programs.find(p=>p.programId===id)
  assert.equal(item('apex-trader-funding').answerFields.zero,'activationOption')
  assert.equal(item('topstep').answerFields.zero,'activationOption')
  assert.equal(item('my-funded-futures').answerFields.zero,'activation')
  assert.equal(item('fundednext').answerFields.instant,null)
  assert.equal(item('fundednext-instant').answerFields.instant,'evaluation')
  assert.equal(item('goat-instant').answerFields.instant,'evaluation')
  assert.equal(item('goat-instant').terms.activation,null)
  assert.equal(item('tradeify').answerFields.copying,'copying')
  assert.match(item('tradeify').terms.copying.value,/accounts you own/)
  assert.equal(item('upcomers-futures').answerFields.copying,null)
})
test('profile, JSON and budget results agree on pricing, missing rules and legacy plans',()=>{
  const data=fundedData().programs
  const item=id=>data.find(p=>p.programId===id)
  const complete=new Set(select({core:true}).map(p=>p.id))
  for(const r of data){
    assert.equal(r.coreTerms,complete.has(r.programId))
    assert.equal(r.coreTerms,!r.coreGaps.length)
    for(const q of r.tierQuotes){
      assert.equal(q.source,r.terms.fee.source)
      assert.equal(q.checkedAt,r.terms.fee.checkedAt)
      assert(!/^(from|approx)/i.test(q.quote))
      assert.match(q.quote,/^[$€£]\d/)
    }
  }
  assert.match(item('qt-funded').tierQuotes.find(t=>t.size==='$50K').quote,/^\$325 /)
  assert.match(item('instant-funding').tierQuotes.find(t=>t.size==='$50K').quote,/^\$284 /)
  for(const [id,amount] of [['aquafunded',302.47],['for-traders',359],['ment-funding',450],['top-one-trader',435]]){
    const r=item(id)
    assert.equal(parseFloat(r.tierQuotes.find(t=>t.size==='$50K').quote.slice(1)),amount)
    assert(select({size:'$50K',core:true}).some(p=>p.id===id))
  }
  for(const id of ['goat-funded-trader','moneta-funded','atlas-funded','fundingpips','ftuk']){
    assert.deepEqual(item(id).tierQuotes,[])
    assert.equal(attemptCost(id,'$50K'),null)
  }
  assert.equal(item('ftuk').newPurchases,false)
  assert.match(render(mod.root+'ftuk/'),/existing accounts only/)
  assert(!guideRows(guideByKey('forex')).some(p=>p.id==='ftuk'))
  const fit=shortlist(programs,{size:'',market:'Forex/CFD',attempts:1})
  assert(!fit.unpriced.some(p=>p.id==='ftuk'))
  assert(!fit.eligible.some(x=>x.p.id==='ftuk'))
})
test('name changes, payout conditions and permanent breaches are distinguished',()=>{
  const data=fundedData().programs
  const item=id=>data.find(p=>p.programId===id)
  assert.deepEqual(select({query:'Futureify'}).map(p=>p.id).sort(),['fxify-direct','fxify-futures'])
  assert.equal(parseRequest('Can I copy trades on Futureify Direct?').query,'Futureify Direct')
  assert.deepEqual(select({query:'One Phase Clarity'}).map(p=>p.id),['instant-funding'])
  for(const id of ['fxify-direct','fxify-futures','blue-guardian-futures']){
    const rules=item(id).consequences
    assert(rules.some(x=>x.kind==='pause'))
    assert(rules.some(x=>x.kind==='hard'))
  }
  assert.equal(item('fxify-direct').evaluationRequired,false)
  assert.match(item('fxify-direct').terms.target.value,/No evaluation target/)
  assert.equal(item('fxify-futures').evaluationRequired,true)
  assert.match(item('fxify-direct').terms.payout.value,/\$3,000/)
  assert.match(item('tradeify-forge').terms.drawdown.value,/closed balance/i)
  assert.match(item('the5ers-futures').consequences.find(x=>x.kind==='hard').trigger,/14 calendar days/)
})
test('firm and size qualifiers survive natural-language lookups',()=>{
  const match=input=>{
    const {topic,query,size}=parseRequest(input)
    return select({query,size}).filter(p=>featureField(p,topic)).map(p=>p.id)
  }
  assert.deepEqual(match('Top One Futures copy trading'),['top-one-futures'])
  assert.deepEqual(match('FundedNext Stellar Instant'),['fundednext-instant'])
  assert.deepEqual(match('Goat Funded Trader instant funding'),['goat-instant'])
  assert.deepEqual(parseRequest('Topstep $100,000 fees'),{query:'Topstep',topic:'cost',size:'$100K'})
  assert.equal(parseRequest('no activation fees').topic,'zero')
  assert.equal(parseRequest('Which futures accounts accept US traders?').topic,'usFutures')
  assert.equal(parseRequest('Which firms have no evaluation?').topic,'instant')
})
test('EOD questions and drawdown filters include the same priced $50K plans as the guide',()=>{
  const direct=rows=>rows.filter(p=>featureField(p,'zero')==='activation')
  const expected=direct(guideRows(guideByKey('tier'))).filter(p=>p.market==='Futures'&&mod.hasEod(p.id,'$50K'))
  const ids=rows=>rows.map(p=>p.id).sort()
  const filtered=select({market:'Futures',size:'$50K',drawdown:'end-of-day'})
  for(const label of ['EOD','end of day','end-of-day','E.O.D.']){
    const {topic,query,size}=parseRequest('$50K futures, '+label+' drawdown, no activation fee')
    assert.equal(topic,'zero')
    const results=select({query,size})
    assert.deepEqual(ids(results),ids(filtered))
    assert.deepEqual(ids(direct(results).filter(p=>/^\$\d/.test(quoteFor(p.id,size)))),ids(expected))
  }
  for(const id of ['alpha-futures','tradeify','brightfunded-futures','my-funded-futures','blueberry-futures','tradeday'])assert(ids(expected).includes(id),id)
  assert(!ids(expected).includes('topstep'))
  assert(!select({query:'EOD'}).some(p=>p.id==='elite-trader-funding'))
  assert(!select({query:'EOD',size:'$200K'}).some(p=>p.id==='blusky-trading'))
  assert.equal(select({query:'Apex EOD'})[0].id,'apex-eod')
})
test('Topstep $50K guide, cost scenarios and export use consistent rules',()=>{
  const html=render(mod.root+'topstep/')
  const record=fundedData(select({query:'Topstep'})).programs[0]
  assert(html.includes('55%')&&html.includes('$2,000 base cap'))
  assert.match(record.terms.consistency.value,/55%/)
  assert(record.consequences.some(r=>r.trigger.includes('55%')&&r.result.includes('0.55')))
  assert.equal(record.pricing.options[0].standard,49)
  assert.equal(record.pricing.options[0].noActivation,95)
  assert.equal(validScenario({...initialScenario,months:4}).months,4)
  assert.equal(validScenario({...initialScenario,months:42}).months,1)
})
test('one route per firm and an official source for each recorded term',()=>{
  assert.equal(mod.firmCount(programs),routes.length)
  assert.equal(new Set(routes.map(r=>r.path)).size,routes.length)
  assert.equal(new Set(programs.map(p=>p.id)).size,programs.length)
  assert.deepEqual(programs.map(p=>p.id).sort(),Object.keys(research).sort())
  for(const p of programs){
    assert(routes.some(r=>r.path===mod.root+p.companyId+'/'),p.id)
    assert(programs.some(r=>r.id===p.companyId&&r.companyId===r.id))
    assert(research[p.id].plan)
    for(const [field,m] of Object.entries(research[p.id].metrics)){
      assert(allFields.some(([f])=>field===f))
      assert(m.value.trim())
      assert.equal(new URL(m.source).protocol,'https:')
      assert.match(mod.reviewed(p.id,field),/^\d{4}-\d{2}-\d{2}$/)
    }
  }
})
test('all firm pages render with dated sources and every program anchor',()=>{
  for(const r of routes){
    const html=render(r.path)
    assert(r.metaTitle&&r.description)
    assert.equal((html.match(/<h1/g)||[]).length,1)
    assert.match(html,/Source ↗/)
    const metadata=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])
    assert.equal(metadata.url,'https://tradingninvestment.com'+r.path)
    assert.equal(metadata.name,r.metaTitle)
    assert(html.includes('id="fa-references"'))
    for(const p of programs.filter(p=>r.path===mod.root+p.companyId+'/')){
      assert(html.includes('id="program-'+p.id+'"'), p.id)
      assert(html.includes('id="'+p.id+'-example"'),p.id)
      for(const m of Object.values(research[p.id].metrics))assert(metadata.citation.includes(m.source))
    }
  }
})
test('each plan has an individual explanation with relevant sources and valid cross-references',()=>{
  assert.deepEqual(Object.keys(notes).sort(),programs.map(p=>p.id).sort())
  assert.equal(new Set(Object.values(notes).map(x=>x.question)).size,programs.length)
  for(const p of programs){
    const {question,answer,fields,also=[]}=notes[p.id]
    assert(question.endsWith('?')&&answer.length>100)
    assert(fields.length>=2)
    for(const f of fields)assert(research[p.id].metrics[f]?.source,p.id+' '+f)
    for(const id of also)assert(programs.some(q=>q.id===id&&q.companyId===p.companyId))
  }
})
test('risk bars use comparable units, never a payout target or an ambiguous option',()=>{
  assert.equal(evaluationScale('lucid-trading').target,3000)
  assert.equal(evaluationScale('lucid-trading').limit,2000)
  assert.equal(evaluationScale('fundednext').target,8)
  assert.equal(evaluationScale('bem-funding').target,9)
  for(const id of ['for-traders','upcomers-futures','axi-select','top-one-futures','hola-prime'])assert.equal(evaluationScale(id),null)
})
test('directory renders one dot and one profile link per program',()=>{
  const html=render(mod.root)
  assert.equal((html.match(/class="fa-record"/g)||[]).length,programs.length)
  const ring=html.match(/<svg class="dots".*?<\/svg>/s)?.[0]
  assert.equal((ring?.match(/<circle /g)||[]).length,programs.length)
  for(const p of programs)assert(html.includes(mod.hrefFor(p)))
  assert.equal(mod.sections.reduce((n,[evaluation])=>n+select({evaluation}).length,0),programs.length)
  assert.equal(mod.markets.slice(1).reduce((n,market)=>n+select({market}).length,0),programs.length)
})
test('each program has labeled terms, a comparison action and a separately explained activation cost',()=>{
  const html=render(mod.root)
  const cards=[...html.matchAll(/<article class="fa-record" id="row-([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)]
  assert.equal(cards.length,programs.length)
  for(const [,id,card] of cards){
    assert.deepEqual(Array.from(card.matchAll(/<dt>([^<]+)<\/dt>/g),m=>m[1]),['Entry fee','Profit target','Maximum loss','Your profit share'],id)
    assert(card.includes('Add to comparison – ')&&card.includes('Details for '),id)
    assert(!card.includes('undefined')&&!card.includes('NaN'),id)
  }
  const example=cards.find(([,id])=>id==='topstep')[2].replace(/<[^>]+>/g,'')
  assert(example.includes('If you pass in month 1')&&example.includes('$49 entry + $149 activation = $198'))
})
test('combined filters and aliases preserve quoted sizes and omit unpriced entries',()=>{
  assert.deepEqual(select({query:'lucid FLEX',market:'Futures',split:'90',size:'$50K'}).map(p=>p.id),['lucid-trading'])
  assert.equal(select({query:'lucid',fee:'200'}).length,1)
  assert.equal(select({query:'lucid',fee:'priced'}).length,1)
  assert.equal(select({currency:'€',fee:'priced'}).length,select({currency:'€'}).length)
  assert.equal(select({currency:'€',fee:'500'}).length,0)
  assert.equal(select({query:'topstep',billing:'month',currency:'$',size:'$50K',fee:'100'}).length,1)
  assert.equal(select({query:'tradeify',market:'Forex/CFD',fresh:true})[0].id,'tradeify-fx')
  assert.equal(select({query:'tradeify',market:'Futures',fee:'170'}).length,0)
  assert.equal(select({query:'tradeify',market:'Futures',fee:'200'}).length,1)
  assert.equal(select({query:'---unknown program---'}).length,0)
  assert.equal(select({fresh:true}).length,programs.filter(p=>p.addedAt).length)
})
test('drawdown floors only follow the open high on an intraday trail',()=>{
  const results=firstSession(1600,500)
  assert.equal(results.length,5)
  assert.equal(results.find(r=>r.id==='apex-trader-funding').gap,-100)
  assert.equal(results.find(r=>r.id==='uprofit').gap,500)
  assert.equal(results.find(r=>r.id==='topstep').gap,1500)
  assert.equal(firstSession(0,1000).filter(r=>r.gap<=0).length,1)
  assert.equal(firstSession(0,2000).filter(r=>r.gap<=0).length,5)
  assert.equal(firstSession(0,0).filter(r=>r.gap<=0).length,0)
  assert.throws(()=>firstSession(3500,0))
})
test('compare equivalent monthly $50K quotes and only one activation',()=>{
  const rows=paymentCosts(1)
  assert.equal(rows.length,8)
  assert(!rows.some(r=>r.id==='tradeday'))
  assert.match(quoteFor('tradeday','$50K'),/^\$248 one-time list/)
  assert(!render(mod.root+'tradeday/').includes('next paid renewal'))
  assert.equal(rows.find(r=>r.name==='Topstep Standard').total,198)
  assert.equal(rows.find(r=>r.name==='Take Profit Trader EOD').total,339)
  assert.equal(paymentCosts(2).find(r=>r.id==='take-profit-trader').total,548)
  assert(guideRows(guideByKey('daily')).some(row=>row.id==='take-profit-trader'))
  assert(render(mod.root+'take-profit-trader/').includes('$339'))
  const topstep=n=>paymentCosts(n).filter(r=>r.id==='topstep').map(r=>[r.name,r.total])
  assert.deepEqual(topstep(3),[['Topstep No Activation',285],['Topstep Standard',296]])
  assert.deepEqual(topstep(4),[['Topstep Standard',345],['Topstep No Activation',380]])
  assert.throws(()=>paymentCosts(0))
})

const {rulesFor,dailyOutcome,quoteFor,kinds,featured}=await server.ssrLoadModule('/src/components/trading/fundedRules.ts')
test('all recorded consequences have dated sources in the firm HTML',()=>{
  for (const route of routes) {
    const html=render(route.path)
    const metadata=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])
    for(const {id,companyId} of programs.filter(p=>route.path===mod.root+p.companyId+'/')){
      assert(html.includes('id="rules-'+id+'"'),companyId)
      assert(rulesFor(id).length>0,id)
      for(const r of rulesFor(id)){
        assert(Object.hasOwn(kinds,r.kind),id)
        assert(r.stage.trim()&&r.trigger.trim()&&r.result.trim(),id)
        assert.equal(new URL(r.source).protocol,'https:')
        assert.match(r.checkedAt,/^\d{4}-\d{2}-\d{2}$/)
        assert(html.includes('datetime="'+r.checkedAt+'"')||html.includes('dateTime="'+r.checkedAt+'"'),id)
        assert(metadata.citation.includes(r.source),id)
      }
    }
  }
})
test('purchase cost filters use the selected size, including multiple quoted sizes',()=>{
  assert.equal(select({query:'topstep',size:'$150K',fee:'100'}).length,0)
  assert.equal(select({query:'topstep',size:'$150K',fee:'200'}).length,1)
  assert.match(quoteFor('maven-trading','$50K'),/^\$220 /)
  assert.match(quoteFor('city-traders-imperium','$50K'),/^\$329 /)
  assert(!select({billing:'month'}).some(p=>p.id==='ylos-trading'))
})
test('outcome filters never infer a strike, pause or failure from missing penalties',()=>{
  for(const rule of Object.keys(kinds))assert.deepEqual(select({rule}),programs.filter(p=>rulesFor(p.id).some(r=>r.kind===rule)))
  assert.deepEqual(mod.orderPrograms(programs,'directory').slice(0,featured.length).map(p=>p.id),featured)
  for(const id of featured)assert(rulesFor(id).some(r=>r.kind==='hard'||r.kind==='pause'))
  assert.deepEqual([49999,50000,50001].map(dailyOutcome),['hard','pause','pause'])
})
test('funded scanner, firm profiles and both brokerage tools have direct paths between them',async()=>{
  const {AccountPaths,AccountQuestions}=await server.ssrLoadModule('/src/components/trading/AccountPaths.tsx')
  const directory=render(mod.root)
  assert(directory.includes('<h1>Funded Account Scanner</h1>'))
  const paths=[mod.root,'/trading/brokerage/regular/','/trading/brokerage/options/']
  for(const path of paths){
    const tabs=renderToStaticMarkup(createElement(AccountPaths,{path}))
    const prompts=renderToStaticMarkup(createElement(AccountQuestions,{path}))
    assert.equal((tabs.match(/aria-current="page"/g)||[]).length,1)
    for(const target of paths){
      const link='href="'+target+'"'
      assert(tabs.includes(link)&&directory.includes(link)&&render(mod.root+'topstep/').includes(link))
      assert.equal(prompts.includes(link),target!==path)
    }
  }
})

test('the coverage shortcut requires a numeric quote, limits, a target, payout and failure terms',()=>{
  for(const size of ['','$50K','$150K']){
    const matches=select({size,core:true})
    assert(matches.some(p=>p.id==='topstep'))
    assert.equal(matches.some(p=>p.id==='lucid-trading'),size!=='$150K')
    for(const {id} of matches){
      assert.match(quoteFor(id,size),/^(?:from |approx\. )?[$€£]\d/i)
      for(const k of ['maxLoss','drawdown','target','payout','split'])assert(research[id].metrics[k])
      assert(rulesFor(id).some(r=>r.kind==='hard'))
    }
  }
})

test('featured guides cover the five requested payout brands and link to indexable firm routes',()=>{
  const html=render(mod.root)
  const sitemap=fs.readFileSync('public/sitemap.xml','utf8')
  const area=html.split('id="featured-guides"')[1].split('</section>')[0]
  assert.equal(new Set(featured).size,12)
  assert.equal((area.match(/id="featured-/g)??[]).length,featured.length)
  const feed=fundedData()
  for(const id of ['tradeify','fundednext','my-funded-futures','fundingpips','the5ers']){
    assert(featured.includes(id))
    const program=feed.programs.find(p=>p.programId===id)
    assert(program.featuredFirm&&program.payoutRecordId)
    assert(render(mod.root+id+'/').includes('id="'+id+'-example"'))
  }
  assert(!area.includes('#rules-'))
  for(const id of featured){
    const path=mod.root+id+'/'
    const url='https://tradingninvestment.com'+path
    assert(routes.some(r=>r.path===path),id)
    assert(sitemap.includes('<loc>'+url+'</loc>'),id)
    assert(area.includes('href="'+path+'"'),id)
    const body=render(path)
    assert(body.includes('Back to scanner')&&body.includes('data-scanner-home="" href="'+mod.root+'"'),id)
    assert(body.includes('aria-label="Scanner home"')&&body.includes('aria-label="Jump to a scanner section"'),id)
    assert(body.includes('aria-label="Guide navigation"'),id)
    assert(body.includes('"url":"'+url+'"'),id)
  }
})
test('multi-plan guides keep plan and question content in static HTML',()=>{
  const html=render(mod.root+'ftmo/')
  for(const id of ['ftmo','ftmo-futures','ftmo-one']){
    assert(html.includes('href="#program-'+id+'"'))
    assert(html.includes('id="program-'+id+'"'))
    for(const key of ['trade','loss','pay','cost','pass','access'])assert(html.includes('id="rules-'+id+'-'+key+'"'))
  }
  assert(html.includes('id="fa-references"'))
  assert(html.includes('aria-label="Next guide, Topstep"'))
})

test('firm review links, dated examples and machine-readable calculations agree',()=>{
  const expected={
    ftuk:['$1,250','$500','$0'],
    'e8-markets':['$3,000','$4,000','$5,000'],
    'for-traders':['$760','$380','$1,520'],
    'lux-trading-firm':['1.67×','2.00×','2.50×'],
    funderpro:['$500','$250'],
  }
  const hub=render(mod.root)
  for(const [slug,answers] of Object.entries(expected)){
    const path=mod.root+slug+'/'
    const page=render(path)
    const data=pageData(path),review=data.editorialReview
    assert(hub.includes('id="review-link-'+slug+'" href="'+path+'"'),slug)
    assert(page.includes('id="review-question"')&&page.includes('>'+answers[0]+'</strong>'),slug)
    assert.deepEqual(review.cases.map(c=>c.answer),answers)
    assert(data.programs.some(p=>p.programId===review.plan&&p.newPurchases!==false))
    assert.equal(review.url,'https://tradingninvestment.com'+path)
    for(const [,url] of review.sources)assert(page.includes('href="'+url+'"')&&url.startsWith('https://'))
    assert(page.includes('href="'+mod.root+review.related+'/"'))
    assert(review.cases.every((item,i)=>item.url===review.url+'?example='+(i+1)+'#review'))
  }
})

test('scanner verification uses the same records, observation dates and counts as the feeds',()=>{
  const data=pageData(mod.root), verification=data.verification
  const entries=data.programs.flatMap(p=>Object.values(p.terms).filter(Boolean))
  const rules=data.programs.flatMap(p=>p.consequences)
  const sources=[...rules,...entries]
  const {counts,sections}=verification
  assert.equal(counts.terms,entries.length)
  assert.equal(counts.corePlans,data.programs.filter(p=>p.coreTerms).length)
  assert.equal(counts.outcomes,rules.length)
  assert.equal(counts.sourceUrls,new Set(sources.map(s=>s.source)).size)
  assert.equal(counts.linkedPlans,data.programs.filter(p=>p.payoutRecordId).length)
  assert.equal(counts.linkedFirms,new Set(data.programs.filter(p=>p.payoutRecordId).map(p=>p.firmId)).size)
  const dates=sources.map(s=>s.checkedAt).sort()
  assert.deepEqual(sections.find(s=>s.id==='terms').dates,{from:dates[0],through:dates.at(-1)})
  assert.equal(sections.find(s=>s.id==='catalog').dates.through,data.accountCatalog.asOf)
  assert.equal(sections.find(s=>s.id==='payouts').dates.through,data.trackedPayouts.asOf.slice(0,10))
  for(const w of verification.payoutWindows){
    const matched=w.period==='all'?data.trackedPayouts.records:data.trackedPayouts.recentWindows.find(p=>p.period===w.period).records.filter(r=>r.totals)
    assert.equal(matched.length,w.count)
  }
  const page=render(mod.root)
  assert.equal((page.match(/id="fa-methodology"/g)??[]).length,1)
  for(const s of sections){
    assert(s.sources.length&&s.sources.every(x=>new URL(x.url).protocol==='https:'))
    assert(page.includes('id="verify-'+s.id+'"')&&page.includes(s.question))
  }
  assert(!render(mod.root+'ftuk/').includes('id="scanner-data"'))
  assert.equal(pageData(mod.root+'ftuk/').verification.firmId,'ftuk')
})

test('firm verification follows the guide, even for partial coverage and shared listings',()=>{
  for(const {path} of routes){
    const d=pageData(path),v=d.verification
    const rows=d.programs.flatMap(p=>Object.values(p.terms).filter(Boolean))
    const rules=d.programs.flatMap(p=>p.consequences)
    const records=[...rows,...rules]
    const sections=Object.fromEntries(v.sections.map(s=>[s.id,s]))
    assert.equal(v.firmId,d.programs[0].firmId)
    assert.equal(v.sections.length,7)
    assert.match(sections.payouts.sourceLabel,/^Payout Junction/)
    assert(v.sections.filter(s=>s.id!=='payouts').every(s=>!s.sourceLabel.includes('Payout Junction')&&s.sources.every(x=>!x.url.includes('payoutjunction.com'))))
    for(const row of records)assert(row.sourceName&&row.sourceName!=='Payout Junction',path)
    for(const p of d.programs){
      const plan=v.payoutRules.find(r=>r.programId===p.programId)
      assert.equal(plan.plan,p.plan)
      for(const key of ['split','payout','payoutLimits']){
        const field=plan.items.find(i=>i.field===key)
        const term=p.terms[key]
        if(!term){assert.equal(field,undefined);continue}
        assert.equal(field.value,term.value)
        assert.equal(field.sourceName,term.sourceName)
        assert.equal(field.source,term.source)
        assert.equal(field.checkedAt,term.checkedAt)
        assert(sections['payout-rules'].sourceLabel.includes(term.sourceName))
      }
    }
    assert.equal(v.counts.terms,rows.length)
    assert.equal(v.counts.outcomes,rules.length)
    assert.equal(v.counts.sourceUrls,new Set(records.map(r=>r.source)).size)
    assert.equal(v.counts.costs,d.programs.flatMap(p=>p.attemptCosts).length)
    assert.equal(v.counts.linkedPlans,d.programs.filter(p=>p.payoutRecordId).length)
    assert.equal(v.counts.listings,new Set(d.programs.map(p=>p.payoutRecordId).filter(Boolean)).size)
    assert.equal(v.counts.scoredProfiles,d.customerReviews.records.filter(r=>r.score!==null).length)
    assert.equal(v.counts.offers,d.deals.offers.length)
    assert.equal(v.counts.offerCounts.verified,d.deals.offers.filter(o=>o.status==='Verified').length)
    assert.equal(Object.values(v.counts.offerCounts).reduce((a,b)=>a+b,0),d.deals.offers.length)
    assert.equal(sections.terms.dates.through,records.map(t=>t.checkedAt).sort().at(-1))
    assert.equal(sections.deals.dates.through,d.deals.offers.map(o=>o.checkedAt).sort().at(-1)??null)
    assert.equal(sections.reviews.dates.through,d.customerReviews.records.flatMap(r=>r.sources.map(s=>s.snapshot)).filter(Boolean).sort().at(-1)??null)
    for(const w of v.payoutWindows){
      const window=w.period==='all'?d.trackedPayouts:d.trackedPayouts.recentWindows.find(r=>r.period===w.period)
      assert.equal(w.count,window.records.filter(r=>w.period==='all'||r.totals).length)
      assert.equal(w.asOf,window.asOf)
    }
    for(const rec of d.trackedPayouts.records){
      assert(sections.payouts.sources.some(x=>x.url===rec.profile))
      assert.equal(sections.payouts.method.filter(m=>m.startsWith(rec.brand+' · ')).length,1)
    }
    if(!v.counts.listings)assert.equal(sections.payouts.coverage,'No matching listing')
    if(!v.counts.offers)assert.equal(sections.deals.coverage,'No offers on file')
    for(const offer of d.deals.offers){
      assert.equal(offer.firmId,v.firmId)
      assert.equal(offer.officialSourceName,offer.official?offer.brand:null)
      assert.equal(offer.listingSourceName,offer.listing?'PropScorer':null)
      for(const label of [offer.officialSourceName,offer.listingSourceName].filter(Boolean))assert(sections.deals.sourceLabel.includes(label))
      for(const url of [offer.official,offer.listing].filter(Boolean))assert(sections.deals.sources.some(s=>s.url===url))
    }
    assert(!/\b(?:NaN|undefined)\b|\[object Object\]/.test(JSON.stringify(v)),path)
  }
})

test('a firm and its market-specific programs keep the correct source names',()=>{
  const lookup=id=>pageData(mod.root+id+'/').verification
  const rules=lookup('ftuk').payoutRules
  assert(rules.find(p=>p.programId==='ftuk-futures').items.every(t=>t.sourceName==='FTUK Futures'))
  assert(rules.find(p=>p.programId==='ftuk').items.every(t=>t.sourceName==='FTUK'))
  for(const [id,name] of [['axi-select','Axi Select'],['darwinex-zero','Darwinex Zero']]){
    assert.equal(lookup(id).sections.find(s=>s.id==='terms').sourceLabel,name)
  }
})

test('guide payouts match the public data by listing, window and selected plan',async()=>{
  const {GuideTransfers}=await server.ssrLoadModule('/src/components/trading/FirmTransfers.tsx')
  const rootData=pageData(mod.root)
  const featured=rootData.programs.filter(p=>p.featuredFirm)
  assert.equal(featured.length,24)
  assert.equal(featured.filter(p=>p.payoutRecordId).length,16)
  for(const id of new Set(programs.map(p=>p.companyId))){
    const path=mod.root+id+'/', data=pageData(path).trackedPayouts
    const family=programs.filter(p=>p.companyId===id)
    const html=render(path)
    assert.equal((html.match(/data-payout-record="/g)??[]).length,data.records.length,id)
    assert(html.includes('class="fa-jump-pay"'),id)
    assert.equal(html.includes('data-payout-status="unmatched"'),data.records.length===0,id)
    for(const p of family){
      const card=renderToStaticMarkup(createElement(GuideTransfers,{family,active:p.id}))
      const r=data.records.find(r=>r.programIds.includes(p.id))
      const payTopic=html.split('id="rules-'+p.id+'-pay"')[1].split('</details>')[0]
      assert(payTopic.includes('class="fa-payout-inline"'),p.id)
      if(r){
        assert(payTopic.includes('href="#payouts-'+p.id+'"')&&html.includes('id="payouts-'+p.id+'"'),p.id)
        const recent=payoutPeriod(r,'30d')??r
        assert(payTopic.includes('$'+recent.totalUSD.toLocaleString('en-US'))&&payTopic.includes(recent.transactions.toLocaleString('en-US')+' wallet transfers'),p.id)
      }else assert(payTopic.includes('Payout history unavailable'),p.id)
      assert.equal((card.match(/data-payout-record="/g)??[]).length,r?1:0,p.id)
      if(!r){
        assert(card.includes('Payout history unavailable')&&!card.includes('$0'),p.id)
        continue
      }
      assert(card.includes('data-payout-record="'+r.id+'"')&&card.includes('href="'+r.profile+'"'),p.id)
      assert(card.includes('view=payouts&amp;trend='+r.id))
      assert(card.includes('$'+r.totalUSD.toLocaleString('en-US')))
      for(const w of data.recentWindows){
        const totals=w.records.find(v=>v.id===r.id).totals
        const cell=card.split('data-payout-window="'+w.period+'"')[1].split('</div>')[0]
        assert(card.includes(w.asOf))
        if(!totals)assert(cell.includes('Unavailable')&&!cell.includes('href='))
        else assert(cell.includes('$'+totals.totalUSD.toLocaleString('en-US'))&&cell.includes(totals.transactions.toLocaleString('en-US')+' transfer')&&cell.includes('period='+w.period))
      }
    }
  }
})

test('funded scenarios have restorable URLs and matching initial HTML results',async()=>{
  const {guideExample}=await server.ssrLoadModule('/src/components/trading/fundedScenarios.ts')
  const {budgetExample}=await server.ssrLoadModule('/src/components/trading/BudgetLens.tsx')
  const programs=JSON.parse(fs.readFileSync('src/components/trading/funded-programs.json','utf8'))
  for(const slug of ['', '50k-funded-trading-accounts/', 'prop-firms-with-no-activation-fee/', 'take-profit-trader/', 'eod-drawdown-prop-firms/']){
    const path=mod.root+slug
    const scenario=slug?guideExample(path):{...budgetExample(programs),key:'budget'}
    const html=render(path)
    assert.ok(html.includes('data-tni-calculators="'+scenario.key+'"'),path)
    const target=slug?'example-'+scenario.key:'fa-response'
    const query=new URLSearchParams(scenario.inputs).toString().replaceAll('&','&amp;')
    assert.ok(html.includes('href="'+path+'?'+query+'#'+target+'"'),path)
    assert.ok(html.includes('id="'+target+'"'),path)
    assert.ok(html.includes('data-tni-result="'+scenario.key+'">'+scenario.result+'</output>'),path)
    if(scenario.key==='floor')assert.equal(scenario.result,'The EOD trail leaves $1,500 more room at this close.')
    if(scenario.key==='daily')assert.equal(scenario.result,'Reset required')
    if(scenario.key==='fees')assert.equal(scenario.result,'Standard $394 · No activation $475')
  }
})

test('an unsuccessful check immediately removes verification but preserves the last confirmed date',async()=>{
  const {reviewOffers}=await import('../funded-sources.mjs')
  const {dealStatus,offerCaveat}=await server.ssrLoadModule('/src/components/trading/fundedDeals.ts')
  const old={checkedAt:'2027-01-02',offers:[{official:'https://example.org/offer',brand:'Test',code:'ONE',detail:'First purchase',endsOn:null,confirmation:'confirmed'}]}
  const item=old.offers[0]
  const pending={...item,snapshot:'2027-01-02',status:'review',reason:'Unavailable'}
  const first=reviewOffers(old,[pending],pending.snapshot)
  assert.equal(first.offers[0].checkedAt,old.checkedAt)
  assert.equal(first.offers[0].checkIssue,'unavailable')
  const retry=reviewOffers(first,[{...pending,snapshot:'2027-01-03',reason:'Exact terms need review'}],'2027-01-03')
  assert.equal(retry.offers[0].lastAttemptAt,'2027-01-03')
  assert.equal(retry.offers[0].checkedAt,'2027-01-02')
  assert.equal(retry.offers[0].checkIssue,'terms')
  for(const data of [first,retry]){
    const o=data.offers[0],status=dealStatus(o,o.lastAttemptAt)
    assert.equal(status,'Previously verified')
    assert.match(offerCaveat({...o,status}),/couldn’t/)
  }
  assert.throws(()=>reviewOffers(retry,[{...pending,status:'confirmed'}],'2027-01-03'),/Stale/)
  const renewed=reviewOffers(retry,[{...item,status:'confirmed',snapshot:'2027-01-04'}],'2027-01-04').offers[0]
  assert.equal(renewed.checkedAt,'2027-01-04')
  assert.equal(renewed.lastAttemptAt,undefined)
  assert.equal(renewed.checkIssue,undefined)
  assert.equal(dealStatus(renewed,'2027-01-04'),'Verified')
  assert.equal(dealStatus(renewed,'2027-01-11'),'Previously verified')
  assert.equal(dealStatus({...renewed,endsOn:'2027-01-10'},'2027-01-11'),'Expired')
  assert.equal(dealStatus({...renewed,official:null},'2027-01-11'),'Not verified')
})
test('offer exports keep failed attempts distinct from successful matches',async()=>{
  const {dealData}=await server.ssrLoadModule('/src/components/trading/fundedDeals.ts')
  const data=dealData()
  for(const offer of data.offers){
    if(!offer.official)assert.equal(offer.lastConfirmedAt,null)
    if(!offer.lastAttemptAt)continue
    assert(offer.lastAttemptAt>=offer.checkedAt)
    assert.equal(offer.lastConfirmedAt,offer.checkedAt)
    assert(['Previously verified','Expired'].includes(offer.status))
    assert(['unavailable','terms'].includes(offer.checkIssue))
  }
})
test('firm evidence precedes directories without splicing fees or choosing an unconfirmed winner',async()=>{
  const {listedFee,feeSources,FeeEvidence}=await server.ssrLoadModule('/src/components/trading/FeeEvidence.tsx')
  const q={provider:'mint',source:'https://example.org/one',price:150,activation:49,currency:'USD',billing:'one-time',date:'2027-01-01'}
  const row={...q,status:'conflict',checks:[{...q,source:'https://example.org/two',provider:'vs',billing:'monthly',price:180,activation:0,match:false}]}
  for(const k of ['price','activation','billing'])assert.equal(listedFee(row,k),'Varies')
  const before=JSON.stringify(row)
  const firm={...q,provider:'tni',date:'2026-12-31',source:'https://example.org/firm',price:165,activation:null,match:false}
  const full={...row,checks:[...row.checks,firm]}
  assert.equal(feeSources(full)[0],firm)
  assert.equal(listedFee(full,'price'),'$165')
  assert.equal(listedFee(full,'activation'),'Unknown')
  const html=renderToStaticMarkup(createElement(FeeEvidence,{row:full}))
  assert(html.indexOf(firm.source)<html.indexOf(q.source))
  for(const q of feeSources(full))assert(html.includes(q.source))
  assert.match(html,/One time/);assert.match(html,/Monthly/);assert.match(html,/Unknown/)
  assert.equal(JSON.stringify(row),before)
})
