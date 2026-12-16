// Run after the monthly CPI release. Optional arguments are downloaded FRED
// CSVs (NASDAQXCMP, CPIAUCNS). Daily Nasdaq builds never require a network call.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const base = new URL('../src/data/', import.meta.url)
const output = new URL('charts/nasdaqAdjustments.json', base)

async function series(id, path) {
  if (path) return readFileSync(path, 'utf8')
  const res = await fetch('https://fred.stlouisfed.org/graph/fredgraph.csv?id=' + id,
    {signal: AbortSignal.timeout(30000)})
  if (!res.ok) throw new Error(id + ': ' + res.status)
  return res.text()
}

function observations(text, key) {
  const [header, ...lines] = text.trim().split(/\r?\n/)
  const col = header.split(',').indexOf(key)
  if (col < 0) throw Error('Expected ' + key)
  const result = new Map()
  for (const line of lines) {
    const fields = line.split(',')
    const value = Number(fields[col])
    if (Number.isFinite(value) && value > 0) result.set(fields[0], value)
  }
  return result
}

export function adjust(closes, totals, inflation) {
  const price = observations(closes, 'Close')
  const xcmp = observations(totals, 'NASDAQXCMP')
  const cpi = observations(inflation, 'CPIAUCNS')
  const ends = new Map()
  for (const date of price.keys()) ends.set(date.slice(0, 7), date)
  const throughMonth = [...ends.keys()].reverse().find(month =>
    cpi.has(month + '-01') && xcmp.has(ends.get(month)) && month < [...ends.keys()].at(-1))
  if (!throughMonth) throw Error('No shared complete month')
  const years = []
  for (let year = 1971; year <= Number(throughMonth.slice(0,4)); year++) {
    const month = year === Number(throughMonth.slice(0,4)) ? throughMonth : year + '-12'
    const date = ends.get(month)
    if (!date || !cpi.has(month + '-01') || (year >= 2003 && !xcmp.has(date))) {
      throw Error('Missing month-end observation for ' + month)
    }
    years.push({ date, close: price.get(date), cpi: cpi.get(month + '-01'), xcmp: xcmp.get(date) })
  }
  return { throughMonth, years }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const price = readFileSync(new URL('market/nasdaq/daily.csv', base), 'utf8')
  const archive = adjust(price, await series('NASDAQXCMP', process.argv[2]), await series('CPIAUCNS', process.argv[3]))
  const previous = existsSync(output) ? JSON.parse(readFileSync(output, 'utf8')).throughMonth : '2025-12'
  if (archive.throughMonth < previous) throw Error('Incomplete adjusted history')
  writeFileSync(output, JSON.stringify(archive, null, 2) + '\n')
  console.log('Nasdaq adjustments aligned through', archive.throughMonth)
}
