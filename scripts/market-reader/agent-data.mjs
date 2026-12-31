// Public, dated readings only. Keep model code and private source files outside the build.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { readingCard, liveCoreFeed } from '../../public/stock-market-today/market-sentiment/core-reading.js'
import {marketReading,marketSnapshot,marketFeed} from '../../public/stock-market-today/market-sentiment/market-reading.js'
import { marketSchema } from './market-schema.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const origin='https://tradingninvestment.com'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const data=name=>read(path.join(root,'src/data/market-today',name+'.json'))
const json=value=>JSON.stringify(value,(key,v)=>{
  if(typeof v==='number'&&!Number.isFinite(v))throw Error('Non-finite '+key)
  return v
})+'\n'

// The closing edition remains independently citable. Only a newer, reviewed
// public observation can replace its outlook in the current market feed.
export function reviewedOutlook(edition,reading,now=new Date()){
  if(!reading)return edition
  assert.deepEqual(Object.keys(reading).sort(),['core','observedAt','refreshDueAt','session','weekEnding'])
  const {observedAt,core,weekEnding,session,refreshDueAt}=reading
  const previous={observedAt:edition.outlook.observedAt,core:edition.outlook.estimatedBullMinusBearPoints}
  if(Date.parse(observedAt)<=Date.parse(previous.observedAt))return edition
  assert.equal(session,'intraday')
  assert.ok(typeof refreshDueAt==='string'&&refreshDueAt.slice(0,10)===observedAt.slice(0,10),'Invalid intraday deadline')
  // Apply the same timestamp, survey week and score checks as the dial.
  readingCard({observedAt,core,weekEnding,session,refreshDueAt,previous},now)
  return {...edition,readingType:session,refreshDueAt,
    outlook:{observedAt,votingEnds:weekEnding,estimatedBullMinusBearPoints:core},
    outlookChange:{previousObservedAt:previous.observedAt,previousEstimatePoints:previous.core,
      changePoints:Number((core-previous.core).toFixed(2))}}
}

export function validateQuotes(q){
  const rows=q.constituents
  assert.equal(new Set(rows.map(r=>r.ticker)).size,rows.length,'Duplicate stock')
  assert.equal(rows.length,q.coverage.successful)
  assert.equal(q.coverage.expected,rows.length+q.coverage.failed)
  const count=(list,expected)=>{
    assert.equal(list.length,expected.stocks??expected.total)
    assert.equal(list.filter(t=>t>0).length,expected.advancing)
    assert.equal(list.filter(t=>t<0).length,expected.declining)
    assert.equal(list.filter(t=>t===0).length,expected.unchanged)
    if(expected.stocks)assert.ok(Math.abs(list.reduce((sum,v)=>sum+v,0)/list.length-expected.average_change_pct)<.005,'Sector mean')
  }
  for(const row of rows){
    assert.ok(row.price_timestamp?.startsWith(q.generated_at_et.slice(0,10)) && row.previous_close_date?.slice(0,10)<q.generated_at_et.slice(0,10),'Mixed trade dates '+row.ticker)
    assert.ok(row.price>0 && row.previous_close>0 && Number.isFinite(row.change_pct))
    assert.ok(Math.abs(100*(row.price/row.previous_close-1)-row.change_pct)<.01,'Price mismatch '+row.ticker)
  }
  count(rows.map(r=>r.change_pct),q.breadth)
  for(const sector of q.sectors)count(rows.filter(s=>s.sector===sector.sector).map(s=>s.change_pct),sector)
  for(const key of ['weekly','monthly','ytd']){
    const group=q.sector_horizons[key]
    if(group.returns_by_sector)for(const sector of group.sectors)count(Object.values(group.returns_by_sector[sector.sector]),sector)
  }
}

// Providers mark a daily close with midnight. Keep the trading date and
// avoid reporting a fictitious midnight transaction to downstream consumers.
function quoteTime(raw){
  if(!raw || /[ T]00:00:00/.test(raw))return null
  return raw.replace(' ','T')
}

export function updateReport(change){
  if(!change?.moves.size)return {available:false,reason:'No two distinct observations from this session',stocks:[]}
  const stocks=Array.from(change.moves.values(),r=>({
    ticker:r.ticker,previousPriceUSD:r.prior,priceUSD:r.price,
    changePercent:r.delta,previousQuoteTime:quoteTime(r.fromBar),quoteTime:quoteTime(r.toBar),quoteDate:r.toBar.slice(0,10)
  })).sort((a,b)=>Math.abs(b.changePercent)-Math.abs(a.changePercent)||a.ticker.localeCompare(b.ticker))
  return {available:true,from:change.start,to:change.end,
    basis:'Two saved updates from the same trading session. Intervals vary. Repeated bars excluded. Change is relative to the earlier price.',
    matched:stocks.length,advancing:stocks.filter(s=>s.changePercent>0).length,
    declining:stocks.filter(s=>s.changePercent<0).length,unchanged:stocks.filter(s=>s.changePercent===0).length,
    stale:change.stale.size,stocks}
}

