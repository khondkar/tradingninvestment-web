import { date, decadeSeries, end, money, pageUrl, pct, quote, start } from './report'
import { colors, rollingChart, ytd, ytdYear, type RollingChart } from './rollingChart'
import { markOnRight, tniMarkSvg } from './tniMark'

// The static download and browser exports share this drawing.
export function rollingGraphic(chart: RollingChart) {
  const { length, index, values, lossCount, label, highlight, positions, last } = chart
  const white = '#ffffff', muted = '#c0d4e5', mint = '#77e7cd'
  const text = (x: number, y: number, value: string, size: number, color = white,
    weight = 500, anchor = 'start') =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</text>`
  const x = (i: number) => 94 + 1056 * chart.x(i)
  const y = (v: number) => 324 + 151 * chart.y(v)
  const tick = (v: number) =>
    `<path d="M94 ${y(v)} H1150" stroke="${v === 0 ? '#7994ab' : '#365168'}"/>` +
    text(84, y(v) + 5, v + '%', 14, muted, 500, 'end')
  const bars = chart.bars.map(bar =>
    `<rect x="${94+bar.left*1056}" y="${324+bar.top*151}" width="${bar.width*1056}" height="${bar.height*151}" fill="${bar.fill}"/>`
  ).join('')
  const yearMarks = Array.from({length: 9}, (_, i) => {
    const k = Math.round(i * last / 8)
    return text(x(k), 498, String(chart.yearAt(k)), 15, muted, 500, i === 0 ? 'start' : i === 8 ? 'end' : 'middle')
  }).join('')
  const summary = chart.full
    ? text(42, 222, 'One investment  ·  ' + length + (length === 1 ? ' year' : ' years'), 23, mint, 700) +
      text(1158, 221, 'Each group shows the annualized return from ' + start + ' through that year.', 17, white, 500, 'end')
    : text(42, 222, lossCount + ' of ' + values.length, 27, mint, 700) +
    text(210, 221, 'negative ' + chart.focus.title.toLowerCase() + 's', 18) +
    text(506, 221, 'Worst  ' + pct(values[positions.Worst]), 19, colors.Worst, 700) +
    text(737, 221, 'Median  ' + pct(chart.median), 19, white, 700) +
    text(1156, 221, 'Best  ' + pct(values[positions.Best]), 19, colors.Best, 700, 'end')
  const comparison = chart.comparison.map((m, i) => {
    const left = 318 + i * 290
    return text(left, 260, m.title, 17, muted) +
      text(left, 291, m.rate, 25, m.color, 700) + text(left+137, 290, m.balance, 18, white)
  }).join('')
  const gap = chart.dividends[length-1]
  const contribution = money(gap.gap) + (gap.share == null ? '' : '  ·  ' + pct(gap.share) + ' of ending wealth')
  const current = ytd.map(({title, text: rate, day, color}, i) => {
    const left = 220 + i * 318
    return text(left, 134, title, 16, muted) + text(left, 165, rate, 25, color, 700) + text(left+145, 163, day, 16, muted)
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="DejaVu Sans,Arial,sans-serif">
    <rect width="1200" height="630" fill="#0b233d"/>
    ${tniMarkSvg(42, 17, 42, 1)}
    ${text(98, 38, '/  U.S. STOCK MARKET RETURNS', 17, mint, 700)}
    ${text(1158, 38, start + '–' + end + '   ·   Full calendar years', 17, muted, 600, 'end')}
    ${text(40, 86, chart.question, chart.mode === 'real_total_return' ? 32 : 38, white, 700)}
    <rect x="38" y="106" width="1124" height="76" rx="10" fill="#183754"/>
    ${text(60, 140, ytdYear + ' YTD', 22, mint, 700)}
    ${text(60, 163, date(quote.date), 16, muted)}${current}
    ${summary}
    <path d="M42 238 H1158 M42 518 H1158 M42 588 H1158" stroke="#365168"/>
    ${text(42, 260, (chart.active || 'Selected') + '  ·  ' + label(index), 19, highlight, 700)}
    ${text(42, 290, '$10,000 invested', 18, muted)}
    ${comparison}
    ${chart.ticks.map(tick).join('')}${tniMarkSvg(markOnRight(chart) ? 1084 : 106, 330, 52)}${bars}
    <path d="M${x(index)} 324 V475" stroke="${highlight}" stroke-dasharray="4 4" stroke-width="2"/>
    <circle cx="${x(index)}" cy="${y(values[index])}" r="5" fill="${highlight}" stroke="#0b233d" stroke-width="2"/>
    ${yearMarks}
    ${text(42, 546, 'Dividend contribution  ·  ' + label(index), 17, muted)}
    ${text(42, 573, contribution, gap.gap >= 1e6 ? 18 : 21, mint, 700)}
    <g transform="translate(640,533) scale(5.1,.38)">
      <path d="${chart.path} L100,100 Z" fill="#57dcbc" opacity=".14"/>
      <path d="${chart.path}" stroke="#57dcbc" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </g>
    ${text(42, 613, pageUrl.replace('https://', ''), 15, mint, 700)}
    ${text(1156, 613, 'Annualized ' + (chart.mode === 'all' ? 'returns' : chart.focus.title.toLowerCase()) + (chart.full ? ' by end year' : ' by start year') + '  ·  YTD shown separately', 15, muted, 500, 'end')}
  </svg>`
}

export function defaultRollingGraphic() {
  return rollingGraphic(rollingChart(decadeSeries, 'all', 'Latest'))
}

export async function downloadChart(chart: RollingChart) {
  const source = URL.createObjectURL(new Blob([rollingGraphic(chart)], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const image = new Image()
    image.src = source
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 2400
    canvas.height = 1260
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas unavailable')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')), 'image/png'))
    const link = document.createElement('a')
    link.href = URL.createObjectURL(png)
    link.download = `TNI-US-stocks-${chart.full ? 'history' : chart.length + 'y'}-${chart.mode.replaceAll('_','-')}-${chart.label(chart.index).replace('–','-')}.png`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  } finally {
    URL.revokeObjectURL(source)
  }
}
