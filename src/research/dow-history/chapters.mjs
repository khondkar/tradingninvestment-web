// Four chapter charts. All prices and the existing bars share the Dow archive.
const DAY=86400000
const number=n=>Math.round(n).toLocaleString('en-US')
const money=n=>'$'+number(n)
const text=(x,y,t,size=19,color='#34536a',anchor='start',weight=620)=>
  `<text x="${x}" y="${y}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" font-size="${size}">${t}</text>`
const stroke=(x,y,x2,y2,col='#dfe8ed',dash='none')=>
  `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="1.4" stroke-dasharray="${dash}"/>`
const ink='#0b2944',teal='#007360',red='#bd2347',blue='#1a5ba6'
const round=x=>Math.round(x*10)/10
const series=[
  ['boom-1921','roaring-twenties','1920-01-02','1929-09-03','1920–1929','Growth of $10,000','The Roaring Twenties in the Dow','A $10,000 investment fell to $5,959 before reaching $35,547.','Shading marks U.S. recessions using NBER dates.'],
  ['october-1929','october-1929-daily','1929-10-01','1929-10-31','October 1929','Dow close by session','The October 1929 stock market crash','The Dow fell 23.05% across Black Monday and Black Tuesday.','Each step connects two closing prices. Green shows a gain and red shows a loss.'],
  ['rally-1930','1930-rally-and-crash','1929-11-13','1932-07-08','1929–1932','Dow close','The rally before the 1932 low','A 48% rebound gave way to an 85.98% drop from April 1930.','Daily Dow closes from November 13, 1929 through July 8, 1932.'],
  ['rally-1937','1932-1940-recovery','1932-07-08','1940-12-31','1932–1940','Share of the 1929 high','How far did the Dow recover?','In March 1937, the Dow reached just 51% of its 1929 peak.','The dashed line marks the September 3, 1929 close of 381.17.']
]
const decisions=[
 ['1921-08-24','Aug 1921','Market low','The U.S. recession ended in July. The Dow bottomed a month later at 63.90, down 40.4% from the start of 1920.','NBER','https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions'],
 ['1924-11-11','Nov 1924','Back to even','The Dow closed at 107.58, back above its January 1920 starting level. The Fed had bought securities that year to lower rates.','Federal Reserve History','https://www.federalreservehistory.org/essays/feds-formative-years'],
 ['1927-12-19','Dec 1927','Dow 200','The Dow closed above 200 for the first time at 200.93. It had more than tripled from its 1921 low.','TNI daily closes','#method'],
 ['1928-10-01','Oct 1928','30 stocks','The Dow expanded from 20 to 30 stocks. The new average closed at 240.01 on its first day.','MeasuringWorth','https://www.measuringworth.com/datasets/DJA/index.php'],
 ['1929-08-30','Aug 1929','Fed at 6%','The New York Fed raised its discount rate to 6% in August. The Dow ended the month within one point of its September peak.','Federal Reserve History','https://www.federalreservehistory.org/essays/stock-market-crash-of-1929'],
 ['1929-09-03','Sep 1929','The peak','The Dow closed at 381.17. It took another 25 years to close above this level again.','TNI daily closes','#method']
]
function events(){
  const controls=decisions.map(([date,month,title],i)=>
    `<button type="button" data-boom-day="${date}" aria-pressed="${i===0}" aria-controls="boom-fact-${i}"><span>${month}</span><b>${title}</b></button>`).join('')
  const stories=decisions.map(([,,,fact,source,url],i)=>
    `<div id="boom-fact-${i}"${i?' hidden':''}>${fact} <a href="${url}"${url.startsWith('https')?' target="_blank" rel="noopener"':''}>${source}${url.startsWith('https')?' ↗':''}</a></div>`).join('')
  return `<section class="boom-history" aria-label="Roaring Twenties events">
    <div class="boom-days" role="group" aria-label="Select a milestone to see its Dow close">${controls}</div>
    <div class="boom-note" aria-live="polite">${stories}</div>
  </section>`
}
export function addChapterPlots(html,data){
  const daily=data.map(([d,v],i)=>({d,v,prev:data[i-1]?.[1],iso:new Date(d*DAY).toISOString().slice(0,10)}))
  const all=new Map(daily.map(r=>[r.iso,r]))
  const high=all.get('1929-09-03').v
  const start=all.get('1920-01-02').v
  for(const [key,slug,from,to,years,heading,title,caption,more] of series){
    const rows=daily.filter(r=>r.iso>=from&&r.iso<=to)
    const count=rows.length,first=rows[0],last=rows.at(-1)
    if(first.iso!==from||last.iso!==to)throw Error('Missing chart endpoints '+key)
    const boom=key==='boom-1921',oct=key==='october-1929',rally=key==='rally-1930'
    const x=d=>round(11+518*(d-first.d)/(last.d-first.d))
    const y=v=>round(185-152*(boom?(v-40)/350:oct?(v-220)/140:rally?(v-30)/280:v/high))
    const cx=(r,i)=>oct?20+20*i:x(r.d)
    const dot=(xx,yy,color)=>`<circle cx="${xx}" cy="${yy}" r="5.8" fill="${color}" stroke="white" stroke-width="2.1"/>`
    const label=(iso,desc,lx,ly,color=ink,align='middle')=>{
      const r=all.get(iso),xx=cx(r,rows.indexOf(r)),yy=y(r.v)
      return stroke(xx,yy,lx,ly+(yy>ly?6:-17),'#7591a5','3 3')+dot(xx,yy,color)+text(lx,ly,desc,20,color,align,710)
    }
    const axis=(yr,pos,align='middle')=>text(pos,217,yr,18,'#34546b',align)
    let content=''
    if(boom){
      for(const [lo,hi] of [['1920-01-02','1921-07-31'],['1923-05-01','1924-07-31'],['1926-10-01','1927-11-30'],['1929-08-01',to]]){
        const a=x(Date.parse(lo)/DAY),b=x(Date.parse(hi)/DAY)
        content+=`<rect x="${a}" y="24" width="${round(b-a)}" height="164" fill="#e8eef4"/>`
      }
    }
    for(const v of boom?[107.23,200,300]:oct?[230,270,310,350]:rally?[50,100,150,first.v,250,300]:[high*.25,high*.5,high*.75,high]){
      const ref=boom&&v===start||v===high||rally&&v===first.v
      content+=stroke(10,y(v),531,y(v),ref?'#8ca2b5':'#e1e9ee',ref?'5 5':'none')
    }
    const area=(values,color,id,base=188)=>{
      const path=values.map((r,j)=>(j?'L':'M')+x(r.d)+' '+y(r.v)).join('')
      const fill=slug+'-ink-'+id
      return `<defs><linearGradient id="${fill}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${color}" stop-opacity=".20"/><stop offset="1" stop-color="${color}" stop-opacity=".02"/></linearGradient></defs><path d="${path}V${base}H${x(values[0].d)}Z" fill="url(#${fill})"/><path d="${path}" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    }
    if(boom){
      content+=area(rows,teal,0)
      const low=all.get('1921-08-24')
      content+=stroke(x(low.d),y(low.v),111,106,'#8296a8','3 3')
      for(const [iso] of decisions){
        const r=all.get(iso)
        content+=dot(x(r.d),y(r.v),r===low?red:teal)
      }
      content+=text(111,78,'1921 low',18,ink,'middle')+text(111,101,money(10000*low.v/start),21,red,'middle',730)
      content+=text(524,20,'$35,547',21,teal,'end',730)
      content+=text(244,62,'Dow 200',19,ink)+stroke(331,59,x(all.get('1927-12-19').d)-4,y(200)-5,'#8095a6','4 3')
      content+=axis('1920',10,'start')+axis('1923',x(all.get('1923-01-02').d))+axis('1926',x(all.get('1926-01-02').d))+axis('1929',530,'end')
    }else if(oct){
      content+=`<rect x="451" y="22" width="38" height="167" rx="5" fill="#fce8ed"/>`
      rows.forEach((r,i)=>{
        const a=y(r.prev),b=y(r.v),xx=cx(r,i)
        if(i)content+=stroke(xx-13,a,xx-7,a,'#8ba0b1')
        content+=`<rect x="${xx-7}" y="${Math.min(a,b)}" width="14" height="${Math.max(2,Math.abs(a-b))}" rx="2.4" fill="${r.v>=r.prev?teal:'#ce3654'}"/>`
      })
      content+=text(12,22,'342.57',18,ink)+text(470,17,'Oct 28–29',18,red,'middle',700)
      content+=label('1929-10-24','Black Thursday',277,129,red)
      content+=text(413,181,'230.07',20,red,'end',720)+stroke(420,y(all.get('1929-10-29').v),468,y(all.get('1929-10-29').v),'#7591a5','3 3')+dot(480,y(all.get('1929-10-29').v),red)
      content+=axis('Oct 1',10,'start')+axis('Oct 10',cx(null,8))+axis('Oct 21',cx(null,17))+axis('Oct 31',530,'end')
    }else if(rally){
      const j=rows.indexOf(all.get('1930-04-17'))
      content+=area(rows.slice(0,j+1),teal,0)+area(rows.slice(j),red,1)
      content+=dot(11,y(first.v),teal)+text(12,y(first.v)+25,'198.69',18,ink)
      content+=dot(x(rows[j].d),y(rows[j].v),teal)+text(x(rows[j].d),23,'294.07',21,teal,'middle',730)
      content+=label('1932-07-08','41.22',524,136,red,'end')
      content+=axis('Nov 1929',11,'start')+axis('1930',151)+axis('1931',311)+axis('Jul 1932',530,'end')
    }else{
      content+=area(rows,blue,0)
      content+=text(12,23,'1929 peak',18,ink)+text(531,23,'381.17',19,ink,'end',710)
      content+=label('1937-03-10','51% of peak',266,71,teal)
      content+=label('1938-03-31','1938 low',397,96,red)
      content+=dot(529,y(last.v),blue)+text(529,y(last.v)-16,'34%',20,blue,'end',725)
      content+=axis('1932',11,'start')+axis('1935',172)+axis('1938',355)+axis('1940',530,'end')
    }
    const hint=boom?'Shaded bands mark U.S. recessions.':oct?'Daily change from the previous close.':rally?'Green to the rally high, red from there.':'The dashed line marks the 1929 high.'
    const marker=boom?'1921-08-24':oct?'1929-10-29':rally?'1930-04-17':'1937-03-10'
    const init=rows.indexOf(all.get(marker))
    const fig=`<figure class="chapter-plot" id="chapter-${slug}" data-plot-kind="${key}" data-first-date="${from}" data-last-date="${to}" data-chart-years="${years}" data-chart-name="${title}" data-deck="${caption}" data-fact="${more}">
      <figcaption><b>${heading}</b></figcaption>
      <div role="slider" class="chapter-line" aria-label="${title}. Use the arrow keys to inspect each close." aria-valuemin="0" aria-valuemax="${count-1}" aria-valuenow="${init}" tabindex="0">
        <svg viewBox="0 0 540 227" aria-hidden="true" font-family="Arial,sans-serif">${content}<g class="crash-cursor"></g></svg>
      </div>
      <div class="chapter-read" aria-hidden="true"><span></span><b></b><strong></strong></div>
      <div class="chapter-hint">${hint}</div>
    </figure>`
    const tag='<section class="story-chapter" aria-labelledby="'+key+'"'
    const i=html.indexOf(tag),j=html.indexOf('</section>',i)
    if(i<0||j<0)throw Error('Missing chapter '+key)
    html=html.slice(0,i)+html.slice(i,j).replace('class="story-chapter"','class="story-chapter chapter-with-chart"')+fig+(boom?events():'')+html.slice(j)
  }
  return html
}
