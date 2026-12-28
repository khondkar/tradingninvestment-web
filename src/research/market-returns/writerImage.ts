import { capture } from '../../chart-sharing/export'
import { chartInfo } from '../../chart-sharing/targets'
import { pageUrl } from './report'
import { drawChartFooter } from './canvasFooter'

export type Art={source:CanvasImageSource;w:number;h:number}
export type Story={art:Art; title:string; subtitle:string; note:string; href:string; name:string; alt:string; key:string; period?:string;email?:Art}
const tidy=(s:string)=>s.trim().replace(/\s+/g,' ')
const read=(el:Element|null|undefined)=>tidy(el?.textContent??'')
const allText=(el:Element)=>tidy((el as HTMLElement).innerText||el.textContent||'')
const field=(el:ParentNode,s:string)=>read(el.querySelector(s))
function cardDescription(el:Element){
  return Array.from(el.children)
    .filter(e=>!e.matches('svg,.vq-switch,.vq-matrix,.vq-observed,.vq-stripe'))
    .map(allText).filter(Boolean).join(' · ')
}
const token=(v:string)=>v.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,60)
// Lay out data labels at a stable width before rasterization. Browser image
// exports use system fonts and can otherwise rewrap a label over its bar.
async function captureCard(el:Element){
  const stage=document.createElement('div')
  stage.setAttribute('aria-hidden','true')
  stage.className='mr-page'
  stage.style.cssText='position:fixed;inset:0 auto auto -4000px;width:580px;max-width:none;pointer-events:none'
  const frame=document.createElement('div')
  frame.className='vq'
  const card=el.cloneNode(true) as HTMLElement
  card.querySelectorAll('.vq-switch,.vq-observed,.vq-matrix').forEach(item=>item.remove())
  card.querySelectorAll('svg [id]').forEach(e=>{
    const key=e.id
    e.id=key+'-paper'
    card.querySelectorAll('[fill="url(#'+key+')"]').forEach(child=>child.setAttribute('fill','url(#'+e.id+')'))
  })
  card.style.cssText='width:560px;font-family:Arial,sans-serif;padding:8px 7px;overflow:visible'
  card.querySelectorAll<HTMLElement>('*').forEach(item=>{item.style.fontFamily='Arial,sans-serif'})
  card.querySelectorAll<HTMLElement>('.vq-values b,.vq-split>*').forEach(item=>{item.style.whiteSpace='nowrap'})
  frame.append(card);stage.append(frame);document.body.append(stage)
  try{return await capture(card,'#ffffff')}finally{stage.remove()}
}
// The path graphic has fully specified SVG presentation attributes. Use its
// actual geometry without serializing computed styles for hundreds of nodes.
async function goalArt(visual:Element):Promise<Art>{
  const live=visual.querySelector('svg')
  if(live){
    const svg=live.cloneNode(true) as SVGSVGElement
    const w=1920,h=Math.round(w*live.viewBox.baseVal.height/live.viewBox.baseVal.width)
    svg.setAttribute('width',String(w))
    svg.setAttribute('height',String(h))
    const image=new Image()
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
    await image.decode()
    return {source:image,w,h}
  }
  // Reuse the exact data heights, threshold and tick labels of the start-year view.
  const canvas=document.createElement('canvas')
  const w=1920,h=724,left=160,right=w-66,base=h-74,plot=base-42
  canvas.width=w
  canvas.height=h
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#f7fafc'
  ctx.fillRect(left,42,right-left,plot)
  ctx.font='600 29px Arial'
  ctx.textAlign='right'
  function y(value:string){return base-plot*parseFloat(value)/100}
  for(const tick of visual.querySelectorAll<HTMLElement>('.vq-scale span')){
    const v=y(tick.style.bottom)
    ctx.fillStyle='#d5e3ec'
    ctx.fillRect(left,v,right-left,2)
    ctx.fillStyle='#274962'
    ctx.fillText(read(tick),left-17,v+9,left-21)
  }
  const bars=visual.querySelectorAll<HTMLElement>('.vq-bars i')
  const stride=(right-left)/bars.length
  bars.forEach((b,i)=>{
    const top=y(b.style.height)
    ctx.fillStyle=b.dataset.pick==='true'?'#0e2c46':b.dataset.hit==='true'?'#00755f':'#7095bc'
    ctx.fillRect(left+i*stride+1,top,stride-2,base-top)
  })
  const threshold=visual.querySelector<HTMLElement>('.vq-threshold')!
  const line=y(threshold.style.bottom)
  ctx.setLineDash([12,8])
  ctx.lineWidth=4
  ctx.strokeStyle='#0e2c46'
  ctx.beginPath()
  ctx.moveTo(left,line)
  ctx.lineTo(right,line)
  ctx.stroke()
  ctx.fillStyle='white'
  ctx.fillRect(left-142,line-22,133,44)
  ctx.fillStyle='#0e2c46'
  ctx.fillText(read(threshold),left-18,line+10)
  ctx.textAlign='center'
  const ticks=visual.querySelectorAll('.vq-ticks span')
  ticks.forEach((t,i)=>ctx.fillText(read(t),left+stride*(.5+Math.round((bars.length-1)*i/(ticks.length-1))),base+46))
  return {source:canvas,w,h}
}
export async function makeStory(input:Element,includeEmail=false):Promise<Story>{
  const node=input.matches('.ya-print')?input.closest('.ya-figure')!:input
  if(node instanceof HTMLElement&&node.matches('.dc-figure,.ya-figure,.ld-figure,.mh-figure,.tp-figure,.ls-figure,.ip-figure,.md-figure,.dp-figure')){
    const {title,summary,description,note,download,period}=node.dataset
    const svg=node.querySelector<SVGSVGElement>('.dc-print svg,.ya-print svg,.ld-print svg,.mh-print svg,.tp-print svg,.ls-print svg,.ip-print svg,.md-print svg,.dp-print svg')!.cloneNode(true) as SVGSVGElement
    const w=2100,h=Math.round(w*svg.viewBox.baseVal.height/svg.viewBox.baseVal.width)
    svg.setAttribute('width',String(w))
    svg.setAttribute('height',String(h))
    const image=new Image()
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
    await image.decode()
    const key=node.matches('.dp-figure')?'dividend-effect':node.closest('section[id]')!.id
    const compact=includeEmail?node.querySelector('.ya-email,.ld-email,.mh-email,.tp-email,.ls-email,.ip-email,.md-email,.dp-email'):null
    const email=compact?await goalArt(compact):undefined
    return {email,art:{source:image,w,h},title:title!,subtitle:summary!,note:note!,
      name:download+'.png',key,href:pageUrl+'#'+key,alt:description!+' '+note!,period}
  }
  // The published 1200×630 card has its own masthead and credit bar.
  // Reuse its complete chart between those bars in the newsletter template.
  if(node instanceof HTMLAnchorElement && node.matches('.dc-study a[download]')){
    const image=new Image()
    image.src=node.href
    let art:Art=await capture(image,'#fff')
    if(art.w===1200 && art.h===630){
      const body=document.createElement('canvas')
      body.width=1200;body.height=474
      body.getContext('2d')!.drawImage(image,0,80,1200,474,0,0,1200,474)
      art={source:body,w:body.width,h:body.height}
    }
    const key='dividends-and-compounding'
    const title='Long-term growth of U.S. stocks'
    const note='Dividends reinvested. Pre-1957 history is reconstructed. Sources · Robert Shiller / Yale and S&P 500 index data.'
    return {title,art,note,subtitle:'',key,href:pageUrl+'#'+key,name:node.download,alt:title+'. '+note}
  }
  const info=chartInfo(node)
  const goal=node.matches('.vq-goal')
  const card=node.matches('.vq-card')
  const archive=node instanceof HTMLImageElement
  const section=node.closest('section[id],article[id]')
  const range=node.closest('.nas-dist')
  const compare=node.matches('#index-cumulative-comparison')
  const title=compare?field(node,'h2'):goal?field(node,'h2'):card?field(node,'h4'):archive?node.alt:
    node.matches('.mr-dividend-path')?'Growth from reinvested dividends':node.matches('.mr-examples')?field(node,'figcaption'):info.title
  const group=node.closest('.vq-group')
  let subtitle='',note='',visual=node
  if(goal){
    const paths=node.querySelector('.vg-path')
    visual=paths||node.querySelector('.vg-drawing')!
    const amount=node.querySelector<HTMLInputElement>('.mr-amount-box input')!.value
    subtitle=field(node,'.vq-result strong')+' · '+allText(node.querySelector('.vq-result div')!).split(/Dividends reinvested|In starting-year dollars|Price only/)[0].trim()
    note='$'+amount+' start · '+field(node,'.vq-result div span')+'. '+(paths?
      'Each path is a historical period. Each dot is its final balance. Dark line shows '+allText(node.querySelector('.vq-pick')!).split('$')[0].trim()+', ending at '+field(node,'.vq-pick b')+'.':
      'Bars show final balances by starting year.')+' Green reached the goal. Blue fell short. Periods overlap. History before 1957 is reconstructed.'
  } else if(card){
    subtitle=field(group!,'.vq-context').replace(' unless indicated','')
    if(node.id==='twenty-year-loss')subtitle=subtitle.split(' · ')[0]+' · U.S. stocks · Overlapping 20-year periods'
    note=field(node,':scope > small').replace(' The deposit also updates the million-dollar chart.','')
    if(node.id==='annual-fee'||node.id==='missed-best-years')subtitle='Starting balance $'+document.querySelector<HTMLInputElement>('.vq-goal .mr-amount-box input')!.value+' · Dividends reinvested'
    if(node.id==='saving-monthly')subtitle='Through '+subtitle.split(' · ')[0].split('–').at(-1)+' · S&P 500 month-end prices · Dividends excluded'
    if(node.id==='million-dollar')subtitle=field(node,'.vq-split span')+'–'+subtitle.split(' · ')[0].split('–').at(-1)+' · S&P 500 month-end prices · Dividends excluded'
    if(node.closest('#investor-timing')&&node.id!=='saving-monthly'&&node.id!=='million-dollar')subtitle=subtitle.split(' · ').slice(1).join(' · ')
    if(node.id==='retire-before-crash'||node.id==='worst-start')note+=' History before 1957 is reconstructed.'
    if(node.id==='after-a-loss'&&node.querySelector('.vq-matrix [aria-pressed=true]'))note+=' Selected returns · '+field(node,'.vq-observed')+'.'
    if(node.closest('#investor-outcomes')&&Number(subtitle.slice(0,4))<1957)note+=' Reconstructed history before 1957.'
    visual=node.querySelector('.vq-art')!
  } else if(compare){
    visual=node.querySelector('svg')!
    subtitle=field(node,'.mr-range-dates')
    note='Price returns excluding dividends. Red shows the S&P 500, gray the Dow and blue the Nasdaq Composite. Selected close '+node.querySelectorAll('select')[2].value+' · '+Array.from(node.querySelectorAll('.tni-index-values strong'),read).join(' · ')+'.'
  } else if(range){
    subtitle=field(range,'.nas-dist-summary')
    note='Price only. Bins are '+(range.querySelector('select')?.value??'10')+' percentage points wide, including the lower bound and excluding the upper bound.'
  } else if(archive) {
    subtitle='Historical chart · Original archive, 2015–2016'
    note='Historical snapshot. Labels and records reflect the original publication.'
  } else if(node.matches('.mr-dividend-path')){
    const amount=document.querySelector<HTMLInputElement>('.vq-goal .mr-amount-box input')!.value
    subtitle='Starting balance $'+amount+' · Compared with price growth alone'
    note='The difference includes growth on reinvested dividends. Values are before inflation and taxes.'
  } else if(node.matches('.mr-examples')){
    subtitle='U.S. stocks with reinvested dividends'
  } else {
    note=info.note||''
    const annual=node.closest('.mr-panel,.tq-content')
    const measure=annual?.querySelector('.mr-segments [aria-pressed=true]')
    if(measure)subtitle=Array.from(annual!.querySelectorAll('.mr-note'),e=>read(e).split('. ')[0]).join(' · ')
    else if(annual)subtitle=field(annual,'.tq-muted')
  }
  const key=goal||card?node.id:section?.id||''
  const href=pageUrl+(key?'#'+encodeURIComponent(key):'')
  const art=goal ? await goalArt(visual) : card ? await captureCard(visual) : await capture(visual,'#ffffff')
  const alt=[title,subtitle,goal?allText(node.querySelector('.vq-pick')!):card?cardDescription(visual):visual.getAttribute('aria-label'),note].filter(Boolean).join(' ').slice(0,900)
  return {title,subtitle,note,art,href,key,name:'TNI-'+token(title)+'.png',alt}
}
function wrap(c:CanvasRenderingContext2D,s:string,max:number){
  const lines:string[]=[]
  let current=''
  for(const word of tidy(s).split(' ')){
    const candidate=(current+' '+word).trim()
    if(current && c.measureText(candidate).width>max){
      lines.push(current);current=word
    }else current=candidate
  }
  if(current)lines.push(current)
  return lines
}

