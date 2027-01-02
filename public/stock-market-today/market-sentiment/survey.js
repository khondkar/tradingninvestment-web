// Renders the published survey results, charts and image exports.
const {cards,macro,weekly,stats,contest,names}=DATA
const $=i=>document.getElementById(i), put=(i,s)=>$(i).innerHTML=s
const fmt=(x,n=2)=>x==null?'—':x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n})
const sign=(x,n=2)=>x==null?'—':(x>0?'+':x<0?'−':'')+fmt(Math.abs(x),n)
const pc=(x,n=2)=>sign(x,n)+'%',tone=x=>x>0?'up':x<0?'dn':'quiet'
const date=(d,year=true)=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',...(year?{year:'numeric'}:{})})
const short=d=>date(d,false)
const plot=(w,h,inside,title)=>`<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">${inside}</svg>`
const line=(s,c,width=2)=>`<polyline points="${s}" stroke="${c}" fill="none" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
const label=(x,y,txt,align='middle',fill='#354e62',size=14)=>`<text x="${x}" y="${y}" text-anchor="${align}" fill="${fill}" font-size="${size}" font-weight="720">${txt}</text>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const bar=(up,dn=0)=>`<div class="tube"><i style="width:${up}%"></i><u style="width:${dn}%"></u></div>`
// Only accept chart selections that exist in this edition. Never copy arbitrary URL parameters.
const params=new URLSearchParams(location.search)
const horizons=['overall','21d','63d','126d','6m']
const modelNames={market:'core',blend:'plus',expanded:'expanded'}
const sortKeys=['day','week','month','ytd']
const cardIndex=cards.findIndex(c=>c.asof===params.get('date'))
const reportIndex=DATA.surveys.findIndex(w=>w.week===params.get('report'))
const selected=(key,values,fallback)=>values.includes(params.get(key))?params.get(key):fallback
let index=cardIndex<0?cards.length-1:cardIndex
let term=selected('period',['current','previous','five'],'current')
let rs=selected('rank',['week','month','ytd'],'week')
let sort=sortKeys.indexOf(selected('sort',sortKeys,'week'))+1
for(const [key,id] of [['test','goal'],['sample','sample']]){
  const field=$(id)
  if([...field.options].some(o=>o.value===params.get(key)))field.value=params.get(key)
}
const teal='#007b68',red='#bf3654',blue='#3564a8'
const pick=(id,v)=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===v))
let disposeBreadthRing
function breadth(a){
 pick('period',term)
 let get=k=>a[term+'_'+k],n=get('n'),up=get('up'),dn=get('down'),flat=n-up-dn,adv=up/n*100
 let dots=''
 const lanes=[91,101,111,121,131,141,151],total=lanes.reduce((a,b)=>a+b,0)
 const counts=lanes.map(r=>Math.round(r*n/total));counts[6]+=n-counts.reduce((a,b)=>a+b,0)
 lanes.forEach((r,i)=>{
   const num=counts[i]
   for(let j=0;j<num;j++){
     let th=2*Math.PI*(j+.5)/num-Math.PI/2
     dots+=`<circle data-order="${(j+.5)/num}" cx="${(158+r*Math.cos(th)).toFixed(2)}" cy="${(158+r*Math.sin(th)).toFixed(2)}" r="3.87"/>`
   }
 })
 put('ring',plot(316,316,dots+label(158,133,'ADVANCING','middle','#3b5467',14)+`<text x="158" y="181" text-anchor="middle" font-size="46" letter-spacing="-2" font-weight="800" font-family="Bricolage" fill="#081f33">${fmt(adv,1)}%</text>`+label(158,208,up+' / '+n,'middle','#006b58',19),up+' advancing, '+dn+' declining, '+flat+' flat'))
 const svg=$('ring').firstChild;svg.classList.add('ring')
 const ordered=Array.from(svg.querySelectorAll('circle')).sort((a,b)=>a.dataset.order-b.dataset.order)
 const [caption,rate,count]=svg.querySelectorAll('text')
 disposeBreadthRing?.()
 disposeBreadthRing=bindRing(svg,$('ring'),'S&P 500 advancing stocks',up,n,(value,percent,preview)=>{
   caption.textContent=preview?'PREVIEW':'ADVANCING'
   rate.textContent=percent
   count.textContent=value+' / '+n
   ordered.forEach((dot,i)=>{
     const fill=i<value?teal:i<n-flat?red:'#91a3b4'
     if(dot.getAttribute('fill')!==fill)dot.setAttribute('fill',fill)
   })
 })
 const dd=a.days
 $('period').children[0].textContent=short(a.asof)
 $('period').children[1].textContent=short(dd[3].date)
 put('breadHeadline',`<span class="up">${up} rose.</span> <span class="dn">${dn} fell.</span>`+(flat?' '+flat+' flat.':''))
 const when=term==='five'?short(a.week_start)+' to '+date(a.asof):date(dd[term==='previous'?3:4].date)
 put('breadNote',when+' · Each dot represents one of '+n+' eligible listings.')
 put('daily',dd.map(r=>`<div class="brow" title="${r.up} up, ${r.down} down, ${r.flat} flat"><span>${short(r.date)}</span>${bar(r.adv,r.down*100/r.n)}<strong>${fmt(r.adv,1)}%</strong></div>`).join(''))
 put('dailyNote',`Daily advances averaged <b>${fmt(a.daily_mean5,1)}%</b> over the last five sessions.`)
 put('formula',`<b>Net breadth &nbsp; ${pc(get('net'),1)}</b> &nbsp; (${up} advancing − ${dn} declining) ÷ ${n} listings. Flat stocks stay in the denominator.`)
}
function averages(a){
 let w=[20,50,100,200],above=w.filter(k=>a['above'+k]).length
 put('trendTitle','Above '+above+' of 4 averages')
 put('smas','<div class="sma smh"><span>Window</span><span>Average</span><span>Gap</span><span>Stocks above</span></div>'+w.map(k=>`<div class="sma"><b>${k} days</b><span>${fmt(a['sma'+k])}</span><b class="${tone(a['dist'+k])}">${pc(a['dist'+k])}</b><div><b>${fmt(a['stock_pct'+k],1)}%</b>${bar(a['stock_pct'+k])}<small>${a['stock_count'+k]} / ${a['stock_n'+k]}</small></div></div>`).join(''))
 let b=a.band_chart,all=b.flatMap(r=>r.slice(1)),mn=Math.min(...all),mx=Math.max(...all)
 let x=i=>6+i*392/(b.length-1),y=v=>12+(mx-v)*148/(mx-mn),pts=k=>b.map((r,i)=>x(i)+','+y(r[k]))
 let svg=`<polygon points="${pts(4).concat(pts(2).reverse()).join(' ')}" fill="#e8f4f3"/>`+line(pts(2).join(' '),'#76a9a5',1.5)+line(pts(4).join(' '),'#76a9a5',1.5)+line(pts(3).join(' '),blue,2)+line(pts(1).join(' '),teal,3)+dot(x(59),y(a.close),5,teal)+label(6,183,short(b[0][0]),'start')+label(398,183,short(b[59][0]),'end')
 put('bandTitle',fmt(Math.abs(a.upper_points))+' pts '+(a.upper_points>0?'above':'below')+' upper band')
 put('band',plot(405,190,svg,'S&P 500 closing prices and 20-day Bollinger bands for sixty sessions')+'<div class="tip" hidden></div>')
 const tip=$('band').lastChild
 $('band').onpointermove=$('band').onpointerdown=e=>{
 let g=$('band').getBoundingClientRect(),j=Math.min(59,Math.max(0,Math.round(((e.clientX-g.left)/g.width*405-6)/392*59)))
 tip.hidden=false;tip.style.left=j>30?'1%':'43%';tip.textContent=short(b[j][0])+' · '+fmt(b[j][1])}
 $('band').onpointerleave=()=>tip.hidden=true
 put('levels',[['Lower',a.lower,a.lower_pct],['20-day SMA',a.sma20,a.dist20],['Upper',a.upper,a.upper_pct]].map(([k,v,r])=>`<div><small>${k}</small><b>${fmt(v)}</b><span class="${tone(r)}">${pc(r)}</span></div>`).join(''))
 put('bandNote',`Band position <b>${fmt(a.pct_b,1)}%</b> · Lower band 0%, upper band 100%. Close is ${fmt(Math.abs(a.lower_points))} points ${a.lower_points>=0?'above':'below'} the lower band.`)
}
const sectors={XLB:'Materials',XLC:'Communication',XLE:'Energy',XLF:'Financials',XLI:'Industrials',XLK:'Technology',XLP:'Staples',XLRE:'Real estate',XLU:'Utilities',XLV:'Health care',XLY:'Discretionary'}
function rotation(a,f){
 const funds=f.funds,ordered=k=>funds.slice().sort((a,b)=>(b[k]??-1e6)-(a[k]??-1e6)),now=ordered(2),prev=ordered(5).filter(r=>r[5]!=null),series=ordered(sort),n=funds.length
 let svg=label(10,17,'Prior week','start')+label(360,17,'Selected week','end')
 let dy=30,yt=i=>44+i*dy
 const ranks=now.filter(r=>r[5]!=null).map((r,i)=>[r,i,prev.indexOf(r)])
 ranks.forEach(([r,i,j])=>{
 const c=j>i?teal:j<i?red:'#698094'
 svg+=line('83,'+yt(j)+' 278,'+yt(i),c,2.4)+dot(83,yt(j),4,c)+dot(278,yt(i),4,c)+label(70,yt(j)+5,r[0],'end')+label(288,yt(i)+5,r[0],'start',c)+label(364,yt(i)+5,j===i?'–':(j>i?'↑':'↓')+Math.abs(j-i),'end',c)
 })
 put('slope',plot(375,yt(ranks.length)-6,svg,'Weekly rank changes, green for higher ranks, red for lower ranks')+(n!==ranks.length?'<p class="tiny">Only funds with returns in both weeks are ranked.</p>':''))
 const lead=now[0],surge=ranks.slice().sort((a,b)=>(b[2]-b[1])-(a[2]-a[1]))[0]
 put('sectorTitle',lead[0]+' led the week at '+pc(lead[2]))
 put('sectorNote',`${now.filter(r=>r[2]>0).length} of ${n} funds rose over five sessions. ${surge[2]>surge[1]?surge[0][0]+' climbed from #'+(surge[2]+1)+' to #'+(surge[1]+1)+'.':'Ranks held steady.'}`)
 let top=[1,2,3,4].map(k=>Math.max(.2,...series.map(r=>Math.abs(r[k]||0))))
 let head=['Day','Week','Month','YTD'].map((v,j)=>`<span><button aria-pressed="${j+1===sort}" data-sort="${j+1}">${v}</button></span>`).join('')
 put('funds',`<div class="fund head"><span>ETF</span>${head}</div>`+series.map(r=>`<div class="fund"><span title="${sectors[r[0]]}"><b>${r[0]}</b><small>${sectors[r[0]]}</small></span>${r.slice(1,5).map((v,k)=>v==null?'<span>—</span>':`<span class="${tone(v)}" style="background:rgba(${v<0?'190,50,86':'0,148,110'},${.045+.155*Math.abs(v)/top[k]})">${pc(v,Math.abs(v)<.05?2:1)}</span>`).join('')}</div>`).join(''))
 $('funds').querySelectorAll('button').forEach(e=>e.onclick=()=>{sort=+e.dataset.sort;rotation(a,f)})
 put('sectorFoot',`The rank chart compares consecutive five-session periods. ${n<11?'Only '+n+' funds had weekly data.':''}`)
}
function rates(f){
 let v=f.decision_bp, b=x=>sign(x,0)+' bp'
 put('fedTitle',f.decision==='Hold'?'Fed held rates steady':`Fed ${v>0?'raised':'cut'} rates ${fmt(Math.abs(v),0)} bp`)
 const pair=(k,t,s)=>`<div class="mini"><div class="row"><b>${k}</b><span class="num">${t}</span></div><small>${s}</small></div>`
 put('fed',pair('Policy target',f.floor===f.ceiling?fmt(f.floor)+'%':fmt(f.floor)+'–'+fmt(f.ceiling)+'%','Latest decision · '+date(f.event_day))+pair('Effective rate',fmt(f.DFF)+'%',date(f.eff_day)+' · overnight federal funds')+pair('Target change',b(f.change90),'Change in target midpoint over 63 sessions'))
 put('curveTitle','10Y minus 2Y &nbsp; '+b(f.slope))
 let keys=['DGS3MO','DGS2','DGS5','DGS10','DGS30'].filter(k=>f[k]!=null&&f[k+'_old']!=null),vls=keys.flatMap(k=>[f[k],f[k+'_old']])
 let min=Math.min(...vls),max=Math.max(...vls),x=i=>30+336*i/(keys.length-1),y=v=>30+102*(max-v)/Math.max(.01,max-min)
 const p=k=>keys.map((s,i)=>x(i)+','+y(f[s+k])).join(' ')
 const svg=line(p('_old'),'#8a9eae',2.5)+line(p(''),teal,3)+keys.map((k,i)=>dot(x(i),y(f[k+'_old']),3,'#758b9c')+dot(x(i),y(f[k]),5,teal)+label(x(i),y(f[k])-12,fmt(f[k])+'%','middle',teal)+label(x(i),157,k==='DGS3MO'?'3M':k.slice(3)+'Y')+label(x(i),176,b((f[k]-f[k+'_old'])*100))).join('')
 put('curve',`<div class="legend"><span><i style="background:${teal}"></i>${date(f.yield_day)}</span><span><i style="background:#8a9eae"></i>${short(f.old_day)}</span></div>`+plot(400,182,svg,'Treasury curve by maturity and five-observation yield change'))
 put('yieldDates','Changes in basis points over five yield observations. Rates lag stocks by at least two sessions.')
}
function leaders(a){
 pick('rsTerm',rs);let list=a.ranks[rs],max=Math.max(1,...list.map(r=>Math.abs(r[1]-100)))
 put('rsNote',`${date(a[rs+'_start'])} – ${date(a.asof)} · S&amp;P 500 ${pc(a[rs+'_index'])} · Top 20 mean RS <b>${fmt(a[rs+'_top20'])}</b>`)
 put('ranking',[0,10].map(j=>`<div><div class="rhead"><span>#</span><span>Stock</span><span>Return</span><span>RS ratio</span></div>${list.slice(j,j+10).map(([t,v,r],i)=>`<div class="rline"><span class="quiet">${j+i+1}</span><span><b>${t}</b>${names[t]&&a.asof===cards.at(-1).asof?'<small>'+names[t]+'</small>':''}</span><b class="${tone(r)}">${pc(r)}</b><span>${fmt(v)}${bar(Math.abs(v-100)/max*100)}</span></div>`).join('')}</div>`).join(''))
 let missing=a[rs+'_missing']
 put('rsCount',a[rs+'_n']+' of '+a.universe+' listings eligible.'+(missing.length?' Missing an endpoint · '+missing.join(', '):''))
 $('csv').onclick=()=>{
 const blob=new Blob([['rank,ticker,rs100,return_pct,start,end,benchmark_return_pct',...list.map(([t,v,r],i)=>[i+1,t,v,r,a[rs+'_start'],a.asof,a[rs+'_index']].join(','))].join('\n')],{type:'text/csv'})
 let link=document.createElement('a');link.download='TNI-Top20-'+rs+'-'+a.asof+'.csv';link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
}

// A short dwell on a chart tab previews the view. A click (including a
// keyboard activation or touch tap) commits it and updates the share link.
function previewTabs(buttons,select){
 let timer,original
 const cancel=()=>clearTimeout(timer)
 const restore=()=>{
   cancel()
   if(original)select(original)
   original=null
 }
 const group=buttons[0].parentElement
 for(const button of buttons){
   button.addEventListener('pointerenter',event=>{
     if(event.pointerType!=='mouse'||event.buttons||button.disabled)return
     cancel()
     const y=button.getBoundingClientRect().top
     timer=setTimeout(()=>{
       if(!button.matches(':hover:enabled')||Math.abs(button.getBoundingClientRect().top-y)>2)return
       if(button.getAttribute('aria-pressed')==='true')return
       original??=buttons.find(b=>b.getAttribute('aria-pressed')==='true')
       select(button)
     },170)
   })
   button.addEventListener('pointerleave',cancel)
   button.addEventListener('pointerdown',cancel)
   button.onclick=()=>{
     cancel()
     original=null
     select(button)
   }
 }
 group.addEventListener('pointerleave',restore)
 group.addEventListener('pointercancel',restore)
 group.addEventListener('keydown',event=>{if(event.key==='Escape')restore()})
 window.addEventListener('blur',restore)
}

const surveyPanel=(()=>{
  const data=DATA.surveys, models={market:'TNI Core',blend:'TNI Plus',expanded:'Expanded model'}
  let report=reportIndex<0?data.length-1:reportIndex
  let model=Object.keys(modelNames).find(k=>modelNames[k]===params.get('model'))||'market'
  const initial=data.findIndex(w=>'#asof-'+w.cutoff===location.hash)
  if(initial!==-1){report=initial;$('weekly-research').open=true;$('past-comparison').open=true}
  const cls=x=>x<0?'neg':x>0?'pos':'',fmt=(n,d=1)=>sign(n,d)
  const polar=(a,r)=>[205-r*Math.cos(a*Math.PI),190-r*Math.sin(a*Math.PI)]
const scales=['#ac2245','#c33551','#db5362','#ed836d','#e6a276','#dabb97','#96bbac','#65b297','#389f83','#138a70','#006851']
function gauge(n){
 let svg=''
 for(let i=0;i<=60;i++){
   const a=i/60,[x,y]=polar(a,i%15===0?143:150),[x2,y2]=polar(a,178)
   svg+='<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+scales[Math.round(a*10)]+'" stroke-width="5.8" stroke-linecap="round"/>'
 }
 const t=Math.max(0,Math.min(1,(n+50)/100))
 const [x,y]=polar(t,164)
 svg+='<circle cx="'+x+'" cy="'+y+'" r="15" fill="#0b253a" stroke="white" stroke-width="4"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="white"/>'
 svg+='<g font-size="15" font-weight="700" fill="#375166"><text x="9" y="217">−50</text><text x="205" y="65" text-anchor="middle">0</text><text x="401" y="217" text-anchor="end">+50</text></g>'
 $('dial').innerHTML=svg
 $('score').textContent=fmt(n,2)
 $('score').toggleAttribute('data-wide', $('score').textContent.length>5)
 $('score').className='num '+cls(n)
 $('stance').textContent=n===0?'Even split':(n<0?'Bearish':'Bullish')+' lead · pts'
}

  function snapshot(){
    let start=report
    while(start>0&&report-start<25&&Date.parse(data[start].week)-Date.parse(data[start-1].week)<10*86400000)start--
    return {w:data[report],series:data.slice(start,report+1),model,method:models[model]}
  }
  function trend(){
    const {series:v,w}=snapshot(),el=$('comparisonPlot')
    const W=Math.max(240,el.clientWidth),H=W<600?187:224
    const lim=Math.max(10,Math.ceil(Math.max(...v.flatMap(r=>[Math.abs(r.actual),Math.abs(r[model])]))/10)*10)
    const X=i=>38+(W-50)*(v.length===1?.5:i/(v.length-1)),Y=y=>12+(H-49)*(.5-y/(2*lim))
    $('charttime').textContent=(v.length>1?date(v[0].week)+' – ':'')+date(w.week)+' · Bullish minus bearish, in percentage points'
    let svg=''
    for(const y of [-lim,-lim/2,0,lim/2,lim]){
      svg+=`<line x1="37" x2="${W-7}" y1="${Y(y)}" y2="${Y(y)}" stroke="${y?'#dfe9ed':'#7892a4'}" stroke-dasharray="${y?'none':'5 4'}"/>`+label(28,Y(y)+4,sign(y,0),'end','#42596a',12)
    }
    const ticks=Math.min(v.length,W<520?3:6)
    for(let t=0;t<ticks;t++){
      const i=ticks===1?0:Math.round(t*(v.length-1)/(ticks-1))
      svg+=label(X(i),H-7,short(v[i].week),ticks===1?'middle':i===v.length-1?'end':i===0?'start':'middle','#385065',13)
    }
    for(const [key,color] of [[model,'#3568b6'],['actual','#00745f']]){
      svg+=line(v.map((r,i)=>X(i)+','+Y(r[key])).join(' '),color,key===model?2.7:3.4)
      svg+=v.map((r,i)=>`<circle cx="${X(i)}" cy="${Y(r[key])}" r="${i===v.length-1?5:3}" fill="${color}" stroke="white" stroke-width="1"/>`).join('')
    }
    el.innerHTML=plot(W,H,svg+`<line id="compareCursor" x1="0" x2="0" y1="5" y2="${H-28}" stroke="#526c7a" opacity="0"/>`,'TNI estimate vs. AAII result')
    let pos=v.length-1
    function read(i,hover=true){
      pos=Math.max(0,Math.min(i,v.length-1))
      const r=v[pos]
      $('compareCursor').setAttribute('transform','translate('+X(pos)+' 0)')
      $('compareCursor').setAttribute('opacity',hover?'.6':'0')
      put('weekReading',`<b>${date(r.week)}</b><span>AAII <b>${sign(r.actual)}</b></span><span>Estimate <b>${sign(r[model])}</b></span>`)
    }
    const point=e=>read(Math.round((e.clientX-el.getBoundingClientRect().left-38)*(v.length-1)/(W-50)))
    el.onpointermove=point;el.onpointerdown=point
    el.onpointerleave=e=>{if(e.pointerType==='mouse')read(v.length-1,false)}
    el.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();read(pos+(e.key==='ArrowLeft'?-1:1))}}
    read(pos,false)
  }
  function render(){
    const r=data[report],e=r[model],a=r.actual,d=a-r.prior,ok=Math.sign(a)===Math.sign(e)
    $('week').value=String(report)
    $('prev').disabled=report===0
    $('next').disabled=$('latestPoll').disabled=report===data.length-1
    $('pollDay').textContent=date(r.week)
    $('through').textContent='Historical cutoff · '+date(r.cutoff)
    const row=$('aaii-'+r.week)
    if(row){
      const source=document.createElement('a')
      source.href='#'+row.id
      source.textContent='Survey data'
      $('through').append(' · ',source)
    }
    document.querySelectorAll('#comparison [data-type]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===model)))
    gauge(e)
    $('story').textContent=a?(a>0?'Bulls':'Bears')+' led by '+Math.abs(a).toFixed(1)+' points':'Bulls and bears tied'
    $('shift').textContent='The bull–bear spread '+(Math.abs(d)<.001?'held steady':(d>0?'rose ':'fell ')+Math.abs(d).toFixed(1)+' points')+' from '+sign(r.prior,1)+' in the previous survey.'
    const colors={Bullish:'#00836b',Neutral:'#8296aa',Bearish:'#c33253'}
    put('bar',Object.entries(colors).map(([k,c])=>`<i style="--color:${c};flex:${r[k]}"></i>`).join(''))
    put('shares',Object.entries(colors).map(([k,c])=>`<div><span><i class="poll-dot" style="--color:${c}"></i>${k}</span><strong>${r[k].toFixed(1)}%</strong></div>`).join(''))
    put('error',`<b class="${a===0?'':ok?'pos':'neg'}">${a===0?'Survey tied':ok?'Correct leading side':'Missed the leading side'}</b><span>Estimate off by ${Math.abs(a-e).toFixed(2)} points</span>`)
    $('reportNote').textContent=models[model]+' · '+date(r.week)+'. Survey shares are rounded.'
    $('signals').onclick=()=>{
      $('survey-context').open=true
      const j=cards.findIndex(c=>c.asof===r.cutoff)
      if(j>=0){index=j;draw()}
    }
    trend()
  }
  $('week').innerHTML=data.map((r,i)=>`<option value="${i}">${date(r.week)}</option>`).reverse().join('')
  for(const id of ['week','prev','next','latestPoll'])$(id).addEventListener(id==='week'?'change':'click',()=>{$('past-comparison').open=true})
  $('week').onchange=e=>{report=+e.target.value;render()}
  $('prev').onclick=()=>{report--;render()}
  $('next').onclick=()=>{report++;render()}
  $('latestPoll').onclick=()=>{report=data.length-1;render()}
  previewTabs([...document.querySelectorAll('#comparison [data-type]')],b=>{model=b.dataset.type;render()})
  render()
  window.addEventListener('resize',trend)
  $('weekly-research').addEventListener('toggle',()=>{if($('weekly-research').open)trend()})
  return {snapshot}
})()

