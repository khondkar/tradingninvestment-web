import { amountLabel, defaultAmount } from './amount'
import { dividendPath, median, type Measure, type rolling } from './math'
import { complete, date, latest, money, pct, priceYtd, quote, start } from './report'

export const colors = { Worst: '#ad3d32', Best: '#006858', Latest: '#163958' }
export type Shortcut = keyof typeof colors
export type Selection = Shortcut | number
export const shortcuts: Shortcut[] = ['Worst', 'Best', 'Latest']
export type Mode = 'all' | Measure
export const metrics = [
  { key: 'price_return', title: 'Price return', detail: 'No dividends', color: '#a65a05' },
  { key: 'total_return', title: 'Total return', detail: 'Dividends reinvested', color: '#007661' },
  { key: 'real_total_return', title: 'Real return', detail: 'After inflation', color: '#385ec2' },
] as const

// Individual dates matter when CPI or the total return index lags the price.
export const ytdYear = Number(quote.date.slice(0, 4))
const sameYear = latest.is_ytd && latest.year === ytdYear
export const ytd = metrics.map(metric => {
  const value = metric.key === 'price_return' ? priceYtd : sameYear ? latest[metric.key] : null
  const through = metric.key === 'price_return' ? quote.date :
    metric.key === 'total_return' ? latest.data_through : latest.real_return_through
  if (value == null || !Number.isFinite(value) || !through) return { ...metric, text: 'Pending', through: '', day: '' }
  return { ...metric, text: (value > 0 ? '+' : '') + pct(value), through, day: date(through).split(',')[0] }
})

export function compactMoney(value: number) {
  if (Math.abs(value) >= 1e15) return '$' + (value / 1e15).toFixed(2) + 'Q'
  if (Math.abs(value) >= 1e12) return '$' + (value / 1e12).toFixed(2) + 'T'
  if (Math.abs(value) >= 1e9) return '$' + (value / 1e9).toFixed(2) + 'B'
  if (Math.abs(value) >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M'
  return value < 100 ? amountLabel(value) : money(value)
}

export function rollingChart(series: ReturnType<typeof rolling>, mode: Mode, selection: Selection, full = false, barsView = false, amount = defaultAmount) {
  const yearAt = (i: number) => full ? series[i].end : series[i].start
  const shown = metrics.filter(m => mode === 'all' || mode === m.key)
  const focus = mode === 'all' ? metrics[1] : shown[0]
  const values = series.map(row => row[focus.key])
  const last = series.length - 1
  const positions = { Worst: values.indexOf(Math.min(...values)), Best: values.indexOf(Math.max(...values)), Latest: last }
  const index = typeof selection === 'number' ? Math.min(last, selection) : positions[selection]
  const active = full ? (index === last ? 'Latest' : undefined) : typeof selection === 'number' ? shortcuts.find(k => positions[k] === index) : selection
  const highlight = colors[active ?? 'Latest']
  const all = series.flatMap(row => shown.map(m => row[m.key]))
  const min = Math.min(0, ...all), max = Math.max(0, ...all)
  const step = [2, 5, 10, 20, 25, 50].find(n => (max - min) / n <= 5) ?? 100
  const low = Math.floor(min / step) * step, high = Math.ceil(max / step) * step || step
  const ticks = Array.from({length: (high - low) / step + 1}, (_, i) => low + i * step)
  const current = series[index]
  const length = current.end - current.start + 1
  const label = (i: number) => series[i].start === series[i].end ? String(series[i].start) : series[i].start + '–' + series[i].end
  const x = (i: number) => (i + 0.5) / series.length
  const y = (v: number) => (high - v) / (high - low)
  // Each period has one group of bars. The first, second and third bars
  // share a zero line and use the same annualized percentage scale.
  const barWidth = 0.84 / shown.length / series.length
  const bars = series.flatMap((row, i) => shown.map((metric, j) => {
    const value = row[metric.key]
    return {
      key: metric.key, year: yearAt(i),
      left: x(i) + (j - shown.length/2) * barWidth, width: barWidth * 0.95,
      top: y(Math.max(value, 0)), height: Math.max(0.002, Math.abs(y(value)-y(0))),
      fill: i === index && metric.key === focus.key ? highlight : metric.color,
    }
  }))
  // Every point uses the same observation and scale as the grouped bars.
  const lines = barsView ? [] : shown.map(metric => ({
    ...metric,
    selectedY: y(current[metric.key]),
    vertices: series.map((row, i):[number,number] => [1000*x(i),100*y(row[metric.key])]),
    points: series.map((row, i) => (1000*x(i)).toFixed(2) + ',' + (100*y(row[metric.key])).toFixed(3)).join(' '),
  })).sort((a, b) => Number(a.key === focus.key) - Number(b.key === focus.key))
  const lossCount = values.filter(v => v < 0).length
  const question = full ? 'What if you invested ' + amountLabel(amount) + ' in ' + start + '?' :
    'How often did stocks lose ' + (mode === 'real_total_return' ? 'purchasing power' : 'money') +
      (length === 1 ? ' in one year?' : ' over ' + length + ' years?')
  // Compound the annual observations directly to keep full dollar values in sync with the dividend and inflation charts.
  const offset = current.start - start
  const heldRows = complete.slice(offset, offset + length)
  const comparison = metrics.map(metric => {
    const wealth = heldRows.reduce((balance,row) => balance * (1 + row[metric.key] / 100), amount)
    return { ...metric, wealth, rate: pct(current[metric.key]), exact: wealth < 100 ? amountLabel(wealth) : money(wealth),
      balance: compactMoney(wealth) }
  })
  const dividends = dividendPath(heldRows, amount)
  const largest = Math.max(1, ...dividends.map(p => p.gap))
  const gapY = (v: number) => 1 - v / largest
  const path = 'M0,100 ' + dividends.map((r, i) => 'L' + (i+1)*100/length + ',' + gapY(r.gap)*100).join(' ')
  return { amount, full, barsView, lines, current, yearAt, length, mode, question, focus, values, last, positions, index, active, highlight, bars,
    label, x, y, ticks, lossCount, comparison, dividends, path, gapY, median: median(values) }
}

export type RollingChart = ReturnType<typeof rollingChart>