export function renderStory(story:Story, caption:string, theme:string, width:number, narrow=false){
  const {title,subtitle,note}=story
  const art=narrow&&story.email?story.email:story.art
  const canvas=document.createElement('canvas')
  const c=canvas.getContext('2d')!
  const ink='#0d263b', accent=theme==='blue'?'#2058a0':theme==='ink'?ink:'#006957'
  const cw=narrow?534:990, margin=narrow?27:44,content=cw-2*margin
  const line=(str:string,weight:number,px:number,space:number,color:string)=>{
    const font=weight+' '+px+'px Arial,sans-serif'
    c.font=font
    const lines=wrap(c,str,content)
    return {h:lines.length*space,paint:(y:number)=>{
      c.font=font;c.fillStyle=color
      lines.forEach((item,j)=>c.fillText(item,margin,y+px+j*space,content))
    }}
  }
  const top=line(title,700,narrow?25:story.period?34:37,narrow?30:43,ink)
  const lead=line(subtitle,650,narrow?18:23,narrow?24:31,accent)
  const foot=line(note,500,narrow?14.5:18,narrow?20:24,'#314b61')
  const extra=line(caption,600,narrow?17:21,narrow?22:27,ink)
  const hero=story.key==='investment-goal-history'
  const ah=content*art.h/art.w
  const headingY=narrow?36:43
  const artY=headingY+top.h+lead.h+22
  const tail=artY+ah+16
  // Each original Dow scan already carries the site's address below the plot.
  const footerHeight=story.key==='dow-charts'?0:narrow?38:47
  const h=tail+foot.h+extra.h+20+footerHeight
  const scale=Math.min(width/cw,7000/h,Math.sqrt(15000000/(cw*h)))
  canvas.width=Math.round(cw*scale)
  canvas.height=Math.round(h*scale)
  c.scale(scale,scale)
  c.fillStyle='white';c.fillRect(0,0,cw,h)
  c.font=narrow?'bold 13px Arial':'bold 15px Arial'
  c.textAlign='left';c.fillStyle=accent
  c.fillText(story.period?'U.S. STOCKS    /    '+story.period:hero?'U.S. STOCKS    /    '+field(document,'.vq-goal .mr-tag').split('/').at(-1)?.trim():'MARKET RESEARCH',margin,headingY-9)
  top.paint(headingY)
  lead.paint(headingY+4+top.h)
  c.drawImage(art.source,margin,artY,content,ah)
  extra.paint(tail)
  foot.paint(tail+extra.h+4)
  if(footerHeight)drawChartFooter(c,margin,cw-margin,h-footerHeight,footerHeight,narrow?.57:.65)
  return canvas.toDataURL('image/png')
}
