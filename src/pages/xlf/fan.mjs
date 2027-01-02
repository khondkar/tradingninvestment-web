export const money=v=>'$'+v.toLocaleString('en-US',{maximumFractionDigits:v<100?2:0})
export const fmt=v=>v.toLocaleString('en-US')
export const assets=['XLF','KRE','SPY','Cash']
export const mixText=(p,labels=assets)=>p.mix.map((v,i)=>v?Number(v.toFixed(2))+'% '+labels[i]:'').filter(Boolean).join('  /  ')
export const primary=({plan,years,block,seed})=>plan.start===10000&&plan.deposit===0&&plan.mix[0]===100&&years===10&&block===6&&seed===43210
export const altText=({plan,years,result,labels})=>mixText(plan,labels)+' Monte Carlo simulation over '+years+' '+(years===1?'year':'years')+' with '+money(plan.start)+' initially and '+money(plan.deposit)+' monthly. Median '+money(result.final[0])+', middle 80% from '+money(result.final[1])+' to '+money(result.final[2])+'.'
const ink='#102a3c',sea='#006d5e',slate='#425969',blue='#254e89',clay='#ab4b2b'
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function drawFan(opts,logo,log=false){
 const {plan,years,block,seed,result,labels=assets,sample='Jul 2006 – Nov 2026'}=opts
 const neutral=labels[0]==='XLU'
 const paper=neutral?'#ffffff':'#fbf6ea'
 const rule=neutral?'#dfe3e8':'#d9d7c9'
 const {points,final,below,paid,count}=result
 const title=plan.mix[0]===100?labels[0]:'Portfolio'
 const startX=135,endX=1070,top=251,bottom=705
 const n=points.length-1
 const max=Math.max(...points.map(d=>Math.max(...d.values)))
 const min=Math.min(...points.map(d=>Math.min(...d.values)))
 const base=10**Math.floor(Math.log10(max/4.6))
 const step=base*([1,1.2,1.5,2,2.5,3,4,5,6,8,10].find(x=>x*base>=max/4.6)||10)
 const limit=step*Math.ceil(max*1.025/step)
 const upper=log?Math.ceil(Math.log10(max)*2+.1)/2:limit, lower=log?Math.floor(Math.log10(min)*2-.1)/2:0
 const x=i=>startX+(endX-startX)*i/n
 const y=v=>bottom-(bottom-top)*((log?Math.log10(v):v)-lower)/(upper-lower)
 const short=v=>v>=1e9?'$'+Number((v/1e9).toPrecision(3))+'B':v>=1e6?'$'+Number((v/1e6).toPrecision(3))+'M':v>=1000?'$'+Number((v/1e3).toPrecision(3))+'k':money(v)
 const path=fn=>points.map((d,i)=>x(i).toFixed(2)+','+y(fn(d)).toFixed(2))
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 932" width="2160" height="1398" role="img" aria-label="'+escape(altText(opts))+'"><rect width="1440" height="932" fill="'+paper+'"/>'
 const txt=(x,y,text,size,col=ink,weight=500,anchor='start',font='Arial, sans-serif',extra='')=>{
  s+='<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" fill="'+col+'" '+extra+'>'+escape(text)+'</text>'
 }
 const line=(x1,y1,x2,y2,color=rule,width=1.4,dash='none')=>{s+='<path fill="none" stroke="'+color+'" d="M'+x1+' '+y1+' L'+x2+' '+y2+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'}
 const dot=(u,v,r,col)=>{s+='<circle cx="'+u+'" cy="'+v+'" r="'+r+'" fill="'+col+'" stroke="'+paper+'" stroke-width="3"/>'}
 const fill=(a,b,col)=>{s+='<polygon fill="'+col+'" points="'+path(a).concat(path(b).reverse()).join(' ')+'"/>'}
 const curve=(j,color,width,dash='none')=>{s+='<polyline fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dash+'" points="'+path(d=>d.values[j]).join(' ')+'"/>'}
 txt(62,55,plan.mix[0]===100?(opts.sector??'Financial').toUpperCase()+(opts.stock?' / STOCK RESEARCH':['SPY','QQQ'].includes(labels[0])?' / ETF RESEARCH':' SELECT SECTOR SPDR ETF'):'PORTFOLIO RESEARCH',22,sea,700,'start','Arial, sans-serif','letter-spacing="2.1"')
 if(logo)s+='<g transform="translate(1094 23) scale(.66667)">'+logo+'</g>'
 txt(1378,55,'TradingNInvestment',24,ink,700,'end')
 line(62,82,1378,82)
 txt(60,151,title+' '+years+'-year Monte Carlo simulation',57,ink,700,'start','Georgia, serif')
 const subtitle=money(plan.start)+' initial investment'+(plan.deposit?'  +  '+money(plan.deposit)+' monthly':'  ·  No additional deposits')+'  ·  '+fmt(count)+' paths  ·  Dividends reinvested'
 txt(63,198,subtitle,subtitle.length>98?22:25,slate,400)
 const tickCount=log?4:Math.round(limit/step)
 for(let i=0;i<=tickCount;i++){
  const level=log?10**(lower+(upper-lower)*i/tickCount):step*i
  const v=y(level)
  line(startX,v,endX,v,neutral?(i?rule:'#b6bfc9'):(i?'#dbd9cc':'#b5bab2'),i?1.3:2,i?'5 6':'none')
  txt(startX-17,v+7,short(level),21,slate,500,'end')
 }
 const tickN=years===1?4:years===3?3:5
 for(let i=0;i<=tickN;i++){
  const u=x(i*n/tickN)
  line(u,bottom,u,bottom+7,'#b5bab2')
  txt(u,bottom+35,i?(years===1?'Mo. '+3*i:'Year '+years*i/tickN):'Start',21,slate,500,'middle')
 }
 fill(d=>d.values[2],d=>d.values[1],'#c9e5db')
 fill(d=>d.quartiles[1],d=>d.quartiles[0],'#80c6b9')
 curve(2,sea,3.6);curve(1,clay,3.6);curve(3,'#637483',2.7,'8 8');curve(0,ink,5)
 dot(startX,y(plan.start),7,ink)
 const percentiles=[[2,'90th percentile',sea],[0,'Median',ink],[1,'10th percentile',clay]]
 const mid=Math.min(bottom-84,Math.max(top+84,y(final[0])))
 const centers=[Math.max(top+8,Math.min(mid-88,y(final[2]))),mid,Math.min(bottom-9,Math.max(mid+88,y(final[1])))]
 percentiles.forEach(([j,label,col],i)=>{
  const v=y(final[j]),u=centers[i]
  line(endX,v,endX+14,v,col,2);line(endX+14,v,endX+37,u,col,2);line(endX+37,u,endX+48,u,col,2)
  dot(endX,v,8,col)
  txt(1133,u-8,label,22,col,600)
  txt(1131,u+32,money(final[j]),money(final[j]).length>11?27:37,col,700)
 })
 function key(u,c,label){s+='<rect x="'+u+'" y="775" width="32" height="18" fill="'+c+'" rx="3"/>';txt(u+43,791,label,21,slate,500)}
 key(135,'#80c6b9','Middle 50%');key(347,'#c9e5db','Middle 80%')
 line(564,784,607,784,'#637483',3,'8 6')
 txt(620,791,'Amount invested',21,slate,500)
 if(log)txt(1068,791,'Log scale',19,slate,500,'end')
 line(62,818,1378,818)
 const desc=fmt(below)+' of '+fmt(count)+' paths ended below the '+money(paid)+' invested.'
 txt(62,864,desc,29,ink,700)
 txt(1378,864,'Hypothetical results',21,slate,500,'end')
 const note=(plan.mix[0]===100?labels[0]+' total returns':mixText(plan,labels))+'   ·   '+sample+'   ·   '+block+'-month blocks   ·   Seed '+seed+(plan.mix[0]===100?'':'   ·   '+({0:'No',1:'Monthly',3:'Quarterly',12:'Annual'}[plan.every])+' rebalancing')
 txt(62,903,note,Math.min(21,Math.floor(2450/note.length)),slate,400)
 return s+'</svg>'
}
