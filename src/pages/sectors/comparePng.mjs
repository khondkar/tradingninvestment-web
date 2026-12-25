// Draw the plotted observations, independent of hover position and viewport size.
export async function saveComparison({slug,chosen,sample,amount,loss,palette,title,period}){
 const canvas=document.createElement('canvas')
 canvas.width=2400
 canvas.height=1440
 const ctx=canvas.getContext('2d')
 ctx.scale(2,2)
 const ink='#0c253d',muted='#30495d',green='#005c4f'
 function rect(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
 function text(s,x,y,size,color=ink,weight=600,align='left',maxWidth){
  ctx.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif'
  ctx.fillStyle=color;ctx.textAlign=align
  if(maxWidth)ctx.fillText(s,x,y,maxWidth)
  else ctx.fillText(s,x,y)
 }
 const lines=chosen.map(t=>{
  let peak=sample[0][t]
  return sample.map(row=>{peak=Math.max(peak,row[t]);return loss?100*(row[t]/peak-1):amount*row[t]/sample[0][t]})
 })
 const last=sample.length-1
 const bottom=loss?Math.min(-1,...lines.flat()):0
 const top=loss?0:Math.max(...lines.flat())
 const x=i=>125+1024*i/last,y=v=>208+(top-v)*366/(top-bottom)
 const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:amount%1||amount<100?2:0})
 const format=v=>loss?v.toFixed(2)+'%':money.format(v)
 const short=v=>Math.abs(v)>=1e6?'$'+new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(v):format(v)
 rect(0,0,1200,720,'#fffaf0')
 rect(0,0,1200,88,'#102b46')
 text(title,38,57,38,'white',750)
 text(period,1160,54,22,'#aeecdc',650,'right')
 const cols=chosen.length>4?4:chosen.length
 const width=1130/cols
 chosen.forEach((t,i)=>{
  const left=37+width*(i%cols),base=(chosen.length>4?127:146)+38*Math.floor(i/cols)
  rect(left,base-15,19,6,palette[i])
  text(t,left+28,base-4,20,palette[i],740,'left',width*.38)
  text(format(lines[i][last]),left+width-24,base-4,21,ink,700,'right',width*.47)
 })
 for(let i=0;i<5;i++){
  const value=top-(top-bottom)*i/4
  rect(125,y(value),1024,1,'#c7d3d4')
  text(short(value),111,y(value)+6,17,muted,600,'right',96)
 }
 for(let i=chosen.length-1;i>=0;i--){
  ctx.beginPath();ctx.strokeStyle=palette[i];ctx.lineWidth=i===0?3.5:2.2
  ctx.lineJoin='round'
  lines[i].forEach((v,j)=>j?ctx.lineTo(x(j),y(v)):ctx.moveTo(x(j),y(v)))
  ctx.stroke()
  ctx.beginPath();ctx.fillStyle=palette[i];ctx.arc(x(last),y(lines[i][last]),4.5,0,2*Math.PI);ctx.fill()
 }
 const labels=Math.min(last,4)
 for(let i=0;i<=labels;i++){
  const j=Math.round(last*i/labels)
  text(sample[j].date,x(j),610,17,muted,600,i===0?'left':i===labels?'right':'center')
 }
 rect(34,640,1132,1,'#d1ccba')
 const logo=new Image()
 logo.src=document.querySelector('link[rel="icon"]')?.href||'/favicon.svg'
 await logo.decode()
 ctx.drawImage(logo,36,659,36,36)
 text('TradingNInvestment',83,686,22,green,750)
 text((loss?'Drawdown within the period':'Ending values')+'  ·  Dividends reinvested  ·  tradingninvestment.com/'+slug+'/',1164,685,17,muted,550,'right',820)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error('PNG unavailable')
 const link=document.createElement('a')
 link.download=['TNI',...chosen,loss?'drawdown':'growth',sample[0].date,sample[last].date].join('-')+'.png'
 link.href=URL.createObjectURL(blob)
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