function marketTest(){
 const goal=$('goal')
 for(const panel of $('contest').querySelectorAll('[data-window]')){
   panel.hidden=panel.dataset.window!==goal.value
 }
 goal.hidden=false
 $('contest').classList.add('by-window')
}
function renderStats(q,put,fmt){
 const r=q.rows
 const weeks=DATA.surveys.filter(w=>w.report<='2026-03-26'&&w.actual!==0)
 const wins=weeks.filter(w=>w.expanded*w.actual>0).length
 const core=weeks.filter(w=>w.market*w.actual>0).length
 $('scoreHelp').textContent=$('sample').value==='archive'?
   `Jan 7, 2016 – Mar 26, 2026 · TNI Core matched the leading side in ${core} of ${weeks.length} non-tied surveys (${fmt(100*core/weeks.length,1)}%). The expanded model matched it in ${wins} (${fmt(100*wins/weeks.length,1)}%). The table separately tests whether the leader changed from the previous week.`:
   'The table scores changes in the weekly survey leader. A week counts only if both surveys had a clear leader.'
 const titles={Original:'Original TNI',Matched:'Baseline',Full:'TNI expanded'}
 put('stats','<div class="testrow"><span>Model</span><span>Caught</span><span>False alerts</span><span>Accuracy</span></div>'+Object.entries(titles).map(([k,v])=>`<div class="testrow ${k==='Full'?'best':''}"><span>${v}</span><span>${r[k].caught}/${q.switches}</span><span>${r[k].false}</span><span>${fmt(r[k].accuracy,1)}%</span></div>`).join(''))
 put('result',`<span class="ey">${q.scored} comparable weeks</span><h3>${r.Full.caught} changes caught. ${r.Full.false} false alarms.</h3><p>Accuracy counts both correct alerts and correct calls that the survey leader would stay the same.</p><p class="tiny">The expanded model’s mean absolute error was ${fmt(r.Full.mae)} points. Its estimated spread matched the leading side in ${fmt(r.Full.side,1)}% of decisive surveys.</p>`)
}
function compare(){renderStats(stats[$('sample').value],put,fmt)}
function week(a){
 const w=weekly.find(x=>x.cutoff===a.asof)
 if(!w){
 let prev=weekly.filter(x=>x.cutoff<a.asof).at(-1)
 put('weekReport',`<b>${date(a.asof)} is a daily snapshot.</b><p>No AAII estimate was scored with this cutoff.</p>${prev?'<button id="loadWeek">Replay '+short(prev.cutoff)+' inputs</button>':''}`)
 if(prev)$('loadWeek').onclick=()=>{index=cards.findIndex(v=>v.asof===prev.cutoff);draw();$('breadth').scrollIntoView()}
 return
 }
 const poll=DATA.surveys.find(r=>r.report===w.report)
 put('weekReport',`<span class="ey">${date(poll.week)} · Expanded model</span><h3>${sign(w.Full_gap)} pts estimated</h3><p>Actual gap ${sign(w.actual)} pts. ${w.Full==null?'Last week tied.':'Model switch probability '+fmt(w.Full*100,1)+'%.'}</p><p class="tiny">Inputs through ${date(w.cutoff)}. A positive gap means bulls lead.</p>`)
}
function draw(){
 let a=cards[index],f=macro[index]
 $('date').value=index;$('before').disabled=index===0;$('after').disabled=index===cards.length-1
 put('quote',`<small>Market close · ${date(a.asof)} &nbsp;·&nbsp; Stocks, sector ETFs, Fed policy and Treasuries</small>`)
 put('indexClose',`<b>S&amp;P 500 close &nbsp;${fmt(a.close)}</b> &nbsp; <b class="${tone(a.index_day)}">${pc(a.index_day)}</b> · ${date(a.asof)}`)
 breadth(a);averages(a);rotation(a,f);rates(f);leaders(a);week(a)
}
if(location.hash.startsWith('#asof-')){
 let j=cards.findIndex(x=>x.asof===location.hash.slice(6));if(j>=0)index=j
}
for(let j=cards.length-1;j>=0;j--)$('date').add(new Option(date(cards[j].asof),j))
$('before').onclick=()=>{index--;draw()};$('after').onclick=()=>{index++;draw()};$('latest').onclick=()=>{index=cards.length-1;draw()}
$('date').onchange=e=>{index=+e.target.value;draw()}
previewTabs([...$('period').querySelectorAll('button')],b=>{term=b.dataset.k;breadth(cards[index])})
previewTabs([...$('rsTerm').querySelectorAll('button')],b=>{rs=b.dataset.k;leaders(cards[index])})
$('goal').onchange=marketTest;$('sample').onchange=compare
function revealContext(){
 const focus=horizons.includes(params.get('horizon'))?'sentiment-results':reportIndex>=0?'surveyCard':
   cardIndex>=0?(params.has('rank')?'leaders':params.has('sort')?'funds':'breadth'):
   params.has('test')?'swings':params.has('sample')?'test':''
 const target=document.getElementById(location.hash.slice(1)||focus)
 if(!target)return
 if(target.id==='market-reference')$('report-archive').open=true
 for(let node=target;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true
 if(target.closest('details')||(!location.hash&&focus))requestAnimationFrame(()=>target.scrollIntoView())
}
revealContext()
window.addEventListener('hashchange',revealContext)
const jump=$('sectionPick')
for(const a of jump.parentElement.querySelectorAll('a')){
 jump.add(new Option(a.textContent,a.getAttribute('href')))
 if(a.hash==='#sentiment-results'&&$('bearish-signals'))jump.add(new Option('Bearish weeks','#bearish-signals'))
}
jump.onchange=()=>{const target=jump.value;jump.selectedIndex=0;if(target)location.assign(target)}
draw();marketTest();compare()

// A preview only changes the visible chart. Keep the original data for exports,
// restore on exit, and detach listeners when a time frame or quote is replaced.
function bindScale(track,control,saved,min,max,read,render){
 const controller=new AbortController()
 const {signal}=controller
 let preview=null
 function show(value){
   if(value===preview)return
   preview=value
   render(value??saved,value!==null)
 }
 const restore=()=>show(null)
 function explore(event){
   if(!event.isPrimary)return
   const value=read(event)
   if(Number.isFinite(value))show(Math.max(min,Math.min(max,Math.round(value))))
 }
 // Claim touches only on the data marks. The center and margins still scroll.
 track.addEventListener('touchstart',event=>{
   if(event.cancelable&&event.touches.length===1)event.preventDefault()
 },{passive:false,signal})
 track.addEventListener('pointerdown',event=>{
   if(!event.isPrimary)return
   if(event.pointerType!=='mouse')track.setPointerCapture(event.pointerId)
   explore(event)
 },{signal})
 for(const type of ['pointerenter','pointermove'])track.addEventListener(type,event=>{
   if(event.pointerType==='mouse'||track.hasPointerCapture(event.pointerId))explore(event)
 },{signal})
 track.addEventListener('pointerup',event=>{if(event.pointerType!=='mouse')restore()},{signal})
 for(const type of ['pointerleave','pointercancel','lostpointercapture'])track.addEventListener(type,restore,{signal})
 control.addEventListener('keydown',event=>{
   const next=Math.floor(preview??saved)+1,previous=Math.ceil(preview??saved)-1
   const values={ArrowRight:next,ArrowUp:next,ArrowLeft:previous,ArrowDown:previous,Home:min,End:max}
   if(!Object.hasOwn(values,event.key))return
   event.preventDefault()
   show(Math.max(min,Math.min(max,values[event.key])))
 },{signal})
 control.addEventListener('blur',restore,{signal})
 window.addEventListener('keydown',event=>{if(event.key==='Escape')restore()},{signal})
 window.addEventListener('blur',restore,{signal})
 document.addEventListener('visibilitychange',restore,{signal})
 return ()=>{controller.abort();restore()}
}

function chartPoint(svg,event){
 const matrix=svg.getScreenCTM()
 if(matrix)return new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse())
}

