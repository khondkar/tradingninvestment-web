import { histories } from '../src/research/annual-returns/qqqmStudy.ts'
import { tniMarkSvg } from '../src/research/market-returns/tniMark.ts'

// The article compares year-end prices. Keep this historical example fixed
// when the daily update appends new sessions to the five-fund dataset.
export function qqqmRecoveryCard(csv: string) {
  const dates = ['2021-12-31', '2022-12-30', '2023-12-29']
  const series = histories(csv).QQQM.filter(p => p.date >= dates[0] && p.date <= dates[2])
  const [start, turn, end] = dates.map(date => series.findIndex(p => p.date === date))
  if (start !== 0 || turn < 1 || end <= turn) throw Error('Missing QQQM year-end prices')
  const balance = (i: number) => 10000 * series[i].price / series[start].price
  const money = (i: number) => '$' + Math.round(balance(i)).toLocaleString('en-US')
  const change = (i: number, j: number) => {
    const pct = 100 * (balance(j) / balance(i) - 1)
    return (pct < 0 ? '−' : '+') + Math.abs(pct).toFixed(2) + '%'
  }
  const ink = '#102b49', muted = '#425b76', loss = '#b53738', gain = '#00765c'
  const x = (i: number) => 74 + 1052 * i / end
  const y = (amount: number) => 253 + (10000 - amount) * 0.064
  const point = (i: number) => x(i).toFixed(1) + ',' + y(balance(i)).toFixed(1)
  const parts: string[] = []
  function label(left: number, top: number, value: string, size: number, color = ink, align = 'start', weight = 700) {
    parts.push(`<text x="${left}" y="${top}" fill="${color}" font-size="${size}" text-anchor="${align}" font-weight="${weight}">${value}</text>`)
  }
  parts.push('<rect width="1200" height="630" fill="white"/><rect width="1200" height="8" fill="#103972"/>')
  parts.push(tniMarkSvg(949, 33, 60, 1, ink))
  label(1148, 58, 'RESEARCH', 21, ink, 'end')
  label(54, 58, 'NASDAQ-100   /   ETF RESEARCH', 22, '#174f91')
  label(51, 129, 'QQQM’s fall and recovery', 59)
  label(54, 174, 'Growth of $10,000, excluding dividends', 30, muted, 'start', 400)
  label(1148, 132, change(start, end), 59, gain, 'end')
  label(1148, 173, 'Two-year price return', 24, muted, 'end', 400)
  parts.push(`<path d="M74 253H1126" stroke="#7f97b0" stroke-width="2" stroke-dasharray="8 7"/>`)
  for (const [first, last, color] of [[start, turn, loss], [turn, end, gain]] as const) {
    const line = 'M' + series.slice(first, last + 1).map((_, j) => point(j + first)).join(' L')
    parts.push(`<path d="${line} V495 H${x(first)} Z" fill="${color}" fill-opacity=".07"/>`)
    parts.push(`<path d="${line}" stroke="${color}" fill="none" stroke-width="4.8" stroke-linejoin="round"/>`)
  }
  for (const [i, color] of [[start, ink], [turn, loss], [end, gain]] as const) {
    parts.push(`<circle cx="${x(i)}" cy="${y(balance(i))}" r="10" fill="${color}" stroke="white" stroke-width="3"/>`)
  }
  label(62, 232, money(start), 31)
  label(1140, 216, money(end), 31, gain, 'end')
  label(x(turn), 515, money(turn), 31, loss, 'middle')
  label(63, 551, 'Dec 2021', 24, muted)
  label(x(turn), 551, 'Dec 2022', 24, muted, 'middle')
  label(1140, 551, 'Dec 2023', 24, muted, 'end')
  parts.push('<path d="M54 573H1146" stroke="#cddbea" stroke-width="2"/>')
  label(54, 611, '2022   ' + change(start, turn), 26, loss)
  label(365, 611, '2023   ' + change(turn, end), 26, gain)
  label(1146, 610, 'TradingNInvestment.com', 23, '#103972', 'end')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Arial, sans-serif">${parts.join('')}</svg>`
}
