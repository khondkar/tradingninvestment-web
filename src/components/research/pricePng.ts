import type { Close } from '../../research/annual-returns/quoteSeries'
import { studyFor } from '../../pages/sectors/study/registry'
import { tniChartLogo } from './tniChartLogo'

export type PricePng = {
  symbol: string
  points: Close[]
  line: string
  min: number
  max: number
}

const ink='#102b40',muted='#405966',green='#006958'
const displayDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const day=(iso:string)=>displayDate.format(new Date(iso+'T00:00:00Z'))
const money=(n:number)=>'$'+n.toFixed(2)

export async function pricePng({symbol,points,line,min,max}:PricePng,slug:string){
  if(points.length<2||!line||!Number.isFinite(min)||!Number.isFinite(max)||min<=0||max<min)
    throw Error('Invalid closing prices')
  const [first,start]=points[0],[last,close]=points.at(-1)!
  const change=100*(close/start-1)
  const color=change<0?'#b33840':'#007561'
  const canvas=document.createElement('canvas')
  canvas.width=2400
  canvas.height=1350
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('Canvas unavailable')
  ctx.scale(2,2)
  const text=(label:string,x:number,y:number,size:number,fill=ink,weight=500,align:CanvasTextAlign='left',face='Arial, sans-serif')=>{
    ctx.font=weight+' '+size+'px '+face
    ctx.fillStyle=fill
    ctx.textAlign=align
    ctx.textBaseline='middle'
    ctx.fillText(label,x,y)
  }
  const rule=(y:number,x=48,width=1104)=>{
    ctx.fillStyle='#d9d6c9'
    ctx.fillRect(x,y,width,1.5)
  }
  ctx.fillStyle='#fbf6eb'
  ctx.fillRect(0,0,1200,675)
  text(symbol+'  /  '+(studyFor(symbol)?.sector??'ETF').toUpperCase(),48,44,20,green,700)
  ctx.drawImage(await tniChartLogo(),889,23,42,42)
  text('TradingNInvestment',942,45,22,ink,700)
  rule(81)
  text(symbol+' price history',46,127,51,ink,700,'left','Georgia, serif')
  text(money(start)+' to '+money(close)+' per share',48,175,24,muted)
  text((change>0?'+':'')+change.toFixed(2)+'%',1152,127,46,color,700,'right')
  text('Price return',1152,175,22,muted,500,'right')

  // Transform the original SVG polyline, including every visible trading session.
  // A hover cursor never changes the date range or the exported close.
  const box=new DOMMatrix([1000/800,0,0,344/160,48,208])
  const trace=new Path2D()
  trace.addPath(new Path2D('M'+line),box)
  const beginning=box.transformPoint(new DOMPoint(4,min===max?80:151-(start-min)/(max-min)*142))
  const ending=box.transformPoint(new DOMPoint(796,min===max?80:151-(close-min)/(max-min)*142))
  for(const level of (min===max?[.5]:[0,.25,.5,.75,1])){
    const y=box.transformPoint(new DOMPoint(0,9+142*level)).y
    rule(y,48,1000)
    text(money(max-level*(max-min)),1152,y,21,muted,500,'right')
  }
  const area=new Path2D(trace)
  area.lineTo(ending.x,552)
  area.lineTo(beginning.x,552)
  area.closePath()
  const shade=ctx.createLinearGradient(0,220,0,552)
  shade.addColorStop(0,color+'31')
  shade.addColorStop(1,color+'03')
  ctx.fillStyle=shade
  ctx.fill(area)
  ctx.setLineDash([5,6])
  ctx.strokeStyle='#859b9d'
  ctx.lineWidth=1.6
  ctx.beginPath()
  ctx.moveTo(48,beginning.y)
  ctx.lineTo(1048,beginning.y)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.strokeStyle=color
  ctx.lineJoin='round'
  ctx.lineWidth=3
  ctx.stroke(trace)
  for(const p of [beginning,ending]){
    ctx.beginPath()
    ctx.arc(p.x,p.y,p===ending?8:6,0,2*Math.PI)
    ctx.fillStyle=color
    ctx.fill()
    ctx.strokeStyle='#fbf6eb'
    ctx.stroke()
  }
  const middle=Math.round((points.length-1)/2)
  text(day(first),48,577,21,ink,600)
  text(day(points[middle][0]),548,577,20,muted,500,'center')
  text(day(last),1048,577,21,ink,600,'right')
  rule(607)
  text('Daily closes exclude dividends. Yahoo Finance and Stock Analysis.',48,640,17,muted)
  text('tradingninvestment.com/'+slug+'/',1152,640,16,green,700,'right')

  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error('PNG unavailable')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download='TNI-'+symbol+'-price-'+first+'-to-'+last+'.png'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

