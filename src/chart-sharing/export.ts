import type { ChartInfo } from './targets'
import {tniChartLogo} from '../components/research/tniChartLogo'

const excluded = '.tni-chart-tools,button:not(.mr-distribution-figure .nas-dist-plot > button),select,input,textarea,iframe,dialog,video,[role="tooltip"],.tl-plot-actions,[data-no-chart-share]'

export async function capture(el: Element, paper: string) {
  if (el instanceof HTMLImageElement) {
    await el.decode()
    if (!el.naturalWidth || !el.naturalHeight) throw Error('Image unavailable')
    return { source: el, w: el.naturalWidth, h: el.naturalHeight }
  }
  if (el instanceof HTMLCanvasElement) return { source: el, w: el.width, h: el.height }
  const bounds = el.getBoundingClientRect()
  if (!bounds.width || !bounds.height) throw Error('Chart hidden')
  const mmm=!!el.closest('.mmm-charts')
  const prices=mmm&&el.matches('.tp-chart')
  const w = Math.ceil(Math.max(bounds.width, el.scrollWidth, prices?740:0))
  const table=el.matches('.mmm-charts .tq-scroll')
  const h = Math.ceil(Math.max(bounds.height, el.scrollHeight))+(table?54:0)
  const { domToCanvas } = await import('modern-screenshot')
  const night=!mmm&&el.matches('.tni-trade-chart,.tni-mc-chart,.tni-mc-panel,.tni-trade-summary')
  const source = await domToCanvas(el, {
    width:w, height:h, scale:Math.min(3, 1650/w, 7000/h, Math.sqrt(10500000/(w*h))),
    backgroundColor:night?'#0e1c30':paper, font:false, timeout:8000, maximumCanvasSize:7400,
    style:{ maxHeight:'none', maxWidth:'none', overflow:'visible', margin:'0', transform:'none',
      ...(el.matches('.tni-trade-chart')?{background:night?'#0e1c30':paper}:{}),
      ...(prices?{width:w+'px',minWidth:w+'px',tableLayout:'fixed'}:{}) },
    filter:node => node===el || !(node instanceof Element) || node.matches('.vq-matrix > button,.xu-lead-chart .xu-point > button') ||
      !node.matches(excluded+',.mr-writer,.vq-switch,.vq-observed,.mmm-charts .de-controls,.mmm-charts .dow-adjust-chart figcaption label'),
    // Restore relative bar positions when the narrow mobile table is exported wider.
    onCloneNode:copy=>{
      if(!prices || !(copy instanceof HTMLElement))return
      copy.querySelectorAll<HTMLElement>('th,td').forEach(cell=>{
        const pct=[15,42,14,15,14][(cell as HTMLTableCellElement).cellIndex]
        cell.style.setProperty('width',pct+'%','important')
      })
      const marks='.tp-track i,.tp-track b,.tp-axis'
      const original=el.querySelectorAll<HTMLElement>(marks)
      copy.querySelectorAll<HTMLElement>('.tp-track').forEach(track=>{
        track.style.width='100%'
        track.style.left='0'
      })
      copy.querySelectorAll<HTMLElement>(marks).forEach((mark,i)=>{
        const pos=original[i]?.style
        if(!pos)return
        mark.style.setProperty('left',pos.left,'important')
        if(pos.width)mark.style.setProperty('width',pos.width,'important')
      })
    },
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
  // Published story graphics already include the headline, sources and brand.
  if (el instanceof HTMLImageElement && el.matches('.storyimage')) {
    const src=el.currentSrc || el.src
    if (src.startsWith('data:image/png') || (new URL(src,location.href).origin===location.origin && /\.png(?:[?#]|$)/i.test(src))) {
      try {
        const response=await fetch(src)
        if(response.ok) {
          const original=await response.blob()
          if(original.type==='image/png') return new File([original],info.fileName,{type:original.type})
        }
      } catch { /* Use the decoded image below when the network is unavailable. */ }
    }
  }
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
  ctx.fillStyle=!el.closest('.mmm-charts')&&el.matches('.tni-trade-chart,.tni-mc-chart,.tni-mc-panel,.tni-trade-summary')?'rgba(235,250,255,.12)':'rgba(16,57,81,.085)'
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
  ctx.drawImage(await tniChartLogo(),36*u,foot+9*u,52*u,52*u)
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
