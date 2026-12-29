import type {IndustryStudy} from '../src/research/industryStudy'
import {cash,day,change} from '../src/research/industryCase'
import brand from '../src/pages/xlf/mc-meta.json' with {type:'json'}

const ink='#10283a',green='#006950',red='#ad392f',blue='#285ba7',paper='#fbf6ea',muted='#526571'
const text=(x:number,y:number,size:number,label:string,color=ink,anchor='start',weight=700,font='Arial, sans-serif')=>
  `<text x="${x}" y="${y}" font-family="${font}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${label}</text>`
const line=(x:number,y:number,x2:number,y2:number,color='#bcc4bc',dash='6 6')=>
  `<path d="M${x} ${y}L${x2} ${y2}" stroke="${color}" stroke-dasharray="${dash}" stroke-width="2"/>`

// Draw each series from the same balances shown in the article.
export function industryCard({symbol,story}:IndustryStudy){
  const {first,pivot,last}=story
  const heading=(s:string)=>text(54,128,58,s,ink,'start',700,'Georgia, serif')
  let chart='',footer='',note=''
  if(symbol==='MU'){
    const {path,price,next}=story
    chart=heading('Micron’s one-day recovery')
    chart+=text(55,174,27,'After 21½ years, MU closed above its 2000 peak for just one session.',muted,'start',500)
    const x=(date:string)=>130+606*(Date.parse(date)-Date.parse(first.date))/(Date.parse(last.date)-Date.parse(first.date))
    const y=(value:number)=>468-0.023*value
    for(const n of [0,2500,5000,7500,10000]){
      chart+=text(115,y(n)+7,20,cash(n),muted,'end',n===10000?700:500)
      chart+=line(130,y(n),736,y(n),n===10000?'#637985':'#dad9ce',n===10000?'7 5':'none')
    }
    const trace=path.map((p,i)=>(i?'L':'M')+x(p.date).toFixed(2)+' '+y(p.priceValue).toFixed(2)).join('')
    chart+='<path d="'+trace+'L736 468H130Z" fill="'+green+'" fill-opacity=".10"/>'
    chart+='<path d="'+trace+'" fill="none" stroke="'+green+'" stroke-width="2.5" stroke-linejoin="round"/>'
    for(const p of [first,pivot,price,last]){
      chart+='<circle cx="'+x(p.date)+'" cy="'+y(p.priceValue)+'" r="6.5" fill="'+(p===pivot?red:green)+'" stroke="'+paper+'" stroke-width="2"/>'
    }
    for(const year of [2000,2004,2008,2012,2016,2020,2024])
      chart+=text(x(year+'-06-01'),503,20,String(year),muted,'middle',500)
    chart+=line(776,212,776,497,'#cecfc0','none')
    for(const [i,p] of [price,next,last].entries()){
      const top=239+i*103
      chart+=text(810,top,23,day(p.date),muted,'start',500)
      chart+=text(810,top+44,40,cash(p.priceValue),p===next?red:green)
      if(i<2)chart+=line(810,top+65,1146,top+65,'#d3d5c9','none')
    }
    footer='$10,000 fell to '+cash(pivot.priceValue)+' before the first recovery.'
    note='Bought '+day(first.date)+'  ·  Excludes dividends, taxes and costs'
  }else if(symbol==='CSCO'){
    const {first,pivot,total,price,real,last,path}=story
    chart=heading('Cisco’s three break-even dates')
    chart+=text(55,174,27,'When did $10,000 invested at the '+day(first.date)+' peak recover?',muted,'start',500)
    const x=(d:string)=>328+526*(Date.parse(d)-Date.parse(first.date))/(Date.parse(last.date)-Date.parse(first.date))
    const lines=[
      ['With dividends','Reinvested','totalValue',total,green],
      ['Price only','No dividends','priceValue',price,blue],
      ['After inflation','Reinvested · CPI-U','realValue',real,'#964a24'],
    ] as const
    for(const [i,[label,detail,key,hit,color]] of lines.entries()){
      const y=222+100*i
      chart+=text(54,y+25,28,label,ink)+text(55,y+54,21,detail,muted,'start',500)
      chart+=line(328,y,855,y,'#a2aaa6','5 5')
      let trace='',pen='M'
      for(const point of path){
        if(point.date>hit.date)break
        const value=point[key]
        if(value===null){pen='M';continue}
        trace+=pen+x(point.date).toFixed(1)+' '+(y+72*(1-value/10000)).toFixed(1)
        pen='L'
      }
      chart+='<path d="'+trace+'" fill="none" stroke="'+color+'" stroke-width="2.7" stroke-linejoin="round"/>'
      chart+='<circle cx="'+x(hit.date)+'" cy="'+(y+72*(1-hit[key]!/10000))+'" r="7" stroke="'+paper+'" stroke-width="2" fill="'+color+'"/>'
      chart+=text(1145,y+23,31,day(hit.date),color,'end')
      const years=(Date.parse(hit.date)-Date.parse(first.date))/(365.2425*86400000)
      chart+=text(1145,y+54,23,years.toFixed(1)+' years',muted,'end',500)
    }
    footer='At the 2002 low, $10,000 had fallen to '+cash(pivot.priceValue)+'.'
    note='First close back at $10,000  ·  Monthly CPI-U  ·  Before taxes and costs'
  }else if(symbol==='KO'){
    const {path}=story
    const x=(date:string)=>126+723*(Date.parse(date)-Date.parse(first.date))/(Date.parse(last.date)-Date.parse(first.date))
    const y=(v:number)=>478-0.016*(v-2000)
    chart=heading('20 years of Coca-Cola dividends')
    chart+=text(55,176,27,'$10,000 invested at the '+day(first.date)+' high and held through '+day(last.date),muted,'start',500)
    for(const n of [5000,10000,15000]){
      chart+=text(107,y(n)+8,22,'$'+n/1000+'k',muted,'end',n===10000?700:500)
      chart+=line(126,y(n),849,y(n),n===10000?'#75838d':'#d1d5cc',n===10000?'7 5':'none')
    }
    for(const year of [1998,2003,2008,2013,2018]){
      chart+=text(x(year+'-07-14'),506,22,String(year),muted,'middle',500)
    }
    const dot=(cx:number,cy:number,color:string)=>'<circle cx="'+cx+'" cy="'+cy+'" r="7" fill="'+color+'" stroke="'+paper+'" stroke-width="3"/>'
    const trace=(key:'totalValue'|'priceValue')=>path.map(p=>x(p.date).toFixed(1)+' '+y(p[key]).toFixed(1))
    const total=trace('totalValue'),prices=trace('priceValue')
    chart+='<path fill="#cde6d9" d="M'+total.join('L')+'L'+prices.slice().reverse().join('L')+'Z"/>'
    for(const [label,points,value,color,top] of [
      ['Dividends reinvested',total,last.totalValue,green,222],
      ['Price only',prices,last.priceValue,blue,351],
    ] as const){
      chart+='<path d="M'+points.join('L')+'" stroke="'+color+'" stroke-width="3.3" fill="none" stroke-linejoin="round"/>'
      chart+=line(849,y(value),883,top+13,color,'none')+dot(849,y(value),color)
      chart+=text(896,top,24,label,color)+text(896,top+46,43,cash(value),color)
    }
    const px=x(pivot.date),py=y(pivot.totalValue)
    chart+=line(px,py,px,281,green,'none')+dot(px,py,green)
    chart+='<rect x="318" y="250" width="265" height="33" fill="'+paper+'"/>'
    chart+=text(px-8,241,24,'Back to $10,000',green,'end')+text(px-8,272,22,'with dividends reinvested',green,'end',500)
    chart+=text(px-8,303,20,day(pivot.date),muted,'end',500)
    footer='Price gain  +'+change(last.priceValue)+'     ·     Total return  +'+change(last.totalValue)
    note='Cumulative returns  ·  Before taxes and trading costs'
  }else if(symbol==='META'){
    const {path}=story
    const elapsed=(date:string)=>(Date.parse(date)-Date.parse(first.date))/86400000
    const days=elapsed(last.date)
    const x=(date:string)=>147+638*elapsed(date)/days
    const y=(amount:number)=>467-amount*0.023
    chart='<g transform="translate(844 18) scale(.72)">'+brand.logo+'</g>'
    chart+=heading('Meta’s '+days+' days back to $10,000')
    chart+=text(54,173,26,'Three $10,000 investments from '+day(first.date)+' to '+day(last.date),muted,'start',500)
    for(const amount of [0,2500,5000,7500,10000]){
      chart+=line(147,y(amount),785,y(amount),amount===10000?'#80948b':'#d9d7cc',amount===10000?'6 5':'none')
      chart+=text(130,y(amount)+7,21,cash(amount),muted,'end',500)
    }
    const dot=(cx:number,cy:number,c:string)=>'<circle cx="'+cx+'" cy="'+cy+'" r="7" fill="'+c+'" stroke="'+paper+'" stroke-width="3"/>'
    const series=[['SPY','marketValue',blue],['XLC','sectorValue','#95622c'],['META','totalValue',green]] as const
    for(const [label,key,color] of series){
      const trace=path.map((p,i)=>(i?'L':'M')+x(p.date).toFixed(1)+' '+y(p[key]).toFixed(1)).join('')
      chart+='<path d="'+trace+'" stroke="'+color+'" fill="none" stroke-linejoin="round" stroke-width="'+(label==='META'?4.5:2.7)+'"/>'
      chart+=dot(785,y(last[key]),color)
    }
    const lowX=x(pivot.date),lowY=y(pivot.totalValue)
    chart+=dot(lowX,lowY,red)+line(lowX-6,lowY,lowX-102,lowY,red,'none')
    chart+=text(lowX-110,lowY+9,30,cash(pivot.totalValue),red,'end')
    chart+=text(lowX-110,lowY+36,19,day(pivot.date),red,'end',500)
    for(const [date,label,anchor] of [[first.date,'Sep 2021','start'],['2022-07-01','Jul 2022','middle'],['2023-04-03','Apr 2023','middle'],[last.date,'Jan 2024','end']]){
      chart+=text(x(date),503,20,label,muted,anchor,500)
    }
    chart+=line(827,202,827,497,'#c8c3b5','none')
    chart+=text(863,226,20,'AT META’S RECOVERY',muted)
    for(const [i,[label,key,color]] of [series[0],series[2],series[1]].entries()){
      const top=284+i*77
      chart+=line(862,top-9,889,top-9,color,'none')+text(902,top,23,label,color)+text(1146,top,32,cash(last[key]),ink,'end')
    }
    chart+=text(863,490,19,'Dividends reinvested',muted,'start',500)
    footer='After losing '+(100*(1-pivot.price/first.price)).toFixed(2)+'%, Meta needed a '+(100*(first.price/pivot.price-1)).toFixed(2)+'% gain to break even.'
    note='First closing recovery  ·  Calendar days from peak  ·  Before costs and taxes'
  }else if(symbol==='AVGO'){
    const {path,pivot,last}=story
    const x=(d:string)=>140+695*(Date.parse(d)-Date.parse(first.date))/(Date.parse(last.date)-Date.parse(first.date))
    const y=(v:number)=>472-v*0.00066
    const five=x(pivot.date)
    chart=text(54,126,55,'Broadcom vs. SMH after the merger',ink,'start',700,'Georgia, serif')
    chart+=text(55,172,27,'Growth of $10,000 from '+day(first.date)+' to '+day(last.date),muted,'start',500)
    for(const level of [0,100000,200000,300000,400000]){
      chart+=text(124,y(level)+7,21,level?'$'+level/1000+'k':'$0',muted,'end',500)
      chart+=line(140,y(level),835,y(level),'#d5d6cb','none')
    }
    for(let year=2016;year<=2026;year+=2)chart+=text(x(year+'-02-01'),506,21,String(year),muted,'middle',500)
    chart+=line(five,211,five,472,'#879792')
    const dot=(cx:number,cy:number,color:string)=>'<circle cx="'+cx+'" cy="'+cy+'" r="6.5" fill="'+color+'" stroke="'+paper+'" stroke-width="2.4"/>'
    for(const [label,key,color] of [['SPY','marketValue','#986337'],['SMH','sectorValue',blue],['AVGO','totalValue',green]] as const){
      const trace=path.map((p,i)=>(i?'L':'M')+x(p.date).toFixed(1)+' '+y(p[key]).toFixed(1)).join('')
      chart+='<path d="'+trace+'" stroke="'+color+'" stroke-width="3.6" fill="none" stroke-linejoin="round"/>'
      const v=y(last[key])
      chart+=line(835,v,868,v,color,'none')+dot(835,v,color)
      chart+=text(884,v+9,26,label,color)+text(1148,v+10,33,cash(last[key]),color,'end')
    }
    chart+='<rect x="159" y="228" width="303" height="154" rx="12" fill="'+paper+'" stroke="#c2c9c0" stroke-width="1.5"/>'
    chart+=text(181,265,21,'AFTER FIVE YEARS',muted)
    chart+=text(181,313,25,'SMH',blue)+text(441,313,31,cash(pivot.sectorValue),blue,'end')
    chart+=text(181,356,25,'AVGO',green)+text(441,356,31,cash(pivot.totalValue),green,'end')
    chart+=text(884,215,21,'AFTER TEN YEARS',muted)
    footer='SMH led at five years. Broadcom led at ten.'
    note='Dividends reinvested  ·  No taxes or trading costs'
  }else if(symbol==='HD'||symbol==='DIS'||symbol==='V'){
    const hd=symbol==='HD',visa=symbol==='V'
    const {path,last}=story
    const x=(date:string)=>132+748*(Date.parse(date)-Date.parse(first.date))/(Date.parse(last.date)-Date.parse(first.date))
    const y=(v:number)=>477-(visa?0.00265:hd?0.012:0.0132)*v
    chart=heading(visa?'Visa’s first decade on the market':hd?'Home Depot after the 2007 peak':'Disney trailed SPY by '+cash(last.marketValue-last.totalValue))
    chart+=text(55,176,27,visa?'$10,000 invested at the first close on '+day(first.date)+' and held to '+day(last.date):hd?'$10,000 invested at the S&amp;P 500 peak on '+day(first.date)+' and held to '+day(last.date):'$10,000 invested at Disney’s '+day(first.date)+' high and held through '+day(last.date),muted,'start',500)
    for(const n of visa?[10000,30000,50000,70000,90000]:[5000,10000,15000,20000]){
      chart+=text(115,y(n)+8,22,'$'+n/1000+'k',muted,'end',n===10000?700:500)
      chart+=line(132,y(n),880,y(n),n===10000?'#75838d':'#d1d5cc',n===10000?'7 5':'none')
    }
    for(let year=Number(first.date.slice(0,4));year<=Number(last.date.slice(0,4));year+=visa?2:1){
      const at=x(year+first.date.slice(4))
      chart+=text(at,506,21,String(year),muted,'middle',500)
    }
    const dot=(cx:number,cy:number,color:string)=>'<circle cx="'+cx+'" cy="'+cy+'" r="7" fill="'+color+'" stroke="'+paper+'" stroke-width="3"/>'
    const series=visa?[
      ['XLF','sectorValue',red,465],['SPY','marketValue',blue,401],['Visa','totalValue',green,230],
    ] as const:hd?[
      ['SPY','marketValue',red,376],['XHB','sectorValue',blue,322],['HD','totalValue',green,225],
    ] as const:[
      ['SPY','marketValue',green,222],['XLC','sectorValue',blue,273],['DIS','totalValue',red,409],
    ] as const
    for(const [name,key,color,label] of series){
      const d=path.map((pt,i)=>(i?'L':'M')+x(pt.date).toFixed(1)+' '+y(pt[key]).toFixed(1)).join('')
      chart+='<path d="'+d+'" stroke="'+color+'" stroke-width="3.7" fill="none" stroke-linejoin="round"/>'
      chart+=line(880,y(last[key]),913,label,color,'none')+dot(880,y(last[key]),color)
      chart+=text(927,label+10,28,name,color)+text(1147,label+11,35,cash(last[key]),color,'end')
    }
    const px=x(pivot.date),py=y(pivot.totalValue)
    const marker=hd||visa?green:red
    if(visa){
      chart+=line(px,py,px,336,green,'none')+dot(px,py,green)
      chart+=text(px-8,282,23,'Visa after one year',ink)+text(px-8,321,36,cash(pivot.totalValue),green)
    }else{
      chart+=line(px,py,px,448,marker,'none')+dot(px,py,marker)
      chart+=text(px,470,23,(hd?'Mar 2009  ·  HD ':'Oct 2023 low  ·  ')+cash(pivot.totalValue),marker,'middle')
    }
    footer=visa?'Visa turned $10,000 into '+cash(last.totalValue)+' in ten years.':hd?'HD gained '+change(last.totalValue)+' in five years. SPY gained '+change(last.marketValue)+'.':'Five years later, Disney was still down '+((1-last.totalValue/10000)*100).toFixed(1)+'%.'
    note='Dividends reinvested  ·  No taxes or trading costs'
  }else if(symbol==='UNH'){
    const {pivot}=story
    const vals=[['SPY','S&amp;P 500',pivot.marketValue,green],['XLV','Health care',pivot.sectorValue,blue],['UNH','UnitedHealth',pivot.totalValue,red]] as const
    chart=heading('UnitedHealth vs. health care')+text(55,176,26,'$10,000 invested from '+day(first.date)+' to '+day(pivot.date),muted,'start',500)
    const scale=0.0605,left=302,initial=left+scale*10000
    chart+=line(initial,212,initial,317,ink)+line(initial,382,initial,483,ink)
    chart+=text(initial,205,19,'$10,000',muted,'middle')
    vals.forEach(([ticker,label,value,color],i)=>{
      const y=223+95*i,x=left+value*scale
      chart+=text(55,y+29,32,ticker,color)+text(55,y+58,23,label,muted,'start',500)+
        `<rect x="${left}" y="${y}" width="${value*scale}" height="62" rx="6" fill="${color}"/>`+
        text(x+15,y+44,40,cash(value),color)
    })
    footer='The sector fund finished '+cash(pivot.sectorValue-pivot.totalValue)+' ahead of UNH.'
    note='UNH closing high in 2024 to closing low in 2025  ·  Dividends reinvested'
  }else{
    const {delay}=story
    const days=(date:string)=>(Date.parse(date)-Date.parse(first.date))/86400000
    const full=days(last.date),early=days(pivot.date)
    const end=54+1092*early/full
    const label=(v:number)=>v.toLocaleString('en-US')+' days'
    const bar=(y:number,w:number,t:string,color:string)=>
      `<rect x="54" y="${y}" width="${w}" height="62" rx="6" fill="${color}"/>`+
      text(76,y+43,32,t,'white')
    chart=heading('When did Chevron break even?')
    chart+=text(54,175,27,'Time to recover $10,000 invested at the '+day(first.date)+' high',muted,'start',500)
    chart+=text(54,244,31,'Dividends reinvested',green)
    chart+=bar(264,end-54,label(early),green)+text(end-22,303,24,day(pivot.date),'white','end',500)
    const mid=(end+1146)/2
    chart+=line(end+21,295,mid-178,295,green,'none')+line(mid+178,295,1143,295,green,'none')
    chart+=`<path d="M${end+32} 285l-11 10 11 10 M1143 284v22" fill="none" stroke="${green}" stroke-width="3"/>`
    chart+=text(mid,306,33,label(delay)+' sooner',green,'middle')
    chart+=text(54,396,31,'Share price alone',blue)
    chart+=bar(416,1092,label(full),blue)+text(1124,455,24,day(last.date),'white','end',500)
    footer='By '+day(last.date)+', reinvesting dividends was worth '+cash(last.totalValue-last.priceValue)+' more.'
    note='First closing value at or above $10,000  ·  Calendar days'
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="${paper}"/>
    ${text(54,53,24,symbol+'   /   STOCK RESEARCH',green)}${text(1146,53,25,'TradingNInvestment',ink,'end')}
    ${chart}${line(54,529,1146,529,'#c8c3b5','none')}
    ${text(600,574,symbol==='CVX'?29:34,footer,ink,'middle')}
    ${text(600,610,20,note+'  ·  Yahoo Finance closes',muted,'middle',500)}
  </svg>`
}
