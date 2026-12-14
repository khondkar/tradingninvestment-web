import { date, decadeSeries, money, quote, start } from './report'
import { rollingChart, ytd, ytdYear } from './rollingChart'
import { markOnRight, tniMarkSvg } from './tniMark'

// A static, legible preview of the opening view for link unfurlers.
// Use the same row, bar scale and dated YTD observations as the interactive chart.
export function rollingSocial() {
  const chart = rollingChart(decadeSeries, 'all', 'Latest')
  const mint = '#77e7cd', muted = '#c8dbea'
  const text = (x: number, y: number, value: string, size: number, color = '#fff',
    weight = 600, anchor = 'start') =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${value}</text>`
  const strip = ytd.map((item, i) => {
    const x = 228 + i * 318
    return text(x, 55, item.title.split(' ')[0], 22, muted) +
      text(x+73, 56, item.text, 27, item.color, 700) + text(x+201, 54, item.day, 18, muted, 500)
  }).join('')
  const cards = chart.comparison.map((item,i) => {
    const x = 40 + i * 378
    return `<rect x="${x}" y="198" width="364" height="136" rx="14" fill="#183853"/>` +
      text(x+19, 232, item.title, 24, '#fff', 700) +
      text(x+19, 283, item.balance, 43, item.color, 750) +
      text(x+345, 281, item.rate + '/yr', 20, muted, 600, 'end') +
      text(x+19, 315, item.detail, 20, muted, 500)
  }).join('')
  const y = (v: number) => 395 + chart.y(v) * 130
  const grid = chart.ticks.map(v =>
    `<path d="M106 ${y(v)} H1157" stroke="${v ? '#32516c' : '#9fb8d0'}"/>` +
    text(94, y(v) + 6, v + '%', 16, muted, 500, 'end')
  ).join('')
  const bars = chart.bars.map(b =>
    `<rect x="${106 + b.left*1051}" y="${395 + b.top*130}" width="${b.width*1051}" height="${b.height*130}" fill="${b.fill}"/>`
  ).join('')
  const labels = [0,1,2,3,4,5,6].map(n => {
    const i = Math.round(n * chart.last / 6)
    return text(106 + 1051 * chart.x(i), 551, String(chart.yearAt(i)), 17, muted, 500, n === 0 ? 'start' : n === 6 ? 'end' : 'middle')
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="DejaVu Sans,Arial,sans-serif">
    <rect width="1200" height="630" fill="#0b233d"/>
    <rect x="40" y="17" width="1120" height="58" rx="12" fill="#17334e"/>
    ${text(60,43,ytdYear + ' YTD',22,mint,700)}
    ${text(60,65,date(quote.date),16,muted)}${strip}
    ${text(40,133,'What if you invested $10,000 for 10 years?',45,'#fff',700)}
    ${text(42,174,'U.S. stocks   /   ' + chart.label(chart.index),26,mint,700)}
    ${text(1158,174,'Reinvested dividends added ' + money(chart.dividends.at(-1)!.gap),24,muted,600,'end')}
    ${cards}
    ${text(42,373,'Annualized 10-year returns by start year',22,'#fff',700)}
    ${text(1158,373,decadeSeries.length+' periods since '+start,20,muted,500,'end')}
    ${grid}${tniMarkSvg(markOnRight(chart) ? 1095 : 118, 400, 44)}${bars}${labels}
    <path d="M40 572 H1160" stroke="#42607a"/>
    ${tniMarkSvg(41, 583, 50, 1)}
    ${text(106,608,'/   TradingNInvestment.com',22,mint,700)}
    ${text(1158,608,'U.S. STOCK MARKET RETURNS',18,muted,700,'end')}
  </svg>`
}
