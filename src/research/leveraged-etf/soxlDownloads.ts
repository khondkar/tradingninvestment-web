import { drawChartFooter } from '../market-returns/canvasFooter.ts'

export type CsvRows = (string | number)[][]
type Line = { label: string, color: string, values: number[] }
export type ExportReport = {
  title: string, subtitle: string, note: string
  table: string[][]
  widths?: number[]
  bars?: {column: number, values: number[]}
  chart?: {dates: string[], lines: Line[]}
}

export function sourceCsv(rows: CsvRows, page = 'soxl-etf') {
  const escape = (value: string | number) => {
    if (typeof value === 'number') return String(value)
    // Keep untrusted security descriptions from being interpreted as spreadsheet formulas.
    const safe = /^[\s]*[=+\-@]/.test(value) && !/^[+-][\d,.]+%?$/.test(value) ? "'" + value : value
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  return '\uFEFF' + rows.map((row,i) =>
    [...row, i ? 'TNI Research | TradingNInvestment.com/'+page+'/' : 'Source'].map(escape).join(',')
  ).join('\r\n') + '\r\n'
}

const ink = '#102e49', muted = '#435e75', green = '#08715b', red = '#ab372d'
const margin = 56, width = 1600, inner = width - margin * 2
const chartHeight = 530
const rowHeight = 60
const percent = (n:number) => n.toLocaleString('en-US',{maximumFractionDigits:2}) + '%'

// Draw directly from the selected data, independent of the browser's screen size.
export function drawReport(ctx: CanvasRenderingContext2D, report: ExportReport, page = 'soxl-etf', logo?: HTMLImageElement) {
  const {table, chart, bars} = report
  const tableTop = 170 + (chart ? chartHeight : 0)
  const bottom = tableTop + rowHeight * table.length
  ctx.canvas.width = width
  const market=page==='average-stock-market-return'
  ctx.canvas.height = bottom + 132
  function box(x:number, y:number, w:number, h:number, fill:string) {
    ctx.fillStyle = fill
    ctx.fillRect(x,y,w,h)
  }
  function text(value:string, x:number, y:number, size:number, weight:number, color=ink,
      align:CanvasTextAlign='left', max=inner) {
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.font = weight + ' ' + size + 'px Arial, sans-serif'
    ctx.fillText(value, x, y, max)
  }
  const warmPaper=page.endsWith('-stock-price-return-holdings-and-backtests') && page!=='xlu-stock-price-return-holdings-and-backtests'
  box(0,0,width,ctx.canvas.height,warmPaper?'#fbf6ea':'#ffffff')
  if(!market)box(0,0,width,9,'#16796a')
  text(report.title,margin,66,46,700,ink,'left',inner-(logo?380:215))
  text(report.subtitle,margin,123,26,400,muted,'left',inner-(logo?380:180))
  if(!market && logo){
    ctx.drawImage(logo,width-margin-341,57,64,64)
    text('TradingNInvestment',width-margin,90,28,700,ink,'right',265)
  }else if(!market){
    text('TNI',width-margin,75,69,900,'#114a79','right')
    text('RESEARCH',width-margin,123,21,700,green,'right')
  }

  if (chart) {
    const {dates,lines} = chart
    const left=margin+138, right=width-margin, top=253, height=349
    let low=0, high=0
    for (const line of lines) {
      low=Math.min(low,...line.values)
      high=Math.max(high,...line.values)
    }
    const unit = 10 ** Math.floor(Math.log10(Math.max(1,high-low)/4))
    const step = [1,2,2.5,5,10].map(n=>n*unit).find(n=>n>=(high-low)/4)!
    const min = Math.floor(low/step)*step
    const max = Math.max(min+step,Math.ceil(high/step)*step)
    const y = (n:number) => top + height*(max-n)/(max-min)
    const x = (i:number) => left + (right-left)*i/Math.max(1,dates.length-1)
    for (let i=0; i<=Math.round((max-min)/step); i++) {
      const tick=max-step*i
      box(left,y(tick),right-left,2,Math.abs(tick)<1e-9 ? '#90a9bd' : '#dae5ee')
      text(percent(tick),left-18,y(tick),23,400,muted,'right',120)
    }
    lines.forEach(({label,values,color},index) => {
      const lx = margin + index*inner/lines.length
      box(lx,186,36,6,color)
      text(label + '   ' + percent(values[values.length-1]),lx+54,190,28,700,color)
      ctx.beginPath()
      values.forEach((v,i) => i ? ctx.lineTo(x(i),y(v)) : ctx.moveTo(x(i),y(v)))
      ctx.lineWidth=3
      ctx.lineJoin='round'
      ctx.strokeStyle=color
      ctx.stroke()
    })
    const ticks = Math.min(5,dates.length)
    for (let i=0; i<ticks; i++) {
      const index=Math.round(i*(dates.length-1)/Math.max(1,ticks-1))
      text(dates[index],x(index),top+height+39,23,400,muted,i===0 ? 'left' : i===ticks-1 ? 'right' : 'center')
    }
  }

  const firstWidth = 0.34
  const widths = report.widths ?? table[0].map((_,i)=>i ? (1-firstWidth)/(table[0].length-1) : firstWidth)
  const limit = bars && Math.max(0.001,...bars.values.map(Math.abs))
  table.forEach((row,i) => {
    const top = tableTop + i*rowHeight
    box(margin,top,inner,rowHeight,i===0 ? ink : warmPaper ? (i%2 ? '#f2ebdc' : '#fbf6ea') : i%2 ? '#f0f5fa' : '#ffffff')
    let start = margin
    row.forEach((cell,j) => {
      const w = inner*widths[j]
      if (i && bars && bars.column===j && limit) {
        const value=bars.values[i-1]
        const length=(w-30)*Math.abs(value)/limit
        box(start+w-15-length,top+rowHeight-8,length,5,value<0 ? red : green)
      }
      const color = !i ? '#ffffff' : cell.endsWith('%') && cell.startsWith('-') ? red :
        cell.endsWith('%') && cell.startsWith('+') ? green : ink
      text(cell,j ? start+w-15 : start+15,top+rowHeight/2,i ? 26 : 24,!j || !i ? 700 : 500,
        color,j ? 'right' : 'left',w-30)
      start+=w
    })
  })
  if(!market){
    ctx.save()
    ctx.globalAlpha=0.065
    text('TNI',width/2,chart ? 430 : tableTop+rowHeight*(table.length+1)/2,215,900,'#154873','center')
    ctx.restore()
  }
  box(margin,bottom,inner,2,'#c5d6e4')
  text(report.note,margin,bottom+39,23,400,muted)
  if(market){
    return drawChartFooter(ctx,margin,width-margin,bottom+66,66,1.05)
  }
  text('TradingNInvestment.com/'+page+'/',margin,bottom+91,26,700,'#114a79','left',page.endsWith('-stock-price-return-holdings-and-backtests')?inner-280:inner)
  text('TNI  /  RESEARCH',width-margin,bottom+91,22,700,green,'right')
}
