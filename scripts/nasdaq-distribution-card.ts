import { distribution, distributionColors, type Observation } from '../src/research/annual-returns/nasdaqMeasures.ts'
import { tniMarkSvg } from '../src/research/market-returns/tniMark.ts'

// Match the full-history, ten-percentage-point view of the article.
export function nasdaqDistributionCard(data: Observation[], endYear: number) {
  const years = data.filter(d => d.year <= endYear).sort((a, b) => a.year - b.year)
  if (!years.length) throw Error('No completed Nasdaq returns for the research card')
  const bins = distribution(years, 10)
  const peak = Math.max(...bins.map(b => b.years.length))
  const modes = bins.filter(b => b.years.length === peak)
  const low = years.reduce((a,b) => a.value < b.value ? a : b)
  const high = years.reduce((a,b) => a.value > b.value ? a : b)
  const { gain, loss, mode } = distributionColors
  const ink = '#102b49', slate = '#425b76', brand = '#103972'
  const pct = (n: number, digits = 0) =>
    (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(digits) + '%'
  const plot: string[] = []
  function label(x:number, y:number, value:string | number, size:number, fill=ink, weight=700, anchor='start') {
    plot.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${value}</text>`)
  }
  function rect(x:number, y:number, w:number, h:number, fill:string, radius=0) {
    plot.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${radius}"/>`)
  }
  rect(0, 0, 1200, 630, '#ffffff')
  rect(0, 0, 1200, 7, brand)
  label(52, 51, `NASDAQ COMPOSITE   /   ${years[0].year}–${years.at(-1)!.year}`, 22, brand)
  plot.push(tniMarkSvg(945, 23, 62, 1, ink))
  rect(1023, 25, 2, 28, '#bccadd')
  label(1148, 47, 'RESEARCH', 20, ink, 700, 'end')
  label(50, 116, 'Annual price return distribution', 56)
  const frequency = `${peak} of ${years.length} years (${(100 * peak / years.length).toFixed(1)}%)`
  const summary = modes.length === 1
    ? `The most frequent range was ${pct(modes[0].lo)} to under ${pct(modes[0].hi)}, with ${frequency}.`
    : `${modes.length} ranges tied for the highest count, each with ${frequency}.`
  label(53, 160, summary, 27, slate, 400)
  label(54, 207, 'Number of years', 20, ink)
  for (const [x, color, text] of [[637,loss,'Negative'],[790,gain,'Non-negative'],[982,mode,'Most frequent']] as const) {
    rect(x, 191, 16, 16, color, 3)
    label(x + 24, 206, text, 19, slate, 500)
  }
  const left = 70, step = 1060 / bins.length, baseline = 496, unit = 242 / peak
  const tick = (x:number, n:number) => label(x, 525, pct(n), 18, slate, 500, 'middle')
  for (let n = 0; n <= peak; n += Math.ceil(peak / 5)) {
    const y = baseline - n * unit
    rect(left, y, 1060, 1, n ? '#d2dfea' : '#89a3bb')
    label(53, y + 6, n, 17, slate, 400, 'end')
  }
  bins.forEach((bin, i) => {
    const x = left + i * step, count = bin.years.length
    const color = count === peak ? mode : bin.lo < 0 ? loss : gain
    tick(x, bin.lo)
    bin.years.forEach((point, j) => {
      const y = baseline - (j + 1) * unit
      rect(x + 3, y, step - 6, unit - 1.3, color, 2)
      label(x + step/2, y + unit * 0.72, point.year, Math.min(16, unit * 0.72), '#fff', 700, 'middle')
    })
    label(x + step/2, baseline - count * unit - 8, count, 20, count ? color : slate, 700, 'middle')
  })
  tick(1130, bins.at(-1)!.hi)
  label(600, 557, 'Annual price return', 20, ink, 700, 'middle')
  rect(52, 574, 1096, 1, '#cddbea')
  label(53, 610, `Lowest    ${low.year}   ${pct(low.value, 2)}`, 21, loss)
  label(368, 610, `Highest    ${high.year}   ${pct(high.value, 2)}`, 21, gain)
  label(1148, 610, 'TradingNInvestment.com', 21, brand, 700, 'end')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Arial, sans-serif">${plot.join('')}</svg>`
}
