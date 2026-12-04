// Use the SPY leg of the existing UPRO generator, preserving its matched daily window.
import fs from 'node:fs'
const charts = new URL('../src/data/charts/', import.meta.url)
const {range, data} = JSON.parse(fs.readFileSync(new URL('uproVsSpyDrawdowns.json', charts)))
let peak = data[0]
let trough = peak
const episodes = []
function record(recovery) {
  const loss = 100 * (trough.benchmark_adjusted_close / peak.benchmark_adjusted_close - 1)
  if (loss <= -10) episodes.push({peak: peak.date, trough: trough.date, recovery, loss: +loss.toFixed(2)})
}
for (const day of data.slice(1)) {
  if (day.benchmark_adjusted_close >= peak.benchmark_adjusted_close) {
    record(day.date)
    peak = trough = day
  } else if (day.benchmark_adjusted_close < trough.benchmark_adjusted_close) {
    trough = day
  }
}
record(null)
fs.writeFileSync(new URL('spyEpisodes.json', charts), JSON.stringify({range, episodes}, null, 2) + '\n')
