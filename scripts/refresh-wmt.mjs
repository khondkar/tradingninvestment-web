// Keep the quote, annual series, trading ranges and ETF comparisons on the same session.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { closes, buildReturns, fetchText } from './refresh-stock-returns.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(resolve(root, file), 'utf8')
const folder = 'src/data/market/wmt/'
const peers = ['SPY', 'DIA', 'XRT', 'IWD', 'IWN', 'XLP']
const stockStart = '1980-01-02'
const commonStart = '2006-06-22' // First XRT close
const round = n => Number(n.toFixed(9))
const json = x => JSON.stringify(x, null, 2) + '\n'
const csv = rows => rows.map(row => row.join(',')).join('\n') + '\n'

async function fetchDaily(symbol, first, through) {
  for (const host of ['query1', 'query2']) {
    const url = new URL('https://' + host + '.finance.yahoo.com/v8/finance/chart/' + symbol)
    url.search = new URLSearchParams({interval:'1d', period1: Date.parse(first)/1000,
      period2: Date.parse(through)/1000 + 86400, includeAdjustedClose:'true'})
    try {
      return JSON.parse(await fetchText(url)).chart.result[0]
    } catch (error) {
      if (host === 'query2') throw error
    }
  }
}

export async function refreshWmt(through, next, cutoff, required, fetchSeries = fetchDaily) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(through) || !/^\d{4}-\d{2}-\d{2}$/.test(next) ||
      !(next > through) || !Number.isFinite(cutoff) || new Date(cutoff*1000).toISOString().slice(0,10)!==through ||
      cutoff*1000 > Date.now() || required.at(-1)!==through) throw Error('A completed exchange close and next session are required')
  const daily = folder+'daily.csv'
  const old = existsSync(resolve(root,daily)) ? read(daily).trim().split(/\r?\n/).slice(1).map(row=>row.slice(0,10)) : []
  if (old.at(-1)>through) throw Error('Refusing a stale WMT refresh')
  const calendar = read('src/data/market/nasdaq/daily.csv').trim().split(/\r?\n/).slice(1).map(row=>row.slice(0,10))
  const result = await fetchSeries('WMT',stockStart,through)
  if (result.meta.instrumentType!=='EQUITY') throw Error('Unexpected WMT instrument')
  const rows = closes(result,'WMT',stockStart,through,[...old,...required,...calendar],cutoff)
  const quote = result.indicators.quote[0]
  const ranges = rows.map(({date,close},i)=>{
    const [o,h,l]=[quote.open[i],quote.high[i],quote.low[i]]
    if (![o,h,l].every(v=>Number.isFinite(v)&&v>0) || l>Math.min(o,quote.close[i]) || h<Math.max(o,quote.close[i]))
      throw Error('Invalid WMT range on '+date)
    return [date,round(o),round(h),round(l),close]
  })
  const [,open,high,low] = ranges.at(-1)
  const volume = quote.volume.at(-1)
  if (!Number.isSafeInteger(volume)||volume<=0) throw Error('Invalid WMT volume')
  const match = rows.filter(r=>r.date>=commonStart)
  const days = match.map(r=>r.date)
  const combined = match.map(r=>[r.date,r.adjusted])
  const latest = {wmt:rows.at(-1).close}
  for (const symbol of peers) {
    const series = await fetchSeries(symbol,commonStart,through)
    if (series.meta.instrumentType!=='ETF') throw Error('Unexpected fund type: '+symbol)
    const funds = closes(series,symbol,commonStart,through,days,cutoff)
    if (funds.length!==days.length) throw Error('Unmatched sessions for '+symbol)
    funds.forEach((r,i)=>combined[i].push(r.adjusted))
    latest[symbol.toLowerCase()] = funds.at(-1).close
  }
  const cpi=JSON.parse(read('src/data/market/stock-cpi.json'))
  const derived=buildReturns({ticker:'WMT',name:'Walmart',rows},cpi)
  const files = {
    [daily]: csv([['Date','Close','Adj Close'], ...rows.map(r=>[r.date,r.close,r.adjusted])]),
    [folder+'ranges.csv']: csv([['Date','Open','High','Low','Close'],...ranges]),
    [folder+'session.json']: json({symbol:'WMT',through,next,open,high,low,volume,latest}),
    [folder+'peers.csv']:csv([['Date','WMT',...peers],...combined]),
    'src/data/charts/wmtAnnualReturns.json':json(derived.annual),
    'src/data/charts/wmtReturnMethods.json':json(derived.returns),
    'public/data/wmt-annual-returns.csv':derived.csv,
  }
  for (const [file,body] of Object.entries(files)) {
    const full=resolve(root,file)
    mkdirSync(dirname(full),{recursive:true})
    writeFileSync(full,body)
  }
  console.log('WMT:',rows.length,'sessions,',days.length,'shared closes through',through)
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  await refreshWmt(process.argv[2],process.argv[3],Number(process.argv[4]),process.argv.slice(5))
