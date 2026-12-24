import { date, decadeSeries, end, money, pageUrl, pct, quote, start } from './report'
import { colors, rollingChart, ytd, ytdYear, type RollingChart } from './rollingChart'
import { markOnRight, tniMarkSvg } from './tniMark'

// The static download and browser exports share this drawing.
export function rollingGraphic(chart: RollingChart) {
  const { length, index, values, lossCount, label, highlight, positions, last } = chart
  const ink = '#122e45', muted = '#485c67', teal = '#006858'
  const text = (x: number, y: number, value: string, size: number, color = ink,
    weight = 500, anchor = 'start') =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</text>`
  const x = (i: number) => 94 + 1056 * chart.x(i)
  const y = (v: number) => 324 + 151 * chart.y(v)
  const tick = (v: number) =>
    `<path d="M94 ${y(v)} H1150" stroke="${v === 0 ? '#8e988f' : '#d7d3c5'}"/>` +
    text(84, y(v) + 5, v + '%', 14, muted, 500, 'end')
  const plot = chart.barsView ? chart.bars.map(bar =>
    `<rect x="${94+bar.left*1056}" y="${324+bar.top*151}" width="${bar.width*1056}" height="${bar.height*151}" fill="${bar.fill}"/>`
  ).join('') : chart.lines.map(line =>
    `<polyline points="${line.points}" transform="translate(94 324) scale(1.056 1.51)" stroke="${line.color}" stroke-width="${line.key === chart.focus.key ? 1.9 : 1.3}" stroke-linejoin="round" fill="none"/>`
  ).join('')
  const yearMarks = Array.from({length: 9}, (_, i) => {
    const k = Math.round(i * last / 8)
    return text(x(k), 498, String(chart.yearAt(k)), 15, muted, 500, i === 0 ? 'start' : i === 8 ? 'end' : 'middle')
  }).join('')
  const summary = chart.full
    ? text(42, 222, 'One investment  ·  ' + length + (length === 1 ? ' year' : ' years'), 23, teal, 700) +
      text(1158, 221, 'Annualized return from ' + start + ' through that year.', 17, ink, 500, 'end')
    : text(42, 222, lossCount + ' of ' + values.length, 27, teal, 700) +
    text(210, 221, 'negative ' + chart.focus.title.toLowerCase() + 's', 18) +
    text(506, 221, 'Worst  ' + pct(values[positions.Worst]), 19, colors.Worst, 700) +
    text(737, 221, 'Median  ' + pct(chart.median), 19, ink, 700) +
    text(1156, 221, 'Best  ' + pct(values[positions.Best]), 19, colors.Best, 700, 'end')
  const comparison = chart.comparison.map((m, i) => {
    const left = 318 + i * 290
    return text(left, 260, m.title, 17, muted) +
      text(left, 291, m.rate, 25, m.color, 700) + text(left+137, 290, m.balance, 18, ink)
  }).join('')
  const gap = chart.dividends[length-1]
  const contribution = money(gap.gap) + (gap.share == null ? '' : '  ·  ' + pct(gap.share) + ' of ending wealth')
  const current = ytd.map(({title, text: rate, day, color}, i) => {
    const left = 220 + i * 318
    return text(left, 134, title, 16, muted) + text(left, 165, rate, 25, color, 700) + text(left+145, 163, day, 16, muted)
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="DejaVu Sans,Arial,sans-serif">
    <rect width="1200" height="630" fill="#fbf7eb"/>
    ${tniMarkSvg(42, 17, 42, 1, ink)}
    ${text(98, 38, '/  U.S. STOCK MARKET RETURNS', 17, teal, 700)}
    ${text(1158, 38, start + '–' + end + '   ·   Full calendar years', 17, muted, 600, 'end')}
    ${text(40, 86, chart.question, chart.mode === 'real_total_return' ? 32 : 38, ink, 700)}
    <rect x="38" y="106" width="1124" height="76" rx="10" fill="#f0ebda"/>
    ${text(60, 140, ytdYear + ' YTD', 22, teal, 700)}
    ${text(60, 163, date(quote.date), 16, muted)}${current}
    ${summary}
    <path d="M42 238 H1158 M42 518 H1158 M42 588 H1158" stroke="#d7d3c5"/>
    ${text(42, 260, (chart.active || 'Selected') + '  ·  ' + label(index), 19, highlight, 700)}
    ${text(42, 290, '$10,000 invested', 18, muted)}
    ${comparison}
    ${chart.ticks.map(tick).join('')}${tniMarkSvg(markOnRight(chart) ? 1084 : 106, 330, 52, .5, ink)}${plot}
    <path d="M${x(index)} 324 V475" stroke="${highlight}" stroke-dasharray="4 4" stroke-width="2"/>
    <circle cx="${x(index)}" cy="${y(values[index])}" r="5" fill="${highlight}" stroke="#fbf7eb" stroke-width="2"/>
    ${yearMarks}
    ${text(42, 546, 'Dividend contribution  ·  ' + label(index), 17, muted)}
    ${text(42, 573, contribution, gap.gap >= 1e6 ? 18 : 21, teal, 700)}
    <g transform="translate(640,533) scale(5.1,.38)">
      <path d="${chart.path} L100,100 Z" fill="#00735e" opacity=".14"/>
      <path d="${chart.path}" stroke="#00735e" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </g>
    ${text(42, 613, pageUrl.replace('https://', ''), 15, teal, 700)}
    ${text(1156, 613, 'Annualized ' + (chart.mode === 'all' ? 'returns' : chart.focus.title.toLowerCase()) + (chart.full ? ' by end year' : ' by start year') + '  ·  YTD shown separately', 15, muted, 500, 'end')}
  </svg>`
}

export function defaultRollingGraphic() {
  return rollingGraphic(rollingChart(decadeSeries, 'all', 'Latest'))
}

export async function chartImage(chart: RollingChart) {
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
    const name = `TNI-US-stocks-${chart.full ? 'history' : chart.length + 'y'}-${chart.mode.replaceAll('_','-')}-${chart.label(chart.index).replace('–','-')}.png`
    return new File([png], name, { type: 'image/png' })
  } finally {
    URL.revokeObjectURL(source)
  }
}

export async function downloadChart(chart: RollingChart) {
  const file = await chartImage(chart)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
