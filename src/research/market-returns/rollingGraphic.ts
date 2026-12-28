import { amountLabel } from './amount'
import { date, fullSeries, end, money, pct, quote, start } from './report'
import { colors, metrics, rollingChart, ytd, ytdYear, type RollingChart } from './rollingChart'
import { chartFooterSvg } from './tniMark'
import { calendarRing, wheelSummary } from './returnWheel'

// Scale only the displayed amount. All calculations and data exports use dollars.
const dollarUnits=['','thousand','million','billion','trillion','quadrillion']
export function displayDollars(amount:number){
  const magnitude=Math.abs(amount)
  let scale=0
  while(scale<dollarUnits.length-1 && magnitude/1000**scale>=1000)scale++
  // If rounding would produce 1,000.00 million, move up to a billion.
  if(scale && scale<dollarUnits.length-1 && Number((magnitude/1000**scale).toFixed(2))>=1000)scale++
  const figure=scale ? (amount<0?'−':'')+'$'+(magnitude/1000**scale).toFixed(2)
    : magnitude<100 ? amountLabel(amount) : money(amount)
  return {figure,unit:dollarUnits[scale]}
}

// The static download and browser exports share this drawing.
export function rollingGraphic(chart: RollingChart) {
  const { length, index, values, lossCount, label, highlight, positions, last } = chart
  const ink = '#122e45', muted = '#485c67', teal = '#006858'
  const text = (x: number, y: number, value: string, size: number, color = ink,
    weight = 500, anchor = 'start') =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</text>`
  const x = (i: number) => 405 + 745 * chart.x(i)
  const y = (v: number) => 270 + 151 * chart.y(v)
  const tick = (v: number) =>
    `<path d="M405 ${y(v)} H1150" stroke="${v === 0 ? '#7b93a1' : '#cddbe4'}" stroke-dasharray="${v===0?'none':'3 3'}"/>` +
    text(396, y(v) + 5, v + '%', 14, muted, 500, 'end')
  const primary = chart.lines.find(l=>l.key===chart.focus.key)
  const area = primary ? `<polygon points="${1000*chart.x(0)},${100*chart.y(0)} ${primary.points} ${1000*chart.x(last)},${100*chart.y(0)}" transform="translate(405 270) scale(.745 1.51)" fill="url(#wash)"/>` : ''
  const columns=metrics.map(m=>`<linearGradient id="${m.key}" x2="0" y2="1"><stop stop-color="${m.color}"/><stop offset="1" stop-color="${m.color}" stop-opacity=".6"/></linearGradient>`).join('')
  const plot = chart.barsView ? chart.bars.map(bar =>
    `<rect x="${405+bar.left*745}" y="${270+bar.top*151}" width="${bar.width*745}" height="${bar.height*151}" rx=".5" fill="url(#${bar.key})"/>`
  ).join('') : chart.lines.map(line =>
    `<polyline points="${line.points}" transform="translate(405 270) scale(.745 1.51)" stroke="${line.color}" stroke-width="${line.key === chart.focus.key ? 2.2 : 1.4}" stroke-linejoin="round" fill="none"/>`
  ).join('')
  const yearMarks = Array.from({length: 9}, (_, i) => {
    const k = Math.round(i * last / 8)
    return text(x(k), 443, String(chart.yearAt(k)), 15, muted, 500, i === 0 ? 'start' : i === 8 ? 'end' : 'middle')
  }).join('')
  const years=length+(length===1?' year':' years')
  const duration=label(index)+'   ·   '+years
  const selection=chart.full?'Annualized returns since '+start:
    length===1?'Returns by calendar year':length+'-year annualized returns by start year'
  const seriesTitle=chart.mode==='all'?selection:selection+'   ·   '+chart.focus.title
  const summary=chart.full
    ? text(1158,249,'One investment held from '+start,15,muted,600,'end')
    : text(1158,249,lossCount+' of '+values.length+' periods below zero',15,muted,600,'end')
  const comparison=chart.comparison.map((m,i)=>{
    const left=40+i*378
    const {figure,unit}=displayDollars(m.wealth)
    const unitSize=unit.length>=8?26:30
    const suffix=unit?'<tspan font-size="'+unitSize+'" letter-spacing="-.65"> '+unit+'</tspan>':''
    const color=['#964c00','#006552','#284db3'][i]
    const background=['#fff6e9','#e8f6f1','#eef3fe'][i]
    const detail=i===2?'After inflation':m.detail
    return '<g transform="translate('+left+' 101)">'+
      '<rect width="364" height="116" rx="13" fill="'+background+'"/>'+
      '<circle cx="22" cy="23" r="5.5" fill="'+m.color+'"/>'+
      text(36,29,m.title,19,color,700)+
      '<text x="17" y="74" font-size="42" font-weight="700" letter-spacing="-1.2" fill="'+color+'">'+figure+suffix+'</text>'+
      text(18,101,m.rate+' / yr',17,color,700)+
      text(347,101,detail,15,ink,500,'end')+'</g>'
  }).join('')
  const gap=chart.dividends[length-1]
  const added=displayDollars(gap.gap)
  const contribution=added.figure+(added.unit?' '+added.unit:'')+(gap.share==null?'':'   ·   '+pct(gap.share)+' of final value')
  const {up,down,flat,multiple}=wheelSummary(chart)
  const ring=calendarRing(chart.current.start,chart.current.end,chart.focus.key)
  const marks=ring.marks.map(({cx,cy,tone,r,d})=>d
    ? `<path d="${d}" stroke="${tone}" stroke-width="71" fill="none"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${tone}"/>`).join('')
  const arcs=ring.arcs.map(({d,tone})=>`<path d="${d}" stroke="${tone}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')
  const wheel=`<g transform="translate(48 223) scale(.642)">
      ${arcs}${marks}
      ${text(200,159,label(index),20,muted,600,'middle')}
      ${text(200,231,String(length),74,ink,700,'middle')}
      ${text(200,262,length===1?'year':'years',23,teal,700,'middle')}
    </g>
    ${text(176,496,up+' up   ·   '+down+' down'+(flat?'   ·   '+flat+' flat':''),18,ink,700,'middle')}
    ${text(176,518,'Annual '+chart.focus.title.toLowerCase()+'s',15,muted,600,'middle')}`
  const current=ytd.map(({title,text:rate,day,color},i)=>{
    const left=254+i*310
    return text(left,582,title,16,muted,600)+text(left+127,582,rate,18,color,700)+text(left+289,582,day,14,muted,500,'end')
  }).join('')
  const markers=metrics.filter(m=>chart.mode==='all'||chart.mode===m.key).map(m=>
    '<circle cx="'+x(index)+'" cy="'+y(chart.current[m.key])+'" r="5.5" fill="'+m.color+'" stroke="#fff" stroke-width="2"/>'
  ).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="DejaVu Sans,Arial,sans-serif">
    <defs>${columns}<linearGradient id="wash" x2="0" y2="1">
      <stop stop-color="${chart.focus.color}" stop-opacity=".24"/><stop offset="1" stop-color="${chart.focus.color}" stop-opacity=".01"/>
    </linearGradient></defs>
    <rect width="1200" height="630" fill="white"/>
    ${text(40,38,'U.S. STOCK MARKET RETURNS',17,teal,700)}
    ${text(1158, 38, start + '–' + end + '   ·   Full calendar years', 17, muted, 600, 'end')}
    ${text(40,84,'Growth of '+amountLabel(chart.amount)+' in U.S. stocks',chart.amount>=1e8?32:38,ink,700)}
    ${text(1158,82,duration,21,teal,700,'end')}
    ${comparison}
    ${wheel}
    ${text(346,249,seriesTitle,18,ink,700)}${summary}
    <rect x="405" y="${y(0)}" width="745" height="${421-y(0)}" fill="#fff4f4"/>
    ${area}${chart.ticks.map(tick).join('')}${plot}
    <path d="M${x(index)} 270 V421" stroke="${highlight}" stroke-dasharray="4 4" stroke-width="1.7"/>
    ${markers}${yearMarks}
    <rect x="337" y="458" width="823" height="70" rx="12" fill="#edf7f4"/>
    ${text(351,508,multiple??'—',43,teal,700)}
    ${text(493,487,'the price-only balance with dividends reinvested',17,ink,700)}
    ${text(493,511,'Added '+contribution,16,teal,600)}
    <g transform="translate(922 470) scale(2.2 .41)">
      <path d="${chart.path} L100,100 Z" fill="#00735e" opacity=".14"/>
      <path d="${chart.path}" stroke="#00735e" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </g>
    ${chart.full
      ? text(42,552,'Real return includes reinvested dividends and measures purchasing power in dollars from the start of '+chart.current.start+'.',15,muted)
      : text(42,552,'Worst  '+pct(values[positions.Worst]),17,colors.Worst,700)+
        text(360,552,'Median  '+pct(chart.median),17,ink,700)+
        text(690,552,'Best  '+pct(values[positions.Best]),17,colors.Best,700)+
        text(1158,552,chart.focus.title+' per year',16,muted,600,'end')}
    ${text(42,582,ytdYear+' YTD',17,teal,700)}${text(141,582,date(quote.date),14,muted)}${current}
    ${chartFooterSvg(40,1160,595,35,.76,'Reconstructed before 1957   ·   Before taxes and fees')}
  </svg>`
}

export function defaultRollingGraphic() {
  return rollingGraphic(rollingChart(fullSeries, 'all', 'Latest', true))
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
