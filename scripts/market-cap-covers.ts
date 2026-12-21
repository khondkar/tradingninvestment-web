import { pathToFileURL } from 'node:url'
import { createServer } from 'vite'
import sharp from 'sharp'

type History = typeof import('../src/research/market-cap-towers/history.ts')

const ink = '#10283c', green = '#00725d', red = '#b33b26'
const paper = '#faf9f3', faint = '#d4dcd9', muted = '#4d6270'
const text = (x: number, y: number, value: string, size: number, fill = ink, anchor = 'start', style = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" ${style}>${value}</text>`
const rect = (x: number, y: number, w: number, h: number, color: string, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
const rule = (x: number, y: number, endX: number, endY: number, color = faint, dash = false) =>
  `<path d="M${x} ${y}L${endX} ${endY}" stroke="${color}" stroke-width="2" ${dash ? 'stroke-dasharray="7 6"' : ''}/>`

// Show each company's history on the same $0–400 scale as the article.
export function marketCapCover({monthEnds, ranking}: History) {
  const divider = 226
  const elements = [
    rect(0, 0, 1200, 630, paper), rect(0, 0, 1200, 10, green),
    rect(50, 33, 100, 55, ink, 6),
    text(100, 75, 'TNI', 36, '#fff', 'middle'),
    text(170, 75, 'TradingNInvestment', 34),
    text(1150, 75, 'MARKET HISTORY   /   1929–2026', 28, green, 'end', 'letter-spacing="1.5"'),
    rule(50, 108, 1150, 108, ink),
    text(47, 194, 'Buying America’s giants', 91, ink, 'start', 'font-family="Georgia, serif" letter-spacing="-2.8"'),
    rule(50, divider, 1150, divider),
    rule(600, divider + 21, 600, 590),
  ]

  for (const [index, year] of [1999, 2019].entries()) {
    const rows = ranking(year).flatMap(row => row.after ? [{ name:row.name, period:row.after }] : [])
    const losses = rows.filter(r => r.period.gain < 0).length
    const wins = rows.filter(r => r.period.gain > 0).length
    const down = losses > wins
    const result = (down ? losses : wins) + ' of ' + rows.length + (down ? ' lost money' : ' gained')
    const left = 50 + index * 575, right = left + 525
    const x0 = left + 86, x1 = right - 9
    const y0 = 363, bottom = 590
    const y = (value: number) => bottom - value * (bottom - y0) / 400
    elements.push(
      text(left, 277, 'DEC ' + year + ' → DEC ' + (year + 5), 33, ink, 'start', 'letter-spacing="1.8"'),
      text(left - 1, 345, result, 57, down ? red : green, 'start', 'letter-spacing="-1.5"'),
    )
    for (const value of [300, 200, 100, 0]) {
      const base = value === 100
      elements.push(rule(x0, y(value), x1, y(value), base ? muted : faint, base))
      if (base || value === 300) elements.push(
        text(x0 - 11, y(value) + 10, '$' + value, 31, base ? ink : muted, 'end'))
    }

    for (const row of rows) {
      const data = monthEnds(row.period)
      if (data.length !== 61) throw Error('Incomplete five-year series for ' + row.name)
      const d = data.map(([, change], i) => {
        const value = 100 + Number(change)
        if (!Number.isFinite(value) || value < 0 || value > 400) throw Error('Review chart scale for ' + row.name)
        return (i ? 'L' : 'M') + (x0 + (x1 - x0) * i / 60).toFixed(1) + ' ' + y(value).toFixed(1)
      }).join('')
      const stroke = row.period.gain > 0 ? '#159373' : '#d56140'
      elements.push(`<path d="${d}" stroke="${stroke}" stroke-width="5" opacity=".78"/>`)
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Segoe UI, Arial, sans-serif" font-weight="700" fill="none" stroke-linejoin="round" stroke-linecap="round">${elements.join('')}</svg>`
}

// Run `node scripts/market-cap-covers.ts` when the historical cohorts change.
// Ship the PNG so the server's fallback fonts cannot alter the layout.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const vite = await createServer({ appType:'custom', logLevel:'error', server:{middlewareMode:true, hmr:false, ws:false, watch:null} })
  try {
    const history = await vite.ssrLoadModule('/src/research/market-cap-towers/history.ts')
    const {marketCapPublication} = await vite.ssrLoadModule('/src/research/market-cap-towers/publication.ts')
    await sharp(Buffer.from(marketCapCover(history))).png().toFile('public' + marketCapPublication.image)
  } finally {
    await vite.close()
  }
}
