import type { ChartInfo } from './targets'

const excluded = '.tni-chart-tools,button,select,input,textarea,iframe,dialog,video,[role="tooltip"],.tl-plot-actions,[data-no-chart-share]'

async function capture(el: Element, paper: string) {
  if (el instanceof HTMLImageElement) {
    await el.decode()
    if (!el.naturalWidth || !el.naturalHeight) throw Error('Image unavailable')
    return { source: el, w: el.naturalWidth, h: el.naturalHeight }
  }
  if (el instanceof HTMLCanvasElement) return { source: el, w: el.width, h: el.height }
  const bounds = el.getBoundingClientRect()
  if (!bounds.width || !bounds.height) throw Error('Chart hidden')
  const w = Math.ceil(Math.max(bounds.width, el.scrollWidth))
  const h = Math.ceil(Math.max(bounds.height, el.scrollHeight))
  const { domToCanvas } = await import('modern-screenshot')
  const night=el.matches('.tni-trade-chart,.tni-mc-chart')
  const source = await domToCanvas(el, {
    width:w, height:h, scale:Math.min(3, 1650/w, 7000/h, Math.sqrt(10500000/(w*h))),
    backgroundColor:night?'#0e1c30':paper, font:false, timeout:8000, maximumCanvasSize:7400,
    style:{ maxHeight:'none', maxWidth:'none', overflow:'visible', margin:'0', transform:'none',
      ...(el.matches('.tni-trade-chart')?{background:'#0e1c30'}:{}) },
    filter:node => !(node instanceof Element && node.matches(excluded)),
    onCloneEachNode:node => {
      if (!(node instanceof HTMLElement)) return
      if (node.style.position==='sticky') node.style.position='static'
      node.style.animation='none'
      node.style.transition='none'
    },
  })
  return { source, w:source.width, h:source.height }
}

function titleLines(ctx:CanvasRenderingContext2D, text:string, max:number) {
  const lines=['']
  for (const word of text.match(/\S+|\n/g) || []) {
    if (word==='\n') { lines.push(''); continue }
    const i=lines.length-1
    const line=(lines[i]+' '+word).trim()
    if (ctx.measureText(line).width <= max) lines[i]=line
    else if (lines.length < 3) lines.push(word)
    else {
      while (lines[i] && ctx.measureText(lines[i]+'…').width>max) lines[i]=lines[i].slice(0,-1)
      lines[i]+='…'
      break
    }
  }
  return lines
}

// Only the requested plot is drawn. No page screenshots or transfer to a remote service.
export async function chartFile(el:Element, info:ChartInfo) {
  const paper = getComputedStyle(el).getPropertyValue('--chart-export-paper').trim() || '#fff'
  const {source,w,h}=await capture(el, paper)
  if (!w || !h) throw Error('Empty chart')
  const poster=el instanceof HTMLImageElement
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  if (!ctx) throw Error('Canvas unavailable')
  const width=Math.round(Math.min(1800, Math.max(1150,w), 7100*w/h,Math.sqrt(11100000*w/h)))
  const inset=poster?0:Math.round(width*.032)
  const height=Math.round((width-2*inset)*h/w)
  const u=width/1200
  const titleFont='bold '+(36*u)+'px Georgia, serif'
  ctx.font=titleFont
  const lines=poster?[]:titleLines(ctx,info.title,width-2*inset)
  const top=poster?0:Math.ceil((46+lines.length*43)*u)
  const foot=top+height+(poster?0:Math.round((info.note?53:23)*u))
  canvas.width=width
  canvas.height=foot+Math.ceil(70*u)
  ctx.fillStyle=paper
  ctx.fillRect(0,0,width,canvas.height)
  ctx.fillStyle='#10283a'
  ctx.font=titleFont
  lines.forEach((line,i)=>ctx.fillText(line,inset,(58+i*43)*u,width-inset*2))
  ctx.drawImage(source,inset,top,width-inset*2,height)
  // The watermark stays with the plotted data even if the source strip gets cropped.
  ctx.save()
  ctx.fillStyle=el.matches('.tni-trade-chart,.tni-mc-chart')?'rgba(235,250,255,.12)':'rgba(16,57,81,.085)'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.font='900 '+Math.min(100*u,height*.28)+'px Arial,sans-serif'
  ctx.fillText('TNI',width*.5,top+height*.5)
  ctx.restore()
  if (info.note) {
    ctx.fillStyle='#456171'
    ctx.font=(19*u)+'px Arial,sans-serif'
    ctx.fillText(info.note,inset,foot-19*u,width-inset*2)
  }
  ctx.fillStyle='#0e2937'
  ctx.fillRect(0,foot,width,canvas.height-foot)
  ctx.fillStyle='#67e5bc'
  ctx.font='900 '+(32*u)+'px Arial,sans-serif'
  ctx.fillText('TNI',36*u,foot+46*u)
  ctx.fillStyle='#fff'
  ctx.font='bold '+(24*u)+'px Arial,sans-serif'
  ctx.fillText('TradingNInvestment.com',110*u,foot+44*u)
  ctx.textAlign='right'
  ctx.fillStyle='#c6dedf'
  ctx.font=(20*u)+'px Arial,sans-serif'
  ctx.fillText(new URL(info.url).pathname,width-36*u,foot+43*u,690*u)
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(
    data=>data?resolve(data):reject(Error('PNG could not be created')),'image/png'))
  return new File([blob],info.fileName,{type:'image/png'})
}
