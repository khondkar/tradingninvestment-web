import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildReturns, download, fetchText, inflationSeries } from './refresh-stock-returns.mjs'
import { treasuryHistory } from './refresh-soxl.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const dir = 'src/data/market/sqqq/'
const read = file => readFileSync(resolve(root,file),'utf8')
const prior = file => existsSync(resolve(root,file)) ? read(file) : ''
const json = data => JSON.stringify(data,null,2)+'\n'
const first = '2010-02-11'
const source = 'https://www.proshares.com/our-etfs/leveraged-and-inverse/sqqq'
const fred = 'https://fred.stlouisfed.org/graph/fredgraph.csv?id='
const tickers = ['SQQQ','PSQ','QID','QQQ','TQQQ']

export function portfolio(html) {
  const block = html.split('<section id="Holdings">')[1]?.split('</table>')[0] || ''
  const stamp = block.match(/as of (\d{1,2})\/(\d{1,2})\/(\d{4})/)
  const fee = Number(html.match(/id="snapshot-netExpenseRatio"[^>]*>([\d.]+)%/i)?.[1])
  if(!stamp || !(fee>0 && fee<3)) throw Error('Missing SQQQ fund facts')
  const asOf = new Date(Date.UTC(+stamp[3],+stamp[1]-1,+stamp[2])).toISOString().slice(0,10)
  const exposure = []
  for (const row of block.split('</tr>')) {
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m=>m[1].trim().replaceAll('&amp;','&'))
    if(!cells.length || cells[0]==='--') continue
    const [weight,,label] = cells
    if(!/^-[\d.]+%$/.test(weight) || !/^NASDAQ 100 (INDEX SWAP |E-MINI )/.test(label))
      throw Error('Unexpected SQQQ derivative')
    exposure.push({label, weight:parseFloat(weight)})
  }
  const total = exposure.reduce((n,r)=>n+r.weight,0)
  if(!exposure.length || !(Math.abs(total+300)<4) || new Set(exposure.map(r=>r.label)).size!==exposure.length)
    throw Error('Incomplete SQQQ exposure')
  return {asOf,fee,exposure}
}

export async function refresh(through,required,closeTime) {
  if(!Number.isFinite(closeTime) || new Date(closeTime*1000).toISOString().slice(0,10)!==through ||
      closeTime*1000>Date.now() || required.at(-1)!==through) throw Error('Expected a completed exchange session')
  const previous=JSON.parse(prior(dir+'snapshot.json') || 'null')
  if(previous?.through>through) throw Error('Refusing to roll back SQQQ')
  const dates=read('src/data/market/nasdaq/daily.csv').trim().split(/\r?\n/).slice(1).map(r=>r.slice(0,10))
  const funds={},volume50={}
  for(const ticker of [...tickers,'^NDX']){
    const known=funds.SQQQ ? funds.SQQQ.rows.map(r=>r.date) : [...dates,...required]
    const record=await download({ticker,first,name:ticker==='SQQQ'?'ProShares UltraPro Short QQQ':ticker},
      through,known,{checkArchive:ticker==='SQQQ',closeTime,volumeDays:ticker==='^NDX'?0:50})
    if(funds.SQQQ && (known.length!==record.rows.length || record.rows.some((r,i)=>r.date!==known[i])))
      throw Error('Mismatched sessions for '+ticker)
    if(record.volumes)volume50[ticker]=Math.round(record.volumes.reduce((n,v)=>n+v,0)/50)
    funds[ticker]=record
  }
  const daily=[['Date','Close','SQQQAdjusted','NDX',...tickers.slice(1).flatMap(k=>[k,k+'Adjusted'])].join(','),
    ...funds.SQQQ.rows.map(({date,close,adjusted},i)=>[date,close,adjusted,funds['^NDX'].rows[i].close,
      ...tickers.slice(1).flatMap(k=>[funds[k].rows[i].close,funds[k].rows[i].adjusted])].join(','))].join('\n')+'\n'
  const info=portfolio(await fetchText(new URL(source)))
  if(info.asOf>through || info.asOf<(previous?.asOf || first) || Date.parse(through)-Date.parse(info.asOf)>7*86400000)
    throw Error('Unexpected ProShares portfolio date')
  const cpi=inflationSeries(await fetchText(new URL(fred+'CPIAUCNS')),through)
  const {annual,returns,csv}=buildReturns(funds.SQQQ,cpi)
  const cpiThrough=returns.real.at(-1)?.date
  if(!cpiThrough || cpiThrough<(previous?.cpiThrough || first)) throw Error('Missing CPI observations')
  const rates=treasuryHistory(await fetchText(new URL(fred+'DGS3MO')),through,prior(dir+'rates.csv'),'2010-02-01')
  if(Date.parse(through)-Date.parse(rates.trim().split('\n').at(-1).slice(0,10))>7*86400000) throw Error('Stale Treasury series')
  const snapshot={through,cpiThrough,volume50,...info}
  for(const [path,text] of Object.entries({
    [dir+'daily.csv']:daily,[dir+'snapshot.json']:json(snapshot),[dir+'rates.csv']:rates,
    'src/data/charts/sqqqAnnualReturns.json':json(annual),
    'src/data/charts/sqqqBenchmarkAnnualReturns.json':json(buildReturns(funds.QQQ,cpi).annual),
    'src/data/charts/sqqqReturnMethods.json':json(returns),'public/data/sqqq-annual-returns.csv':csv,
  })){
    const target=resolve(root,path)
    mkdirSync(dirname(target),{recursive:true})
    writeFileSync(target,text)
  }
  console.log('SQQQ',through, funds.SQQQ.rows.length,'common closes. Portfolio',info.asOf)
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  await refresh(process.argv[2],process.argv.slice(3),Number(process.env.SQQQ_CLOSE_TIME))
  const {createServer}=await import('vite')
  const vite=await createServer({root,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'error'})
  try{
    const registry=await vite.ssrLoadModule('/src/research/annual-returns/leveragedEtfDataRegistry.ts')
    const payload=registry.getLeveragedEtfResearchData('SQQQ')
    if(payload?.sqqq?.snapshot.through!==process.argv[2])throw Error('Stale SQQQ client history')
    writeFileSync(resolve(root,'src/performance/generated/leveraged-SQQQ.json'),JSON.stringify(payload))
  }finally{await vite.close()}
}
