// Draw from the same elements used by the interactive charts. No network,
// third-party screenshot service or cross-origin canvas resources are required.
export async function drawDowCard(item){
  const {node:n,kind:k,title,period}=item
  const q=(s,o=n)=>o.querySelector(s),all=(s,o=n)=>Array.from(o.querySelectorAll(s))
  const str=el=>el?.textContent.replace(/\s+/g,' ').trim()||''
  const val=(s,o)=>str(q(s,o))
  const kids=el=>Array.from(el.children).map(str)
  const num=s=>Number(s.replace('−','-').replace(/[^0-9.+-]/g,''))
  const ink='#0a2239',green='#006d5c',red='#b01f43',blue='#285ea0',soft='#edf3f7',gray='#36526a',rule='#d5e2eb'
  const tone=s=>num(s)<0?red:green
  const load=async src=>{const im=new Image();im.src=src;await im.decode();return im}
  const logo=await load(document.querySelector('link[rel="icon"]').href)
  const canvas=document.createElement('canvas')
  const c=canvas.getContext('2d')
  const family=getComputedStyle(document.getElementById('history')).getPropertyValue('--reading-font').trim()||'Arial,sans-serif'
  const font=(size,w=600)=>w+' '+size+'px '+family
  function text(value,x,y,size=22,color=ink,w=600,align='left',max=912){
    c.font=font(size,w);c.textBaseline='middle';c.textAlign=align;c.fillStyle=color
    c.fillText(value,x,y,max)
  }
  function rect(x,y,w,h,fill,r=0){
    if(!(w>0&&h>0))return
    c.fillStyle=fill
    if(!r||!c.roundRect){c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function paragraph(s,top,size,color,weight){
    if(!s)return top
    c.font=font(size,weight)
    let words=''
    for(const word of s.split(/\s+/)){
      if(words&&c.measureText(words+' '+word).width>902){
        text(words,44,top+size*.56,size,color,weight)
        top+=Math.round(size*1.24);words=''
      }
      words+=(words?' ':'')+word
    }
    text(words,44,top+size*.56,size,color,weight)
    return top+Math.round(size*1.24)
  }
  const blob=can=>new Promise((resolve,reject)=>can.toBlob(b=>b?resolve(b):reject(Error('Could not create PNG')),'image/png'))
  if(k==='archive'||k==='era'){
    const im=n.complete&&n.naturalWidth&&k==='archive'?n:await load(n.dataset.pngSource||n.src)
    const width=k==='era'?im.naturalWidth*2:Math.min(3200,Math.max(im.naturalWidth,1400))
    const height=Math.round(width*im.naturalHeight/im.naturalWidth)
    canvas.width=width;canvas.height=height+(k==='era'?0:Math.round(width*.077))
    rect(0,0,canvas.width,canvas.height,'white')
    c.drawImage(im,0,0,width,height)
    if(k==='archive'){
      c.translate(0,height);c.scale(width/1000,width/1000)
      rect(0,0,1000,1,rule);c.drawImage(logo,22,15,46,46)
      text('TradingNInvestment',82,39,23,ink,700)
      text('Dow Jones archive   ·   tradingninvestment.com',974,39,19,gray,600,'right')
    }
    return blob(canvas)
  }
  // Compose at 2x and crop only the unused area below the footer.
  canvas.width=2000;canvas.height=3200;c.scale(2,2)
  rect(0,0,1000,1600,'#fff')
  c.drawImage(logo,44,29,42,42)
  text('TradingNInvestment',99,51,23,ink,700)
  text('DOW JONES    /    '+period.toUpperCase(),956,51,19,green,700,'right',570)
  rect(44,91,912,1.5,rule)
  let y=paragraph(title,114,39,ink,700)+10
  const caption=item.caption||''
  if(caption)y=paragraph(caption,y,22,gray,500)+9
  y+=18
  function callout(s){
    if(!s)return
    rect(44,y,912,54,soft,10)
    text(s,500,y+27,22,ink,650,'center',876)
    y+=55
  }
  function stats(rows,h=84){
    const step=912/rows.length
    rows.forEach(([label,value,color,sub],i)=>{
      const x=44+i*step
      if(i)rect(x-16,y,1,h-15,rule)
      text(label,x,y+12,19,gray,590,'left',step-28)
      text(value,x,y+49,32,color||ink,700,'left',step-28)
      if(sub)text(sub,x,y+83,18,gray,560,'left',step-26)
    })
    y+=h
  }
  function bar(label,value,r,fill=green,right='',sub=''){
    text(label,44,y+16,23,ink,610,'left',510)
    if(right)text(right,682,y+16,21,gray,600,'right',258)
    text(value,956,y+16,26,fill,710,'right',252)
    rect(44,y+43,912,16,soft,6);rect(44,y+43,912*Math.min(1,r),16,fill,6)
    if(sub)text(sub,44,y+80,18,gray)
    y+=sub?114:86
  }
  async function plot(svg,w=912,h){
    const v=svg.viewBox.baseVal
    const dup=svg.cloneNode(true)
    dup.querySelector('.crash-cursor')?.remove()
    h=h||Math.round(w*v.height/v.width)
    dup.setAttribute('width',w*2);dup.setAttribute('height',h*2)
    dup.setAttribute('font-family','Segoe UI,Arial,sans-serif')
    const im=await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(dup)))
    c.drawImage(im,44+(svg.closest('#bd-trace')?(912-w)/2:0),y,w,h);y+=h
  }
  function moves(bars,x,mid,w,height,selected=true){
    const step=w/bars.length
    rect(x,mid-.8,w,1.6,'#9bb0bf')
    bars.forEach((b,j)=>{
      const high=!b.classList.contains('vs-red')
      const a=Math.max(2,parseFloat(b.style.getPropertyValue('--size'))*height/100)
      const left=x+j*step
      if(selected&&b.classList.contains('vs-chosen'))rect(left,mid-height/2,step,height,'#dfeaf2',6)
      c.globalAlpha=b.closest('.vr-mini')&&b.classList.contains('vs-future')?.3:1
      rect(left+step*.1,high?mid-a:mid,step*.8,a,high?'#008675':'#c83250',3)
      c.globalAlpha=1
    })
  }
  function diverging(rows){
    const max=Math.max(...rows.map(r=>Math.abs(num(r[1]))),.01)
    const unit=rows.length>7?46:68
    rect(467,y,1.5,rows.length*unit,'#afc3d0')
    for(const [label,v,extra] of rows){
      const w=Math.abs(num(v))/max*269
      text(label,44,y+unit/2,21,ink,630,'left',140)
      rect(468-(num(v)<0?w:0),y+unit/2-10,w,20,tone(v),4)
      text(v,extra?851:956,y+unit/2,22,tone(v),710,'right',110)
      if(extra)text(extra,956,y+unit/2,19,gray,580,'right',98)
      y+=unit
    }
  }
  if(k==='chapter-line'){
    await plot(q('.chapter-line svg'))
    y+=19
    callout(n.dataset.fact)
  }else if(k==='depression'){
    await plot(q('.crash-plot svg'))
    y+=18
    callout(val('.crash-export-text'))
  }else if(k==='vs'){
    const [a,net,b]=kids(q('.vs-bound'))
    text(a,44,y+14);text(net,500,y+14,23,tone(net),700,'center');text(b,956,y+14,22,ink,600,'right')
    moves(all('.vs-plot button'),44,y+147,912,208)
    y+=265
    callout(kids(q('.vs-marker')).join('     ·     '))
    y+=25
    stats(all('.vs-daily>div').map(row=>[val('span',row),val('b',row),tone(val('b',row)),val('button',row).replace(' ↗','')]),105)
    text(all('.vs-vol>div').map(row=>kids(row).join('  ')).join('      ·      '),44,y+14,21,gray,610)
    y+=37
  }else if(k==='replay'){
    const replay=!q('#vr-controller').hidden
    for(const [i,o]of all('.vr-side').entries()){
      const x=44+i*472
      text(q('select',o).selectedOptions[0].text, x,y+13,22,gray,620)
      text(val('.vr-top span',o),x+438,y+13,21,gray,610,'right')
      text(val('.vr-balance',o),x,y+70,46,ink,700)
      const v=val('.vr-top b',o)
      text(v,x+438,y+70,33,tone(v),690,'right')
      text(kids(q('.vr-unit',o)).join('     ·     '),x,y+121,23,ink,590)
      all('.vr-cash>i',o).forEach((tile,j)=>{
        const tx=x+(j%10)*44,ty=y+157+Math.floor(j/10)*21
        const ratio=parseFloat(tile.style.getPropertyValue('--fill'))/100
        const extra=tile.classList.contains('vr-extra')
        rect(tx,ty,39,16,extra?soft:'#ffc6ce',3)
        rect(tx,ty,39*ratio,16,extra?blue:'#138573',3)
        if(ratio>.92)rect(tx+16,ty+4,8,8,'#ffffff88',4)
      })
      if(replay)moves(all('.vr-mini>i',o),x,y+528,438,105)
    }
    y+=replay?606:390
    text('Each tile = $100',44,y+14,20,gray)
    ;[['Kept','#138573'],['Lost','#ffc6ce'],['Gained',blue]].forEach(([label,col],i)=>{
      rect(407+i*150,y+5,26,17,col,4);text(label,441+i*150,y+14,19,gray)
    })
    y+=51;callout(val('#vr-verdict'))
  }else if(k==='days'||k==='tiles'){
    const main=k==='days'
    const boxes=all(main?'.bd-pair>div':'.vt-values>div')
    stats(boxes.map((row,j)=>[val('span',row),val(main?'b':'strong',row)+'   '+val(main?'strong':'b',row),j?tone(val(main?'strong':'b',row)):blue]))
    callout(main?kids(q('.bd-amount')).join(' '):val('.vt-diff'))
    y+=23
    if(main&&!q('#bd-growth').hidden){
      text('Solid  ·  Stayed invested',44,y+10,20,blue,640)
      text('Dashed  ·  '+val('#bd-scenario'),956,y+10,20,ink,640,'right',570)
      y+=37
      await plot(q('#bd-trace svg'),Math.min(912,505*q('#bd-trace svg').viewBox.baseVal.width/q('#bd-trace svg').viewBox.baseVal.height))
    }else if(main){
      const rows=all('.bd-row'),cols=Math.max(...rows.map(r=>q('.bd-cells',r).children.length),1)
      const dx=581/cols
      text('Daily returns',44,y+13,23,ink,700)
      const labels=all('#bd-key>span')
      let legendX=labels.length===3?243:301
      for(const entry of labels){
        const dots=all('i',entry)
        if(dots.length){
          for(const dot of dots){
            rect(legendX,y+5,12,15,dot.style.background,3)
            legendX+=15
          }
        }else{
          rect(legendX,y+5,14,15,'#cbd5df',3);legendX+=17
        }
        const color=entry.classList.contains('bd-gain')?green:entry.classList.contains('bd-loss')?red:gray
        text(str(entry),legendX+5,y+13,19,color,660);legendX+=119
      }
      text('Monthly return',956,y+13,20,gray,640,'right')
      y+=39
      for(const row of rows){
        if(row.classList.contains('bd-quarter'))y+=8
        const picked=q('[data-rank][aria-pressed="false"]',row)
        text(val('span',row),44,y+15,19,picked?ink:gray,picked?735:590)
        const m=val('b',row),move=q('.bd-month-bar',row)
        const width=parseFloat(move.style.getPropertyValue('--move'))*1.03
        rect(779,y-1,1.5,32,'#c0cfd9')
        rect(move.classList.contains('bd-loss')?780-width:780,y+10,width,10,move.classList.contains('bd-loss')?'#e55766':'#10967e',2)
        text(m,956,y+15,20,tone(m),650,'right')
        all('button',row).forEach((tile,j)=>{
          const x=129+j*dx,marked=tile.hasAttribute('data-rank')&&tile.getAttribute('aria-pressed')!=='true'
          if(marked)rect(x-1.5,y,dx-1,29,ink,6)
          rect(x,y+1.5,dx-4,26,marked?'#fff':tile.style.getPropertyValue('--shade'),5)
          if(marked){
            rect(x+1.5,y+3,dx-7,23,ink,4)
            text(str(tile),x+(dx-4)/2,y+15,16,'#fff',700,'center',dx-8)
          }
        })
        y+=32
      }
      y+=11
      callout(val('#bd-insight'))
      y+=18
      text('One tile per trading day    ·    Darker colors show larger moves    ·    Navy marks missed days',44,y+11,18.5,gray)
      y+=36
    }else{
      const cells=all('.vt-grid button'),cols=Math.min(cells.length,28),step=912/cols
      text(kids(q('.vt-edge')).join('   –   ')+'      ·      × Skipped',44,y+12,20,gray)
      y+=37
      cells.forEach((tile,j)=>{
        const t=y+Math.floor(j/cols)*29,x=44+(j%cols)*step
        const skip=tile.getAttribute('aria-pressed')==='true'
        rect(x,t,step-4,25,skip?ink:tile.style.getPropertyValue('--tile'),4)
        if(skip)text('×',x+(step-4)/2,t+12,18,'white',700,'center')
      })
      y+=Math.ceil(cells.length/cols)*29+15
    }
    const chosen=main?all('#bd-toggle button[aria-pressed="false"]').map(b=>val('span:nth-child(2)',b)+'   '+val('b',b)):all('.vt-chips button').map(el=>str(el).replace(/ ×$/,''))
    if(chosen.length)y=paragraph((main?'Missed   ·   ':'Skipped   ·   ')+chosen.slice(0,5).join('     /     '),y+5,19,gray,610)
  }else if(k==='history'||k==='long'){
    if(k==='history')stats(all('.hx-numbers>div').map(el=>[val('span',el),val('strong',el),ink,val('small',el)]),114)
    const svg=q('.hx-plot svg')
    for(let i=0;i<5;i++)rect(44,y+73*i,778,1,rule)
    const scale=all('.hx-axis span')
    scale.forEach((b,i)=>text(str(b),956,y+8+i*278,20,gray,610,'right',126))
    await plot(svg,778,292)
    const ticks=all('.hx-dates span')
    ticks.forEach((b,i)=>text(str(b),44+912*i/(ticks.length-1),y+36,20,gray,590,i===0?'left':i===ticks.length-1?'right':'center'))
    y+=61
  }else if(k==='annual'){
    stats(all('.lb-scores>div').map(e=>kids(e)))
    text(val('#dow-ten-years h3'),44,y+23,24,ink,690);y+=56
    diverging(all('.hx-bars a').map(r=>all('b',r).map(str)))
  }else if(k==='compare'){
    for(const a of all('.hx-compare a'))bar(val('span',a),val('strong',a),parseFloat(q('i',a).style.width)/100,green)
  }else if(k==='decline-plot'||k==='year-focus'){
    const cap=q('figcaption')
    if(cap.children.length===2){
      all(':scope>span,:scope>strong',cap).forEach((v,i)=>text(str(v),i?956:44,y+14,23,k==='year-focus'?(i?red:blue):(i?green:ink),670,i?'right':'left'))
    }else text(str(cap),44,y+14,22,gray,620)
    y+=48
    await plot(q('svg'))
    if(k==='decline-plot'){
      y+=30
      stats(all(':scope>div>div').map((v,i)=>[val('span',v),val('b',v),[ink,red,green][i],val('button',v)]),110)
    }
  }else if(k==='story-rebound'||k==='story-steps'){
    const desc=val(':scope>p')
    if(desc)y=paragraph(desc,y,21,gray,560)+16
    for(const row of all(':scope>div')){
      const track=q('i',row)
      if(!track){callout(kids(row).join('    ·    '));continue}
      const r=parseFloat(track.style.getPropertyValue('--bar'))/100
      const parts=kids(row.firstElementChild)
      const sub=track.nextElementSibling
      bar(parts[0],parts[1],r,track.style.getPropertyValue('--tone')||green,sub?str(sub.firstElementChild||sub):'',sub?val('small',sub):'')
    }
  }else if(k==='entry-results'||k==='story-balances'){
    if(q('h5'))y=paragraph(val('h5'),y,22,gray,590)+24
    const rows=all(':scope>div'),mx=Math.max(...rows.map(row=>num(val('strong',row))))
    rows.forEach((row,i)=>bar(val('span',row),val('strong',row),num(val('strong',row))/mx,i?blue:green,val('b',row)))
  }else if(k==='story-pair'){
    all(':scope>div').forEach((row,i)=>{
      const x=44+i*468
      rect(x,y,444,229,soft,17)
      text(str(row.firstElementChild),x+25,y+35,23,ink,620)
      const value=val('b',row)
      text(value,x+25,y+91,49,tone(value),700)
      text(val('span',row),x+25,y+143,21,gray,600,'left',395)
      text(val('small',row),x+25,y+193,24,ink,630,'left',395)
    })
    y+=229
  }else if(k==='story-swings'){
    text(val('.ds-head span'),44,y+14,22,gray);text('Daily move',468,y+14,21,gray,610,'center')
    text('Return',851,y+14,19,gray,590,'right');text('Points',956,y+14,19,gray,590,'right')
    y+=48
    diverging(all('.ds-up,.ds-down').map(row=>[str(row.firstElementChild),val('b',row),val('strong',row)]))
  }else if(k==='record-years'||k==='thousand-chart'){
    text(val('figcaption'),44,y+13,23,ink,640);y+=55
    const bars=all('i'),max=Math.max(...bars.map(b=>num(val('b',b.parentNode))))
    const step=912/bars.length
    rect(44,y+239,912,1,rule)
    bars.forEach((b,i)=>{
      const o=b.parentElement,v=val('b',o),h=200*num(v)/max,x=44+(i+.5)*step
      rect(x-step*.28,y+239-h,step*.56,h,green,6)
      text(v,x,y+214-h,25,ink,700,'center')
      text(val('span',o),x,y+268,21,gray,600,'center')
    });y+=302
    if(q('small')){text(val('small'),44,y+15,18,gray);y+=34}
  }else if(k==='rebound-meter'){
    const v=val('figcaption strong')
    text(val('figcaption'),44,y+28,33,green,690)
    rect(44,y+84,912,34,soft,9);rect(44,y+84,912*num(v)/100,34,green,9)
    const [a,b]=kids(n.lastElementChild)
    text(a,44,y+162,24,ink);text(b,956,y+162,24,ink,620,'right');y+=194
  }else if(k==='recovery-list'){
    text(val('figcaption')+'     ·     Red = decline    /    Green = rebound',44,y+12,20,gray,620);y+=42
    for(const row of all('.recovery-row')){
      const parts=all('i',row).map(b=>parseFloat(b.style.width)*5.3)
      text(str(row.firstElementChild),44,y+17,19)
      text(val('strong',row),303,y+17,21,red,660,'right')
      rect(323,y+9,parts[0],15,red,2);rect(323+parts[0],y+9,parts[1],15,green,2)
      text(val('b',row),956,y+17,18,ink,600,'right',96);y+=37
    }
    if(q('small'))y=paragraph(val('small').replace('Choose a low date to see it on the chart.','').trim(),y+8,18,gray,510)
  }else throw Error('Missing chart layout '+k)
  y+=25;rect(44,y,912,1.5,rule)
  text('tradingninvestment.com',44,y+35,19,green,660)
  text(item.note||'Dow Jones Industrial Average',956,y+35,18,gray,530,'right',631)
  y=Math.ceil(y+70)
  if(y>1600)throw Error('Chart height exceeds export bounds')
  const out=document.createElement('canvas')
  out.width=2000;out.height=y*2
  out.getContext('2d').drawImage(canvas,0,0)
  const data=await blob(out)
  canvas.width=out.width=0
  return data
}
