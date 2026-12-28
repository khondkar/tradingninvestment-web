import { fullSeries, start, end, money } from './report'
import { rollingChart } from './rollingChart'
import { calendarRing, wheelSummary } from './returnWheel'
import { displayDollars } from './rollingGraphic'
import { chartBrandSvg } from './tniMark'

// Shared by the research listing, social previews and the responsive thumbnails.
// Only completed calendar years enter the ring, the balances and the multiplier.
export function rollingSocial() {
  const chart = rollingChart(fullSeries, 'all', 'Latest', true)
  const { up, down, flat, multiple } = wheelSummary(chart)
  const { arcs, marks } = calendarRing(start, end, chart.focus.key)
  const ink = '#0a2033', green = '#006456', muted = '#30495c'
  const label = (x:number, y:number, value:string, size:number, color=ink, weight=700, anchor='start') =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${value}</text>`
  const tracks = arcs.map(({d,tone}) =>
    `<path d="${d}" stroke="${tone}" stroke-width="5.5" stroke-linecap="round" fill="none"/>`).join('')
  const years = marks.map(({year,cx,cy,r,tone}) =>
    `<circle data-year="${year}" cx="${cx}" cy="${cy}" r="${r}" fill="${tone}"/>`).join('')
  const results = chart.comparison.map(({title, detail, wealth, rate, color, key},i) => {
    const y = 332 + i*75
    const {figure,unit} = displayDollars(wealth)
    const highlight = key === 'total_return'
    return `<g transform="translate(0 ${y})">
      ${highlight ? '<rect x="453" width="701" height="75" rx="10" fill="#eaf8f4"/>' : ''}
      <path d="M453 0H1154" stroke="#cfdee5" stroke-width="1.5"/>
      <circle cx="475" cy="25" r="6.5" fill="${color}"/>
      ${label(492,33,title,25,color)}
      ${label(492,58,detail,19,muted,500)}
      <text x="970" y="49" text-anchor="end" fill="${highlight?green:ink}" font-weight="700" font-size="36" letter-spacing="-1">${figure}<tspan dx="7" font-size="25" letter-spacing="-.5">${unit}</tspan></text>
      ${label(1137,48,rate,30,color,700,'end')}
    </g>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Arial, Liberation Sans, DejaVu Sans, sans-serif">
    <rect width="1200" height="630" fill="#fff"/>
    ${label(48,54,'U.S. stock market returns',26,green)}
    ${chartBrandSvg(835,23,1.23)}
    <path d="M46 78H1154" stroke="#cfdee5" stroke-width="1.5"/>
    <text x="600" y="141" text-anchor="middle" font-size="48" letter-spacing="-1.6" font-weight="700" fill="${ink}">What if you invested <tspan fill="${green}">${money(chart.amount)}</tspan> from ${start} to ${end}?</text>
    <g transform="translate(59 172) scale(.88)">
      ${tracks}${years}
      ${label(200,156,start+'–'+end,23,muted,700,'middle')}
      <text x="198" y="231" fill="${ink}" text-anchor="middle" font-size="82" font-weight="700" letter-spacing="-4">${chart.length}</text>
      ${label(200,265,'years',28,green,700,'middle')}
    </g>
    ${flat ? label(235,554,up+' up · '+down+' down · '+flat+' flat',22,ink,700,'middle') :
      '<circle cx="123" cy="546" r="7" fill="#007868"/>'+label(138,554,up+' up',23)+
      '<circle cx="242" cy="546" r="7" fill="#bd4054"/>'+label(257,554,down+' down',23)}
    ${label(235,582,'Annual total returns',20,muted,600,'middle')}
    <text x="450" y="262" fill="${green}" font-size="108" letter-spacing="-6" font-weight="700">${multiple}</text>
    ${label(718,220,'the price-only balance',34)}
    ${label(718,259,'with dividends reinvested',28,muted,600)}
    ${label(469,317,'Return',20,muted,600)}
    ${label(970,317,'Ending value',20,muted,600,'end')}
    ${label(1137,317,'Per year',20,muted,600,'end')}
    ${results}
    <path d="M453 557H1154" stroke="#cfdee5" stroke-width="1.5"/>
    ${label(1150,590,'U.S. returns reconstructed before 1957 · Before taxes and fees',18,muted,500,'end')}
  </svg>`
}
