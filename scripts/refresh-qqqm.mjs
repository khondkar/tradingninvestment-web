// Run via npm run update:qqqm. Dates come from the US exchange calendar.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildReturns, download, fetchText, inflationSeries } from './refresh-stock-returns.mjs'
import { holdingReturns, treasuryHistory } from './refresh-soxl.mjs'

const root = fileURLToPath(new URL('../',import.meta.url))
const dir = 'src/data/market/qqqm/'
const read = file => readFileSync(resolve(root,file),'utf8')
const prior = file => existsSync(resolve(root,file)) ? read(file) : ''
const json = value => JSON.stringify(value,null,2)+'\n'
const first = '2020-10-13'
export const etfs = ['QQQ','QQQM','IQQQ','VUG','SCHG']
const holdingsURL = 'https://etfiq.com/funds/qqqm/holdings/'
const source = 'https://fred.stlouisfed.org/graph/fredgraph.csv?id='

export function parseHoldings(html) {
  const stamp = html.match(/<title>QQQM Holdings:.*?([A-Z][a-z]{2} \d{1,2}, 20\d\d) \| ETFIQ<\/title>/)?.[1]
  if (!stamp) throw Error('Missing dated QQQM portfolio')
  const asOf = new Date(stamp+' UTC').toISOString().slice(0,10)
  const stocks = []
  for (const match of html.matchAll(/<tr [^>]*data-fh-row="\d+"[^>]*data-fh-w="([\d.]+)"[^>]*>(.*?)<\/tr>/gs)) {
    const [rank,name,ticker,display] = [...match[2].matchAll(/<span>(.*?)<\/span>/g)].map(m=>m[1].trim())
    const weight=Number(match[1])
    if (+rank!==stocks.length+1 || !/^[A-Z][A-Z.-]*$/.test(ticker) || !name || !(weight>0 && weight<100)
        || !(Math.abs(parseFloat(display)-weight)<0.011) || weight>(stocks.at(-1)?.weight ?? 100))
      throw Error('Unexpected QQQM holdings layout')
    stocks.push({ticker,name:name.replaceAll('&amp;','&'),weight})
    if(stocks.length===10)break
  }
  if(new Set(stocks.map(s=>s.ticker)).size!==10 || stocks.reduce((n,s)=>n+s.weight,0)>100)
    throw Error('Incomplete QQQM top ten')
  return {asOf,stocks}
}

export async function weights(through, snapshot, request=fetchText) {
  try {
    const next=parseHoldings(await request(new URL(holdingsURL)))
    if(next.asOf>through || next.asOf<(snapshot?.asOf ?? '') ||
       Date.parse(through)-Date.parse(next.asOf)>7*86400000) throw Error('Unexpected portfolio date')
    return next
  } catch(error) {
    if(snapshot?.holdings?.length!==10 || !snapshot.asOf || snapshot.asOf>through) throw error
    console.warn('::warning::Keeping verified QQQM holdings dated '+snapshot.asOf+'. '+error.message)
    return {asOf:snapshot.asOf,stocks:snapshot.holdings.map(({ticker,name,weight})=>({ticker,name,weight}))}
  }
}

export function combine(records) {
  const sessions=records.QQQM.rows
  const values=etfs.map(key=>{
    const {rows}=records[key]
    const offset=sessions.length-rows.length
    if(offset<0 || rows.some((r,i)=>r.date!==sessions[i+offset].date) ||
        rows[0].date!==(key==='IQQQ'?'2024-03-20':first)) throw Error('Mismatched '+key+' sessions')
    return new Map(rows.map(row=>[row.date,row]))
  })
  return [['Date','Close',...etfs.flatMap(k=>[k,k+'Adjusted'])].join(','),
    ...sessions.map(({date,close})=>[date,close,...values.flatMap(m=>[m.get(date)?.close ?? '',m.get(date)?.adjusted ?? ''])].join(','))].join('\n')+'\n'
}

