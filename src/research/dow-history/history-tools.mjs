export function historyTools(raw) {
  const day = 86400000
  const iso = d => new Date(d * day).toISOString().slice(0,10)
  const dates = new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
  const date = d => dates.format(d * day)
  const nf = new Intl.NumberFormat('en-US',{minimumFractionDigits:2, maximumFractionDigits:2})
  const num = x=>nf.format(x)
  const signed = n=> (n>0?'+':n<0?'−':'')+num(Math.abs(n))
  const pct = x => signed(x*100)+'%'
  const tone = x=>x<0?'hx-down':x>0?'hx-up':''
  const rows = raw.map(([d,v],i)=>({d,v,i,key:iso(d)}))
  const last = rows.at(-1)
  const periods = ['14D','1M','3M','6M','YTD','1Y','2Y','5Y','10Y','20Y','30Y','50Y','100Y']
  const before = n=>{
    let a=0,b=rows.length
    while (a+1<b) {const m=(a+b)>>1;if(rows[m].d<=n)a=m;else b=m}
    return rows[a]
  }
  function windowFor(asof,period,freq) {
    const t=Date.parse(asof+'T00:00:00Z')
    if(!Number.isFinite(t)||asof<rows[1].key||asof>last.key)throw Error('Choose a date from '+date(rows[1].d)+' through '+date(last.d)+'.')
    const end=before(t/day)
    const [y,m,d]=asof.split('-').map(Number)
    const month=m-1-parseInt(period,10)*(period.endsWith('Y')?12:1)
    const target=period==='YTD'?Date.UTC(y,0,0)/day:period==='14D'?t/day-14:Date.UTC(y,month,Math.min(d,new Date(Date.UTC(y,month+1,0)).getUTCDate()))/day
    const start=before(target)
    const list=[start]
    for(let i=start.i+1;i<=end.i;i++){
      const item=rows[i],k=freq==='yearly'?4:7
      if(freq!=='daily'&&list.length>1&&list.at(-1).key.slice(0,k)===item.key.slice(0,k))list.pop()
      list.push(item)
    }
    const ratio=end.v/start.v-1
    const extra=[]
    if(asof!==end.key)extra.push('No entry for '+date(t/day)+'. Showing the last available close.')
    if(target<rows[0].d)extra.push('Shortened to the start of the archive.')
    if(freq!=='daily')extra.push('Each point uses the last available close in that '+(freq==='yearly'?'year':'month')+', up to the selected date.')
    return {list,end,start,ratio,previous:rows[end.i-1],note:extra.join(' '),freq,period,asof}
  }
  function line(list,log=false,early=false) {
    // Maintain both extremes per pixel bucket for multi-decade daily windows.
    let low=Infinity,high=-Infinity
    for(const r of list){low=Math.min(low,r.v);high=Math.max(high,r.v)}
    const f=x=>log?Math.log(x):x
    const first=list[0],end=list.at(-1),span=end.d-first.d||1
    const plot=list.length<=1400?list:[first]
    if(list.length>1400){
      for(let i=1;i<list.length-1;){
        const bucket=Math.floor((list[i].d-first.d)/span*700)
        let a=list[i],b=a
        while(i<list.length-1&&Math.floor((list[i].d-first.d)/span*700)===bucket){
          const r=list[i++];if(r.v<a.v)a=r;if(r.v>b.v)b=r
        }
        if(a===b)plot.push(a)
        else plot.push(...(a.d<b.d?[a,b]:[b,a]))
      }
      plot.push(end)
    }
    const pts=plot.map(r=>[(1000*(r.d-first.d)/span).toFixed(2),(high===low?96:180-165*(f(r.v)-f(low))/(f(high)-f(low))).toFixed(2)].join(','))
    const name=early?'hx-lifetime':'hx-selected',ink=end.v>=first.v?'#006e60':'#a3273c'
    const desc=early?'Dow Jones year-end closes from 1896 through '+end.key.slice(0,4)+' on a logarithmic scale.':'Dow Jones closes from '+date(first.d)+' to '+date(end.d)+'.'
    return `<div class="hx-line" role="img" aria-label="${desc} From ${num(first.v)} to ${num(end.v)}. Lowest plotted close ${num(low)}, highest ${num(high)}.">
      <div class="hx-plot"><svg width="100%" height="100%" viewBox="0 0 1000 192" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="${name}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${ink}" stop-opacity=".18"/><stop offset="1" stop-color="${ink}" stop-opacity=".012"/></linearGradient></defs>
        <path d="M0 15H1000 M0 97.5H1000 M0 180H1000" fill="none" stroke="#d5e3ea" vector-effect="non-scaling-stroke"/>
        <path d="M${pts.join(' L')} L${pts.at(-1).split(',')[0]} 192 H0Z" fill="url(#${name})"/>
        <polyline points="${pts.join(' ')}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      </svg><i style="top:${+pts.at(-1).split(',')[1]/1.92}%;left:${list.length===1?0:100}%;background:${ink}"></i></div>
      <div class="hx-axis"><span>${num(high)}</span>${low===high?'':'<span>'+num(low)+'</span>'}</div></div>
      <div class="hx-dates"><span>${early?'1896':date(first.d)}</span>${early?'<span>1930</span><span>1960</span><span>1990</span>':''}<span>${early?end.key.slice(0,4):date(end.d)}</span></div>`
  }
  function summary({list,end,start,previous,ratio,note,period,freq},explore=false){
    const daily=end.v-previous.v
    return `<div class="hx-numbers">
        <div><span>${date(end.d)} close</span><strong>${num(end.v)}</strong><small class="${tone(daily)}">${signed(daily)} (${pct(daily/previous.v)})</small></div>
        <div><span>Previous close</span><strong>${num(previous.v)}</strong><small>${date(previous.d)}</small></div>
        <div><span>${start.i===0&&period!=='YTD'?'Period':period} price return</span><strong class="${tone(ratio)}">${pct(ratio)}</strong><small>From ${num(start.v)}</small></div>
      </div>${note?'<div class="hx-notice">'+note+'</div>':''}
      ${explore&&list.length>1?'<div id="hx-explore"></div><div class="vt-original" hidden>'+line(list)+'</div>':list.length>1?line(list):'<div class="hx-notice">No later close in this period. Choose another date or a longer range.</div>'}
      <div class="hx-note">${freq[0].toUpperCase()+freq.slice(1)} closes · ${list.length.toLocaleString('en-US')} observations including the starting close · Dividends excluded</div>`
  }
  function table({list},offset) {
    return list.slice().reverse().slice(offset,offset+10).map((r,j)=>{
      const prior=list[list.length-offset-j-2], delta=prior?r.v-prior.v:0
      return `<tr><th scope="row">${date(r.d)}</th><td>${num(r.v)}</td><td class="${tone(delta)}">${prior?signed(delta):'—'}</td><td class="${tone(delta)}">${prior?pct(delta/prior.v):'—'}</td></tr>`
    }).join('')
  }
  return {date,iso,num,signed,pct,tone,rows,last,periods,before,windowFor,line,summary,table}
}
