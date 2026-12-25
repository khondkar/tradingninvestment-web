import { complete, coverage, date, decadeSeries, nominal, pct, quote, real } from './report'
import { metrics, rollingChart, ytd, ytdYear } from './rollingChart'
import { markOnRight, tniMarkSvg } from './tniMark'

// Reuse the dashboard's complete ten-year paths, including its axes and colors.
// The three headline statistics cover all complete years. YTD has its own row.
export function rollingSocial() {
  const chart = rollingChart(decadeSeries, 'all', 'Latest')
  const ink = '#102942', mint = '#006859', muted = '#4e6068', rule = '#dad6c7'
  const text = (x: number, y: number, value: string, size: number, color = ink,
    weight = 600, anchor = 'start') =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${value}</text>`
  const cards = [
    {title: 'Compound return', rate: nominal.cagr, detail: 'Dividends reinvested', color: metrics[1].color},
    {title: 'After inflation', rate: real.cagr, detail: 'Real compound return', color: metrics[2].color},
    {title: 'Average annual return', rate: nominal.mean, detail: 'Arithmetic mean', color: ink},
  ].map(({title, rate, detail, color}, i) => {
    const x = 40 + i * 378
    return `<rect x="${x}" y="134" width="364" height="148" rx="15" stroke="${rule}" fill="#fffdf7"/>` +
      text(x + 21, 168, title, 23, ink, 700) +
      text(x + 19, 230, pct(rate), 62, color, 700) +
      text(x + 21, 263, detail, 21, muted, 500)
  }).join('')
  const legend = metrics.map((item, i) => {
    const x = [638, 817, 1050][i]
    return `<path d="M${x} 320 h29" stroke="${item.color}" stroke-width="5" stroke-linecap="round"/>` +
      text(x + 39, 327, ['Price only', 'With dividends', 'Real'][i], 18, item.color, 700)
  }).join('')
  const y = (v: number) => 355 + chart.y(v) * 138
  const grid = chart.ticks.map(v =>
    `<path d="M102 ${y(v)} H1156" stroke="${v ? rule : '#87948c'}" stroke-width="${v ? 1 : 1.5}"/>` +
    text(88, y(v) + 6, v + '%', 17, muted, 500, 'end')
  ).join('')
  const lines = chart.lines.map(line =>
    `<polyline points="${line.points}" transform="translate(102 355) scale(1.054 1.38)" stroke="${line.color}" stroke-width="${line.key === chart.focus.key ? 2.6 : 1.7}" stroke-linejoin="round" fill="none"/>`
  ).join('')
  const labels = [0,1,2,3,4,5,6].map(n => {
    const i = Math.round(n * chart.last / 6)
    return text(102 + 1054 * chart.x(i), 521, String(chart.yearAt(i)), 18, muted, 500, n === 0 ? 'start' : n === 6 ? 'end' : 'middle')
  }).join('')
  const strip = ytd.map((item, i) => {
    const x = 226 + i * 315
    return text(x, 587, item.title.split(' ')[0], 21, muted) +
      text(x + 70, 588, item.text, 26, item.color, 700) + text(x + 198, 586, item.day, 18, muted, 500)
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Arial,Liberation Sans,DejaVu Sans,sans-serif">
    <rect width="1200" height="630" fill="#fbf7ec"/>
    ${tniMarkSvg(40, 24, 48, 1, ink)}
    ${text(100,47,'TradingNInvestment',22,mint,700)}
    ${text(1158,46,complete.length + ' complete years   ·   Updated ' + date(quote.date),20,muted,500,'end')}
    ${text(38,108,'Average U.S. stock market return',45,ink,700)}
    ${text(1158,106,coverage,34,mint,700,'end')}
    ${cards}
    ${text(40,328,'Annualized 10-year returns by start year',24,ink,700)}${legend}
    ${grid}${tniMarkSvg(markOnRight(chart) ? 1095 : 114, 363, 44, .5, ink)}${lines}${labels}
    <rect x="40" y="546" width="1120" height="65" rx="13" fill="#f0ebdb"/>
    ${text(59,587,ytdYear + ' YTD',23,mint,700)}${strip}
  </svg>`
}
