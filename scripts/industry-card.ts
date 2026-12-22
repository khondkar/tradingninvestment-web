import type {IndustryStudy} from '../src/research/industryStudy'
import {cash,day} from '../src/research/industryCase'

const ink='#10283a',green='#006950',red='#ad392f',blue='#285ba7',paper='#fbf6ea',muted='#526571'
const text=(x:number,y:number,size:number,label:string,color=ink,anchor='start',weight=700,font='Arial, sans-serif')=>
  `<text x="${x}" y="${y}" font-family="${font}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${label}</text>`
const line=(x:number,y:number,x2:number,y2:number,color='#bcc4bc',dash='6 6')=>
  `<path d="M${x} ${y}L${x2} ${y2}" stroke="${color}" stroke-dasharray="${dash}" stroke-width="2"/>`

// All three balances share one investment date, zero baseline and dollar scale.
export function industryCard({symbol,story}:IndustryStudy){
  const {first,pivot}=story
  const heading=(s:string)=>text(54,128,58,s,ink,'start',700,'Georgia, serif')
  let chart='',footer='',note=''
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
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="${paper}"/>
    ${text(54,53,24,symbol+'   /   STOCK RESEARCH',green)}${text(1146,53,25,'TradingNInvestment',ink,'end')}
    ${chart}${line(54,529,1146,529,'#c8c3b5','none')}
    ${text(600,574,34,footer,ink,'middle')}
    ${text(600,610,20,note+'  ·  Yahoo Finance closes',muted,'middle',500)}
  </svg>`
}
