import {declines,extraDays,count} from '../src/research/nvdaDrawdowns'

export function nvdaCard(){
  const navy='#10283a', teal='#006950', muted='#506470', rust='#b44b33', paper='#fbf6ea'
  const text=(x:number,y:number,size:number,label:string,color=navy,weight=700,anchor='start',font='Arial, sans-serif')=>
    `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${color}">${label}</text>`
  const bar=(x:number,y:number,w:number,color:string)=>
    `<rect x="${x}" y="${y}" width="${w}" height="46" rx="6" fill="${color}"/>`
  const scale=728/Math.max(...declines.map(d=>d.elapsed))
  const [early,crisis]=declines
  const rows=declines.map((d,i)=>{
    const y=239+94*i
    const x=249
    return text(54,y+15,30,d.year+' peak')+text(54,y+47,24,'−'+d.drop+'%',rust)+
      bar(x,y,d.elapsed*scale,teal)+bar(x,y,d.down*scale,rust)+
      text(x+scale*d.elapsed+18,y+34,29,count(d.elapsed)+' days')
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="${paper}"/>
    ${text(54,53,24,'NVDA   /   STOCK RESEARCH',teal)}${text(1146,53,25,'TradingNInvestment',navy,700,'end')}
    ${text(54,130,56,'How long did NVIDIA take to recover?',navy,700,'start','Georgia, serif')}
    ${text(55,184,25,'Calendar days from peak to break-even',muted,500)}
    <circle cx="634" cy="176" r="10" fill="${rust}"/>${text(654,184,23,'Peak to low',rust)}
    <circle cx="842" cy="176" r="10" fill="${teal}"/>${text(862,184,23,'Low to recovery',teal)}
    ${rows}
    <path d="M54 514H1146" stroke="#c8c3b5" stroke-width="2"/>
    ${text(600,562,30,'Buyers at the '+crisis.year+' peak waited '+count(extraDays)+' days longer than in '+early.year+'.',navy,700,'middle')}
    ${text(600,606,21,'NVDA   ·   Split-adjusted closes, excluding dividends   ·   Yahoo Finance',muted,500,'middle')}
  </svg>`
}
