// One-time pre-inception inputs, independent of the article's daily price updater.
// node scripts/build-tqqq-prelaunch.mjs path/to/NASDAQXNDX.html path/to/DFF.csv
// Download the public table https://fred.stlouisfed.org/data/NASDAQXNDX
// and https://fred.stlouisfed.org/graph/fredgraph.csv?id=DFF
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const [indexPath, fundsPath] = process.argv.slice(2)
const index = readFileSync(indexPath, 'utf8')
const funds = readFileSync(fundsPath, 'utf8').trim().split(/\r?\n/)
assert.ok(index.includes('NASDAQXNDX'))
assert.match(funds.shift(), /^(observation_date|DATE),DFF$/)
const rates = new Map(funds.map(line => line.split(',')))
const data = [...index.matchAll(/(\d{4}-\d\d-\d\d)(?:<\/th>\s*<td[^>]*>|\|)\s*(\d+\.\d+)/g)]
  .filter(m => m[1] >= '1999-03-04' && m[1] <= '2010-02-08')
const folder = new URL('../src/data/market/', import.meta.url)
// Use the Composite trading dates for a coverage check only. Never use Composite returns.
const calendar = readFileSync(new URL('nasdaq/daily.csv',folder),'utf8').split(/\r?\n/)
  .map(row=>row.slice(0,10)).filter(day=>day>='1999-03-04' && day<='2010-02-08')
assert.equal(data.length, 2751)
assert.deepEqual(data.map(m=>m[1]), calendar)
const out = ['date,indexChange,overnightCost']
for (let i=0; i<data.length; i++) {
  const [,date,level] = data[i]
  assert.ok(Number(level)>0)
  if (!i) {out.push(date+',0,0'); continue}
  const [,start,prev] = data[i-1]
  let cost = 0
  for (let t=Date.parse(start); t<Date.parse(date); t+=86400000) {
    const d = new Date(t).toISOString().slice(0,10)
    const rate = rates.get(d)
    assert.ok(rate && Number.isFinite(+rate), 'Missing overnight rate on '+d)
    cost += +rate/36000
  }
  const change = +level / +prev - 1
  assert.ok(Math.abs(change)<.25 && cost>=0 && cost<.01)
  out.push([date, change.toFixed(12), cost.toFixed(12)].join(','))
}
writeFileSync(new URL('tqqq/prelaunch.csv', folder),out.join('\n')+'\n')
console.log('Generated',data.length,'index dates and overnight accruals.')