export async function refreshQqqm(through, required, closeTime) {
  if (!Number.isFinite(closeTime) || new Date(closeTime*1000).toISOString().slice(0,10)!==through ||
      closeTime*1000>Date.now() || required.at(-1)!==through) throw Error('Expected a completed exchange session')
  const previous=JSON.parse(prior(dir+'snapshot.json') || 'null')
  if(previous?.through>through) throw Error('Refusing to roll back QQQM')
  const archive=read('src/data/market/nasdaq/daily.csv').trim().split(/\r?\n/).slice(1).map(row=>row.slice(0,10))
  const records={}
  const volume50={}
  for(const ticker of ['QQQM','QQQ','IQQQ','VUG','SCHG']){
    const start=ticker==='IQQQ'?'2024-03-20':first
    const fund=await download({ticker,name:ticker==='QQQM'?'Invesco NASDAQ 100 ETF':ticker,first:start},
      through,ticker==='QQQM'?[...archive,...required]:records.QQQM.rows.map(r=>r.date),{closeTime,volumeDays:50})
    records[ticker]=fund
    volume50[ticker]=Math.round(fund.volumes.reduce((sum,n)=>sum+n,0)/50)
  }
  const daily=combine(records)
  const sessions=records.QQQM.rows.map(r=>r.date)
  const baseline=sessions.filter(d=>d.slice(0,4)<through.slice(0,4)).at(-1)
  const {asOf,stocks}=await weights(through,previous)
  const holdings=[]
  for(const stock of stocks){
    const start=stock.ticker==='SPCX' && baseline<'2026-06-12'?'2026-06-12':baseline
    const {rows}=await download({ticker:stock.ticker,first:start},through,sessions,{checkArchive:false,closeTime})
    const h=holdingReturns(stock,rows)
    holdings.push(start===baseline?h:{...h,start,since:h.ytd,ytd:null})
  }
  const cpi=inflationSeries(await fetchText(new URL(source+'CPIAUCNS')),through)
  const {annual,returns,csv}=buildReturns(records.QQQM,cpi)
  if (returns.real.at(-1)?.date < (previous?.cpiThrough ?? '') || !returns.real.length) throw Error('Missing CPI observations')
  const yields=treasuryHistory(await fetchText(new URL(source+'DGS3MO')),through,prior(dir+'rates.csv'))
    .split('\n').filter(r=>r==='' || r.startsWith('Date,') || r>='2020-10-01').join('\n')
  if(Date.parse(through)-Date.parse(yields.trim().split('\n').at(-1).slice(0,10))>7*86400000) throw Error('Stale Treasury yields')
  const snapshot={through,baseline,asOf,cpiThrough:returns.real.at(-1).date,volume50,holdings}
  for (const [path,text] of Object.entries({
    [dir+'daily.csv']:daily,[dir+'snapshot.json']:json(snapshot),[dir+'rates.csv']:yields,
    'src/data/charts/qqqmAnnualReturns.json':json(annual),'src/data/charts/qqqmReturnMethods.json':json(returns),
    'public/data/qqqm-annual-returns.csv':csv,
  })) {
    const target=resolve(root,path)
    mkdirSync(dirname(target),{recursive:true})
    writeFileSync(target,text)
  }
  console.log('QQQM close',through,records.QQQM.rows.at(-1).close,'portfolio',asOf,'volume',volume50)
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  await refreshQqqm(process.argv[2],process.argv.slice(3),Number(process.env.QQQM_CLOSE_TIME))
  const {createServer}=await import('vite')
  const vite=await createServer({root,server:{middlewareMode:true},appType:'custom',logLevel:'error'})
  try {
    const registry=await vite.ssrLoadModule('/src/research/annual-returns/etfDataRegistry.ts')
    const data=registry.getEtfResearchData('QQQM')
    if (data?.qqqm?.snapshot.through!==process.argv[2]) throw Error('Stale browser data for QQQM')
    writeFileSync(resolve(root,'src/performance/generated/etf-QQQM.json'),JSON.stringify(data))
  } finally {await vite.close()}
}