// Both kinds of wheel run clockwise from twelve. Snap to whole calls or
// listings. A stationary transparent track keeps the touch target in place.
function bindRing(svg,control,name,saved,total,paint){
 const center=svg.viewBox.baseVal.width/2
 const radius=center*.76
 svg.insertAdjacentHTML('beforeend',`<circle class="ring-pointer" r="${center*.055}" visibility="hidden"/>
   <circle class="ring-track" cx="${center}" cy="${center}" r="${radius}" stroke-width="${center*.48}"/>`)
 const marker=svg.querySelector('.ring-pointer'),track=svg.querySelector('.ring-track')
 control.tabIndex=0
 control.setAttribute('role','slider')
 control.setAttribute('aria-label',name)
 control.setAttribute('aria-valuemin',0)
 control.setAttribute('aria-valuemax',total)
 function render(count,preview){
   const angle=count/total*2*Math.PI
   marker.setAttribute('cx',center+radius*Math.sin(angle))
   marker.setAttribute('cy',center-radius*Math.cos(angle))
   marker.setAttribute('visibility',preview?'visible':'hidden')
   control.toggleAttribute('data-preview',preview)
   const percent=fmt(count*100/total,1)+'%'
   control.setAttribute('aria-valuenow',count)
   control.setAttribute('aria-valuetext',(preview?'Preview, ':'')+percent+', '+count+' of '+total)
   paint(count,percent,preview)
 }
 render(saved,false)
 return bindScale(track,control,saved,0,total,event=>{
   const p=chartPoint(svg,event)
   if(!p||Math.hypot(p.x-center,p.y-center)<center*.35)return
   const turn=Math.atan2(p.x-center,center-p.y)/(2*Math.PI)
   return (turn<0?1+turn:turn)*total
 },render)
}

// Keep flat stocks fixed while exploring the balance of advances and declines.
// The disclosure itself still opens the ETF detail with a click or Enter.
function enableBreadthPreview(card){
 const summary=card.querySelector('.breadth-summary')
 if(!summary)return
 let dispose
 function attach(){
   dispose?.()
   const signal=card.querySelector('[data-reading]')
   const bar=summary.querySelector('.breadth-bar')
   if(!signal||!bar)return
   const {n,up,flat}=JSON.parse(signal.dataset.reading)
   const moving=n-flat
   if(!(moving>0))return
   const strip=bar.querySelector('i'),score=summary.querySelector('.breadth-total')
   const [rising,falling]=bar.querySelectorAll('b')
   const original={points:score.firstChild.nodeValue,tone:score.className,style:strip.getAttribute('style')}
   dispose=bindScale(bar,summary,up,0,moving,event=>{
     const box=bar.getBoundingClientRect()
     return (event.clientX-box.left)*moving/box.width
   },(advancing,preview)=>{
     const declining=moving-advancing
     const net=100*(advancing-declining)/n
     summary.toggleAttribute('data-preview',preview)
     rising.textContent=advancing+' up'
     falling.textContent=declining+' down'
     score.firstChild.nodeValue=preview?sign(net,1)+' ':original.points
     score.className=preview?'breadth-total '+(net>0?'pos':net<0?'neg':''):original.tone
     if(preview){
       strip.style.setProperty('--rising',100*advancing/n+'%')
       strip.style.setProperty('--not-falling',100*(advancing+flat)/n+'%')
       summary.setAttribute('aria-label','Breadth preview, '+advancing+' up, '+flat+' flat, '+declining+' down, '+sign(net,1)+' points. ETFs and VIX')
     }else{
       strip.setAttribute('style',original.style)
       summary.removeAttribute('aria-label')
     }
   })
 }
 attach()
 // market-reading.js replaces the summary contents when a newer quote arrives.
 new MutationObserver(attach).observe(summary,{childList:true})
}

// The colored dots form a continuous scale, not individual survey observations.
// Keep the stored reading and the exported SVG unchanged while exploring it.
function enableOutlookPreview(card){
 const gauge=card.querySelector('.gauge')
 const svg=gauge.querySelector('svg')
 const score=gauge.querySelector('.num')
 const label=gauge.querySelector('.center b')
 const saved=Number(card.dataset.score)
 const limit=Math.abs(saved)>50?100:50
 const track=document.createElementNS(svg.namespaceURI,'path')
 track.setAttribute('class','outlook-track')
 track.setAttribute('d','M49 190 A156 156 0 0 1 361 190')
 svg.append(track)
 gauge.tabIndex=0
 gauge.setAttribute('role','slider')
 gauge.setAttribute('aria-label','Explore the TNI sentiment scale. Use the arrow keys to preview a spread and Escape to restore the estimate.')
 gauge.setAttribute('aria-valuemin',-limit)
 gauge.setAttribute('aria-valuemax',limit)

 function render(points,preview){
   const side=points<0?'Bearish':points>0?'Bullish':'Neutral'
   const number=sign(points)
   score.firstChild.nodeValue=number
   score.classList.toggle('pos',points>0)
   score.classList.toggle('neg',points<0)
   score.toggleAttribute('data-wide',number.length>5)
   label.textContent=preview?'Preview · '+side:side
   gauge.setAttribute('aria-valuenow',points)
   gauge.setAttribute('aria-valuetext',(preview?'Preview':'TNI estimate')+', '+number+' percentage points, '+side)
   if(preview)gauge.style.setProperty('--preview-angle',(points-saved)*90/limit+'deg')
   else gauge.style.removeProperty('--preview-angle')
 }
 render(saved,false)
 return bindScale(track,gauge,saved,-limit,limit,event=>{
   const p=chartPoint(svg,event)
   if(p)return Math.atan2(p.x-205,Math.max(0,190-p.y))*2/Math.PI*limit
 },render)
}