export async function writeAgentData(dist){
  const vite=await createServer({root,configFile:false,appType:'custom',logLevel:'error',
    server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  let sections,scanner,compareUpdates
  try{
    sections=(await vite.ssrLoadModule('/src/components/market/marketSections.ts')).marketSections
    scanner=await vite.ssrLoadModule('/src/pages/scannerUniverse.ts')
    compareUpdates=(await vite.ssrLoadModule('/src/components/market/updateData.ts')).compareUpdates
  }finally{await vite.close()}
  const q=data('briefing'),daily=data('breadth'),cal=data('earnings-calendar')
  validateQuotes(q)
  assert.equal(daily.days.at(-1).date,daily.asof)
  for(const day of daily.days)assert.equal(day.n,day.up+day.down+day.flat)
  const dir=route=>path.join(dist,route)
  const home='/stock-market-today/',sentiment=home+'market-sentiment/'
  const score=read(path.join(dir(sentiment),'sentiment-summary.json'))
  const current=reviewedOutlook(score,data('core-intraday'))
  const {advancing,declining,unchanged,total}=q.breadth
  const edition=marketSnapshot(data('core-market'))
  const latest=marketReading(q)
  // A verified compact batch can arrive before the full stock-level archive.
  // Always supersede it with the next full batch. Never redate the Core edition.
  const compact=marketSnapshot(data('session-quote'))
  const quotes=compact.stamp>latest.stamp&&!(latest.phase==='Close'&&compact.date===latest.date)
    ?compact:latest
  const breadthOf=r=>({observedAt:r.stamp,session:r.phase,advancing:r.up,declining:r.down,flat:r.flat,quoted:r.n})
  assert.deepEqual(score.breadth,breadthOf(edition),'Invalid edition breadth')
  assert.deepEqual(score.benchmarkPrices,edition.benchmarks,'Invalid edition prices')
  assert.ok(latest.stamp>=edition.stamp,'Quote feed predates the published edition')
  if(latest.stamp===edition.stamp)assert.deepEqual(latest,edition,'Published close does not match the quote feed')
  assert.deepEqual([latest.up,latest.down,latest.flat,latest.n],[advancing,declining,unchanged,total])
  const day=q.generated_at_et,market={observedAt:day,source:q.source,session:q.market_status,
    population:'S&P 500 listings with valid quotes. Missing prices excluded.',expected:q.coverage.expected,quoted:q.breadth.total}
  const pct='Percent change from the previous session close. Each listing counts once.'
  const take=({ticker,company,sector,price,previous_close,previous_close_date,change_pct,price_timestamp})=>
    ({ticker,company,sector,priceUSD:price,previousCloseUSD:previous_close,previousCloseDate:previous_close_date?.slice(0,10)??null,
      changePercent:change_pct,quoteDate:price_timestamp?.slice(0,10)??null,quoteTime:quoteTime(price_timestamp)})
  const stocks=q.constituents.map(take).sort((a,b)=>b.changePercent-a.changePercent)
  const records={
    [sentiment]:{...current,observedAt:current.outlook.observedAt,
      breadth:{...breadthOf(quotes),expected:quotes.expected},benchmarkPrices:quotes.benchmarks,liveMarketFeed:marketFeed,liveCoreFeed,
      edition:{breadth:score.breadth,benchmarkPrices:score.benchmarkPrices},
      source:'TradingNInvestment estimate. AAII survey archive and separately defined market-direction study.',
      usage:'Read liveCoreFeed for a newer verified estimate (core in percentage points, observedAt in Eastern time). If refreshDueAt has passed, label the reading overdue. This document is a saved fallback. Cite Core and breadth times separately. For prices read liveMarketFeed. The closing edition is in sentiment-summary.json. ETF prices are USD and VIX is in points. No validated live forecasting record.'},
    [home]:{...market,units:pct,advancing:q.breadth.advancing,declining:q.breadth.declining,unchanged:q.breadth.unchanged,
      topGainers:stocks.filter(s=>s.changePercent>0).slice(0,10),topDecliners:stocks.filter(s=>s.changePercent<0).slice(-10).reverse(),
      premarket:q.premarket?{observedAt:q.premarket.updated_at_et,previousSession:q.premarket.previous_session,
        sectors:q.premarket.sectors}:null},
    [home+'heatmap/']:{...market,units:pct,stocks,
      sinceUpdate:updateReport(compareUpdates(q,false)),premarketSinceUpdate:updateReport(compareUpdates(q,true)),
      stockReturnPeriods:['weekly','monthly','ytd'].map(period=>{
        const group=q.sector_horizons[period]
        const values=group.returns_by_sector?group:group.listing_snapshot
        return {period,observedAt:values?.updated_at_et??null,percentBySectorAndTicker:values?.returns_by_sector??null}
      })},
    [home+'sector-health/']:{...market,units:'Equal-weight sector returns in percent. Check each period timestamp and stock count.',
      periods:['daily','weekly','monthly','ytd'].map(key=>{
        const h=q.sector_horizons[key]
        return {period:key,observedAt:key==='daily'?day:h.updated_at_et,
          sectors:(key==='daily'?q.sectors:h.sectors).map(({sector,stocks,advancing,declining,unchanged,average_change_pct,median_change_pct})=>
            ({sector,stocks,advancing,declining,unchanged,meanPercent:average_change_pct,medianPercent:median_change_pct}))}
      })},
    '/stock-market-breadth-today/':{observedAt:daily.asof,source:'Yahoo Finance daily closes',session:'completed trading day',
      universe:daily.universe,sessions:daily.days,
      averages:daily.averages.map(({window,n,above,index})=>({tradingDays:window,eligible:n,above,abovePercent:+(100*above/n).toFixed(2),indexAverage:index})),
      newClosingExtremesVsPrior252Sessions:daily.extremes,
      sectorEtfPriceReturnsPercent:daily.funds.map(([ticker,oneSession,fiveSessions,twentyOneSessions,ytd])=>({ticker,oneSession,fiveSessions,twentyOneSessions,ytd}))},
    [home+'earnings-calendar/']:{observedAt:cal.generated_at_utc,source:cal.source,asOf:cal.as_of,scheduleThrough:cal.through,
      units:'EPS in USD. Reporting times are Eastern. Dates may change. Missing results are null.',
      reports:cal.earnings.map(({ticker,company,report_date,timing,eps_estimate,actual_eps})=>
        ({ticker,company,date:report_date,timing,estimatedEPS:eps_estimate??null,actualEPS:actual_eps??null}))},
    '/research/scanners/leveraged-etf/':{observedAt:scanner.snapshotTime,source:'TNI ETF directory and saved market quotes. Check the date for each fund.',
      latestSession:scanner.session,units:'Daily target multiple, USD and percent. Archived prices are historical.',
      funds:scanner.universe.map(({ticker,name,target,date,price,change,archive})=>
        ({ticker,name,dailyTarget:target??null,session:date,priceUSD:price,changePercent:change,archived:!!archive}))},
  }
  const indexUrl=origin+home+'market-index.json'
  const schema=origin+home+'market-schema-v1.json'
  const contract=marketSchema(schema)
  const pages=[]
  for(const [route,title] of sections){
    const record=records[route],url=origin+route,endpoint=url+'market-data.json'
    const id=route===home?'overview':route.split('/').at(-2)
    assert.ok(contract.$defs[id] && !pages.some(p=>p.id===id),'Unrecognized or repeated market ID '+id)
    assert.ok(record && Number.isFinite(Date.parse(record.observedAt)),title+' timestamp')
    const file=path.join(dir(route),'index.html')
    const raw=fs.readFileSync(file,'utf8')
    assert.ok(raw.match(/<link\s+rel="canonical"\s+href="([^"]+)"/)?.[1]===url && /<h1[ >]/.test(raw),title+' requires canonical HTML')
    const links='<link rel="alternate" type="application/json" title="Dated market data" href="'+endpoint+'"><link rel="describedby" type="application/json" href="'+indexUrl+'">'+
      (route===sentiment?'<link rel="alternate" type="application/json" title="Latest verified TNI Core estimate" href="'+liveCoreFeed+'">':'')
    if(!raw.includes(links))fs.writeFileSync(file,raw.replace('</head>',links+'</head>'))
    fs.writeFileSync(path.join(dir(route),'market-data.json'),json({version:1,id,url,title,index:indexUrl,schema,...record}))
    pages.push({id,title,url,data:endpoint,observedAt:record.observedAt})
  }
  assert.equal(pages.length,Object.keys(contract.$defs).length-1)
  fs.writeFileSync(path.join(dir(home),'market-schema-v1.json'),json(contract))
  fs.writeFileSync(path.join(dir(home),'market-index.json'),json({version:1,schema,
    usage:'Stored observations, not streaming quotes. Cite the page URL and the date for the metric. Times and coverage can differ by series. Null means unavailable.',pages}))
}
if(process.argv[1]===fileURLToPath(import.meta.url))await writeAgentData(path.join(root,'dist'))
