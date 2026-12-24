import {bases,investmentOutcome} from './investment.mjs'
import brand from '../xlf/mc-meta.json' with {type:'json'}

const ink='#102b3e',green='#006651',muted='#465f68',cream='#fbf6ea',red='#a23c2c',line='#d9d6c7'
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

export function investmentSvg({symbol,name,history,amount,start,end,basis,result,basisNote,amountText,balanceText,gainText,returnText,annualText,dates}){
 const values=[amount]
 for(let year=start;year<=end;year++)values.push(investmentOutcome(history,amount,start,year)[basis].balance)
 const last=values.length-1
 const tone=result.change<0?red:green
 const partial=history.find(r=>r.year===end).partial
 const peak=Math.max(...values)
 const step=10**(Math.floor(Math.log10(peak))-1)
 const top=Math.ceil(peak/(2*step))*(2*step)
 const x=i=>144+974*i/last,y=n=>490-186*(n/top)
 const label=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',notation:n>=1e6?'compact':'standard',maximumFractionDigits:n>=1e6?1:n<5?3:n<100?2:0,minimumFractionDigits:0})
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="945" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="'+cream+'"/>'
 function text(x,y,str,size,color=ink,weight=500,anchor='start',family='Arial, sans-serif'){
  svg+='<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-family="'+family+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+escape(str)+'</text>'
 }
 function rule(x,y,end,down=y){
  svg+='<path d="M'+x+' '+y+'L'+end+' '+down+'" stroke="'+line+'" stroke-width="1.5"/>'
 }
 text(52,51,name+' ('+symbol+')',27,ink,700)
 svg+='<g transform="translate(881 18) scale(.68)">'+brand.logo+'</g>'
 text(1148,49,'TradingNInvestment',22,ink,700,'end')
 rule(52,78,1148)
 text(52,122,bases[basis].name.toUpperCase()+' RETURN',21,green,700)
 text(1148,122,dates,22,muted,500,'end')
 const metrics=[
  [52,amountText,'Invested',ink,198],
  [275,balanceText,basis===2?'Real ending value':'Ending value',ink,265],
  [575,gainText,result.gain<0?'Loss':'Gain',tone,197],
  [799,returnText,'Return',tone,176],
  [998,annualText,'Annualized',tone,150]
 ]
 for(const [left,value,title,color,width] of metrics){
  text(left,171,title,20,muted)
  const size=Math.min(left===275?47:34,Math.floor(width/(.55*value.length)))
  text(left,219,value,size,color,700)
 }
 rule(52,245,1148)
 text(52,278,last===1?'Opening and closing balances':'Balance at each year-end'+(partial?' and latest available date':''),19,muted,600)
 for(const value of [0,top/2,top]){
  rule(144,y(value),1118)
  text(126,y(value)+6,label(value),18,muted,500,'end')
 }
 if(last===1){
  values.forEach((value,i)=>{
   const center=i?870:392
   svg+='<rect x="'+(center-92)+'" y="'+y(value)+'" width="184" height="'+(490-y(value))+'" fill="'+(i?tone:'#698698')+'"/>'
   text(center,526,i?'End':'Start',19,muted,500,'middle')
  })
 }else{
  const points=values.map((v,i)=>x(i)+','+y(v)).join(' ')
  svg+='<defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="'+tone+'" stop-opacity=".18"/><stop offset="1" stop-color="'+tone+'" stop-opacity="0"/></linearGradient></defs>'
  svg+='<polygon points="144,490 '+points+' 1118,490" fill="url(#area)"/>'
  svg+='<polyline points="'+points+'" fill="none" stroke="'+tone+'" stroke-width="4" stroke-linejoin="round"/>'
  const ticks=last<=11?last:Math.min(8,Math.floor(last/2))
  for(let i=0;i<=ticks;i++){
   const j=Math.round(i*last/ticks)
   text(x(j),526,(start-1+j)+(j===last&&partial?' YTD':''),18,muted,500,'middle')
  }
  values.forEach((v,i)=>{
   if(i&&i!==last&&last>24)return
   svg+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="'+(i===0||i===last?7:4.5)+'" fill="'+tone+'" stroke="'+cream+'" stroke-width="2"/>'
  })
 }
 rule(52,550,1148)
 text(52,587,basisNote+' · Before fees and taxes',21,ink,600)
 text(1148,587,'tradingninvestment.com',20,green,600,'end')
 return svg+'</svg>'
}

export async function saveInvestmentPng(props){
 const img=new Image()
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(investmentSvg(props))
 await img.decode()
 const canvas=document.createElement('canvas')
 canvas.width=img.naturalWidth
 canvas.height=img.naturalHeight
 canvas.getContext('2d').drawImage(img,0,0)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error('PNG unavailable')
 const a=document.createElement('a')
 a.download=[props.symbol,bases[props.basis].name,'investment',props.start,props.end].join('-')+'.png'
 a.href=URL.createObjectURL(blob)
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
