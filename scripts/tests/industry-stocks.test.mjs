import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {buildReturns} from '../refresh-stock-returns.mjs'
import {refreshIndustryStocks} from '../refresh-industry-stocks.mjs'

const server=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=path=>server.ssrLoadModule('/src/'+path)
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8').replaceAll('\r','')
const json=path=>JSON.parse(read(path))
const {industryConfig}=await load('research/annual-returns/industryStocks.ts')
const {annualDataLinks}=await load('research/annual-returns/annualDataLinks.ts')
const {industryCard}=await load('../scripts/industry-card.ts')
const {tradingRanges,crossovers,cupBreakouts}=await load('research/annual-returns/tradingLab.ts')
const {compareAssets}=await load('research/leveraged-etf/tqqqHub.ts')
const {replay}=await load('research/leveraged-etf/tqqqStrategies.ts')
const {default:research}=await load('research/unhStudy.ts')
const {default:Page}=await load('pages/UNHReturnsPage.tsx')
const config=industryConfig('UNH')
const set=json('src/performance/generated/stock-UNH.json')
const {story,market,stock,comparison,benchmarks,profile}=research
const html=renderToStaticMarkup(React.createElement(Page,{config,dataset:set.annualReturns,returnMethodsData:set.returnMethods,study:set.study}))

test('UNH case uses matched dates, price extremes and reinvested distributions',()=>{
  const {first,pivot,last,path}=story
  assert.deepEqual([first.date,pivot.date,last.date],['2024-11-11','2025-08-01','2025-12-31'])
  assert.equal(first.price,Math.max(...stock.filter(r=>r.date.startsWith('2024-')).map(r=>r.price)))
  assert.equal(pivot.price,Math.min(...stock.filter(r=>r.date.startsWith('2025-')).map(r=>r.price)))
  for(const row of path) {
    assert.ok(Math.abs(row.totalValue-10000*row.adjusted/first.adjusted)<1e-6)
    assert.ok(Math.abs(row.marketValue-10000*row.spy/first.spy)<1e-6)
    assert.ok(Math.abs(row.sectorValue-10000*row.sector/first.sector)<1e-6)
  }
  assert.deepEqual([pivot.totalValue,pivot.sectorValue,pivot.marketValue,pivot.sectorValue-pivot.totalValue].map(Math.round),[3861,8899,10481,5038])
  assert.ok(last.totalValue<10000&&last.sectorValue>10000)
})
test('UNH image, social settings, research card and HTML report the same balances',()=>{
  const graphic=industryCard(research)
  const cover=json('src/research/publication-settings.json')[config.canonicalPath]
  assert.equal(cover.image,config.seo.socialImage)
  assert.equal(cover.socialImageAlt,profile.alt)
  for(const value of ['$3,861','$8,899','$10,481','$5,038']){
    assert.ok(graphic.includes(value),value)
    assert.ok(html.includes(value),value)
  }
  assert.ok(html.includes('id="unh-study-date"'))
  assert.ok(html.includes('All balances reinvest dividends.'))
})
test('UNH tabs, tools and sources are available in the initial page',()=>{
  assert.equal(config.canonicalPath,'/unh-stock-price-returns-risk-backtests/')
  assert.equal(html.match(/<h1\b/g)?.length,1)
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.deepEqual([...nav.matchAll(/href="#unh-([^"]+)"/g)].map(m=>m[1]),
    ['holdings','price-return','strategy-lab','trading-lab','video','compare','risk','drawdown','recovery'])
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'),id)
  for(const label of ['SPY, DIA, XLV, VHT, IHF, XHS','How much UnitedHealth Group do you own?', 'UNH Strategy Lab examples','TNI Mini Lab','Both labs exclude commissions','See the worst 21-day stretch since 2011','UNH annual returns since 1985','/sp-500-monthly-returns/','/stock-market-historical-returns/','/sp-500-returns/','/nasdaq-historical-annual-returns/'])assert.ok(html.includes(label),label)
  assert.equal(html.match(/prediction-lab\?ticker=UNH/g)?.length,2)
  assert.ok(config.categories.includes('djia')&&config.categories.includes('sp500'))
})
test('UNH quote, chart, annual statistics, CPI dates and CSVs agree',()=>{
  const rows=stock.map(p=>({date:p.date,adjusted:p.unh,close:p.price}))
  const {annual,returns,csv}=buildReturns({ticker:'UNH',name:profile.name,rows},json('src/data/market/stock-cpi.json'))
  assert.deepEqual(set.annualReturns,annual)
  assert.deepEqual(set.returnMethods,returns.data)
  assert.deepEqual(set.study.real,returns.real)
  assert.equal(csv,read('public/data/unh-annual-returns.csv'))
  assert.equal(read('public/data/unh-comparison.csv'),read('src/data/market/unh/peers.csv'))
  assert.equal(comparison.through,set.study.risk.through)
  if(process.env.STOCK_CLOSE)assert.equal(comparison.through,process.env.STOCK_CLOSE)
  const {article,dataset}=annualDataLinks(config,comparison.through)
  assert.equal(article.mainEntity['@id'],dataset['@id'])
  assert.equal(dataset.hasPart.temporalCoverage,comparison.first_date+'/'+comparison.through)
  assert.equal(dataset.hasPart.variableMeasured.length,7)
  for(const part of [dataset,dataset.hasPart])assert.ok(html.includes('href="'+new URL(part.distribution.contentUrl).pathname+'"'))
})
test('seven matching histories, backtest presets and trading signals are usable',()=>{
  const keys=benchmarks.map(f=>f.key)
  assert.deepEqual(keys,['unh','spy','dia','xlv','vht','ihf','xhs'])
  assert.equal(comparison.first_date,'2011-09-29')
  const report=compareAssets(comparison.data,keys,market.rows[0].date,comparison.through,10000)
  assert.equal(report.funds.length,7)
  for(const [i,symbol] of research.symbols.entries()){
    const result=replay(market.sessions,{mix:[0,1,2,3].map(j=>i===j?100:0),start:10000,deposit:0,every:1},false)
    const fund=report.funds.find(f=>f.symbol===symbol)
    assert.ok(Math.abs(fund.value-result.balance)<.001)
    assert.ok(Math.abs(fund.loss-result.worst*100)<1e-8)
  }
  const ranges=tradingRanges(stock.map(r=>[r.date,r.price]),read('src/data/market/unh/ranges.csv'))
  assert.ok(ranges.at(-1).atr>0)
  assert.ok(crossovers(stock.map(p=>p.price),50,200,true).signals.length)
  assert.ok(cupBreakouts(stock.map(p=>p.price)).signals.length)
})
test('the refresh rejects stale, wrong and unconfirmed input before writing',async()=>{
  const {refreshStockBoard}=await import('../refresh-stock-board.mjs')
  for(const spec of json('src/research/annual-returns/industryStocks.json')){
    const folder='src/data/market/'+spec.ticker.toLowerCase()+'/'
    const {through,next}=json(folder+'session.json')
    const cutoff=Date.parse(through+'T00:00:00Z')/1000
    const original=read(folder+'daily.csv')
    const meta={symbol:spec.ticker,instrumentType:'EQUITY',currency:'USD',dataGranularity:'1d',regularMarketTime:cutoff}
    const attempt=overrides=>refreshStockBoard(spec,through,next,cutoff,[through],async()=>({meta:{...meta,...overrides}}))
    await assert.rejects(attempt({symbol:'UN'}),/Incorrect daily series/)
    await assert.rejects(attempt({regularMarketTime:cutoff-1}),/has not confirmed/)
    assert.equal(read(folder+'daily.csv'),original)
  }
  await assert.rejects(refreshIndustryStocks('2020-12-21','2020-12-22',Date.parse('2020-12-21T21:00:00Z')/1000,['2020-12-21']),/stale/)
})

