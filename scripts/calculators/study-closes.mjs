import assert from 'node:assert/strict'
import fs from 'node:fs'

// These six studies refresh independently of the all-symbol quote job.
// Only extend an archive forwards. Never repair holes or overwrite a close.
const studies={'^DJI':'dow','^IXIC':'nasdaq','^GSPC':'sp500',QQQM:'qqqm',SOXL:'soxl',SQQQ:'sqqq'}
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'))

function dailyRows(symbol, id) {
  if (symbol==='^GSPC') {
    // The S&P refresh publishes its closing series in the drawdown download.
    const study=json('public/data/research/sp500-drawdowns.json')
    assert.equal(study.symbol,symbol)
    return study.series.map(r=>[r.date,r.close])
  }
  const [header,...lines]=fs.readFileSync('src/data/market/'+id+'/daily.csv','utf8').trim().split(/\r?\n/)
  const fields=header.split(',')
  const col=fields.indexOf('Close')
  assert.ok(fields[0]==='Date' && col>0,symbol+' missing daily close column')
  return lines.map(line=>{
    const row=line.split(',')
    return [row[0],Number(row[col])]
  })
}

export function extendCloses(quote, through, rows) {
  const {symbol,through:shared}=quote
  assert.equal(quote.rows.at(-1)?.[0],shared,symbol+' invalid quote cutoff')
  assert.equal(rows.at(-1)?.[0],through,symbol+' daily and annual study cutoffs differ')
  const year=through.slice(0,4)
  const start=rows.findLast(([date])=>date<year)
  const anchor=quote.rows.findLast(([date])=>date<year)
  const common=rows.findIndex(([date])=>date===shared)
  assert.ok(start && anchor && common>=0,symbol+' missing shared closing history')
  assert.equal(start[0],anchor[0],symbol+' prior year-end dates differ')
  // Dow is stored in cents. Nasdaq may revise sub-cent precision. The S&P
  // download has four decimals and article ETF prices have six.
  const tolerance=symbol==='^GSPC'?.000051:symbol.startsWith('^')?.005001:.000000501
  for (const [study,archived] of [[start,anchor],[rows[common],quote.rows.at(-1)]]) {
    assert.ok(study[1]>0 && archived[1]>0 && Math.abs(study[1]-archived[1])<=tolerance,
      symbol+' study close disagrees with archive on '+archived[0])
  }
  const tail=rows.slice(common+1)
  let last=shared
  for (const [date,price] of tail) {
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(date) && date>last &&
      new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date &&
      Number.isFinite(price) && price>0,symbol+' invalid daily extension on '+date)
    last=date
  }
  // Do not carry OHLC, volume or annual adjustments onto another session.
  return {symbol,through,rows:[...quote.rows,...tail],closeOnly:true}
}

export function studyQuote(quote) {
  const id=studies[quote.symbol]
  if (!id) return quote
  const study=json('src/data/charts/'+id+'AnnualReturns.json')
  assert.equal(study.ticker,quote.symbol)
  const through=study.current_year?.through_date ?? study.latest_close?.date ??
    (id==='nasdaq' ? json('src/data/market/nasdaq/metadata.json').last_date : undefined)
  if (!through && study.current_year===null) return quote
  assert.ok(through,quote.symbol+' missing annual close date')
  if (through<=quote.through) return quote
  return extendCloses(quote,through,dailyRows(quote.symbol,id))
}
