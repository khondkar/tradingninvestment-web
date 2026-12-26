// Build both views from TNI's existing closing-price series. Dates are UTC days.
export function depressionStory(data){
  const format=n=>Math.round(n).toLocaleString('en-US')
  const day=stamp=>Date.parse(stamp+'T00:00:00Z')/86400000
  const peakDay=day('1929-09-03')
  const peakIndex=data.findIndex(([d])=>d===peakDay)
  if(peakIndex<0)throw Error('Missing 1929 peak')
  const peak=data[peakIndex][1]
  const recovery=data.findIndex(([d,v])=>d>peakDay&&v>=peak)
  if(recovery<0)throw Error('No recovery in Dow history')
  const back=data[recovery][0]
  const sessions=data.slice(peakIndex,recovery)
  const [bottom,low]=sessions.reduce((a,b)=>a[1]<b[1]?a:b)
  const fall=sessions.filter(([d])=>d<=bottom)
  const lastByMonth=new Map()
  for(const [d,v] of sessions)lastByMonth.set(new Date(d*86400000).toISOString().slice(0,7),[d,v])
  // The recovery occurred mid-month. Only include completed months before it.
  lastByMonth.delete(new Date(back*86400000).toISOString().slice(0,7))
  const months=[...lastByMonth.values()]
  const half=months.filter(([,v])=>v<peak/2).length
  const money=v=>'$'+format(10000*v/peak)
  const drop=v=>'−'+(100*(1-v/peak)).toFixed(2)+'%'
  const ink='#0a243d',slate='#3b546b',red='#b52146',green='#006b5b'
  const line=(x1,y1,x2,y2,stroke='#dfe7ed',dash='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="1.3" stroke-dasharray="${dash||'none'}"/>`
  const word=(x,y,value,size=17,color=slate,weight=600,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${value}</text>`
  const num=x=>+x.toFixed(2)
  const dot=(x,y,r=5.2,color=red)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#fff" stroke-width="2"/>`
  const x=d=>num(9+460*(d-peakDay)/(bottom-peakDay))
  const y=v=>num(35+192*(1-v/peak))
  const path=fall.map(([d,v],i)=>(i?'L':'M')+x(d)+' '+y(v)).join('')
  const rally=day('1930-04-17')
  const top=fall.find(([d])=>d===rally)[1]
  const oct=day('1929-10-29')
  const black=fall.find(([d])=>d===oct)[1]
  const chart=`<defs>
    <linearGradient id="wall-street-fall" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#e34262" stop-opacity=".22"/>
      <stop offset="1" stop-color="#e34262" stop-opacity=".01"/>
    </linearGradient>
  </defs>
  ${[0,.25,.5,.75,1].map(t=>line(9,y((1-t)*peak),469,y((1-t)*peak),t===.5?'#b5c7d4':'#dee6ec',t===.5?'5 5':'')).join('')}
  ${[1930,1931,1932].map(yr=>line(x(day(yr+'-01-01')),35,x(day(yr+'-01-01')),227,'#e7edf1')).join('')}
  <path d="${path}L469 227H9Z" fill="url(#wall-street-fall)"/>
  <path d="${path}" fill="none" stroke="#c7284c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
  ${dot(9,35)}${word(7,22,'Sep 1929 peak',17,ink,675)}
  ${line(x(rally),y(top),x(rally),51,'#a04154','3 3')}${dot(x(rally),y(top))}
  ${word(x(rally)+12,53,'April 1930 rally',17,ink,650)}${word(x(rally)+12,75,money(top),19,red,720)}
  ${line(x(oct),y(black),x(oct),168,'#9d425c','3 3')}${dot(x(oct),y(black))}
  ${word(10,188,'Black Tuesday',17,ink,660)}${word(10,209,money(black),19,red,710)}
  ${word(347,121,'50% loss',17,slate,600,'middle')}
  ${line(469,y(low),469,168,'#a04154','3 3')}${dot(469,y(low),6.3)}${word(469,161,money(low),21,red,740,'end')}
  ${word(9,255,'1929')}${word(x(day('1930-07-01')),255,'1930',17,slate,600,'middle')}
  ${word(x(day('1931-07-01')),255,'1931',17,slate,600,'middle')}${word(469,255,'Jul 1932',17,slate,600,'end')}`
  const palette=['#f9d8cd','#f29b8a','#dd4e60','#971443']
  const bins=v=>v>peak*.75?0:v>=peak*.5?1:v>peak*.25?2:3
  const grid=months.map(([d,v])=>{
    const date=new Date(d*86400000)
    const a=49+(date.getUTCFullYear()-1929)*16.3,b=25+date.getUTCMonth()*15
    return `<rect x="${num(a)}" y="${b}" width="14.1" height="12.8" rx="2.8" fill="${palette[bins(v)]}"/>`
  }).join('')
  const map=`${[[0,'Jan'],[3,'Apr'],[6,'Jul'],[9,'Oct'],[11,'Dec']].map(([m,t])=>word(1,37+m*15,t,17)).join('')}
  ${[1929,1935,1940,1945,1950,1954].map(yr=>word(56+(yr-1929)*16.3,16,yr,17,slate,630,yr===1929?'start':yr===1954?'end':'middle')).join('')}
  ${grid}
  ${word(1,245,'Loss (%)',17,ink,660)}
  ${palette.map((p,i)=>`<rect x="${93+i*98}" y="231" width="16" height="16" rx="3" fill="${p}"/>`+word(115+i*98,245,['0–25','25–50','50–75','75+'][i],17,slate,650)).join('')}`
  const plot=(type,body,rows,desc)=>`<div class="crash-plot" role="slider" aria-label="${desc}" tabindex="0" aria-valuemin="0" aria-valuemax="${rows.length-1}" aria-valuenow="${rows.length-1}" aria-describedby="crash-gesture" data-series="${type}">
    <svg viewBox="0 0 480 265" aria-hidden="true" font-family="Arial,sans-serif">${body}<g class="crash-cursor"></g></svg>
  </div>`
  return `<section id="crash-1929" aria-labelledby="crash-1929-title">
    <div class="crash-heading"><h3 id="crash-1929-title">The 1929 stock market crash</h3>
      <a class="crash-original" href="https://tradingninvestment.com/wp-content/uploads/2015/12/Dow-Jones-History-1920-to-1940-r43.jpg" target="_blank" rel="noopener">Original 1929 chart ↗</a>
    </div>
    <span id="crash-gesture" hidden>Move across the line or select a month to inspect the value of $10,000 invested at the peak. Dates are trading days and the change is the percentage from the 1929 high.</span>
    <div class="crash-panels">
      <section id="dow-crash-1929" aria-labelledby="fall-title" data-crash-years="1929–1932" data-title="The 1929 crash turned $10,000 into ${money(low)}">
        <div class="crash-title"><h4 id="fall-title">${format(bottom-peakDay)} days to the low</h4></div>
        <div class="crash-stat">$10,000 <span>→</span> ${money(low)} <em>${drop(low)}</em></div>
        <div class="crash-explain">Invested at the September 1929 peak.</div>
        ${plot('fall',chart,fall,'Daily value of $10,000 invested at the 1929 peak. Use arrow keys to inspect a close.')}
        <div class="crash-readout" aria-hidden="true"><span>Jul 8, 1932</span><b>${money(low)}</b><strong>${drop(low)}</strong></div>
        <div class="crash-export-text" hidden>Sep 3, 1929 to Jul 8, 1932 · Dow ${peak.toFixed(2)} to ${low.toFixed(2)} · ${drop(low)}</div>
      </section>
      <section id="dow-recovery-1929" data-export-caption="From the July 1932 low, it took 8,173 days to recover on November 23, 1954." aria-labelledby="return-title" data-crash-years="1929–1954" data-title="The Dow took 25 years to regain its 1929 high">
        <div class="crash-title"><h4 id="return-title">${format(back-bottom)} more days to recover</h4></div>
        <div class="crash-stat">${half} <span>of</span> ${months.length} <small>months</small></div>
        <div class="crash-explain">ended more than 50% below the 1929 peak.</div>
        ${plot('month',map,months,'Month-end loss from the 1929 peak. Each tile is one month. Use arrows to inspect.')}
        <div class="crash-readout" aria-hidden="true"><span>Oct 29, 1954</span><b>${money(months.at(-1)[1])}</b><strong>${drop(months.at(-1)[1])}</strong></div>
        <div class="crash-export-text" hidden>At ${half} of ${months.length} month-ends, the Dow was below half its peak. Each tile is one month.</div>
      </section>
    </div>
    <div class="crash-caption"><span><b>Nov 23, 1954</b> &nbsp; The Dow regained its 1929 peak after <b>${format(back-peakDay)} days.</b></span><span>Calendar days · Price only · No dividends</span></div>
  </section>`
}
