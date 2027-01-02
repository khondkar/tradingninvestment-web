// Print the same issuer inputs used by the article at 3×, then sample to OG size.
import sharp from 'sharp'
import {holdingContrast,utilitiesStudy} from '../src/pages/sectors/study/utilities.mjs'

const ink='#0a2338', green='#007964', blue='#3659bd', muted='#465f73',rule='#d3e0e7',paper='#ffffff'
const text=(x,y,str,size,color=ink,w=700,anchor='start',tracking=0)=>
  '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+w+'" fill="'+color+'" text-anchor="'+anchor+'" letter-spacing="'+tracking+'">'+str+'</text>'
const rect=(x,y,w,h,color,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'" rx="'+r+'"/>'
const line=(x,y,x2,y2,color=rule,w=1.5,dash='')=>'<path d="M'+x+' '+y+'L'+x2+' '+y2+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-dasharray="'+(dash||'none')+'"/>'
const money=v=>'$'+Math.round(v*100).toLocaleString('en-US')
const pct=v=>v.toFixed(2)+'%'
const usd=v=>'$'+Math.abs(v).toFixed(2)
const middle=(x,y,str,size,color,w,space=0)=>text(x,y,str,size,color,w,'middle',space)
async function save(mark,body,source,filename,master){
 const footer=rect(54,549,1092,1.5,rule)+
  '<g transform="translate(54 572) scale(.54)">'+mark.slice(mark.indexOf('<defs>'),mark.indexOf('</svg>'))+'</g>'+
  text(101,598,'TradingNInvestment',22)+text(1146,598,source,21,muted,400,'end')
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Arial,sans-serif">'+rect(0,0,1200,630,paper)+body+footer+'</svg>'
 const image=sharp(Buffer.from(svg),{density:216})
 if(master)await image.clone().png({compressionLevel:9}).toFile(master)
 await image.resize(1200,630).png({compressionLevel:9}).toFile(filename)
}
export async function drawWeights({data,mark,date,filename,master}){
 const {largest,small,combined,ordered}=holdingContrast(data.stocks)
 if(ordered.length!==30||largest.ticker!=='NEE'||combined>=largest.weight)throw Error('Review the XLU weight comparison')
 const base=502, scale=386/largest.weight, w=202, left=57, right=285
 const top=base-scale*largest.weight, top8=base-scale*combined
 let y=top8
 const stack=small.map(({ticker,weight},i)=>{
  const ht=scale*weight
  const part=rect(right,y,w,ht-1.8,i%2?'#3757b4':'#4065c6',2)+
    text(right+18,y+ht/2+6.8,ticker,20,'white')+
    text(right+w-18,y+ht/2+6.8,pct(weight),20,'white',400,'end')
  y+=ht
  return part
 }).join('')
 const chart=middle(left+w/2,top-18,pct(largest.weight),46,green,700,-1.4)+
  middle(right+w/2,top8-18,pct(combined),46,blue,700,-1.4)+
  rect(left,top,w,base-top,green,4)+
  middle(left+w/2,(base+top)/2+12,'NEE',45,'#fff',700,-1)+
  stack+line(45,base+1,500,base+1,'#9eb5c4',1.8)
 const x=557,end=1145
 const title=text(x,91,'XLU  /  UTILITIES',24,green,700,'start',1.1)+
   text(x-3,170,'NextEra outweighs',61,ink,700,'start',-2.4)+
   text(x-3,236,'XLU’s eight smallest',61,ink,700,'start',-2.4)+
   text(x-3,302,'stocks combined.',61,ink,700,'start',-2.4)+
   text(x,364,'For every $10,000 in XLU',27,muted,400)
 const keys=[['NextEra Energy',largest.weight,green],['Eight stocks combined',combined,blue]].map(([name,v,color],i)=>{
  const y=425+i*68
  return rect(x,y-21,20,20,color,4)+text(x+36,y,name,29,ink,700,'start',-.7)+
   text(end,y,money(v),39,color,700,'end',-1)
 }).join('')
 await save(mark,chart+title+keys,'Weights rounded   /   State Street  ·  '+date(data.profile.holdDate),filename,master)
}

export async function drawIncome({data,mark,filename,master}){
 const {net,priceChange,income}=utilitiesStudy(data)
 const payouts=data.distributions.filter(([ex])=>ex.startsWith('2026')).map(([,pay,d])=>[new Date(pay+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'}),100*d])
 if(payouts.length!==4||priceChange>=0||net<=0||Math.abs(income-payouts.reduce((v,d)=>v+d[1],0))>1e-6)throw Error('Review the XLU income example')
 const base=458,scale=1.86, x=59,step=184,w=154
 const head=text(54,66,'XLU   /   100 SHARES   /   2026',24,green,700,'start',.6)+
  text(52,136,'A $'+Math.abs(priceChange).toFixed(0)+' price loss.',62,ink,700,'start',-2.3)+
  text(499,136,'A '+usd(net)+' net gain.',62,green,700,'start',-2.3)+
  text(55,184,'Four dividends paid '+usd(income)+' in cash, more than covering the drop in share value.',26,muted,400,'start',-.38)
 let running=0
 const series=[...payouts,['Price change',priceChange],['Net gain',net]]
 const plot=series.map(([name,value],i)=>{
   const xx=x+step*i, last=i===5, loss=i===4
   const begin=last?0:running, end=begin+value
   const y=base-Math.max(begin,end)*scale, height=Math.abs(value)*scale
   const color=last?green:loss?'#b04a28':blue
   running=end
   return (last?'':line(xx+w,base-end*scale,xx+step,base-end*scale,'#6a8496',2,'5 3'))+
     rect(xx,y,w,height,color,3)+
     middle(xx+w/2,loss?y+height+33:y+height/2+10,(loss?'−':'+')+usd(value),last?32:27,loss?color:'white',700,-.6)+
     middle(xx+w/2,502,name,24,last?green:ink,700,-.45)
 }).join('')
 await save(mark,head+plot+line(52,base,1147,base,'#95aeba',1.5),'Before tax and costs  ·  Amounts rounded  ·  State Street and Yahoo Finance',filename,master)
}
