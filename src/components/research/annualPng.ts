import {studyFor} from '../../pages/sectors/study/registry'
import {tniChartLogo} from './tniChartLogo'

export type AnnualPng = {
  symbol: string
  slug: string
  kind: 'price' | 'total'
  rows: {year:number,value:number,ytd?:boolean,peer?:number}[]
  benchmark?: string
  through?: string
  filter?: string
  limits: [number,number]
}

const percent=(n:number)=> (n>0?'+':'')+n.toFixed(2)+'%'
const ink='#102b40',green='#006958',red='#b04131',muted='#405966'
const line='#d9d6c9',paper='#fbf6eb'

// Use the visible rows and their existing chart scale, even for a single year or a sign filter.
export async function annualPng({symbol,slug,kind,rows,benchmark,through,filter,limits}:AnnualPng){
  const price=kind==='price'
  const [min,max]=limits
  if(!rows.length||max<=min||!rows.every(r=>Number.isFinite(r.value)))throw Error('Invalid chart data')
  const years=rows.map(r=>r.year)
  const full=rows.filter(r=>!r.ytd)
  const ytd=rows.some(r=>r.ytd)
  const first=Math.min(...years),last=Math.max(...years)
  const period=first===last?String(first):first+'–'+last
  const step=rows.length>18?35:rows.length>10?41:rows.length>5?48:68
  const top=223,bottom=top+step*rows.length
  const height=bottom+110
  const canvas=document.createElement('canvas')
  canvas.width=1800
  canvas.height=Math.ceil(height*1.5)
  const ctx=canvas.getContext('2d')!
  if(!ctx)throw Error('Canvas unavailable')
  ctx.scale(1.5,1.5)
  function block(x:number,y:number,w:number,h:number,color:string){
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  function text(label:string,x:number,y:number,size:number,color=ink,weight=500,align:CanvasTextAlign='left',face='Arial, sans-serif'){
    ctx.font=weight+' '+size+'px '+face
    ctx.fillStyle=color
    ctx.textAlign=align
    ctx.textBaseline='middle'
    ctx.fillText(label,x,y)
  }
  block(0,0,1200,height+1,paper)
  text(symbol+'  /  '+(studyFor(symbol)?.sector??'ETF').toUpperCase(),48,44,20,green,700)
  ctx.drawImage(await tniChartLogo(),889,23,42,42)
  text('TradingNInvestment',942,45,22,ink,700)
  block(48,81,1104,1.5,line)
  text(symbol+(price?' price returns by year':' total returns by year'),46,126,51,ink,700,'left','Georgia, serif')
  const selection=filter==='Gains'?'Winning years only':filter==='Losses'?'Losing years only':''
  const basis=price?'Price changes exclude dividends':'Dividends reinvested'
  const suffix=selection|| (ytd&&through?'YTD through '+through:'')
  text([period,basis,suffix].filter(Boolean).join('  ·  '),48,172,23,muted)
  const x0=price?195:164,x1=price?715:964
  const scale=(n:number)=>x0+(n-min)/(max-min)*(x1-x0)
  const origin=scale(0)
  text('Year',48,205,19,muted,700)
  text('0%',origin,205,18,muted,700,'center')
  const xl=price?850:1152
  text(symbol,xl,205,19,green,700,'right')
  if(price){
    text(benchmark!,997,205,19,ink,700,'right')
    text('Gap (pts)',1152,205,19,muted,700,'right')
  }else{
    text(percent(min).replace('.00',''),x0,205,18,muted,500)
    text(percent(max).replace('.00',''),x1,205,18,muted,500,'right')
  }
  block(48,top-1,1104,1.5,line)
  for(const [i,r] of rows.entries()){
    const y=top+i*step,mid=y+step/2
    if(r.ytd)block(42,y+1,1116,step-1,'#e6f1ec')
    block(48,y+step-1,1104,1,'#e5e0d3')
    const barH=Math.min(30,Math.floor(step*.56))
    const tip=scale(r.value)
    block(Math.min(origin,tip),mid-barH/2,Math.abs(tip-origin),barH,r.value<0?'#bb503d':'#07826e')
    text(String(r.year),48,mid+1,22,ink,r.ytd?700:500)
    if(r.ytd)text('YTD',111,mid+1,16,green,700)
    text(percent(r.value),xl,mid+1,23,r.value<0?red:green,700,'right')
    if(price){
      text(r.peer==null?'—':percent(r.peer),997,mid+1,22,ink,500,'right')
      const gap=r.peer==null?null:r.value-r.peer
      text(gap==null?'—':(gap>0?'+':'')+gap.toFixed(2),1152,mid+1,21,muted,500,'right')
    }
  }
  block(origin-1,top,2,bottom-top,'#718a87')
  const note=price?'Gap is '+symbol+' minus '+benchmark+' in percentage points.':
    full.length===1?'Total return includes reinvested distributions.':
    symbol+' gained in '+full.filter(r=>r.value>0).length+' of the '+full.length+' calendar years shown.'
  text(note,48,bottom+30,21,ink,700)
  block(48,bottom+55,1104,1.5,line)
  text('Yahoo Finance'+(ytd?' and Stock Analysis':'')+' · TNI Research',48,bottom+82,16,muted)
  text('tradingninvestment.com/'+slug+'/',1152,bottom+82,16,green,700,'right')
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error('PNG unavailable')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=['TNI',symbol,kind+'-returns',first,last!==first?last:'',selection?filter:'',ytd?'YTD':''].filter(Boolean).join('-')+'.png'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

