import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

// Build the chart and risk views from the same close archive as the scheduled
// annual and monthly job. Do not ship raw OHLCV data to every browser.
type Close = { date: string, close: number }
type Event = {
  peak: string, trough: string, recovery: string | null, loss: number,
  peakClose: number, troughClose: number, recoveryClose: number | null
}

export function nasdaqHistory(csv: string) {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  const ix = header.split(',').indexOf('Close')
  const monthly = new Map<string, Close>()
  const events: Event[] = []
  const daily: [string, number, number][] = []
  let peak: Close | undefined
  let low: Close
  const record = (end: Close | null) => {
    if (!peak || peak === low) return
    const loss = 100 * (low.close / peak.close - 1)
    if (end && loss > -10 + 1e-10) return
    events.push({
      peak: peak.date, peakClose: peak.close, trough: low.date, troughClose: low.close,
      recovery: end?.date ?? null, recoveryClose: end?.close ?? null, loss,
    })
  }
  for (const line of lines) {
    const cells = line.split(',')
    const date = cells[0]
    const close = Number(cells[ix])
    if (!Number.isFinite(Date.parse(date)) || date <= (daily.at(-1)?.[0] ?? '') ||
        !Number.isFinite(close) || close <= 0) throw Error('Invalid Nasdaq close on ' + date)
    const point = { date, close }
    monthly.set(date.slice(0, 7), point)
    if (!peak || close >= peak.close) {
      record(point)
      peak = low = point
    } else if (close < low!.close) low = point
    daily.push([date, close, +(100 * (close / peak.close - 1)).toFixed(5)])
  }
  if (!peak) throw Error('Empty Nasdaq daily series')
  record(null)
  const [through, currentClose, currentDrawdown] = daily.at(-1)!
  const windows = [1, 2, 3, 5, 10, 20].map(years => {
    const start = new Date(through)
    start.setUTCFullYear(start.getUTCFullYear() - years)
    const first = start.toISOString().slice(0, 10)
    return { years, firstDate: daily.find(([date]) => date >= first)![0] }
  })
  // Keep exact turning points and monthly drawdown extrema in the older
  // part of the chart. All event measures above use the complete daily record.
  const keep = new Set([daily[0][0], ...events.flatMap(e => [e.peak, e.trough, e.recovery])])
  const recent = windows.at(-1)!.firstDate
  const extremes = new Map<string, [number,number]>()
  daily.forEach(([date, , loss], i) => {
    if (date >= recent) return
    const key = date.slice(0,7)
    const [a,b] = extremes.get(key) ?? [i,i]
    extremes.set(key, [loss < daily[a][2] ? i : a, loss > daily[b][2] ? i : b])
  })
  for (const [a,b] of extremes.values()) { keep.add(daily[a][0]); keep.add(daily[b][0]) }
  const points = daily.filter(([date]) => date >= recent || keep.has(date))
  return {
    monthly: [...monthly.values()],
    risk: { through, currentClose, currentDrawdown, firstDate: daily[0][0],
      peakClose: peak.close, peakDate: peak.date, events, points, windows },
  }
}

export function nasdaqData(): Plugin {
  const id = 'virtual:nasdaq-history'
  const daily = resolve('src/data/market/nasdaq/daily.csv')
  const annual = resolve('src/data/charts/nasdaqAnnualReturns.json')
  const name = 'data/nasdaq-annual-returns.csv'
  function csv() {
    const { data, current_year } = JSON.parse(readFileSync(annual, 'utf8'))
    const rows = data.map((r: { year: number, value: number }) => [r.year, r.value])
    if (current_year) rows.push([current_year.year, current_year.return_pct])
    return 'Year,Return (%)\n' + rows.map((row: number[]) => row.join(',')).join('\n') + '\n'
  }
  return {
    name: 'nasdaq-index-history',
    resolveId(source) { if (source === id) return '\0' + id },
    load(source) {
      if (source !== '\0' + id) return
      this.addWatchFile(daily)
      this.addWatchFile(annual)
      const history = nasdaqHistory(readFileSync(daily, 'utf8'))
      const ytd = JSON.parse(readFileSync(annual, 'utf8')).current_year
      if (ytd && ytd.through_date !== history.risk.through) throw Error('Mismatched Nasdaq closes')
      return 'export default ' + JSON.stringify(history)
    },
    configureServer(server) {
      server.middlewares.use('/' + name, (_, res) => {
        res.setHeader('Content-Type', 'text/csv')
        res.end(csv())
      })
    },
    generateBundle(options) {
      if (options.dir && !this.environment.config.build.ssr) this.emitFile({type:'asset', fileName:name, source:csv()})
    }
  }
}
