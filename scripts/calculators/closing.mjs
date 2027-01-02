import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {base, origin, read} from './data.mjs'
import {studyQuote} from './study-closes.mjs'

const charts = {'brk.b':'brkb',gspc:'sp500',dji:'dow',ixic:'nasdaq'}
const rate = (first,last) => 100*(last/first-1)
const pct = value => Number(value.toFixed(6))
const closeEnough = (actual, expected, tolerance, label) => {
  assert.ok(Number.isFinite(actual) && Number.isFinite(expected) &&
    Math.abs(actual-expected)<=tolerance, label+' disagrees with the quote archive')
}

// A separate quote refresh can retain a pre-distribution adjustment even
// when the raw close and date match. Take BOTH adjustments from the daily
// study that produced the return, checking its dates and prices independently.
function studyEndpoints(symbol, csv, start, end) {
  const [header,...lines]=csv.trim().split(/\r?\n/)
  const fields=header.split(',')
  assert.deepEqual(fields.slice(0,2),['Date','Close'])
  const column=fields.indexOf(['QQQM','SQQQ'].includes(symbol)?symbol+'Adjusted':'Adj Close')
  assert.ok(column>=2,symbol+' missing adjusted close column')
  const rows=lines.map(line=>line.split(','))
  const first=rows.findLast(([day])=>day<end[0].slice(0,4))
  const last=rows.at(-1)
  return [first,last].map((row,i)=>{
    const [day,price]=i===0?start:end
    assert.equal(row?.[0],day,symbol+' study endpoint differs from quote date')
    assert.equal(rows.filter(r=>r[0]===day).length,1,symbol+' duplicate study endpoint')
    // The article price archive rounds unadjusted closes to six decimals.
    closeEnough(Number(row[1]),price,.000000501,symbol+' study close on '+day)
    const adjusted=Number(row[column])
    assert.ok(Number.isFinite(adjusted) && adjusted>0,symbol+' invalid adjusted close on '+day)
    return adjusted
  })
}

// Partial years never enter the compounding tables. Report their own
// endpoints so a consumer can recompute the result without JavaScript.
export function sessionReport(symbol, quote, annual, method, real, studyCsv) {
  if(annual===null)return undefined
  const through=annual.through_date
  const year=Number(through.slice(0,4))
  assert.equal(symbol,quote.symbol)
  assert.equal(annual.year,year)
  assert.equal(quote.rows.at(-1)[0],quote.through)
  // A completed nominal year awaiting December CPI is not a YTD observation.
  if(method?.is_ytd===false){
    assert.equal(method.year,year)
    assert.equal(method.data_through,through)
    assert.ok(through.startsWith(year+'-12-'),symbol+' completed year before December')
    return undefined
  }
  const start=quote.rows.findLast(([day])=>day<through.slice(0,4))
  const end=quote.rows.find(([day])=>day===through)
  assert.ok(start && end && start[0].startsWith((year-1)+'-12-') &&
    start[1]>0 && end[1]>0, symbol+' incomplete annual window')
  const price=rate(start[1],end[1])
  closeEnough(annual.return_pct,price,.00501,symbol+' YTD price')
  const result={symbol,as_of:through,period:'YTD',start_close_date:start[0],
    closing_unit:symbol.startsWith('^')?'index points':'USD',start_close:start[1],end_close:end[1],
    price_return_pct:pct(price),source:'https://finance.yahoo.com/quote/'+encodeURIComponent(symbol.replace('.','-'))+'/history/',
    calculation:'100 × (end close / prior year-end close − 1). Price excludes distributions. Total uses adjusted closes.'}
  if (studyCsv!==undefined) assert.ok(method,symbol+' missing study return')
  if (method) {
    assert.equal(method.data_through,through,symbol+' total return cutoff differs from price cutoff')
    assert.equal(method.year,year)
    closeEnough(method.price_return,price,.0002,symbol+' annual price')
    const [first,last]=studyCsv===undefined
      ? [quote.annualAdjusted?.[start[0]],quote.annualAdjusted?.[through]]
      : studyEndpoints(symbol,studyCsv,start,end)
    if (first>0 && last>0) {
      const total=rate(first,last)
      closeEnough(method.total_return,total,.001,symbol+' total return')
      Object.assign(result,{start_adjusted:first,end_adjusted:last,total_return_pct:pct(total)})
    } else {
      // An earlier matched study may be between independently scheduled jobs.
      // Do not infer an adjusted close from unadjusted prices.
      assert.notEqual(through,quote.through,symbol+' missing adjusted inputs')
      assert.ok(Number.isFinite(method.total_return))
      result.total_return_pct=pct(method.total_return)
    }
  }
  if (real?.date && real.year===year && Number.isFinite(real.real)) {
    assert.ok(real.date<=through)
    result.real_total={as_of:real.date,return_pct:pct(real.real),basis:'CPI-U, dividends reinvested'}
  }
  return result
}

export function closingSnapshot(c,dist) {
  const {id,symbol}=c
  const file=path.resolve('src/data/article-prices',id.toUpperCase()+'.json')
  if(!fs.existsSync(file))return
  const quote=studyQuote(read(file))
  const board=['qqq','spy'].includes(id)
  const folder='src/data/charts/'
  const data=board?read('src/pages/sectors/indexdata/'+id+'.json'):
    read(folder+(charts[id]??id)+'AnnualReturns.json')
  const fileMethods=folder+(id==='brk.b'?'brk-b':id)+'ReturnMethods.json'
  const rates=board?data:fs.existsSync(fileMethods)?read(fileMethods):null
  const method=(board?rates.methods:rates?.data)?.at(-1)
  const annual=board?{year:method.year,through_date:method.data_through,return_pct:method.price_return}:data.current_year
  const studyCsv=['soxl','qqqm','sqqq'].includes(id)
    ?fs.readFileSync('src/data/market/'+id+'/daily.csv','utf8'):undefined
  const report=sessionReport(symbol,quote,annual,method,rates?.real?.at(-1),studyCsv)
  if(board){
    // Preserve the original two columns and date each row, including YTD.
    const header=id==='spy'?'Year,Price Return (%)':'Year,Return (%)'
    const rows=data.methods.map(r=>[r.year,r.price_return.toFixed(4),
      r.is_ytd?'YTD':'full year',r.data_through].join(','))
    fs.writeFileSync(path.join(dist,'data',id+'-annual-returns.csv'),
      [header+',Period,Through',...rows].join('\n')+'\n')
  }
  if(!report)return
  report.article=c.article
  const dest=path.join(dist,base,id,'ytd.json')
  fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n')
  return {...report,url:origin+base+id+'/ytd.json'}
}
