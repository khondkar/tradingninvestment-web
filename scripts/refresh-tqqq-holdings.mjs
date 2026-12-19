import fs from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {fetchText, buildReturns} from './refresh-stock-returns.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const dir='src/data/market/tqqq/'
const read=file=>fs.readFileSync(resolve(root,file),'utf8')
const prev=file=>fs.existsSync(resolve(root,dir+file))?read(dir+file):''
const official='https://www.proshares.com/our-etfs/leveraged-and-inverse/tqqq'
const numeric=str=>Number(str.replace(/[$,%]/g,''))
const positive=n=>Number.isFinite(n)&&n>0
const iso=s=>new Date(s*1000).toISOString().slice(0,10)
const cents=n=>Math.round(n*100)/100

export function parseTqqqPortfolio(html) {
  const block=html.split('<section id="Holdings">')[1]?.split('</table>')[0]??''
  const stamp=block.match(/as of (\d{1,2})\/(\d{1,2})\/(\d{4})/)
  const fee=Number(html.match(/id="snapshot-netExpenseRatio"[^>]*>([\d.]+)%/)?.[1])
  if(!stamp || !(fee>0&&fee<3) || !/id="snapshot-ticker"[^>]*>TQQQ</.test(html)) throw Error('Missing TQQQ fund facts')
  const asOf=[stamp[3],stamp[1].padStart(2,'0'),stamp[2].padStart(2,'0')].join('-')
  if(new Date(asOf).toISOString().slice(0,10)!==asOf) throw Error('Invalid portfolio date')
  const stocks=[], derivatives=[]
  for(const row of block.split('</tr>')){
    const cells=[...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m=>m[1].trim().replaceAll('&amp;','&').replaceAll('&#39;',"'"))
    if(!cells.length||cells[0]==='--')continue
    const [raw,ticker,name,notional,value,shares]=cells
    const weight=numeric(raw)
    if(cells.length!==7||!raw.endsWith('%')||weight<0||!Number.isFinite(weight)||!name) throw Error('Invalid TQQQ row')
    if(notional!=='--'){
      if(!/^NASDAQ 100 (INDEX SWAP |E-MINI )/.test(name)||!positive(numeric(notional)))throw Error('Unrecognized derivative '+name)
      derivatives.push({name,weight,notional:numeric(notional)})
    } else {
      if(!positive(numeric(value))||!positive(numeric(shares)))throw Error('Invalid stock market value')
      stocks.push({ticker,name,weight,marketValue:numeric(value),shares:numeric(shares)})
    }
  }
  stocks.sort((a,b)=>b.weight-a.weight||b.marketValue-a.marketValue)
  const rows=[...stocks,...derivatives]
  if(stocks.length<90||!derivatives.length||Math.abs(rows.reduce((v,r)=>v+r.weight,0)-300)>5||
     new Set(rows.map(r=>r.ticker&&r.ticker!=='--'?r.ticker:r.name)).size!==rows.length)throw Error('Incomplete or duplicate TQQQ portfolio')
  const field=id=>html.match(new RegExp('id="'+id+'"[^>]*>([^<]+)<'))?.[1].trim()??''
  const stampPrice=field('price-asOfDate').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  const nav=numeric(field('price-nav')),market=numeric(field('price-marketPrice'))
  const assets=numeric(field('snapshot-netAssets')),spread=numeric(field('price-30DayMedianBidAskSpread'))
  const gross=numeric(field('snapshot-grossExpenseRatio')),frequency=field('snapshot-distributions')
  const volume=numeric(field('price-tradingVolume'))
  if(!stampPrice||![nav,market,assets,gross,volume].every(positive)||!frequency||
    !field('price-30DayMedianBidAskSpread').endsWith('%')||!(spread>=0&&spread<100))throw Error('Unverified TQQQ NAV or fund facts')
  const date=[stampPrice[3],stampPrice[1].padStart(2,'0'),stampPrice[2].padStart(2,'0')].join('-')
  if(new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid NAV date')
  return {asOf,fee,stocks,derivatives,facts:{date,nav,market,assets,spread,gross,frequency,volume}}
}

// Use quote.close for both prices. A distribution-adjusted close would change
// the prior day's quoted market price on a distribution date.
export function stockCloses(result,ticker,dates,cutoff){
  const meta=result?.meta
  if(meta?.symbol!==ticker||meta.currency!=='USD'||meta.dataGranularity!=='1d'||!(meta.regularMarketTime>=cutoff))throw Error('Unconfirmed quote '+ticker)
  const values=result.indicators.quote[0].close
  const prices=new Map()
  for(const [i,stamp] of result.timestamp.entries()){
    const day=iso(stamp)
    if(prices.has(day)||!positive(values[i]))throw Error('Invalid stock close for '+ticker)
    prices.set(day,cents(values[i]))
  }
  const closes=dates.map(day=>prices.get(day))
  if(closes.some(n=>!positive(n)))throw Error('Incomplete trading sessions for '+ticker)
  return closes
}

async function series(ticker,dates,cutoff){
  let failure
  for(const host of ['query1','query2']){
    try{
      const url=new URL('https://'+host+'.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(ticker))
      url.search=new URLSearchParams({interval:'1d',period1:Date.parse(dates[0])/1000,period2:Date.parse(dates.at(-1))/1000+86400})
      const result=JSON.parse(await fetchText(url)).chart.result?.[0]
      return stockCloses(result,ticker,dates,cutoff)
    }catch(err){failure=err}
  }
  throw failure
}

export async function refresh(){
  const comparison=JSON.parse(read('src/data/charts/tqqqQldQqqComparison.json'))
  const {through,data}=comparison
  const daily=read(dir+'daily.csv').trim().split(/\r?\n/).slice(1)
  if(daily.length!==data.length)throw Error('Incomplete TQQQ daily prices')
  const rows=daily.map((line,i)=>{
    const [date,price]=line.split(',')
    if(date!==data[i].date||!positive(+price))throw Error('Mismatched TQQQ dates')
    return {date,close:+price,adjusted:data[i].tqqq}
  })
  const prior=JSON.parse(prev('portfolio.json')||'{}')
  const snapshot=parseTqqqPortfolio(await fetchText(new URL(official)))
  if(through!==rows.at(-1).date||cents(rows.at(-1).close)!==comparison.latest_close.tqqq||through<prior.through||
    snapshot.asOf>through||snapshot.asOf<prior.asOf||Date.parse(through)-Date.parse(snapshot.asOf)>7*86400000)throw Error('Unexpected TQQQ prices or holdings date')
  const {facts}=snapshot
  if(facts.date>through||facts.date<prior.facts?.date||Date.parse(through)-Date.parse(facts.date)>7*86400000||
    !rows.slice(-7).some(row=>row.date===facts.date&&cents(row.close)===facts.market)) throw Error('ProShares and TQQQ market price disagree')
  const dates=rows.slice(-21).map(r=>r.date)
  const {through:session,closeTime:cutoff}=JSON.parse(read(dir+'session.json'))
  if(session!==through||iso(cutoff)!==through||cutoff*1000>Date.now())throw Error('Unconfirmed session')
  const quotes={}
  for(const {ticker} of snapshot.stocks.slice(0,10)){
    if(ticker==='--')continue
    quotes[ticker]=await series(ticker,dates,cutoff)
  }
  // Reuse the site's validated CPI-U observations, limited to closed months.
  const cpi=Object.fromEntries(Object.entries(JSON.parse(read('src/data/market/stock-cpi.json'))).filter(([month])=>month<through.slice(0,7)))
  const real=buildReturns({ticker:'TQQQ',name:'ProShares UltraPro QQQ',rows},cpi).returns.real
  if(!real.length||real.at(-1).date<prior.real?.at(-1)?.date)throw Error('Missing TQQQ CPI data')
  const payload={...snapshot,through,dates,quotes,real}
  fs.writeFileSync(resolve(root,dir+'portfolio.json'),JSON.stringify(payload,null,2)+'\n')
  console.log('TQQQ',through,'holdings',snapshot.asOf,snapshot.stocks.length,'stocks',Object.keys(quotes).length,'price series')
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await refresh()
