import fs from 'node:fs'

const logo=fs.readFileSync(new URL('../../public/favicon.svg',import.meta.url),'utf8')
  .split('viewBox="0 0 64 64">')[1].split('</svg>')[0].replace(/<!--.*?-->/gs,'').replace(/\s+/g,' ')
const ink='#0b263c',muted='#405b70',green='#007563',red='#c44b35',line='#c6d9da'
const pct=s=>(100*s.higher/s.weeks).toFixed(1)+'%'
const f=n=>+n.toFixed(2)
const dot=(x,y,r,c)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"/>`
const text=(x,y,value,size,weight=400,color=ink,anchor='start',extra='')=>
  `<text x="${f(x)}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" ${extra}>${value}</text>`
const rule=(x,y,w,c=line)=>`<path d="M${f(x)} ${y}h${f(w)}" stroke="${c}" stroke-width="1.5"/>`

// Each dot represents exactly one observation. Allocate the rounding remainder
// to the outer track so both tracks together match the published numerator.
function ring(s,x,y,r,mobile){
  let marks='',remaining=s.higher
  const tracks=s.weeks>60 ? [Math.round(s.weeks*.47),s.weeks-Math.round(s.weeks*.47)] : [s.weeks]
  tracks.forEach((n,k)=>{
    const higher=k===tracks.length-1?remaining:Math.round(n*s.higher/s.weeks)
    remaining-=higher
    const radius=r*(tracks.length===1?.842:k===0?.792:.897)
    for(let i=0;i<n;i++){
      const a=2*Math.PI*(i+.5)/n
      marks+=dot(x+radius*Math.sin(a),y-radius*Math.cos(a),radius*Math.PI*.81/n,i<higher?green:red)
    }
  })
  const arc=(start,end,color)=>{
    const point=t=>f(x+r*Math.sin(t))+' '+f(y-r*Math.cos(t))
    return `<path d="M${point(start)} A${r} ${r} 0 ${+(end-start>Math.PI)} 1 ${point(end)}" fill="none" stroke="${color}" stroke-width="${mobile?3:4}"/>`
  }
  const split=2*Math.PI*s.higher/s.weeks
  return `<g data-weeks="${s.weeks}">`+marks+arc(.019,split-.019,green)+arc(split+.019,Math.PI*2-.019,red)
    +text(x,y+(mobile?0:4),pct(s),mobile?35:53,700,ink,'middle','letter-spacing="-1.5"')
    +text(x,y+(mobile?30:44),s.higher+' of '+s.weeks,mobile?22:26,600,muted,'middle')+'</g>'
}

function timeline({groups,agreement},x,y,w,mobile){
  const gap=mobile?18:24,step=(w-gap*(groups.length-1))/agreement.weeks
  let content=''
  for(const {year,rows} of groups){
    rows.forEach(({higher},i)=>{content+=dot(x+step*(i+.5),y,step*.39,higher?green:red)})
    const span=step*rows.length
    content+=rule(x+2,y+19,span-4,'#9abdb8')+text(x+span/2,y+48,year,21,600,muted,'middle')
    x+=span+gap
  }
  return `<g data-series="unanimous">${content}</g>`
}

// The page, copyable embeds and high-resolution downloads share this artwork.
export function renderSignals(data,mobile,title){
  const {signals,agreement:a,all,declineYear}=data
  const [W,H,L,id]=mobile?[620,933,22,'bearish-mobile']:[1200,855,46,'bearish-wide']
  const R=W-L,M=W/2
  const heading='font-family="Georgia, Times New Roman, serif" letter-spacing="-0.8"'
  const badge=logo.replace(/(id="|url\(#)/g,'$1'+id+'-')
  const brand=mobile?37:44
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" id="${id}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif" aria-hidden="true">
    <rect width="${W}" height="${H}" fill="#fcfefd"/>
    <g transform="translate(${R-(mobile?224:273)} ${mobile?17:19}) scale(${brand/64})">${badge}</g>`
  svg+=text(R,mobile?43:50,'TradingNInvestment',mobile?18:22,700,ink,'end')
  svg+=text(L,mobile?43:50,'S&amp;P 500  /  INVESTOR SENTIMENT',mobile?18:22,700,green,'start','letter-spacing="0.8"')
  svg+=rule(L,mobile?70:82,R-L)
  if(mobile){
    svg+=text(L,120,'How often did stocks rise',43,700,ink,'start',heading)
    svg+=text(L,168,'after a bearish signal?',43,700,ink,'start',heading)
    svg+=text(L,214,'Each dot is a bearish week. Six months later',25,400,muted)
  }else{
    svg+=text(L,149,title,46,700,ink,'start',heading)
    svg+=text(L,199,'Each dot is a bearish week. Six months later, the S&amp;P 500 was',24,400,muted)
  }
  const keyX=mobile?L+9:R-270,keyY=mobile?257:199
  svg+=dot(keyX,keyY-8,8,green)+text(keyX+18,keyY,mobile?'S&amp;P 500 higher':'Higher',24,700,green)
  svg+=dot(keyX+(mobile?270:154),keyY-8,8,red)+text(keyX+(mobile?288:172),keyY,mobile?'S&amp;P 500 lower':'Lower',24,700,'#ae3926')
  signals.forEach((s,i)=>{
    const x=M+(i-1)*(mobile?202:379)
    svg+=text(x,mobile?318:260,i===2&&!mobile?'CNN Fear &amp; Greed¹':s.name,mobile?24:27,700,ink,'middle')
    svg+=ring(s,x,mobile?433:423,mobile?89:139,mobile)
  })
  const top=mobile?555:598
  svg+=`<rect x="0" y="${top}" width="${W}" height="${mobile?241:150}" fill="#e9f5f2"/>`
  svg+=text(L,top+(mobile?42:36),'When all three were bearish',mobile?28:24,700)
  svg+=text(L,top+(mobile?105:91),pct(a),mobile?56:50,700,green,'start','letter-spacing="-1.6"')
  svg+=text(L+(mobile?178:159),top+(mobile?99:86),a.higher+' of '+a.weeks+' rose',mobile?27:23,700)
  const story=`All ${a.lower} declines followed ${declineYear} signals.`
  if(mobile){
    svg+=text(L,top+148,story,25,700)
    svg+=timeline(data,L,top+177,R-L,true)
  }else{
    svg+='<path d="M454 621v104" stroke="#a8cbc4" stroke-width="1.5"/>'
    svg+=text(L,top+127,`vs. ${pct(all)} for all ${all.weeks} weeks`,22,500,muted)
    svg+=text(498,top+42,story,24,700)
    svg+=timeline(data,496,top+75,R-496,false)
  }
  if(mobile){
    svg+=text(L,838,`Full sample · ${all.higher} of ${all.weeks} ended higher (${pct(all)})`,23,700)
    svg+=text(L,875,'Feb 2021 – Mar 2026  ·  CNN fear counted as bearish.',22,400,muted)
    svg+=text(L,907,'Weeks can repeat across rings. Periods overlap.',22,400,muted)
  }else{
    svg+=text(L,790,`Full sample · The S&amp;P 500 rose in ${all.higher} of ${all.weeks} six-month periods.`,24,700)
    svg+=text(R,790,'Feb 2021 – Mar 2026',22,600,muted,'end')
    svg+=text(L,828,'¹ TNI counted CNN fear as bearish. Core estimates the AAII spread. Weeks can repeat across rings. Periods overlap.',19,400,muted)
  }
  return svg+'</svg>'
}
