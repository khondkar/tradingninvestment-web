import { historyData } from './dow-history.ts'
import { tniMarkSvg } from '../src/research/market-returns/tniMark.ts'

const day = 86_400_000
const shade = { bull: '#cbead8', bear: '#f6cad0', correction: '#ffe2b0' }
type Phase = [string, string, keyof typeof shade, string]

/** The article's All / Index level view, sized for research cards and link previews. */
export function dowHistoryCard(csv: string, template: string, evergreen = false) {
  const { points, years } = historyData(csv)
  const sessions = points.slice(1) // The 1919 close is only a return baseline.
  const last = years.at(-1)!
  const stamp = new Date(last.date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  })
  const level = (value: number) => value.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})
  const change = (last.pct > 0 ? '+' : last.pct < 0 ? '−' : '') + Math.abs(last.pct).toFixed(2) + '%'
  const navy = '#0b233d', ink = '#152e65', mint = '#77e7cd', red = '#a42139', blue = '#164792'
  const text = (x: number, y: number, value: string, size: number, fill: string, anchor = 'start', weight = 700) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${value}</text>`

  const first = sessions[0][0], end = sessions.at(-1)![0]
  const left = 96, right = 1152, top = 138, bottom = 512
  const levels = sessions.map(row => row[1])
  const low = Math.log(Math.min(...levels) / 1.52), high = Math.log(Math.max(...levels) * 1.53)
  const x = (d: number) => left + (d - first) / (end - first) * (right - left)
  const y = (v: number) => top + (high - Math.log(v)) / (high - low) * (bottom - top)
  const days = new Map(sessions.map(([d, v]) => [d, v]))
  function session(date: string) {
    const d = Date.parse(date) / day
    if (!days.has(d)) throw Error('Missing Dow chart date ' + date)
    return d
  }
  const data = template.match(/id="phases">([\s\S]*?)<\/script>/)
  if (!data) throw Error('Missing Dow market phases')
  const bands = (JSON.parse(data[1]) as Phase[]).map(([from, to, kind]) => {
    const start = x(session(from)), width = x(session(to)) - start
    return `<rect x="${start}" width="${width}" y="${top}" height="${bottom-top}" fill="${shade[kind]}"/>`
  }).join('')
  const grid = [50, 100, 500, 1000, 5000, 10000, 50000].map(v =>
    `<path d="M${left} ${y(v)}H${right}" stroke="#25466b" opacity=".16"/>` +
    text(left-10, y(v)+7, v.toLocaleString('en-US'), 19, '#405873', 'end', 500)
  ).join('')
  const ticks = [1920, 1940, 1960, 1980, 2000, last.year].map(year => {
    const px = year === last.year ? right : year === 1920 ? left : x(Date.UTC(year, 0, 1) / day)
    return `<path d="M${px} ${top}V${bottom}" stroke="#25466b" opacity=".15"/>` +
      text(px, 544, String(year), 23, '#354e6c', 'middle')
  }).join('')
  const line = sessions.map(([d, v]) => x(d).toFixed(2) + ',' + y(v).toFixed(2)).join(' ')
  function note(date: string, label: string, color: string, dx: number, dy: number) {
    const d = session(date), px = x(d), py = y(days.get(d)!)
    const tx = px + dx, ty = py + dy
    return `<path d="M${px} ${py}V${ty}H${tx}" stroke="${color}" stroke-width="2" fill="none"/>
      <circle cx="${px}" cy="${py}" r="6" fill="${color}" stroke="white" stroke-width="2"/>
      <rect x="${tx-100}" y="${ty-20}" width="200" height="40" rx="9" fill="#fff" opacity=".94"/>` +
      text(tx, ty+8, label, 22, color, 'middle')
  }
  const legend = (px: number, label: string, fill: string) =>
    `<rect x="${px}" y="88" width="18" height="18" rx="4" fill="${fill}"/>` + text(px+29, 105, label, 23, '#eff6ff', 'start', 500)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630" font-family="DejaVu Sans,Arial,sans-serif">
    <rect width="1200" height="630" fill="${navy}"/>
    ${text(36, 65, 'Dow Jones', 57, '#fff')}
    ${text(403, 65, '1920–' + last.year, 57, mint)}
    ${legend(40, 'Bull market', shade.bull)}${legend(236, 'Bear market', shade.bear)}${legend(445, 'Correction', shade.correction)}
    ${text(1162, 61, evergreen ? 'Market history' : level(last.close), evergreen ? 37 : 47, '#fff', 'end')}
    ${text(evergreen ? 1162 : 930, 104, evergreen ? 'Daily closing prices' : stamp, 24, '#c8dbea', 'end', 500)}
    ${evergreen ? '' : text(1162, 104, change + (last.partial ? ' YTD' : ' FY'), 26, last.pct < 0 ? '#ffa69e' : mint, 'end')}
    <rect y="125" width="1200" height="438" fill="#fff"/>
    <rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}" fill="#f6f9fc"/>
    ${bands}${grid}${ticks}
    ${tniMarkSvg(302, 179, 146, 0.23, navy)}
    <polyline points="${line}" stroke="${ink}" stroke-width="3.1" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    ${note('1929-09-03', '1929 peak', blue, 10, -81)}
    ${note('1932-07-08', '1932 low', red, 149, -6)}
    ${note('1972-11-14', '1,000 in 1972', blue, -22, -108)}
    ${note('1987-10-19', '1987 crash', red, -20, 99)}
    ${note('2009-03-09', '2009 low', red, -57, 73)}
    ${note('2020-03-23', '2020 low', red, -35, 210)}
    <circle cx="${right}" cy="${y(last.close)}" r="8" fill="#007a63" stroke="white" stroke-width="3"/>
    ${tniMarkSvg(40, 577, 72, 1)}
    ${text(134, 607, 'TradingNInvestment.com', 29, '#fff')}
    ${text(1160, 606, 'DJIA daily closes  ·  Log scale', 24, '#c8dbea', 'end', 500)}
  </svg>`
}