// All labels and marks use the same coordinates for PNG and vector embeds.
const sentimentArt=(()=>{
 const directionLabels={'TNI Core':'TNI Core',AAII:'AAII survey','Always up':'Always bullish','TNI original':'TNI Plus','TNI full':'TNI Expanded'}
 const titles={
   accuracy:'Sentiment accuracy',
   bearish:'S&P 500 after bearish signals',
   matched:'Market sentiment comparison',
   market:'S&P 500 market breadth',provisional:'TNI Core outlook',comparison:'Historical TNI estimate vs. AAII',history:'Weekly investor sentiment',
   breadth:'S&P 500 market breadth',daily:'Five days of market breadth',
   averages:'S&P 500 moving averages',bands:'S&P 500 Bollinger Bands',
   rotation:'Weekly sector rotation',funds:'Sector ETF returns',
   fed:'Federal Reserve policy',curve:'US Treasury yield curve',
   leaders:'Top 20 relative strength',swings:'Sentiment and market direction',backtest:'When did sentiment turn?'
 }
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const brand=atob('PCEtLSA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0NCiAgICAgVE5JIEJSQU5EIEZBVklDT04NCiAgICAgV2hpdGUgVE5JICsgYmx1ZSBncm93dGggYmFycyArIG1hZ2VudGEvZ3JlZW4gYnVsbGlzaCBhcnJvdw0KICAgICA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLS0+DQo8c3ZnIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgdmlld0JveD0iMCAwIDY0IDY0Ij4NCg0KICA8ZGVmcz4NCiAgICA8bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+DQogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjMDYxQjM1Ii8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMwQTNENzgiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KDQogICAgPGxpbmVhckdyYWRpZW50IGlkPSJiYXJzIiB4MT0iMCIgeTE9IjEiIHgyPSIwIiB5Mj0iMCI+DQogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjMTM1N0U4Ii8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMyOUM1RkYiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KDQogICAgPGxpbmVhckdyYWRpZW50IGlkPSJhcnJvdyIgeDE9IjAiIHkxPSIxIiB4Mj0iMSIgeTI9IjAiPg0KICAgICAgPHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iI0QwMDBFOCIvPg0KICAgICAgPHN0b3Agb2Zmc2V0PSI0OCUiIHN0b3AtY29sb3I9IiNCODJCRTIiLz4NCiAgICAgIDxzdG9wIG9mZnNldD0iNzIlIiBzdG9wLWNvbG9yPSIjNDVENzgyIi8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMyMEY1NkIiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KICA8L2RlZnM+DQoNCiAgPCEtLSBUTkkgRkFWSUNPTjogQkFDS0dST1VORCAtLT4NCiAgPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMTMiIGZpbGw9InVybCgjYmcpIi8+DQoNCiAgPCEtLSBUTkkgRkFWSUNPTjogTEVUVEVSTUFSSyAtLT4NCiAgPHRleHQNCiAgICB4PSI1Ig0KICAgIHk9IjM5Ig0KICAgIGZpbGw9IiNGRkZGRkYiDQogICAgZm9udC1mYW1pbHk9IkFyaWFsLCBIZWx2ZXRpY2EsIHNhbnMtc2VyaWYiDQogICAgZm9udC1zaXplPSIyNSINCiAgICBmb250LXdlaWdodD0iODAwIg0KICAgIGxldHRlci1zcGFjaW5nPSItMiINCiAgPlROSTwvdGV4dD4NCg0KICA8IS0tIFROSSBGQVZJQ09OOiBBU0NFTkRJTkcgTUFSS0VUIEJBUlMgLS0+DQogIDxyZWN0IHg9IjQyIiB5PSIzNSIgd2lkdGg9IjQiIGhlaWdodD0iMTEiIHJ4PSIxIiBmaWxsPSJ1cmwoI2JhcnMpIi8+DQogIDxyZWN0IHg9IjQ4IiB5PSIyOSIgd2lkdGg9IjQiIGhlaWdodD0iMTciIHJ4PSIxIiBmaWxsPSJ1cmwoI2JhcnMpIi8+DQogIDxyZWN0IHg9IjU0IiB5PSIyMiIgd2lkdGg9IjQiIGhlaWdodD0iMjQiIHJ4PSIxIiBmaWxsPSJ1cmwoI2JhcnMpIi8+DQoNCiAgPCEtLSBUTkkgRkFWSUNPTjogQlVMTElTSCAvIFBPU0lUSVZFLUlNUEFDVCBBUlJPVyAtLT4NCiAgPHBhdGgNCiAgICBkPSJNNDEgNDMNCiAgICAgICBDNDcgNDAgNTIgMzUgNTYgMjgNCiAgICAgICBMNTkgMjIiDQogICAgZmlsbD0ibm9uZSINCiAgICBzdHJva2U9InVybCgjYXJyb3cpIg0KICAgIHN0cm9rZS13aWR0aD0iMy4yIg0KICAgIHN0cm9rZS1saW5lY2FwPSJyb3VuZCINCiAgLz4NCg0KICA8cGF0aA0KICAgIGQ9Ik01NC41IDIzIEw2MCAyMCBMNjAgMjYiDQogICAgZmlsbD0ibm9uZSINCiAgICBzdHJva2U9IiMyMEY1NkIiDQogICAgc3Ryb2tlLXdpZHRoPSIzIg0KICAgIHN0cm9rZS1saW5lY2FwPSJyb3VuZCINCiAgICBzdHJva2UtbGluZWpvaW49InJvdW5kIg0KICAvPg0KDQo8L3N2Zz4NCg==').slice(atob('PCEtLSA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0NCiAgICAgVE5JIEJSQU5EIEZBVklDT04NCiAgICAgV2hpdGUgVE5JICsgYmx1ZSBncm93dGggYmFycyArIG1hZ2VudGEvZ3JlZW4gYnVsbGlzaCBhcnJvdw0KICAgICA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLS0+DQo8c3ZnIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgdmlld0JveD0iMCAwIDY0IDY0Ij4NCg0KICA8ZGVmcz4NCiAgICA8bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+DQogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjMDYxQjM1Ii8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMwQTNENzgiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KDQogICAgPGxpbmVhckdyYWRpZW50IGlkPSJiYXJzIiB4MT0iMCIgeTE9IjEiIHgyPSIwIiB5Mj0iMCI+DQogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjMTM1N0U4Ii8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMyOUM1RkYiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KDQogICAgPGxpbmVhckdyYWRpZW50IGlkPSJhcnJvdyIgeDE9IjAiIHkxPSIxIiB4Mj0iMSIgeTI9IjAiPg0KICAgICAgPHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iI0QwMDBFOCIvPg0KICAgICAgPHN0b3Agb2Zmc2V0PSI0OCUiIHN0b3AtY29sb3I9IiNCODJCRTIiLz4NCiAgICAgIDxzdG9wIG9mZnNldD0iNzIlIiBzdG9wLWNvbG9yPSIjNDVENzgyIi8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMyMEY1NkIiLz4NCiAgICA8L2xpbmVhckdyYWRpZW50Pg0KICA8L2RlZnM+DQoNCiAgPCEtLSBUTkkgRkFWSUNPTjogQkFDS0dST1VORCAtLT4NCiAgPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMTMiIGZpbGw9InVybCgjYmcpIi8+DQoNCiAgPCEtLSBUTkkgRkFWSUNPTjogTEVUVEVSTUFSSyAtLT4NCiAgPHRleHQNCiAgICB4PSI1Ig0KICAgIHk9IjM5Ig0KICAgIGZpbGw9IiNGRkZGRkYiDQogICAgZm9udC1mYW1pbHk9IkFyaWFsLCBIZWx2ZXRpY2EsIHNhbnMtc2VyaWYiDQogICAgZm9udC1zaXplPSIyNSINCiAgICBmb250LXdlaWdodD0iODAwIg0KICAgIGxldHRlci1zcGFjaW5nPSItMiINCiAgPlROSTwvdGV4dD4NCg0KICA8IS0tIFROSSBGQVZJQ09OOiBBU0NFTkRJTkcgTUFSS0VUIEJBUlMgLS0+DQogIDxyZWN0IHg9IjQyIiB5PSIzNSIgd2lkdGg9IjQiIGhlaWdodD0iMTEiIHJ4PSIxIiBmaWxsPSJ1cmwoI2JhcnMpIi8+DQogIDxyZWN0IHg9IjQ4IiB5PSIyOSIgd2lkdGg9IjQiIGhlaWdodD0iMTciIHJ4PSIxIiBmaWxsPSJ1cmwoI2JhcnMpIi8+DQogIDxyZWN0IHg9IjU0IiB5PSIyMiIgd2lkdGg9IjQiIGhlaWdodD0iMjQiIHJ4PSIxIiBmaWxsPSJ1cmwoI2JhcnMpIi8+DQoNCiAgPCEtLSBUTkkgRkFWSUNPTjogQlVMTElTSCAvIFBPU0lUSVZFLUlNUEFDVCBBUlJPVyAtLT4NCiAgPHBhdGgNCiAgICBkPSJNNDEgNDMNCiAgICAgICBDNDcgNDAgNTIgMzUgNTYgMjgNCiAgICAgICBMNTkgMjIiDQogICAgZmlsbD0ibm9uZSINCiAgICBzdHJva2U9InVybCgjYXJyb3cpIg0KICAgIHN0cm9rZS13aWR0aD0iMy4yIg0KICAgIHN0cm9rZS1saW5lY2FwPSJyb3VuZCINCiAgLz4NCg0KICA8cGF0aA0KICAgIGQ9Ik01NC41IDIzIEw2MCAyMCBMNjAgMjYiDQogICAgZmlsbD0ibm9uZSINCiAgICBzdHJva2U9IiMyMEY1NkIiDQogICAgc3Ryb2tlLXdpZHRoPSIzIg0KICAgIHN0cm9rZS1saW5lY2FwPSJyb3VuZCINCiAgICBzdHJva2UtbGluZWpvaW49InJvdW5kIg0KICAvPg0KDQo8L3N2Zz4NCg==').indexOf('<svg')).replace(/<!--[^]*?-->/g,'')
 const ink='#0a2136',grey='#425b70',grayline='#d2e0e6',light='#edf3f6',green='#006a59',gain='#00816c',loss='#b2274a',cold='#335fa8'
 const colors=x=>x<0?loss:x>0?green:grey
 const clean=(x,n=2)=>sign(Math.abs(x)<.5*10**-n?0:x,n)
 const bp=x=>clean(x,0)+' bp'
 const pct=x=>clean(x)+'%'
 // One mark per outcome, distributed on concentric tracks in angle order.
 // The page, downloads and embeds share the geometry and unrounded totals.
 const ringPanel=$('accuracy-rings')
 const hitButtons=Array.from($('hit-tabs').querySelectorAll('button'))
 const hitItems=Array.from(ringPanel.querySelectorAll('.hit-ring'))
 const hitRules=[
   '224 weeks × 4 time frames',
   'First ±5% or the close on trading day 21',
   'First ±5% or the close on trading day 63',
   'First ±10% or the close on trading day 126',
   'Direction at the six-month close'
 ]
 const dotLayout=new Map()
 function dotRing(right,total,color){
   if(!dotLayout.has(total)){
     const tracks=total===896?[84,92,100,108,116,124,132,140]:[44,52,60,68]
     const dots=[]
     tracks.forEach((count,k)=>{
       const r=114+69*k/(tracks.length-1)
       for(let j=0;j<count;j++){
         const a=(j+.5)*Math.PI*2/count
         const x=(200+r*Math.sin(a)).toFixed(2),y=(200-r*Math.cos(a)).toFixed(2)
         dots.push({a,mark:'M'+x+' '+y+'h.01'})
       }
     })
     dotLayout.set(total,dots.sort((a,b)=>a.a-b.a).map(d=>d.mark))
   }
   const dots=dotLayout.get(total)
   const stroke=total===896?6.85:13.2
   return `<g fill="none" stroke-linecap="round" stroke-width="${stroke}">
     <path stroke="#d9e4e9" d="${dots.slice(right).join('')}"/>
     <path stroke="${color}" d="${dots.slice(0,right).join('')}"/>
     <circle cx="200" cy="200" r="194" stroke="${color}" stroke-width="5" pathLength="${total}" stroke-dasharray="${right} ${total}" transform="rotate(-90 200 200)"/>
   </g>`
 }
 function ringValues(i){
   const total=i===0?896:224,up=Number(ringPanel.dataset.up.split(',')[i])
   const percent=n=>fmt(n*100/total,1)+'%'
   const measures=hitItems.map(item=>{
     const right=Number(item.dataset.scores.split(',')[i])
     return {color:item.style.getPropertyValue('--signal'),name:item.querySelector('h3').textContent,
       right,rate:percent(right)}
   })
   return {total,measures,rule:hitRules[i],benchmark:percent(up),period:hitButtons[i].textContent}
 }
 const disposeWheels=[]
 ringPanel.querySelector('.hit-grid').removeAttribute('aria-live')
 $('hit-context').setAttribute('aria-live','polite')
 function selectHitWindow(i){
   const {total,measures,rule,benchmark}=ringValues(i)
   hitButtons.forEach((b,index)=>b.setAttribute('aria-pressed',String(index===i)))
   hitItems.forEach((item,index)=>{
     disposeWheels[index]?.()
     const {name,color,right}=measures[index]
     const wheel=item.querySelector('.hit-wheel'),svg=wheel.querySelector('svg')
     const rate=wheel.querySelector('strong'),count=wheel.querySelector('span')
     svg.innerHTML=dotRing(right,total,color)
     const [misses,hits]=svg.querySelectorAll('path'),arc=svg.querySelector('circle')
     const dots=dotLayout.get(total)
     disposeWheels[index]=bindRing(svg,wheel,name+' correct calls',right,total,(value,percent)=>{
       misses.setAttribute('d',dots.slice(value).join(''))
       hits.setAttribute('d',dots.slice(0,value).join(''))
       arc.setAttribute('stroke-dasharray',value+' '+total)
       rate.textContent=percent
       count.textContent=value+' / '+total
     })
   })
   $('hit-context').textContent=rule
   $('hit-base').textContent='Always bullish · '+benchmark
 }
 previewTabs(hitButtons,b=>selectHitWindow(hitButtons.indexOf(b)))
 selectHitWindow(Math.max(0,horizons.indexOf(params.get('horizon'))))
 $('hit-tabs').hidden=false
 function capture(kind){
   if(kind==='bearish')return {kind,name:titles[kind],label:'Six months · Feb 2021 – Mar 2026',file:'TNI-Three-Bearish-Signals'}
   if(kind==='accuracy'){
     const result=ringValues(hitButtons.findIndex(b=>b.getAttribute('aria-pressed')==='true'))
     return {...result,kind,name:titles[kind],label:'Feb 2021 – Mar 2026',file:'TNI-AAII-CNN-accuracy-'+result.period}
   }
   if(kind==='matched'){
     // Use the same static cells for the page, downloads and both embed layouts.
     const table=$('sentiment-comparison')
     const columns=Array.from(table.tHead.rows[0].cells,th=>th.textContent).slice(1)
     const groups=Array.from(table.tBodies,body=>({
       title:body.rows[0].textContent,
       rows:Array.from(body.rows).slice(1).map(row=>({
         avg:row.classList.contains('match-avg'),
         metric:row.cells[0].textContent,
         cells:Array.from(row.querySelectorAll('td'),td=>({value:td.textContent,best:td.classList.contains('match-best')}))
       }))
     }))
     return {kind,columns,groups,name:titles[kind],label:'Feb 2021 – Mar 2026',file:'TNI-AAII-CNN-market-direction'}
   }
   if(kind==='market'){
     const data=JSON.parse($('marketCard').querySelector('[data-reading]').dataset.reading)
     return {...data,kind,name:titles[kind],label:data.date+' · '+data.time,file:'TNI-Market-Sentiment-'+data.stamp.slice(0,10)+'-'+data.time.replace(/[^A-Za-z0-9]/g,'')}
   }
   if(kind==='provisional'){
     const {observed,score,week,session}=$('provisionalCard').dataset
     const at=observed.slice(0,10)
     const time=new Date(observed).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'})+' ET'
     const change=$('provisionalCard').querySelector('.core-change')?.textContent
     return {kind,at,week,time,session,change,estimate:Number(score),name:titles[kind],label:date(at)+' · '+time,file:'TNI-Core-'+at+'-'+observed.slice(11,16).replace(':','')+'ET'}
   }
   if(kind==='comparison'||kind==='history'){
     const view=surveyPanel.snapshot(),at=view.w.week
     return {...view,kind,at,label:date(at),name:titles[kind],file:['TNI',kind,view.model,at].join('-')}
   }
   const a=cards[index],m=macro[index],goal=$('goal').value,sample=$('sample').value
   const at=kind==='curve'?m.yield_day:kind==='breadth'&&term==='previous'?a.days[3].date:a.asof
   const label=kind==='swings'?'2016 – Mar 2026':kind==='backtest'?({archive:'2016 – Mar 2026',all11:'2019 – Mar 2026',later:'Aug – Dec 2026'})[sample]:date(at)
   const suffix=({breadth:term,leaders:rs,funds:['','day','week','month','ytd'][sort],swings:goal,backtest:sample})[kind]
   return {kind,a,m,goal,sample,term,rs,sort,at,label,name:titles[kind],file:['TNI',kind,suffix,...(['swings','backtest'].includes(kind)?[]:[at])].filter(Boolean).join('-')}
 }
 function draw(snapshot,slim=false){
   if(snapshot.kind==='bearish'){
     const art=$(slim?'bearish-mobile':'bearish-wide')
     return {W:+art.getAttribute('width'),H:+art.getAttribute('height'),
       svg:art.outerHTML,alt:art.parentElement.getAttribute('aria-label')}
   }
   const {kind,a,m,goal,sample,term,rs,sort,at,label,name}=snapshot
   const W=slim?620:1200,L=slim?32:54,R=W-L,B=W-2*L
   let s='',end=0,src='',alt='',caption='',title='',sub=''
   const font=slim?23:25
   const text=(x,y,v,size=font,c=ink,weight=650,anchor='start',width=0)=>{
     const val=esc(v)
     s+=`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${c}" text-anchor="${anchor}"${size>=34?' class="display"':''}${width?' data-fit="'+width+'"':''}>${val}</text>`
   }
   const rect=(x,y,w,h,fill,r=0,op=1)=>{if(w>0&&h>0)s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" opacity="${op}"/>`}
   const drawLine=(x1,y1,x2,y2,c=grayline,w=1.5)=>{s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`}
   const circ=(x,y,r,c,stroke='none',sw=0)=>{s+=`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`}
   const path=(pts,c,w)=>{s+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`}
   const left=(y,t,c=grey)=>text(L,y,t,slim?21:23,c,650)
   const head=(t,description)=>{title=t;sub=description}
   const trk=(x,y,w,v,c=gain,h=16)=>{rect(x,y,w,h,light,5);rect(x,y,w*v,h,c,5)}
   const lbl=(x,y,v,align='end',width=0)=>text(x,y,v,slim?20:22,grey,670,align,width)
   const S=(sz,lg)=>slim?sz:lg
   const dates=(lo,hi)=>date(lo)+' – '+date(hi)
   const pctInt=x=>fmt(x,1)+'%'
   const items=(rows,y,spacing=104)=>{
     const w=B/rows.length
     rows.forEach(([key,val,note,c],i)=>{
       const x=L+i*w+(i?12:0)
       if(i)drawLine(x-22,y-17,x-22,y+77)
       text(x,y,key,S(19,23),grey,650,'start',w-26)
       text(x,y+41,val,S(30,36),c||ink,780,'start',w-26)
       text(x,y+75,note,S(19,23),grey,650,'start',w-26)
     })
     return y+spacing
   }
   const ab='S&P 500 · Historical constituents'
   if(kind==='market'){
     const {up,flat,down,n,net,quotes,phase}=snapshot
     head(up+' stocks rose, '+down+' fell',n+' S&P 500 listings · '+flat+' flat · '+phase)
     const cx=slim?W/2:300,cy=470,r=215
     const vec=(t,d)=>[cx-Math.cos(t*Math.PI)*d,cy-Math.sin(t*Math.PI)*d]
     const palette=['#ac2245','#c33551','#db5362','#ed836d','#e6a276','#dabb97','#96bbac','#65b297','#389f83','#138a70','#006851']
     for(let i=0;i<=60;i++)drawLine(...vec(i/60,r-(i%15===0?44:35)),...vec(i/60,r),palette[Math.round(i/6)],7)
     circ(...vec((net+100)/200,r-17),17,ink,'white',4)
     circ(...vec((net+100)/200,r-17),6,'white')
     lbl(cx-r,cy+29,'−100','middle');lbl(cx+r,cy+29,'+100','middle');lbl(cx,cy-r+70,'0','middle')
     text(cx,cy-55,clean(net,1),70,colors(net),800,'middle')
     text(cx,cy-12,'Net breadth · pts',24,ink,700,'middle')
     const x=slim?L:596,y=slim?575:260
     quotes.forEach((v,i)=>{
       text(x,y+i*56,['SPY','DIA','QQQ','IWM','VIX'][i],25,ink,710)
       const quote=snapshot.benchmarks?.[i]
       text(x+94,y+i*56,['S&P 500','Dow Jones','Nasdaq-100','Russell 2000','Volatility'][i],22,grey,600,'start',R-x-335)
       if(quote)text(R-137,y+i*56,(i===4?'':'$')+quote.price.toFixed(2),23,ink,670,'end',106)
       text(R,y+i*56,v===null?'—':pct(v),28,i===4||v===null?ink:colors(v),750,'end')
       if(i<4)drawLine(x,y+i*56+18,R,y+i*56+18)
     })
     end=y+300
     caption='Net breadth is the share of stocks that rose minus the share that fell, in percentage points. Changes are from the previous close.'
     src='Yahoo Finance · '+phase
   }
   if(kind==='comparison'||kind==='provisional'){
     const {w,method,model}=snapshot,e=snapshot.estimate??w[model],a=w?.actual,hit=Math.sign(e)===Math.sign(a)
     const message=a===0?'Survey tied':hit?'Correct leading side':'Missed the leading side'
     if(kind==='provisional')head('Investor sentiment','Six-month outlook · Estimated AAII bull–bear spread')
     else head(a?(a>0?'Bulls':'Bears')+' led by '+Math.abs(a).toFixed(1)+' points':'Bulls and bears tied',method+'  ·  Inputs through '+date(w.cutoff))
     const cx=slim?W/2:300,cy=slim?474:480,r=slim?225:220
     const vec=(t,d)=>[cx-Math.cos(t*Math.PI)*d,cy-Math.sin(t*Math.PI)*d]
     if(kind==='provisional'){
       // Reuse the public dial geometry in PNG and embed exports.
       const arc=$('provisionalCard').querySelector('.outlook-arc')
       const limit=Math.abs(e)>50?100:50
       s+=`<g transform="translate(${cx} ${cy}) scale(${r/185}) translate(-205 -190)">${arc.outerHTML}</g>`
       lbl(cx-r,cy+29,'−'+limit,'middle');lbl(cx+r,cy+29,'+'+limit,'middle');lbl(cx,cy-r+94,'0','middle')
     }else{
       const palette=['#ac2245','#c33551','#db5362','#ed836d','#e6a276','#dabb97','#96bbac','#65b297','#389f83','#138a70','#006851']
       for(let i=0;i<=60;i++)drawLine(...vec(i/60,r-(i%15===0?44:35)),...vec(i/60,r),palette[Math.round(i/6)],7)
       circ(...vec(Math.max(0,Math.min(1,(e+50)/100)),r-17),17,ink,'white',4)
       circ(...vec(Math.max(0,Math.min(1,(e+50)/100)),r-17),6,'white')
       lbl(cx-r,cy+29,'−50','middle');lbl(cx+r,cy+29,'+50','middle');lbl(cx,cy-r+70,'0','middle')
     }
     text(cx,cy-55,clean(e),74,colors(e),800,'middle')
     text(cx,cy-12,kind==='provisional'?(e===0?'Neutral':e>0?'Bullish':'Bearish'):'Model estimate · pts',24,ink,700,'middle')
     const x=slim?L:594,y=slim?582:272,b=R-x
     if(kind==='provisional'){
       text(x,y,'What the score means',23,grey,650)
       text(x,y+60,e===0?'Bulls and bears are tied':(e>0?'Bulls':'Bears')+' lead by '+Math.abs(e).toFixed(2)+' points',40,ink,770,'start',b)
       text(x,y+120,e===0?'The model estimates an equal split between':'The model estimates that more AAII members',23,grey,600,'start',b)
       text(x,y+154,e===0?'bullish and bearish investors.':e>0?'expect stocks to rise than fall.':'expect stocks to fall than rise.',23,grey,600,'start',b)
       if(snapshot.change)text(x,y+207,snapshot.change,21,ink,650,'start',b)
       end=Math.max(cy+99,y+(snapshot.change?260:230))
       caption='The spread is the estimated bullish share minus the bearish share in the AAII Investor Sentiment Survey. It measures opinion in percentage points.'
       src='Survey estimate · '+(snapshot.session==='close'?'Close':'Intraday')
     }else{
     text(x,y,'AAII survey',26,ink,760)
     text(R,y,clean(a)+' pts',33,colors(a),750,'end')
     const cat=['Bullish','Neutral','Bearish'],all=cat.reduce((n,k)=>n+w[k],0)
     let pos=x
     cat.forEach((k,i)=>{
       const color=[gain,'#8097aa',loss][i],sw=(b-8)*w[k]/all
       rect(pos,y+32,sw,20,color,4);pos+=sw+4
       const bx=x+i*b*.37
       circ(bx+7,y+100,7,color);text(bx+23,y+108,k,22,grey,700)
       text(bx,y+155,w[k].toFixed(1)+'%',36,ink,760)
     })
     const yy=slim?793:577
     rect(L,yy-43,B,slim?115:72,light,12)
     text(L+22,yy+3,message,S(26,29),a===0?grey:hit?green:loss,740)
     text(slim?L+22:R-22,yy+S(46,3),'Estimate off by '+Math.abs(a-e).toFixed(2)+' points',S(24,26),ink,700,slim?'start':'end')
     end=yy+S(129,92)
     caption='The spread is the bullish share minus the bearish share, in percentage points. Survey shares are rounded.'
     src='AAII · Historical replay'
     }
   }
   if(kind==='history'){
     const {series:v,w,method,model}=snapshot
     head('Model vs. AAII survey',method+'  ·  '+(v.length>1?dates(v[0].week,w.week):date(w.week)))
     const lim=Math.max(10,Math.ceil(Math.max(...v.flatMap(r=>[Math.abs(r.actual),Math.abs(r[model])]))/10)*10)
     const X=i=>L+62+(B-76)*(v.length===1?.5:i/(v.length-1)),Y=n=>470-n*160/lim
     const ticks=Math.min(v.length,S(3,6))
     for(let j=0;j<ticks;j++){
       const i=ticks===1?0:Math.round(j*(v.length-1)/(ticks-1))
       lbl(X(i),681,short(v[i].week),ticks===1?'middle':!j?'start':j===ticks-1?'end':'middle')
     }
     for(let n of [-lim,-lim/2,0,lim/2,lim]){
       drawLine(L+57,Y(n),R,Y(n),n===0?'#8da6b4':grayline,n===0?2.6:1.4)
       lbl(L+45,Y(n)+7,clean(n,0))
     }
     for(let [i,k,c,key] of [[0,'actual',green,'AAII'],[1,model,cold,'Estimate']]){
       const x=L+i*B/2
       circ(x+9,239,9,c)
       text(x+31,248,key+'  '+clean(w[k])+' pts',S(22,29),c,750,'start',B/2-40)
       path(v.map((d,i)=>[X(i),Y(d[k])].join(',')),c,S(4,5))
       v.forEach((d,i)=>circ(X(i),Y(d[k]),i===v.length-1?9:S(4,6),c,'white',1.7))
     }
     end=750;src='AAII · Historical replay'
     caption='Bullish minus bearish, in percentage points. Above zero, bulls led. Below zero, bears led.'
   }
   if(kind==='breadth'){
     const n=a[term+'_n'],u=a[term+'_up'],v=a[term+'_down'],flat=n-u-v,share=100*u/n
     const period=term==='five'?dates(a.week_start,at):date(at)+' close'
     head(u+' of '+n+' stocks rose',term==='five'?'Five sessions  ·  '+period:'One session  ·  '+period)
     let cx=slim?W/2:L+250,cy=slim?417:434,rad=S(207,223)
     const lanes=[91,101,111,121,131,141,151],counts=lanes.map(r=>Math.round(r*n/847))
     counts[6]+=n-counts.reduce((a,b)=>a+b)
     const dots=[]
     counts.forEach((count,i)=>{for(let j=0;j<count;j++){
       const f=(j+.5)/count,th=2*Math.PI*f-Math.PI/2,r=lanes[i]*rad/151
       dots.push([f,cx+Math.cos(th)*r,cy+Math.sin(th)*r])
     }})
     dots.sort((a,b)=>a[0]-b[0]).forEach((d,i)=>circ(d[1],d[2],rad*.0258,i<u?gain:i<u+v?loss:'#93a9b8'))
     text(cx,cy-33,'ADVANCING',21,grey,730,'middle')
     text(cx,cy+35,pctInt(share),S(63,68),ink,800,'middle')
     const x=slim?L:615,y=slim?701:278,step=S(59,82)
     ;[['Advanced',u,gain],['Declined',v,loss],['Unchanged',flat,'#758c9f'],['Net breadth',pc(a[term+'_net'],1),ink]].forEach(([t,b,c],i)=>{
       let yy=y+step*i
       if(i<3)circ(x+9,yy-10,8,c)
       text(x+29,yy,t,S(25,29),ink,680)
       text(R,yy,b,S(30,36),c,780,'end')
       if(i<3)drawLine(x,yy+S(18,27),R,yy+S(18,27))
     })
     end=slim?920:709
     caption='Each dot is one listing. Net breadth equals advances minus declines, divided by all eligible listings.'
     src=ab
   }
   if(kind==='daily'){
     head(pctInt(a.daily_mean5)+' advanced on average','S&P 500  ·  Five daily closes through '+date(a.asof))
     const x=L+S(102,158),w=R-x-S(87,144)
     a.days.forEach((d,i)=>{
       let y=222+i*S(89,86)
       text(L,y+22,short(d.date),S(21,25))
       rect(x,y,w*d.up/d.n,24,gain,3)
       rect(x+w*d.up/d.n,y,w*d.flat/d.n,24,'#8da2b2')
       rect(x+w*(d.up+d.flat)/d.n,y,w*d.down/d.n,24,loss,3)
       text(R,y+22,pctInt(d.adv),S(23,29),green,750,'end')
       text(x,y+54,d.up+' up    ·    '+d.down+' down    ·    '+d.flat+' flat',S(19,21),grey,620)
     })
     end=S(697,679);caption='Advance rates use each day’s eligible listings. The headline is the mean of the five daily percentages.';src=ab
   }
   if(kind==='averages'){
     let ww=[20,50,100,200],n=ww.reduce((n,k)=>n+a['above'+k],0)
     head('Above '+n+' of 4 averages','S&P 500 close  ·  '+fmt(a.close)+'   ('+pc(a.index_day)+')')
     const xs=[L,L+B*.39,L+B*.615,R]
     ;['Window','SMA','Gap','Stocks above'].forEach((k,j)=>lbl(xs[j],216,k,j?'end':'start'))
     ww.forEach((k,i)=>{
       let y=283+i*90,v=a['dist'+k],share=a['stock_pct'+k]
       drawLine(L,y-44,R,y-44)
       text(L,y,k+' days',S(21,28),ink,730)
       text(xs[1],y,fmt(a['sma'+k]),S(22,30),ink,700,'end')
       text(xs[2],y,pct(v),S(22,30),colors(v),740,'end')
       text(R,y,pctInt(share),S(24,30),ink,750,'end')
       trk(L+B*.69,y+12,B*.31,share/100,gain,10)
     })
     end=627;caption='Gap compares the index close with its average. The last column shows the share above each stock’s own average.';src=ab
   }
   if(kind==='bands'){
     const b=a.band_chart
     head(fmt(Math.abs(a.upper_points))+' pts '+(a.upper_points>0?'above':'below')+' upper band','S&P 500 close  '+fmt(a.close)+'    ·    Band position  '+pctInt(a.pct_b))
     const bounds=b.flatMap(r=>r.slice(1)),mn=Math.min(...bounds),mx=Math.max(...bounds)
     const x=i=>L+7+(B-14)*i/(b.length-1),y=v=>215+285*(mx-v)/(mx-mn)
     const pts=k=>b.map((r,i)=>x(i).toFixed(2)+','+y(r[k]).toFixed(2))
     for(let j=0;j<=3;j++)drawLine(L,215+j*95,R,215+j*95,light,2)
     s+=`<polygon points="${pts(4).concat(pts(2).reverse()).join(' ')}" fill="#e2f3ef"/>`
     path(pts(4),'#72a99f',2);path(pts(2),'#72a99f',2);path(pts(3),cold,3);path(pts(1),green,5)
     circ(x(b.length-1),y(a.close),9,green,'white',3)
     lbl(L,539,date(b[0][0]),'start');lbl(R,539,date(a.asof))
     end=items([['Lower band',fmt(a.lower),pc(a.lower_pct),green],['20-day SMA',fmt(a.sma20),pc(a.dist20),cold],['Upper band',fmt(a.upper),pc(a.upper_pct),green]],599,119)
     caption='The shaded band spans two standard deviations on either side of the 20-day average. Gaps use the close.';src='Yahoo Finance · S&P 500'
   }
   if(kind==='rotation'){
     const order=k=>m.funds.filter(r=>r[2]!=null&&r[5]!=null).sort((a,b)=>b[k]-a[k])
     const old=order(5),now=order(2),lead=now[0]
     head(lead[0]+' led at '+pct(lead[2]),'Select Sector SPDRs  ·  Consecutive five-session returns')
     const x1=L+S(174,342),x2=R-S(212,371),step=S(51,54),yy=i=>266+i*step
     lbl(L,210,'Prior week','start');lbl(R,210,'Selected week   /   Rank change')
     now.forEach((r,i)=>{
       let j=old.indexOf(r),c=j>i?green:j<i?loss:grey
       drawLine(x1,yy(j),x2,yy(i),c,3.2)
       circ(x1,yy(j),6,c);circ(x2,yy(i),6,c)
       text(L,yy(j)+8,r[0],S(21,25),ink,760)
       text(x1-14,yy(j)+8,pct(r[5]),S(19,24),grey,640,'end')
       text(x2+14,yy(i)+8,r[0],S(21,25),c,760)
       text(R-S(42,84),yy(i)+8,pct(r[2]),S(19,25),ink,680,'end')
       text(R,yy(i)+8,j===i?'–':sign(j-i,0),S(20,25),c,750,'end')
     })
     end=yy(now.length)+7;caption='Green lines indicate a higher rank and red lines a lower rank. Price returns exclude dividends.'+(now.length<m.funds.length?' Only funds with returns in both weeks are ranked.':'');src='Yahoo Finance · Sector ETFs'
   }
   if(kind==='funds'){
     const roll=m.funds.slice().sort((a,b)=>(b[sort]??-1e6)-(a[sort]??-1e6))
     const fields=['Day','Week','Month','YTD'],k=sort-1
     head(roll[0][0]+' led at '+pct(roll[0][sort]),'Ranked by '+['daily','weekly','monthly','year-to-date'][k]+' price return  ·  '+roll.length+' funds')
     const leftCol=L+S(92,344),w=(R-leftCol)/4,step=S(53,54)
     const max=fields.map((_,i)=>Math.max(.01,...roll.map(r=>Math.abs(r[i+1]||0))))
     lbl(L,212,'ETF','start')
     fields.forEach((v,j)=>text(leftCol+w*(j+.5),212,v+(j===k?' ↓':''),S(20,23),j===k?green:grey,700,'middle'))
     roll.forEach((r,i)=>{
       let y=232+i*step
       text(L,y+32,r[0],S(22,25),ink,760)
       if(!slim)text(L+97,y+32,sectors[r[0]],21,grey,620)
       r.slice(1,5).forEach((v,j)=>{
         const x=leftCol+j*w,c=colors(v)
         rect(x+2,y,w-5,step-5,c,6,.055+.15*Math.abs(v||0)/max[j])
         text(x+w*.5,y+32,v==null?'—':pct(v),S(19,24),c,710,'middle',w-9)
       })
     })
     end=roll.length*step+274;caption='Week covers 5 sessions and month covers 21. YTD starts at the prior year-end close. Prices exclude dividends.';src='Yahoo Finance · Sector ETFs'
   }
   if(kind==='fed'){
     head(m.decision==='Hold'?'Fed held rates steady':'Fed '+(m.decision_bp>0?'raised':'cut')+' rates '+fmt(Math.abs(m.decision_bp),0)+' bp','Latest decision  ·  '+date(m.event_day))
     const lo=m.floor,hi=m.ceiling,eff=m.DFF,mn=Math.min(lo,eff)-.15,mx=Math.max(hi,eff)+.15
     const x=v=>L+B*(v-mn)/(mx-mn)
     rect(L,313,B,15,light,7);rect(x(lo),313,x(hi)-x(lo),15,gain,6)
     drawLine(x(eff),263,x(eff),314,ink,2);circ(x(eff),320,12,ink,'white',3)
     text(x(eff),247,fmt(eff)+'%',S(31,39),ink,780,'middle')
     text(L,376,fmt(lo)+'% floor',S(21,25),green);text(R,376,fmt(hi)+'% ceiling',S(21,25),green,700,'end')
     end=items([['Target range',fmt(lo)+'–'+fmt(hi)+'%',short(at)],['Effective rate',fmt(eff)+'%',short(m.eff_day)],['63 sessions',bp(m.change90),'Midpoint change']],472,126)
     caption='The dot marks the effective federal funds rate. The green range is the policy target on the snapshot date.';src='Federal Reserve · FRED'
   }
   if(kind==='curve'){
     head('10Y minus 2Y   '+bp(m.slope),'Treasury yields  ·  Five observations apart')
     const keys=['DGS3MO','DGS2','DGS5','DGS10','DGS30'].filter(k=>m[k]!=null&&m[k+'_old']!=null)
     const values=keys.flatMap(k=>[m[k],m[k+'_old']]),mn=Math.min(...values),mx=Math.max(...values)
     const x=i=>L+S(45,73)+(B-S(90,146))*i/(keys.length-1),y=v=>294+214*(mx-v)/Math.max(.01,mx-mn)
     ;[['',green,m.yield_day],['_old','#889fb0',m.old_day]].reverse().forEach(([k,c,d])=>{
       const left=k?L+B*.52:L
       drawLine(left,214,left+38,214,c,5);text(left+50,222,date(d),S(21,24),ink,650)
       path(keys.map((v,i)=>x(i)+','+y(m[v+k])),c,k?3:5)
       keys.forEach((v,i)=>circ(x(i),y(m[v+k]),k?6:9,c,'white',2))
     })
     keys.forEach((k,i)=>{
       text(x(i),y(m[k])-22,fmt(m[k])+'%',S(22,27),green,760,'middle')
       text(x(i),562,k==='DGS3MO'?'3M':k.slice(3)+'Y',S(24,28),ink,740,'middle')
       text(x(i),601,bp((m[k]-m[k+'_old'])*100),S(19,24),grey,650,'middle')
     })
     end=645;caption='Changes are measured in basis points. Each label above the line shows the latest yield for that maturity.';src='Federal Reserve · FRED'
   }
   if(kind==='leaders'){
     const rows=a.ranks[rs],mean=a[rs+'_top20'],idx=a[rs+'_index']
     head(['Weekly','Monthly','Year-to-date'][['week','month','ytd'].indexOf(rs)]+' RS leaders',dates(a[rs+'_start'],a.asof)+'   ·   S&P 500 '+pc(idx))
     const gap=56,w=slim?B:(B-gap)/2,max=Math.max(...rows.map(x=>Math.abs(x[1]-100)),.01)
     const step=S(51,55)
     for(let j=0;j<(slim?1:2);j++){
       let x=L+j*(w+gap)
       lbl(x,220,'Rank','start');lbl(x+74,220,'Ticker','start');lbl(x+w-153,220,'Return');lbl(x+w,220,'RS ratio')
     }
     rows.forEach(([t,v,r],i)=>{
       let x=L+(slim||i<10?0:w+gap),y=265+step*(slim?i:i%10)
       text(x+8,y,i+1,21,grey,650)
       text(x+74,y,t,24,ink,760,'start',w-363)
       text(x+w-153,y,pct(r),23,colors(r),690,'end')
       text(x+w,y,fmt(v),24,ink,740,'end')
       trk(x+w-114,y+8,114,Math.abs(v-100)/max,v<100?loss:cold,6)
     })
     end=287+step*(slim?20:10)
     caption=`Mean RS ${fmt(mean)} across the top 20. RS 100 matches the S&P 500. ${a[rs+'_n']} of ${a.universe} listings were eligible.`
     src=ab
   }
   if(kind==='accuracy'){
     const {total,measures,benchmark,rule}=snapshot
     head('How often was the direction right?',rule+' · S&P 500')
     const cell=B/3,diameter=cell-S(6,29),top=S(247,257)
     measures.forEach(({name,color,rate,right},i)=>{
       const center=L+cell*(i+.5)
       text(center,top-19,name,S(24,32),color,730,'middle',cell-10)
       s+=`<g transform="translate(${center-diameter/2} ${top}) scale(${diameter/400})">${dotRing(right,total,color)}</g>`
       text(center,top+diameter/2+S(10,7),rate,S(28,51),ink,780,'middle',diameter*.52)
       text(center,slim?top+diameter+31:top+diameter/2+44,right+' / '+total,S(21,24),grey,650,'middle')
     })
     end=top+diameter+S(91,64)
     caption='Each colored dot is one correct call. Always bullish scored '+benchmark+'. We counted CNN greed as up and fear as down. Neutral weeks excluded. Windows overlap.'
     src='AAII · CNN archive · S&P 500'
   }
   if(kind==='matched'){
     const {groups,columns}=snapshot, col=B/(columns.length+1)
     head('TNI vs. AAII vs. CNN','S&P 500 direction · 224 matched weeks · 4 time frames')
     rect(L,201,B,57,ink,8)
     ;['Metric',...columns].forEach((v,i)=>text(L+(i+.5)*col,239,v,S(24,29),'#fff',760,'middle'))
     let top=258
     groups.forEach(group=>{
       rect(L,top,B,50,'#eef4f6')
       text(W/2,top+34,group.title,S(22,25),ink,730,'middle')
       top+=50
       group.rows.forEach(({metric,cells,avg})=>{
         const h=avg?60:50
         if(avg)rect(L,top,B,h,'#f5f9fa')
         text(L+col/2,top+h/2+8,metric,S(20,24),grey,avg?750:620,'middle',col-8)
         cells.forEach(({value,best},i)=>{
           const x=L+(i+1)*col
           if(best&&avg)rect(x,top,col,h,'#ddf4ec')
           drawLine(x,top,x,top+h)
           const y=top+h/2+8,tone=best?green:ink,weight=best||avg?760:610
           text(x+col/2,y,value,S(23,27),tone,weight,'middle',col-8)
         })
         top+=h
         drawLine(L,top,R,top)
       })
     })
     end=top+43
     caption='TNI was bullish in 191 of 224 weeks. Always calling up scored 70.6%. AAII led on bullish and bearish accuracy on average. We counted CNN greed as up and fear as down. Neutral weeks excluded. D = sessions, M = months. Windows overlap.'
     src='AAII · CNN archive · S&P 500'
   }
   if(kind==='swings'){
     const r=contest[goal]
     const t={first_5pct_21:'First ±5% or day 21 close',first_5pct_63:'First ±5% or day 63 close',first_10pct_126:'First ±10% or day 126 close',forward_6m:'Six-month direction'}[goal]
     head(t,r.n+' weekly reports  ·  S&P 500 price direction')
     const gap=S(18,48),w=(B-S(158,304)-gap)/2,x=R-2*w-gap
     lbl(L,228,'Signal','start')
     lbl(x,228,'All calls','start')
     lbl(R-w,228,'Bullish only','start')
     const step=S(114,96)
     const cell=(left,y,right,total,c)=>{
       const rate=right/total
       text(left,y,pctInt(100*rate),S(28,34),c,760)
       text(slim?left:left+w,y+(slim?25:0),right+' / '+total,S(19,22),grey,600,slim?'start':'end')
       trk(left,y+S(38,17),w,rate,c,S(10,13))
     }
     Object.entries(directionLabels).forEach(([key,label],i)=>{
       const y=286+i*step,c=[green,cold,'#53677b','#73559a','#27798c'][i]
       const b=r.bullish[key]
       drawLine(L,y-39,R,y-39)
       text(L,y+S(16,6),label,S(20,26),ink,720,'start',x-L-10)
       cell(x,y,r.scores[key],r.n,c)
       cell(R-w,y,b.right,b.calls,c)
     })
     end=286+5*step
     caption='Correct calls / total calls. Bullish only counts weeks when bulls led for that signal. '+(goal==='forward_6m'?'The six-month close decided direction.':
       `The first threshold decided ${r.threshold} outcomes and the final close decided ${r.final_close}.`)+' Weekly windows overlap.'
     src='AAII archive · S&P 500'
   }
   if(kind==='backtest'){
     const q=stats[sample],r=q.rows
     head('Survey leadership changes',q.switches+' switches  ·  '+q.scored+' comparable weeks')
     const x=[L,L+B*.515,L+B*.74,R]
     ;['Model','Caught','False alerts','Accuracy'].forEach((k,j)=>lbl(x[j],217,k,j?'end':'start'))
     const entries=Object.entries({"Original":"Original TNI","Matched":"Baseline","Full":"TNI expanded"})
     entries.forEach(([k,v],i)=>{
       let y=265+51*i
       if(k==='Full')rect(L-10,y-34,B+20,50,'#e5f6f1',6)
       else drawLine(L,y+14,R,y+14)
       ;[v,r[k].caught+'/'+q.switches,r[k].false,pctInt(r[k].accuracy)].forEach((b,j)=>text(x[j],y,b,S(21,24),k==='Full'?green:ink,j===3||k==='Full'?760:610,j?'end':'start'))
     })
     end=entries.length*51+287;caption='Accuracy counts correct predictions of both changes and continuity in survey leadership.';src='AAII · Historical backtest'
   }
   text(L,60,name.toUpperCase(),S(19,22),green,780,'start',B-S(212,285))
   text(R,60,label,S(19,22),grey,650,'end')
   text(L,123,title,S(40,52),ink,790,'start',B)
   text(L,168,sub,S(21,26),grey,600,'start',B)
   const canvas=document.createElement('canvas').getContext('2d')
   canvas.font='bold '+S(20,22)+'px Arial'
   let words=caption.split(' '),row=''
   for(let word of words){
     if(canvas.measureText(row+' '+word).width>B-6){text(L,end,row,S(20,22),grey,590);end+=31;row=''}
     row+=(row?' ':'')+word
   }
   text(L,end,row,S(20,22),grey,590)
   drawLine(L,end+31,R,end+31)
   const icon=S(33,37)
   s+=brand.replace('<svg ',`<svg x="${L}" y="${end+58}" width="${icon}" height="${icon}" `)
   text(L+icon+10,end+S(82,85),'TradingNInvestment',S(18,21),ink,720)
   text(R,end+S(82,85),src,S(17,20),grey,610,'end',B-S(236,302))
   const H=Math.ceil(end+122)
   alt=[name,label,title,sub,caption].join('. ')
   if(kind==='provisional')alt+=' Estimated bull minus bear spread '+clean(snapshot.estimate)+' percentage points. '+(snapshot.change||'')
   if(kind==='accuracy')alt+=' '+snapshot.measures.map(row=>row.name+' '+row.rate+' ('+row.right+' of '+snapshot.total+')').join(', ')+'.'
   if(kind==='matched'){
     for(const group of snapshot.groups){
       const average=group.rows.find(row=>row.avg)
       alt+=' '+group.title+' · '+average.cells.map((cell,i)=>snapshot.columns[i]+' '+cell.value).join(', ')+'.'
     }
   }
   if(kind==='swings'){
     const r=contest[goal]
     for(const [key,label] of Object.entries(directionLabels)){
       const b=r.bullish[key]
       alt+=' '+label+' correct overall '+r.scores[key]+' of '+r.n+', bullish '+b.right+' of '+b.calls+'.'
     }
   }
   if(kind==='market')alt+=' Net breadth '+clean(snapshot.net,1)+' percentage points.'
   s=s.replace(/<text ([^>]*?) data-fit="([0-9.]+)">([^<]*)<\/text>/g,(_,attr,max,v)=>{
     const size=+attr.match(/font-size="([0-9.]+)"/)[1]
     canvas.font='bold '+size+'px Arial'
     const width=canvas.measureText(v.replaceAll('&amp;','&')).width
     return '<text '+attr+(width>+max?` textLength="${max}" lengthAdjust="spacingAndGlyphs"`:'')+'>'+v+'</text>'
   })
   const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial,Helvetica,sans-serif" role="img"><title>${esc(alt)}</title><rect width="100%" height="100%" fill="#fff"/>${s}</svg>`
   return {svg,W,H,alt}
 }
 return {draw,capture,titles,esc,selectedHorizon:()=>horizons[hitButtons.findIndex(b=>b.getAttribute('aria-pressed')==='true')]}
})()

const attachSentimentSharing=(()=>{
 const {draw,capture,esc,titles}=sentimentArt
 const svgIcon=(path)=>`<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${path}"/></svg>`
 const download=svgIcon('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5')
 const code=svgIcon('m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18')
 const q=selector=>document.querySelector(selector)
 const modal=document.createElement('dialog')
 modal.className='figure-dialog'
 modal.setAttribute('aria-labelledby','figureTitle')
 modal.innerHTML=`<div class="figure-head"><h3 id="figureTitle"></h3><button type="button" aria-label="Close embed" id="figureClose" autofocus>×</button></div>
 <p class="figure-caption">This snapshot preserves your selected data. It won’t update automatically.</p>
 <div class="figure-preview"><img id="figurePreview" alt=""></div>
 <div class="figure-settings"><label>Embed format<select id="figureFormat"><option value="image">HTML image</option><option value="frame">Iframe</option></select></label><label>Layout<select id="figureSize"><option value="wide">Wide</option><option value="compact">Compact</option></select></label></div>
 <textarea id="figureCode" rows="2" aria-label="Embed code" spellcheck="false" readonly></textarea>
 <div class="figure-actions"><button type="button" id="figureSave">Save HTML</button><button type="button" id="figureCopy">Copy embed code</button></div><div id="figureStatus" role="status"></div>`
 q('main').append(modal)
 const msg=document.createElement('div')
 msg.className='figure-toast'
 msg.setAttribute('role','status')
 q('main').append(msg)
 let timer,view
 function notify(text){
   msg.textContent=text
   clearTimeout(timer)
   timer=setTimeout(()=>msg.textContent='',4000)
 }
 function save(blob,file){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob)
   a.download=file
   document.body.append(a)
   a.click()
   a.remove()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 function uri(svg){
   const b=new TextEncoder().encode(svg)
   let s=''
   for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384))
   return 'data:image/svg+xml;base64,'+btoa(s)
 }
 async function png(kind,button,share){
   button.disabled=true
   const host=button.closest('.figure-controls').parentElement
   const info={title:titles[kind],url:'https://tradingninvestment.com/stock-market-today/market-sentiment/#'+host.id}
   try{
     const snapshot=capture(kind),{svg,W,H}=draw(snapshot)
     const canvas=document.createElement('canvas')
     canvas.width=W*2;canvas.height=H*2
     const img=new Image()
     img.src=uri(svg.replace(`width="${W}" height="${H}"`,`width="${W*2}" height="${H*2}"`))
     await img.decode()
     canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
     if(!blob)throw Error('PNG encoding failed')
     if(share)share(info,new File([blob],snapshot.file+'.png',{type:'image/png'}))
     else save(blob,snapshot.file+'.png')
   }catch(e){
     if(share)share(info)
     else{console.error(e);notify('PNG export failed. Try Embed to save this chart as HTML.')}
   }
   finally{button.disabled=false}
 }
 function renderEmbed(){
   const compact=$('figureSize').value==='compact'
   const {svg,W,H,alt}=draw(view,compact),url=uri(svg)
   $('figureTitle').textContent=view.name
   $('figureStatus').textContent=''
   $('figurePreview').src=url
   $('figurePreview').alt=alt
   const img=`<img src="${url}" alt="${esc(alt)}" width="${W}" height="${H}" style="display:block;width:100%;height:auto;max-width:${W}px;margin:auto">`
   const html='<!doctype html><html lang="en"><meta charset="utf-8"><body style="margin:0">'+img+''
   $('figureCode').value=$('figureFormat').value==='image'?img:`<iframe title="${esc(view.name+' · '+view.label)}" sandbox="" srcdoc="${esc(html)}" style="display:block;border:0;width:100%;height:auto;aspect-ratio:${W}/${H};max-width:${W}px;margin:auto"></iframe>`
 }
 $('figureClose').onclick=()=>modal.close()
 modal.onclick=e=>{if(e.target===modal){
   const b=modal.getBoundingClientRect()
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()
 }}
 $('figureSize').onchange=$('figureFormat').onchange=renderEmbed
 $('figureCode').onclick=e=>e.target.select()
 $('figureCopy').onclick=async()=>{
   const box=$('figureCode')
   let ok=false
   try{await navigator.clipboard.writeText(box.value);ok=true}
   catch{box.focus();box.select();try{ok=document.execCommand('copy')}catch{}}
   $('figureStatus').textContent=ok?'Embed code copied.':'Code selected. Use your device’s Copy command.'
 }
 $('figureSave').onclick=()=>{
   const file=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(view.name+' · '+view.label)}</title><style>/* Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
 Copyright 2022 The Instrument Sans Project Authors (https://github.com/Instrument/instrument-sans) InstrumentSans-Italic[wdth,wght].ttf: Copyright 2022 The Instrument Sans Project Authors (https://github.com/Instrument/instrument-sans)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
 */</style></head><body style="margin:0">${$('figureCode').value}`
   save(new Blob([file],{type:'text/html;charset=utf-8'}),view.file+'.html')
 }
 const anchors={provisional:'comparison',market:'marketCard',comparison:'surveyCard',history:'surveyHistory',
   breadth:'breadth',daily:'daily',averages:'smas',bands:'bandTitle',rotation:'sector',funds:'funds',
   fed:'fedTitle',curve:'curveTitle',leaders:'leaders',swings:'swings',backtest:'test',
   accuracy:'sentiment-results',matched:'sentiment-comparison',bearish:'bearish-signals'}
 function chartLink(kind){
   const url=new URL(document.querySelector('link[rel=canonical]').href)
   if(['localhost','127.0.0.1'].includes(location.hostname)&&location.pathname===url.pathname){
     url.protocol=location.protocol
     url.host=location.host
   }
   const fields=url.searchParams
   if(kind==='accuracy')fields.set('horizon',sentimentArt.selectedHorizon())
   if(kind==='comparison'||kind==='history'){
     const {w,model}=surveyPanel.snapshot()
     fields.set('report',w.week)
     fields.set('model',modelNames[model])
   }
   if(['breadth','daily','averages','bands','rotation','funds','fed','curve','leaders'].includes(kind))fields.set('date',cards[index].asof)
   if(kind==='breadth')fields.set('period',term)
   if(kind==='leaders')fields.set('rank',rs)
   if(kind==='funds')fields.set('sort',sortKeys[sort-1])
   if(kind==='swings')fields.set('test',$('goal').value)
   if(kind==='backtest')fields.set('sample',$('sample').value)
   url.hash=anchors[kind]
   return url.href
 }
 // Only deliberate chart selections update the address bar. A preview,
 // automatic quote refresh or initial draw must never change the shared link.
 const selections=[
   ['hit-tabs','accuracy'],['period','breadth'],['rsTerm','leaders'],['funds','funds'],
   ['comparison','comparison','button[data-type],#prev,#next,#latestPoll'],
   ['before','breadth'],['after','breadth'],['latest','breadth']
 ]
 function syncLink(kind){
   const link=new URL(chartLink(kind))
   if(link.origin===location.origin&&link.pathname===location.pathname&&link.href!==location.href)
     history.replaceState(history.state,'',link)
 }
 for(const [id,kind,selector='button'] of selections){
   $(id).addEventListener('click',event=>{
     if(event.target.closest(selector))syncLink(kind)
   })
 }
 for(const [id,kind] of [['date','breadth'],['week','comparison'],['sample','backtest'],['goal','swings']]){
   $(id).addEventListener('change',()=>syncLink(kind))
 }
 async function copyLink(kind){
   const url=chartLink(kind)
   try{
     await navigator.clipboard.writeText(url)
     notify('Chart link copied')
   }catch{
     window.prompt('Copy this chart link',url)
   }
 }
 function controls(host,kind){
   if(!host.id)host.id='chart-'+kind
   const bar=document.createElement('div')
   bar.className='figure-controls'
   bar.setAttribute('role','group')
   bar.setAttribute('aria-label',titles[kind]+' export')
   bar.innerHTML=`<button type="button" data-png="${kind}" aria-label="Download ${esc(titles[kind])} PNG">${download}<span><span class="download-label">Download </span>PNG</span></button><button type="button" data-embed="${kind}" aria-label="Embed ${esc(titles[kind])}">${code} Embed</button>`
   bar.querySelector('[data-png]').onclick=e=>png(kind,e.currentTarget)
   bar.querySelector('[data-embed]').onclick=()=>{
     view=capture(kind)
     $('figureSize').value=innerWidth<=600?'compact':'wide'
     renderEmbed()
     modal.showModal()
     modal.scrollTop=0
   }
   const copy=document.createElement('button')
   copy.type='button'
   copy.dataset.link=kind
   copy.title='Copy link'
   copy.setAttribute('aria-label','Copy link to '+titles[kind])
   copy.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 .3l3-3a5 5 0 0 0-7-7l-1.7 1.8M14 11a5 5 0 0 0-7-.3l-3 3a5 5 0 0 0 7 7l1.7-1.8"/></svg><span>Copy link</span>'
   copy.onclick=()=>copyLink(kind)
   bar.append(copy)
   host.append(bar)
   return bar
 }
 function block(id,kind){
   // These chart containers are repopulated on every filter change.
   const el=$(id),box=document.createElement('div')
   box.className='figure-block'
   el.before(box);box.append(el)
   controls(box,kind)
 }
 enableBreadthPreview($('marketCard'))
 controls($('market-tools'),'market')
 if($('provisionalCard')){
   let current=$('provisionalCard'),unbind=enableOutlookPreview(current)
   controls($('outlook-tools')||current,'provisional')
   // Keep the page usable if a deployment or the network is delayed.
   let busy=false
   const checkClock=()=>{
     const {due}=current.dataset
     if(!due||Date.now()>=Date.parse(due)){
       $('readingStatus').textContent='Update overdue · Last verified reading'
       $('readingStatus').dataset.overdue='true'
     }
   }
   const refreshCore=async()=>{
     checkClock()
     if(busy||document.hidden||location.protocol==='file:')return
     busy=true
     try{
       const {readingCard,votingPeriod,liveCard,fetchCore,backupCoreFeed}=await import('./core-reading.js?v=core-16')
       const signal=AbortSignal.timeout(10000)
       const stored=async()=>{
         const res=await fetch('/stock-market-today/market-sentiment/market-data.json',{cache:'no-store',signal})
         if(!res.ok)return
         const data=await res.json(),o=data.outlook,prior=data.outlookChange
         if(data.id!=='market-sentiment'||data.version!==1||data.observedAt!==o?.observedAt)return
         return {observedAt:o.observedAt,core:o.estimatedBullMinusBearPoints,
           weekEnding:o.votingEnds,session:data.readingType,refreshDueAt:data.refreshDueAt,
           previous:prior&&{observedAt:prior.previousObservedAt,core:prior.previousEstimatePoints}}
       }
       // One missing or invalid source cannot erase a verified estimate from the other.
       const apply=(record,render)=>{
         if(!record||!(Date.parse(record.observedAt)>Date.parse(current.dataset.observed)))return  
         const next=document.createElement('template')  
         next.innerHTML=render(record)  
         const updated=next.content.firstElementChild  
         const guide=current.querySelector('details')  
         updated.querySelector('details').open=guide.open  
         const focus=current.contains(document.activeElement)?  
           (document.activeElement===guide.querySelector('summary')?'summary':'.gauge'):null  
         unbind()  
         current.replaceWith(updated)  
         current=updated  
         unbind=enableOutlookPreview(current)  
         if(focus)current.querySelector(focus).focus({preventScroll:true})  
         if($('voting-period'))$('voting-period').textContent=votingPeriod(record.observedAt,record.weekEnding)
       }
       await Promise.allSettled([
         stored().then(r=>apply(r,readingCard)),
         fetchCore(signal).then(r=>apply(r,liveCard)),
         fetchCore(signal,backupCoreFeed).then(r=>apply(r,liveCard))
       ])
       checkClock()
     }catch{
       // An invalid payload must never replace a dated, validated observation.
       checkClock()
     }finally{busy=false}
   }
   refreshCore()
   document.addEventListener('visibilitychange',refreshCore)
   setInterval(refreshCore,60000)
 }
 controls($('surveyCard'),'comparison').prepend($('signals'))
   controls($('surveyHistory'),'history')
   block('ring','breadth')
   controls($('daily').parentElement,'daily')
   controls($('smas').closest('section'),'averages')
   controls($('band').closest('section'),'bands')
   block('slope','rotation')
   block('funds','funds')
   controls($('fed').closest('section'),'fed')
   controls($('curve').closest('section'),'curve')
   controls($('leaders').querySelector('.pad'),'leaders')
   controls($('swings'),'swings')
   controls($('hit-tools'),'accuracy')
   controls($('study-actions'),'matched')
   const bearish=$('bearish-signals')
   if(bearish)bearish.querySelector('.bs-actions').after(controls(bearish,'bearish'))
   controls($('test'),'backtest')
   // The standalone report can also run without the site's sharing bundle.
   return share=>{
     for(const download of document.querySelectorAll('.figure-controls [data-png]')){
       const kind=download.dataset.png
       const button=document.createElement('button')
       button.type='button'
       button.textContent='Share'
       button.setAttribute('aria-label','Share '+titles[kind])
       button.onclick=()=>png(kind,button,share)
       download.after(button)
     }
   }
 })()