test('the UNH calculator lists ten dated ETF weights, separate from the Dow index',()=>{
  const table=html.split('id="unh-holdings"')[1].split('</section>')[0]
  assert.equal(Object.keys(profile.weights).length,10)
  assert.equal((table.match(/holdings-daily-us-en-/g)||[]).length,10)
  for(const [fund,weight] of Object.entries(profile.weights)) {
    assert.ok(weight>0 && weight<=100)
    const row=table.split('<tr>').find(r=>r.includes('holdings-daily-us-en-'+fund.toLowerCase()+'.xlsx'))
    assert.ok(row, fund)
    assert.ok(row.includes(weight.toFixed(2)+'%'),fund)
    assert.ok(row.includes((weight*100).toLocaleString('en-US',{style:'currency',currency:'USD'})),fund)
  }
  assert.match(profile.weightsAsOf,/^\d{4}-\d{2}-\d{2}$/)
  assert.ok(table.includes('Dow Jones'))
})
test('UNH opens the study card from stock, index and health care lists',async()=>{
  const {getHub,getHubItems,getResearchCompanies}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  for(const path of ['/research/stocks/',...['dow','sp-500'].flatMap(index=>['companies/','sectors/health-care/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(path))
    // Server rendering starts on page one. Check the unfiltered page containing
    // UNH as the directory grows, then search the entire list by ticker.
    const companies=getResearchCompanies(items)
    const position=companies.findIndex(row=>row.symbol==='UNH')
    assert.ok(position>=0,path)
    const offset=Math.floor(position/25)*25
    const pageSymbols=new Set(companies.slice(offset,offset+25).map(row=>row.symbol))
    if(offset){
      const initial=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:path,query:''}))
      assert.ok(initial.includes('aria-label="Company pages"')&&initial.includes('>Next</button>'),path)
    }
    for(const query of ['','UNH']){
      const rows=query||!offset?items:items.filter(row=>pageSymbols.has(row.symbol))
      const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items:rows,context:path,query}))
      assert.ok(list.includes('href="/research/stocks/unh/?from='+encodeURIComponent(path)+'"'),path)
      assert.ok(!list.includes('href="'+config.canonicalPath+'"'),path)
    }
  }
  assert.equal(getHub('/research/stocks/unh/').view,'studies')
  assert.ok(!getHub('/research/stocks/unh/topics/returns/'))
})

