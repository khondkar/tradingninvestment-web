import sharp from 'sharp'
import {mmmPayments} from '../src/pages/sectors/mmmDividends.mjs'

// A compact version of the same distribution history for the listing and OG slots.
export async function renderDividendCover(dist,logo,destination){
  const {cents,percent}=mmmPayments(dist)
  const navy='#102b40', teal='#006c59', muted='#3d5964', sand='#d5cfc0'
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">'
  const text=(x,y,copy,size,fill=navy,weight=700,align='start',font='Arial',spacing=0)=>{
    svg+='<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+align+'" font-family="'+font+'" letter-spacing="'+spacing+'">'+copy+'</text>'
  }
  svg+='<rect width="1200" height="630" fill="#fbf6ea"/><path d="M60 97H1140M493 239V555" stroke="'+sand+'" stroke-width="2"/>'
  text(60,65,'3M   /   MMM',32,teal,700,'start','Arial',1.4)
  svg+='<g transform="translate(826 25) scale(.8)">'+logo+'</g>'
  text(1140,61,'TradingNInvestment',26,navy,700,'end')
  text(60,183,'3M’s dividend after the spinoff',62,navy,700,'start','Georgia',-1.3)
  text(55,367,percent+'%',157,teal,700,'start','Arial',-7)
  text(63,438,'of the cut restored',42,navy,700,'start','Arial',-.8)
  text(63,498,'by December 2026',40,muted,500,'start','Arial',-.6)
  text(544,258,'Quarterly dividend per share',31,muted,600)
  const quarters=[0,1,4,11]
  for(const [i,q] of quarters.entries()){
    const x=608+155*i, h=cents[q]*1.12, y=509-h
    const tone=i===0?navy:teal
    svg+='<path d="M'+(x-49)+' 509V'+(y+6)+'q0 -6 6 -6h86q6 0 6 6V509Z" fill="'+tone+'"/>'
    text(x,y-16,'$'+(cents[q]/100).toFixed(2),39,tone,700,'middle','Arial',-.7)
    text(x,553,'Q'+(q%4+1)+' ’'+(24+Math.floor(q/4)),29,navy,600,'middle')
  }
  svg+='<path d="M540 510H1140" stroke="'+navy+'" stroke-width="2"/></svg>'
  await sharp(Buffer.from(svg)).png({compressionLevel:9}).toFile(destination)
}

export async function renderDividendChart(dist,logo) {
  const {cents,percent}=mmmPayments(dist)
  for(const small of [false,true]){
    const width=small?660:1200,height=small?790:710
    const pad=small?33:54,end=width-pad,ink='#10293e',teal='#006d60',line='#d8d4c6',muted='#425b6a',red='#ac422e'
    let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width*2+'" height="'+height*2+'" viewBox="0 0 '+width+' '+height+'">'
    svg+='<defs><pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="10" height="10" fill="#faeadd"/><path d="M0 0V10" stroke="#e0a58e" stroke-width="3"/></pattern></defs>'
    function rect(x,y,w,h,color,r=0){svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'"/>'}
    function text(x,y,value,size,fill=ink,weight=500,align='start',family='Arial'){
      svg+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+align+'" font-family="'+family+'" fill="'+fill+'">'+value+'</text>'
    }
    function rule(x,y,to,z=y,color=line,stroke=1.5){svg+='<path d="M'+x+' '+y+'L'+to+' '+z+'" stroke="'+color+'" stroke-width="'+stroke+'"/>'}
    rect(0,0,width,height,'#fbf6ea')
    text(pad,49,'3M  /  MMM     •     DIVIDENDS',small?19:22,teal,700)
    svg+='<g transform="translate('+(end-(small?224:264))+' 17) scale(.62)">'+logo+'</g>'
    text(end,46,'TradingNInvestment',small?18:22,ink,700,'end')
    rule(pad,74,end)
    if(small){
      text(pad,128,'3M restored just '+percent+'% of',46,ink,700,'start','Georgia')
      text(pad,180,'its 2024 dividend cut',46,ink,700,'start','Georgia')
      text(pad,225,'Quarterly cash dividend per 3M share',26,muted)
    }else{
      text(pad,141,'3M restored just '+percent+'% of its dividend cut',48,ink,700,'start','Georgia')
      text(pad,189,'Quarterly cash dividend per 3M share',29,muted)
    }
    const top=small?310:267,bottom=small?526:481,step=(end-pad)/12,bar=step*.72
    const cx=n=>pad+step*(n+.5)
    const y=n=>bottom-n/cents[0]*(bottom-top)
    for(let i=0;i<12;i++){
      const x=cx(i)-bar/2
      if(i)rect(x,top,bar,y(cents[i])-top,'url(#hatch)',2)
      rect(x,y(cents[i]),bar,bottom-y(cents[i]),i?teal:ink,1)
    }
    rule(pad,bottom,end,bottom,ink,1.6)
    text(small?pad:cx(0),top-15,'$1.51',small?25:29,ink,700,small?'start':'middle')
    for(const [first,last] of [[1,3],[4,7],[8,11]]){
      const x=(cx(first)+cx(last))/2,yy=y(cents[first])
      rect(x-54,yy-53,108,42,'#fbf6ea',5)
      text(x,yy-22,'$'+(cents[first]/100).toFixed(2),small?28:30,teal,700,'middle')
    }
    const eventX=cx(.5)
    rule(eventX,top-7,eventX,bottom,red,small?2:2.5)
    text(small?pad+95:eventX+18,top-15,small?'Apr 2024  ·  Solventum spinoff':'April 2024   /   Solventum spinoff',small?23:25,red,700)
    for(let i=0;i<12;i++)text(cx(i),bottom+30,'Q'+(i%4+1),small?20:21,muted,500,'middle')
    for(let g=0;g<3;g++){
      text(cx(4*g+1.5),bottom+64,2024+g,25,ink,700,'middle')
      if(g)rule(cx(4*g-.5),bottom+10,cx(4*g-.5),bottom+62)
    }
    const legendY=bottom+102
    rect(pad,legendY-18,23,19,teal,2)
    text(pad+33,legendY,'Paid after spinoff',small?21:23,ink,600)
    rect(pad+ (small?247:276),legendY-18,23,19,'url(#hatch)',2)
    text(pad+(small?279:309),legendY,'Gap to $1.51 per quarter',small?21:23,ink,600)
    rule(pad,legendY+22,end)
    if(small){
      text(pad,legendY+59,'On 100 shares, the quarterly dividend fell',26,ink,700)
      text(pad,legendY+92,'from $151 to $70, then rose to $78.',26,ink,700)
    }else text(pad,legendY+64,'On 100 shares, the quarterly dividend fell from $151 to $70, then rose to $78.',27,ink,700)
    text(pad,height-23,'Source: 3M dividend declarations  •  TNI Research',small?20:22,muted)
    svg+='</svg>'
    await sharp(Buffer.from(svg)).png({compressionLevel:9}).toFile('public/images/research/mmm-dividend-cut'+(small?'-mobile':'')+'.png')
  }
}
