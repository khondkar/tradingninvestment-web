import logo from '../../../public/favicon.svg?raw'

export async function drawMarketLogo(c:CanvasRenderingContext2D,x:number,y:number){
  const img=new Image()
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(logo)
  await img.decode()
  c.drawImage(img,x,y,44,44)
}

// Render the same chart at newsletter width, independent of the reader's screen.
// Clone it before loading the renderer so a subsequent selection can't alter the PNG.
export async function sectorPng(figure:HTMLElement,title:string,slug:string,note:string) {
  const host=document.createElement('div')
  host.className='sh-page sh-paper'
  host.setAttribute('aria-hidden','true')
  const chart=figure.querySelector<HTMLElement>('.sh-visual')!.cloneNode(true) as HTMLElement
  chart.querySelectorAll('.sh-control,.sh-clear,.sh-prompt').forEach(el=>el.remove())
  host.append(chart)
  document.body.append(host)
  try{
    const {domToCanvas}=await import('modern-screenshot')
    await document.fonts.ready
    const plot=await domToCanvas(chart,{backgroundColor:'#fff',scale:2,font:false,timeout:7500})
    const canvas=document.createElement('canvas')
    canvas.width=plot.width+144; canvas.height=plot.height+248
    const c=canvas.getContext('2d')
    if(!c)throw Error('Canvas unavailable')
    c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height)
    c.font='bold 32px Arial';c.fillStyle='#006958';c.fillText(title.toUpperCase(),72,85)
    c.fillStyle='#385066';c.textAlign='right';c.font='bold 27px Arial'
    c.fillText(note,canvas.width-72,85,canvas.width/2-80)
    c.drawImage(plot,72,117)
    c.fillStyle='#d3e1e6';c.fillRect(72,canvas.height-102,canvas.width-144,2)
    c.font='bold 26px Arial';c.fillStyle='#40576a'
    const source=figure.closest<HTMLElement>('.sh-page')?.dataset.source
    const metric=figure.dataset.metric || (slug==='premarket'?'Premarket vs. prior close':slug.includes('-distribution')?'Individual stock price returns':'Equal-weight sector returns')
    c.fillText((source?'Source · '+source+'   /   ':'')+metric,canvas.width-72,canvas.height-43,canvas.width*.65)
    c.textAlign='left'
    c.fillStyle='#0d263b';c.font='bold 26px Arial';c.fillText('TradingNInvestment',157,canvas.height-43)
    await drawMarketLogo(c,82,canvas.height-78)
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG unavailable')),'image/png'))
    return new File([blob],(figure.dataset.shareBase?'TNI-market-':'TNI-sector-health-')+slug+'.png',{type:'image/png'})
  }finally{host.remove()}
}