test('related research links to stock, ETF and index articles in one step',async()=>{
  const {researchItems}=await load('research/discovery.ts')
  const links=html.split('class="industry-links"')[1].split('</div>')[0]
  const urls=[...links.matchAll(/href="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(urls).size,18)
  for(const url of urls){
    assert.ok(researchItems.some(r=>r.path===url),url)
    assert.notEqual(url,config.canonicalPath)
  }
  assert.equal(urls[0],'/jnj-stock-returns/')
  for(const path of ['tqqq-returns','qqqm-stock','stock-market-historical-returns','100-years-dow-jones-industrial-average-djia-events-history-chart','sp-500-returns','sp-500-monthly-returns']){
    assert.ok(urls.includes('/'+path+'/'),path)
  }
})

test('CVX recovery dates and amounts in the social card match the first recovered closing balances',async()=>{
  const {default:cvx}=await load('research/cvxStudy.ts')
  const {first,pivot,last,path,delay}=cvx.story
  assert.deepEqual([first.date,pivot.date,last.date],['2014-07-24','2017-09-25','2022-01-27'])
  assert.equal(first.price,Math.max(...cvx.stock.filter(r=>r.date.startsWith('2014-')).map(r=>r.price)))
  assert.equal(path.slice(1).find(r=>r.totalValue>=10000).date,pivot.date)
  assert.equal(path.slice(1).find(r=>r.priceValue>=10000).date,last.date)
  assert.equal(delay,1585)
  assert.equal(Math.round(last.totalValue-last.priceValue),3903)
  const graphic=industryCard(cvx)
  for(const text of ['1,159','2,744','1,585','$3,903'])assert.ok(graphic.includes(text),text)
})
test('CVX uses the UNH article layout, with one shared study image and links to its research card',async()=>{
  const {default:Chevron}=await load('pages/CVXReturnsPage.tsx')
  const {getHub,getHubItems}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  const entry=industryConfig('CVX')
  const data=json('src/performance/generated/stock-CVX.json')
  const markup=renderToStaticMarkup(React.createElement(Chevron,{config:entry,dataset:data.annualReturns,returnMethodsData:data.returnMethods,study:data.study}))
  const path=entry.canonicalPath
  assert.equal(path,'/cvx-stock-price-returns-risk-backtests/')
  assert.equal(entry.seo.title,'Chevron Stock (CVX) and the Hidden Power of Reinvested Dividends')
  assert.ok(markup.includes('>'+entry.seo.title+'</h1>'))
  assert.equal(entry.seo.socialTitle,'How did Chevron investors break even four years sooner?')
  const image='/images/social/cvx-study-og.png'
  assert.equal(entry.seo.socialImage,image)
  assert.equal(json('src/research/publication-settings.json')[path].image,image)
  assert.ok(markup.includes('src="'+image+'"'))
  const nav=content=>[...content.split('class="tq-nav"')[1].split('</nav>')[0].matchAll(/href="#\w+-([^"]+)"/g)].map(m=>m[1])
  assert.deepEqual(nav(markup),nav(html))
  for(const [,id] of markup.matchAll(/href="#([^"]+)"/g))assert.ok(markup.includes('id="'+id+'"'),id)
  for(const label of ['SPY, DIA, XLE, VDE, XOP, XES','CVX Strategy Lab examples','TNI Mini Lab','Both labs exclude commissions','/sp-500-monthly-returns/','/stock-market-historical-returns/','/sp-500-returns/','/nasdaq-historical-annual-returns/'])assert.ok(markup.includes(label),label)
  assert.equal(markup.match(/prediction-lab\?ticker=CVX/g)?.length,2)
  assert.ok(entry.categories.includes('djia')&&entry.categories.includes('sp500'))
  const related=markup.split('class="industry-links"')[1].split('</div>')[0]
  const links=[...related.matchAll(/href="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(links).size,18)
  const {researchItems}=await load('research/discovery.ts')
  for(const link of links)assert.ok(link!==path && researchItems.some(r=>r.path===link),link)
  assert.equal((markup.match(/holdings-daily-us-en-/g)||[]).length,10)
  for (const id of ['study-date','price-return','risk','compare','strategy-lab','trading-lab','holdings']) {
    assert.ok(markup.includes('id="cvx-'+id+'"'),id)
  }
  for(const route of ['/research/stocks/',...['dow','sp-500'].flatMap(index=>['companies/','sectors/energy/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(route))
    const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:route,query:'CVX'}))
    assert.ok(list.includes('href="/research/stocks/cvx/?from='+encodeURIComponent(route)+'"'),route)
    assert.ok(!list.includes('href="'+path+'"'),route)
  }
})

test('Disney five-year study compares the same investment dates and dividends for all three assets',async()=>{
  const {default:r}=await load('research/disStudy.ts')
  const {first,pivot,last,path}=r.story
  assert.deepEqual([first.date,pivot.date,last.date],['2021-03-08','2023-10-04','2026-03-09'])
  assert.equal(first.price,Math.max(...r.stock.filter(p=>p.date.startsWith('2021-')).map(p=>p.price)))
  assert.equal(pivot.totalValue,Math.min(...path.map(p=>p.totalValue)))
  assert.equal(r.comparison.data.find(p=>p.date>='2026-03-08').date,last.date)
  assert.deepEqual([pivot.totalValue,last.totalValue,last.sectorValue,last.marketValue,last.marketValue-last.totalValue].map(Math.round),[3928,5153,17059,19035,13882])
  const rows=r.comparison.data.filter(row=>row.date>=first.date&&row.date<=last.date)
  assert.equal(path.length,rows.length)
  for(const [i,row] of rows.entries()){
    assert.equal(path[i].date,row.date)
    for(const [name,asset] of [['totalValue','dis'],['sectorValue','xlc'],['marketValue','spy']]){
      assert.ok(Math.abs(path[i][name]-10000*row[asset]/rows[0][asset])<1e-6)
    }
  }
  assert.equal(r.market.rows[0].date,'2018-06-19')
  assert.equal(r.market.through,r.stock.at(-1).date)
  assert.equal(read('public/data/dis-comparison.csv'),read('src/data/market/dis/peers.csv'))
  const {optimize}=await load('research/leveraged-etf/tqqqStrategies.ts')
  const sample=json('src/performance/generated/dis-examples.json')
  assert.equal(sample.sampleStart,'2018')
  assert.equal(sample.through,r.market.through)
  assert.equal(optimize(r.market.sessions,sample.optimizer.year+'-12-31',sample.optimizer.cap).count,sample.optimizer.count)
})

test('Disney HTML, publication assets, stock and index directories all lead to the same study',async()=>{
  const {default:r}=await load('research/disStudy.ts')
  const {default:Disney}=await load('pages/DISReturnsPage.tsx')
  const {getHub,getHubItems,researchItems}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  const entry=industryConfig('DIS')
  const data=json('src/performance/generated/stock-DIS.json')
  const markup=renderToStaticMarkup(React.createElement(Disney,{config:entry,dataset:data.annualReturns,returnMethodsData:data.returnMethods,study:data.study}))
  assert.equal(entry.canonicalPath,'/dis-stock-price-returns-risk-backtests/')
  const title='Disney (DIS) Stock Price, Returns, Risk & Backtests'
  assert.equal(entry.seo.title,title)
  assert.equal(researchItems.find(item=>item.path===entry.canonicalPath)?.title,title)
  assert.ok(markup.includes('>'+title.replace('&','&amp;')+'</h1>'))
  assert.ok(markup.includes('>'+r.profile.question+'</h2>'))
  const cover=json('src/research/publication-settings.json')[entry.canonicalPath]
  assert.equal(cover.image,entry.seo.socialImage)
  assert.equal(cover.socialImageAlt,r.profile.alt)
  assert.ok(markup.includes('src="'+cover.image+'"'))
  assert.ok(markup.includes('data-tni-chart='))
  const svg=industryCard(r)
  for(const value of ['$3,928','$5,153','$17,059','$19,035']){
    assert.ok(svg.includes(value)&&markup.includes(value),value)
  }
  assert.ok(svg.includes('$13,882')&&svg.includes('TradingNInvestment'))
  for(const [,id] of markup.matchAll(/href="#([^"]+)"/g))assert.ok(markup.includes('id="'+id+'"'),id)
  for(const label of ['SPY, DIA, XLC, VOX, XLY, PEJ','DIS Strategy Lab examples','TNI Mini Lab','Both labs exclude commissions','DIS annual returns since 1981','id="dis-study-date"','id="dis-trading-lab"','id="dis-recovery"'])assert.ok(markup.includes(label),label)
  const calculator=markup.split('id="dis-calculator"')[1].split('</section>')[0]
  assert.ok(calculator.includes('>5Y</button>')&&!calculator.includes('>10Y</button>'))
  assert.equal(markup.match(/prediction-lab\?ticker=DIS/g)?.length,2)
  assert.equal((markup.match(/holdings-daily-us-en-/g)||[]).length,10)
  const related=markup.split('class="industry-links"')[1].split('</div>')[0]
  const links=[...related.matchAll(/href="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(links).size,18)
  for(const link of links)assert.ok(researchItems.some(r=>r.path===link),link)
  assert.equal(getHub('/research/stocks/dis/').view,'studies')
  for(const route of ['/research/stocks/',...['dow','sp-500'].flatMap(index=>['companies/','sectors/communication-services/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(route))
    const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:route,query:'DIS'}))
    assert.ok(list.includes('href="/research/stocks/dis/?from='+encodeURIComponent(route)+'"'),route)
    assert.ok(!list.includes('href="'+entry.canonicalPath+'"'),route)
  }
})

test('KO uses its own pre-ETF history for the 20-year dividend study and both recovery dates',async()=>{
  const {default:r}=await load('research/koStudy.ts')
  const {first,pivot,recovered,last,path}=r.story
  assert.deepEqual([first.date,pivot.date,recovered.date,last.date],['1998-07-14','2011-03-30','2014-10-08','2018-07-16'])
  assert.equal(first.price,Math.max(...r.stock.filter(row=>row.date.startsWith('1998-')).map(p=>p.price)))
  const source=r.stock.filter(p=>p.date>=first.date&&p.date<=last.date)
  assert.equal(path.length,source.length)
  assert.equal(source.slice(1).find(p=>p.ko>=source[0].ko).date,pivot.date)
  assert.equal(source.slice(1).find(p=>p.price>=first.price).date,recovered.date)
  for(const [i,p] of path.entries()){
    assert.equal(p.date,source[i].date)
    assert.ok(Math.abs(p.priceValue-10000*source[i].price/first.price)<1e-6)
    assert.ok(Math.abs(p.totalValue-10000*source[i].ko/source[0].ko)<1e-6)
  }
  assert.deepEqual([pivot.priceValue,last.priceValue,last.totalValue].map(Math.round),[7510,10173,16957])
  assert.equal(r.comparison.first_date,'2006-05-02')
  assert.equal(r.stock.at(-1).date,r.comparison.through)
  assert.equal(read('public/data/ko-comparison.csv'),read('src/data/market/ko/peers.csv'))
  assert.deepEqual(r.benchmarks.map(f=>f.ticker),['KO','SPY','DIA','XLP','VDC','PBJ','VIG'])
  assert.equal(json('src/performance/generated/ko-examples.json').through,r.comparison.through)
})

test('KO has a standard headline, dividend chart, labs and a research card in all five directories',async()=>{
  const {default:r}=await load('research/koStudy.ts')
  const {default:Cola}=await load('pages/KOReturnsPage.tsx')
  const {getHub,getHubItems,researchItems}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  const entry=industryConfig('KO')
  const data=json('src/performance/generated/stock-KO.json')
  const markup=renderToStaticMarkup(React.createElement(Cola,{config:entry,dataset:data.annualReturns,returnMethodsData:data.returnMethods,study:data.study}))
  assert.equal(entry.canonicalPath,'/ko-stock-price-returns-risk-backtests/')
  const title='Coca-Cola (KO) Stock Price, Returns, Risk & Backtests'
  assert.equal(entry.seo.title,title)
  assert.equal(researchItems.find(item=>item.path===entry.canonicalPath)?.title,title)
  assert.ok(markup.includes('>'+title.replace('&','&amp;')+'</h1>'))
  assert.ok(markup.includes('>'+r.profile.question+'</h2>'))
  const cover=json('src/research/publication-settings.json')[entry.canonicalPath]
  assert.equal(cover.image,entry.seo.socialImage)
  assert.equal(cover.socialImageAlt,r.profile.alt)
  assert.ok(markup.includes('src="'+cover.image+'"'))
  const svg=industryCard(r)
  for(const label of ['$10,173','$16,957','1.73%','69.57%']){
    assert.ok(svg.includes(label)&&markup.includes(label),label)
  }
  for(const [,id] of markup.matchAll(/href="#([^"]+)"/g))assert.ok(markup.includes('id="'+id+'"'),id)
  for(const label of ['SPY, DIA, XLP, VDC, PBJ, VIG','KO Strategy Lab examples','TNI Mini Lab','KO annual returns since 1981','id="ko-study-date"','id="ko-trading-lab"','id="ko-recovery"'])assert.ok(markup.includes(label),label)
  assert.equal(markup.match(/prediction-lab\?ticker=KO/g)?.length,2)
  assert.equal((markup.match(/holdings-daily-us-en-/g)||[]).length,10)
  assert.equal(getHub('/research/stocks/ko/').view,'studies')
  for(const route of ['/research/stocks/',...['dow','sp-500'].flatMap(index=>['companies/','sectors/consumer-staples/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(route))
    const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:route,query:'KO'}))
    assert.ok(list.includes('href="/research/stocks/ko/?from='+encodeURIComponent(route)+'"'),route)
  }
})

test('HD uses S&P 500 crisis dates and the first post-low recovery close for each investment',async()=>{
  const {default:r}=await load('research/hdStudy.ts')
  const {first,pivot,last,path,recoveries}=r.story
  const sp=read('src/data/market/sp500/daily.csv').trim().split(/\r?\n/).slice(1)
    .map(line=>line.split(',')).filter(([date])=>date>='2007-01-01'&&date<='2009-12-31')
  assert.equal(first.date,sp.reduce((a,b)=>+a[4]>=+b[4]?a:b)[0])
  assert.equal(pivot.date,sp.reduce((a,b)=>+a[4]<=+b[4]?a:b)[0])
  assert.deepEqual([first.date,pivot.date,last.date],['2007-10-09','2009-03-09','2012-10-09'])
  const source=r.comparison.data.filter(row=>row.date>=first.date&&row.date<=last.date)
  assert.equal(path.length,source.length)
  assert.deepEqual(recoveries.map(({asset,point})=>[asset,point.date]),[
    ['HD','2010-02-24'],['XHB','2012-03-15'],['SPY','2012-08-16'],
  ])
  for(const [i,asset,field] of [[0,'hd','totalValue'],[1,'xhb','sectorValue'],[2,'spy','marketValue']]){
    const cutoff=source.find(row=>row.date>pivot.date&&row[asset]>=source[0][asset])
    assert.equal(recoveries[i].point.date,cutoff.date)
    for(const [j,row] of source.entries()){
      assert.equal(path[j].date,row.date)
      assert.ok(Math.abs(10000*row[asset]/source[0][asset]-path[j][field])<1e-6)
    }
  }
  assert.deepEqual([pivot.totalValue,pivot.sectorValue,pivot.marketValue].map(Math.round),[5639,3682,4481])
  for(const [v,target] of [[last.totalValue,21160.48],[last.sectorValue,11763.38],[last.marketValue,10256.27]])assert.ok(Math.abs(v-target)<1)
  assert.deepEqual(r.benchmarks.map(f=>f.ticker),['HD','SPY','DIA','XHB','ITB','XLY','XRT'])
  assert.equal(r.comparison.first_date,'2006-06-22')
  assert.equal(r.stock.at(-1).date,r.comparison.through)
  assert.equal(read('public/data/hd-comparison.csv'),read('src/data/market/hd/peers.csv'))
  assert.equal(json('src/performance/generated/hd-examples.json').through,r.comparison.through)
})

test('HD has a standard headline, housing crash chart, labs and a research card in all five directories',async()=>{
  const {default:r}=await load('research/hdStudy.ts')
  const {default:Depot}=await load('pages/HDReturnsPage.tsx')
  const {getHub,getHubItems,researchItems}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  const entry=industryConfig('HD')
  const data=json('src/performance/generated/stock-HD.json')
  const markup=renderToStaticMarkup(React.createElement(Depot,{config:entry,dataset:data.annualReturns,returnMethodsData:data.returnMethods,study:data.study}))
  assert.equal(entry.canonicalPath,'/hd-stock-price-returns-risk-backtests/')
  const title='Home Depot (HD) Stock Price, Returns, Risk & Backtests'
  assert.equal(entry.seo.title,title)
  assert.equal(researchItems.find(item=>item.path===entry.canonicalPath)?.title,title)
  assert.ok(markup.includes('>'+title.replace('&','&amp;')+'</h1>'))
  assert.ok(markup.includes('>'+r.profile.question+'</h2>'))
  const cover=json('src/research/publication-settings.json')[entry.canonicalPath]
  assert.equal(cover.image,entry.seo.socialImage)
  assert.equal(cover.socialImageAlt,r.profile.alt)
  assert.ok(markup.includes('src="'+cover.image+'"'))
  const svg=industryCard(r)
  for(const label of ['$5,639','$11,763','$10,256','$'+Math.round(r.story.last.totalValue).toLocaleString('en-US')]){
    assert.ok(svg.includes(label)&&markup.includes(label),label)
  }
  for(const [,id] of markup.matchAll(/href="#([^"]+)"/g))assert.ok(markup.includes('id="'+id+'"'),id)
  for(const label of ['SPY, DIA, XHB, ITB, XLY, XRT','HD Strategy Lab examples','TNI Mini Lab','HD annual returns since 1982','id="hd-study-date"','id="hd-trading-lab"','id="hd-recovery"'])assert.ok(markup.includes(label),label)
  for(const asset of ['HD','XHB','SPY'])assert.ok(markup.includes('>'+asset+' recovery</button>'))
  assert.ok(svg.includes('111.60%')&&svg.includes('2.56%'))
  assert.equal(markup.match(/prediction-lab\?ticker=HD/g)?.length,2)
  assert.equal((markup.match(/holdings-daily-us-en-/g)||[]).length,10)
  assert.equal(getHub('/research/stocks/hd/').view,'studies')
  for(const route of ['/research/stocks/',...['dow','sp-500'].flatMap(index=>['companies/','sectors/consumer-discretionary/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(route))
    const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:route,query:'HD'}))
    assert.ok(list.includes('href="/research/stocks/hd/?from='+encodeURIComponent(route)+'"'),route)
  }
})

test('Visa starts at the first close and compares three reinvested balances on the same anniversaries',async()=>{
  const {default:r}=await load('research/vStudy.ts')
  const {first,pivot,fifth,last,path}=r.story
  const source=r.comparison.data.filter(row=>row.date<=last.date)
  assert.equal(r.stock[0].date,first.date)
  assert.equal(first.price,14.125)
  assert.equal(path.length,source.length)
  assert.deepEqual([first,pivot,fifth,last].map(p=>p.date),['2008-03-19','2009-03-19','2013-03-19','2018-03-19'])
  for(const [j,row] of source.entries()){
    assert.equal(path[j].date,row.date)
    for(const [asset,field] of [['v','totalValue'],['xlf','sectorValue'],['spy','marketValue']]){
      assert.ok(Math.abs(10000*row[asset]/source[0][asset]-path[j][field])<1e-6)
    }
  }
  assert.deepEqual([pivot,fifth,last].map(row=>[row.totalValue,row.marketValue,row.sectorValue].map(Math.round)),[
    [9376,6203,3646],[28581,13286,8208],[93658,25685,17397],
  ])
  assert.deepEqual(r.benchmarks.map(f=>f.ticker),['V','SPY','DIA','XLF','VFH','IYG','KBE'])
  assert.equal(r.comparison.first_date,first.date)
  assert.equal(r.stock.at(-1).date,r.comparison.through)
  assert.equal(read('public/data/v-comparison.csv'),read('src/data/market/v/peers.csv'))
  assert.equal(json('src/performance/generated/v-examples.json').through,r.comparison.through)
  for(const period of r.periods){
    assert.ok(period.from>=first.date&&period.to<'2010-01-01'&&period.to>period.from)
    const a=source.find(p=>p.date===period.from),b=source.find(p=>p.date===period.to)
    assert.ok(Math.abs(r.earlyInvestment(period,10000).ending-10000*b.v/a.v)<1e-6)
  }
  const ranges=tradingRanges(r.stock.map(p=>[p.date,p.price]),read('src/data/market/v/ranges.csv'))
  assert.ok(ranges.at(-1).atr>0)
})

test('V has a standard headline, first-decade chart, labs and a research card in all five directories',async()=>{
  const {default:r}=await load('research/vStudy.ts')
  const {default:Visa}=await load('pages/VReturnsPage.tsx')
  const {getHub,getHubItems,researchItems}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  const entry=industryConfig('V')
  const data=json('src/performance/generated/stock-V.json')
  const markup=renderToStaticMarkup(React.createElement(Visa,{config:entry,dataset:data.annualReturns,returnMethodsData:data.returnMethods,study:data.study}))
  assert.equal(entry.canonicalPath,'/v-stock-price-returns-risk-backtests/')
  const title='Visa (V) Stock Price, Returns, Risk & Backtests'
  assert.equal(entry.seo.title,title)
  assert.equal(researchItems.find(item=>item.path===entry.canonicalPath)?.title,title)
  assert.ok(markup.includes('>'+title.replace('&','&amp;')+'</h1>'))
  assert.ok(markup.includes('>'+r.profile.question+'</h2>'))
  const cover=json('src/research/publication-settings.json')[entry.canonicalPath]
  assert.equal(cover.image,entry.seo.socialImage)
  assert.equal(cover.socialImageAlt,r.profile.alt)
  assert.ok(markup.includes('src="'+cover.image+'"'))
  const svg=industryCard(r)
  for(const label of ['$9,376','$17,397','$25,685','$93,658']){
    assert.ok(svg.includes(label)&&markup.includes(label),label)
  }
  for(const [,id] of markup.matchAll(/href="#([^"]+)"/g))assert.ok(markup.includes('id="'+id+'"'),id)
  for(const label of ['SPY, DIA, XLF, VFH, IYG, KBE','V Strategy Lab examples','TNI Mini Lab','V annual returns since 2009','id="v-study-date"','id="v-trading-lab"','id="v-recovery"'])assert.ok(markup.includes(label),label)
  for(const label of ['First close','One year','Five years','Ten years'])assert.ok(markup.includes('>'+label+'</button>'))
  assert.equal(markup.match(/prediction-lab\?ticker=V/g)?.length,2)
  assert.equal((markup.match(/holdings-daily-us-en-/g)||[]).length,10)
  assert.equal(getHub('/research/stocks/v/').view,'studies')
  for(const route of ['/research/stocks/',...['dow','sp-500'].flatMap(index=>['companies/','sectors/financials/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(route))
    const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:route,query:'V'}))
    assert.ok(list.includes('href="/research/stocks/v/?from='+encodeURIComponent(route)+'"'),route)
  }
})

test('AVGO tracks Avago history, merger anniversaries and the deepest reinvested loss from the same prices',async()=>{
  const {default:r}=await load('research/avgoStudy.ts')
  const {first,pivot,last,path,milestones}=r.story
  assert.deepEqual(r.symbols,['AVGO','QQQ','SPY'])
  assert.deepEqual(r.riskOrder,['spy','qqq','avgo'])
  assert.equal(r.stock[0].date,'2009-08-06')
  assert.equal(r.comparison.first_date,'2011-12-20')
  assert.equal(r.market.rows[0].date,r.comparison.first_date)
  assert.deepEqual(r.benchmarks.map(f=>f.ticker),['AVGO','SPY','QQQ','SMH','SOXX','XLK','XSD'])
  const source=r.comparison.data.filter(row=>row.date>='2016-02-01'&&row.date<='2026-02-02')
  assert.equal(path.length,source.length)
  for(const [j,row] of source.entries()){
    assert.equal(path[j].date,row.date)
    for(const [asset,field] of [['avgo','totalValue'],['smh','sectorValue'],['spy','marketValue']]){
      assert.ok(Math.abs(10000*row[asset]/source[0][asset]-path[j][field])<1e-6)
    }
  }
  assert.deepEqual(milestones.map(p=>p.date),['2016-02-01','2020-02-12','2020-03-18','2020-07-06','2021-02-01','2026-02-02'])
  const [,peak,low,recovery]=milestones
  let high=0,loss=0
  for(const row of source){high=Math.max(high,row.avgo);loss=Math.max(loss,1-row.avgo/high)}
  assert.ok(Math.abs(loss-(1-low.totalValue/peak.totalValue))<1e-9)
  assert.equal(path.find(row=>row.date>low.date&&row.totalValue>=peak.totalValue).date,recovery.date)
  assert.deepEqual([first,pivot,last].map(row=>[row.totalValue,row.marketValue,row.sectorValue].map(Math.round)),[
    [10000,10000,10000],[39894,21398,50223],[314594,42371,179349],
  ])
  assert.equal(read('public/data/avgo-comparison.csv'),read('src/data/market/avgo/peers.csv'))
  assert.equal(json('src/performance/generated/avgo-examples.json').through,r.comparison.through)
  for(const period of r.periods){
    assert.ok(period.from>=r.profile.stockStart&&period.to<'2010-01-01'&&period.to>period.from)
    assert.ok(r.earlyInvestment(period,10000).ending>0)
  }
  assert.ok(tradingRanges(r.stock.map(p=>[p.date,p.price]),read('src/data/market/avgo/ranges.csv')).at(-1).atr>0)
  const report=compareAssets(r.comparison.data,r.benchmarks.map(f=>f.key),r.comparison.first_date,r.comparison.through,10000)
  for(const [i,symbol] of r.symbols.entries()){
    const result=replay(r.market.sessions,{mix:[0,1,2,3].map(j=>i===j?100:0),start:10000,deposit:0,every:1},false)
    const fund=report.funds.find(f=>f.symbol===symbol)
    assert.ok(Math.abs(fund.value-result.balance)<.001)
  }
})

test('AVGO has a standard headline, merger chart, labs and a research card in all five directories',async()=>{
  const {default:r}=await load('research/avgoStudy.ts')
  const {default:Broadcom}=await load('pages/AVGOReturnsPage.tsx')
  const {getHub,getHubItems,researchItems}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  const entry=industryConfig('AVGO')
  const data=json('src/performance/generated/stock-AVGO.json')
  const markup=renderToStaticMarkup(React.createElement(Broadcom,{config:entry,dataset:data.annualReturns,returnMethodsData:data.returnMethods,study:data.study}))
  assert.equal(entry.canonicalPath,'/avgo-stock-price-returns-risk-backtests/')
  const title='Broadcom (AVGO) Stock Price, Returns, Risk & Backtests'
  assert.equal(entry.seo.title,title)
  assert.equal(researchItems.find(item=>item.path===entry.canonicalPath)?.title,title)
  assert.ok(markup.includes('>'+title.replace('&','&amp;')+'</h1>'))
  assert.ok(markup.includes('>'+r.profile.question+'</h2>'))
  assert.ok(markup.includes('Nasdaq Composite')&&markup.includes('QQQ and SPY')&&markup.includes('BRCM'))
  assert.ok(!markup.includes('DIA and SPY'))
  assert.ok(!getHubItems(getHub('/research/indexes/dow/companies/')).some(item=>item.symbol==='AVGO'))
  const cover=json('src/research/publication-settings.json')[entry.canonicalPath]
  assert.equal(cover.image,entry.seo.socialImage)
  assert.equal(cover.socialImageAlt,r.profile.alt)
  assert.ok(markup.includes('src="'+cover.image+'"'))
  const svg=industryCard(r)
  for(const label of ['$39,894','$50,223','$314,594','$179,349','$42,371']){
    assert.ok(svg.includes(label)&&markup.includes(label),label)
  }
  for(const [,id] of markup.matchAll(/href="#([^"]+)"/g))assert.ok(markup.includes('id="'+id+'"'),id)
  for(const label of ['SPY, QQQ, SMH, SOXX, XLK, XSD','AVGO Strategy Lab examples','TNI Mini Lab','AVGO annual returns since 2010','id="avgo-study-date"','id="avgo-trading-lab"','id="avgo-recovery"'])assert.ok(markup.includes(label),label)
  for(const label of ['Merger close','2020 peak','2020 low','Five years','Ten years'])assert.ok(markup.includes('>'+label+'</button>'))
  assert.equal(markup.match(/prediction-lab\?ticker=AVGO/g)?.length,2)
  assert.equal((markup.match(/holdings-daily-us-en-/g)||[]).length,10)
  assert.equal(getHub('/research/stocks/avgo/').view,'studies')
  for(const route of ['/research/stocks/',...['nasdaq','sp-500'].flatMap(index=>['companies/','sectors/technology/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(route))
    const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:route,query:'AVGO'}))
    assert.ok(list.includes('href="/research/stocks/avgo/?from='+encodeURIComponent(route)+'"'),route)
  }
})

test('Cisco computes separate recoveries from the peak close, adjusted closes and observed CPI',async()=>{
  const {default:r}=await load('research/cscoStudy.ts')
  const {first,pivot,total,price,real,last,path,milestones}=r.story
  assert.deepEqual(milestones.map(p=>p.date),['2000-03-27','2002-10-08','2021-08-24','2025-12-10','2026-05-13','2026-11-30'])
  const cpi=json('src/data/market/csco/study-cpi.json')
  assert.equal(first.price,Math.max(...r.stock.filter(p=>p.date.startsWith('2000-')).map(p=>p.price)))
  assert.equal(pivot.price,Math.min(...path.map(p=>p.price)))
  assert.equal(cpi['2000-03'],171.2)
  const rows=r.stock.filter(p=>p.date>=first.date&&p.date<=last.date)
  assert.equal(rows.length,path.length)
  for(const [i,row] of rows.entries()){
    const month=row.date.slice(0,7)
    assert.equal(path[i].date,row.date)
    const amount=10000*row.csco/rows[0].csco
    assert.ok(Math.abs(amount-path[i].totalValue)<1e-6)
    assert.ok(Math.abs(10000*row.price/rows[0].price-path[i].priceValue)<1e-6)
    if(month==='2025-10')assert.equal(path[i].realValue,null)
    else assert.ok(Math.abs(171.2*amount/cpi[month]-path[i].realValue)<1e-6)
  }
  for(const [key,hit] of [['priceValue',price],['totalValue',total],['realValue',real]]){
    assert.equal(path.find(p=>p.date>first.date&&p[key]!=null&&p[key]>=10000).date,hit.date)
  }
  assert.deepEqual([pivot.priceValue,total.priceValue,price.realValue,last.realValue].map(Math.round),[1074,7409,8140,9777])
  assert.deepEqual(r.symbols,['CSCO','DIA','SPY'])
  assert.equal(r.stock[0].date,'1990-02-16')
  assert.equal(r.comparison.first_date,'2004-01-30')
  assert.equal(read('public/data/csco-comparison.csv'),read('src/data/market/csco/peers.csv'))
  assert.equal(json('src/performance/generated/csco-examples.json').through,r.comparison.through)
  assert.ok(tradingRanges(r.stock.map(p=>[p.date,p.price]),read('src/data/market/csco/ranges.csv')).at(-1).atr>0)
})

test('CSCO shows the three recoveries in HTML and on its card in all seven directories',async()=>{
  const {default:r}=await load('research/cscoStudy.ts')
  const {default:Cisco}=await load('pages/CSCOReturnsPage.tsx')
  const {getHub,getHubItems,researchItems}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  const entry=industryConfig('CSCO')
  const data=json('src/performance/generated/stock-CSCO.json')
  const markup=renderToStaticMarkup(React.createElement(Cisco,{config:entry,dataset:data.annualReturns,returnMethodsData:data.returnMethods,study:data.study}))
  assert.equal(entry.canonicalPath,'/csco-stock-price-returns-risk-backtests/')
  const title='Cisco (CSCO) Stock Price, Returns, Risk & Backtests'
  assert.equal(entry.seo.title,title)
  assert.equal(researchItems.find(item=>item.path===entry.canonicalPath)?.title,title)
  assert.ok(markup.includes('>'+title.replace('&','&amp;')+'</h1>'))
  assert.ok(markup.includes('>'+r.profile.question+'</h2>'))
  assert.ok(markup.includes('DIA and SPY')&&markup.includes('missing October 2025 CPI'))
  const cover=json('src/research/publication-settings.json')[entry.canonicalPath]
  assert.equal(cover.image,entry.seo.socialImage)
  assert.equal(cover.socialImageAlt,r.profile.alt)
  assert.ok(markup.includes('src="'+cover.image+'"'))
  const svg=industryCard(r)
  for(const label of ['$1,074','Aug 24, 2021','Dec 10, 2025','May 13, 2026']){
    assert.ok(svg.includes(label)&&markup.includes(label),label)
  }
  for(const [,id] of markup.matchAll(/href="#([^"]+)"/g))assert.ok(markup.includes('id="'+id+'"'),id)
  for(const label of ['SPY, DIA, QQQ, XLK, VGT, IYW','CSCO Strategy Lab examples','TNI Mini Lab','CSCO annual returns since 1991','id="csco-study-date"','id="csco-trading-lab"','id="csco-recovery"'])assert.ok(markup.includes(label),label)
  for(const label of ['2000 peak','2002 low','Total recovery','Price recovery','Real recovery','Nov 2026'])assert.ok(markup.includes('>'+label+'</button>'))
  assert.equal(markup.match(/prediction-lab\?ticker=CSCO/g)?.length,2)
  assert.equal((markup.match(/holdings-daily-us-en-/g)||[]).length,10)
  assert.equal(getHub('/research/stocks/csco/').view,'studies')
  for(const route of ['/research/stocks/',...['dow','nasdaq','sp-500'].flatMap(index=>['companies/','sectors/technology/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(route))
    const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:route,query:'CSCO'}))
    assert.ok(list.includes('href="/research/stocks/csco/?from='+encodeURIComponent(route)+'"'),route)
  }
})

test('MU measures the one-session recovery from observed split-adjusted closes',async()=>{
  const {default:r}=await load('research/muStudy.ts')
  const {first,pivot,total,price,next,secondLow,last,path,milestones}=r.story
  assert.deepEqual(milestones.map(p=>p.date),['2000-07-14','2008-11-20','2022-01-04','2022-01-14','2022-01-18','2022-09-26','2024-03-07'])
  assert.equal(first.price,96.5625)
  assert.equal(Math.round(pivot.priceValue),175)
  assert.equal(path[path.indexOf(price)+1],next)
  assert.deepEqual(path.slice(1).filter(p=>p.price>=first.price),[price,last])
  assert.equal(path.slice(1).find(p=>p.totalValue>=10000),total)
  assert.ok(total.priceValue<10000&&secondLow.priceValue<5100)
  const observed=r.stock.filter(p=>p.date>=first.date&&p.date<=last.date)
  assert.equal(path.length,observed.length)
  for(const [i,p] of observed.entries()){
    assert.equal(path[i].date,p.date)
    assert.ok(Math.abs(path[i].priceValue-10000*p.price/observed[0].price)<1e-6)
    assert.ok(Math.abs(path[i].totalValue-10000*p.mu/observed[0].mu)<1e-6)
  }
  assert.deepEqual(r.symbols,['MU','QQQ','SPY'])
  assert.deepEqual(r.riskOrder,['spy','qqq','mu'])
  assert.deepEqual(r.benchmarks.map(f=>f.ticker),['MU','SPY','QQQ','SMH','SOXX','XLK','XSD'])
  assert.equal(r.comparison.first_date,'2011-12-20')
  assert.equal(read('public/data/mu-comparison.csv'),read('src/data/market/mu/peers.csv'))
  assert.equal(json('src/performance/generated/mu-examples.json').through,r.comparison.through)
  assert.ok(tradingRanges(r.stock.map(p=>[p.date,p.price]),read('src/data/market/mu/ranges.csv')).at(-1).atr>0)
  const report=compareAssets(r.comparison.data,r.benchmarks.map(f=>f.key),r.comparison.first_date,r.comparison.through,10000)
  for(const [i,symbol] of r.symbols.entries()){
    const result=replay(r.market.sessions,{mix:[0,1,2,3].map(j=>i===j?100:0),start:10000,deposit:0,every:1},false)
    assert.ok(Math.abs(report.funds.find(f=>f.symbol===symbol).value-result.balance)<.001)
  }
})

test('MU has a standard headline, recovery chart, labs and a research card in all five directories',async()=>{
  const {default:r}=await load('research/muStudy.ts')
  const {default:Micron}=await load('pages/MUReturnsPage.tsx')
  const {getHub,getHubItems,researchItems}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  const entry=industryConfig('MU')
  const data=json('src/performance/generated/stock-MU.json')
  const markup=renderToStaticMarkup(React.createElement(Micron,{config:entry,dataset:data.annualReturns,returnMethodsData:data.returnMethods,study:data.study}))
  assert.equal(entry.canonicalPath,'/mu-stock-price-returns-risk-backtests/')
  const title='Micron Technology (MU) Stock Price, Returns, Risk & Backtests'
  assert.equal(entry.seo.title,title)
  assert.equal(researchItems.find(item=>item.path===entry.canonicalPath)?.title,title)
  assert.ok(markup.includes('>'+title.replace('&','&amp;')+'</h1>'))
  assert.ok(markup.includes('>'+r.profile.question+'</h2>'))
  assert.ok(markup.includes('QQQ and SPY')&&markup.includes('Micron-Initiates-a-Quarterly-Cash-Dividend'))
  assert.ok(!markup.includes('Filter MU holdings'))
  assert.ok(!markup.includes('DIA and SPY'))
  assert.ok(!getHubItems(getHub('/research/indexes/dow/companies/')).some(item=>item.symbol==='MU'))
  const cover=json('src/research/publication-settings.json')[entry.canonicalPath]
  assert.equal(cover.image,entry.seo.socialImage)
  assert.equal(cover.socialImageAlt,r.profile.alt)
  assert.ok(markup.includes('src="'+cover.image+'"'))
  const svg=industryCard(r)
  for(const label of ['$175','$10,083','$9,618','$10,250']){
    assert.ok(svg.includes(label)&&markup.includes(label),label)
  }
  for(const [,id] of markup.matchAll(/href="#([^"]+)"/g))assert.ok(markup.includes('id="'+id+'"'),id)
  for(const label of ['SPY, QQQ, SMH, SOXX, XLK, XSD','MU Strategy Lab examples','TNI Mini Lab','MU annual returns since 1985','id="mu-study-date"','id="mu-trading-lab"','id="mu-recovery"'])assert.ok(markup.includes(label),label)
  for(const label of ['2000 peak','2008 low','Total recovery','Price recovery','Next session','2022 low','Back above'])assert.ok(markup.includes('>'+label+'</button>'))
  assert.equal(markup.match(/prediction-lab\?ticker=MU/g)?.length,2)
  assert.equal((markup.match(/holdings-daily-us-en-/g)||[]).length,10)
  assert.equal(getHub('/research/stocks/mu/').view,'studies')
  for(const route of ['/research/stocks/',...['nasdaq','sp-500'].flatMap(index=>['companies/','sectors/technology/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(route))
    const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:route,query:'MU'}))
    assert.ok(list.includes('href="/research/stocks/mu/?from='+encodeURIComponent(route)+'"'),route)
  }
})

test('META tracks the first recovery after the 2022 low and shows the same values in the article and chart',async()=>{
  const {default:r}=await load('research/metaStudy.ts')
  const {first,pivot,last,path,milestones}=r.story
  assert.deepEqual(milestones.map(p=>p.date),['2021-09-07','2022-11-03','2022-12-30','2023-12-29','2024-01-19'])
  assert.equal((Date.parse(last.date)-Date.parse(first.date))/86400000,864)
  assert.equal(path.find(p=>p.date>pivot.date&&p.price>=first.price)?.date,last.date)
  assert.equal(Math.min(...path.map(p=>p.price)),pivot.price)
  assert.equal(((milestones[3].price/milestones[2].price-1)*100).toFixed(2),'194.13')
  assert.deepEqual([pivot.totalValue,milestones[3].totalValue,last.totalValue,last.marketValue,last.sectorValue].map(Math.round),[2326,9262,10033,11099,8934])
  const {default:Meta}=await load('pages/METAReturnsPage.tsx')
  const entry=industryConfig('META'),data=json('src/performance/generated/stock-META.json')
  const markup=renderToStaticMarkup(React.createElement(Meta,{config:entry,dataset:data.annualReturns,returnMethodsData:data.returnMethods,study:data.study}))
  const svg=industryCard(r)
  for(const label of ['$2,326','$10,033','$11,099','$8,934','76.74%','329.85%'])assert.ok(svg.includes(label)&&markup.includes(label),label)
  for(const label of ['ticker changed from FB to META','SPY, QQQ, XLC, VOX, VUG, SCHG','META Strategy Lab examples','meta-study-og.png','id="meta-trading-lab"','id="meta-recovery"'])assert.ok(markup.includes(label),label)
  for(const [,id] of markup.matchAll(/href="#([^"]+)"/g))assert.ok(markup.includes('id="'+id+'"'),id)
  assert.equal(markup.match(/prediction-lab\?ticker=META/g)?.length,2)
  assert.equal(markup.match(/holdings-daily-us-en-/g)?.length,10)
  assert.doesNotMatch(markup,/Pre-2010|DIA and SPY/)
  const {getHub,getHubItems,researchItems}=await load('research/discovery.ts')
  assert.equal(researchItems.find(item=>item.path===entry.canonicalPath)?.title,entry.seo.title)
  for(const index of ['sp-500','nasdaq','dow']){
    const items=getHubItems(getHub('/research/indexes/'+index+'/companies/'))
    assert.equal(items.some(item=>item.symbol==='META'),index!=='dow',index)
  }
})
