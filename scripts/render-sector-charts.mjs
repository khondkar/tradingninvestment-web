import fs from 'node:fs'
import sharp from 'sharp'
import {portfolioDays,monthFactors,simulate} from '../src/research/leveraged-etf/tqqqStrategies.ts'
import {sectorHistory} from '../src/pages/sectors/series.mjs'
import {drawFan,altText} from '../src/pages/xlf/fan.mjs'
const path='src/pages/sectors/'
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const {logo}=read('src/pages/xlf/mc-meta.json')
const pretty=(date,options={month:'short',day:'numeric',year:'numeric'})=>new Date(date).toLocaleDateString('en-US',{...options,timeZone:'UTC'})
const month=d=>pretty(d,{month:'short',year:'numeric'})
const money=n=>'$'+Math.round(n).toLocaleString('en-US')

for(const file of fs.readdirSync(path).filter(f=>/^xl[a-z]+\.json$/.test(f))){
 const data=read(path+file)
 const {symbol,key,sector,slug,title,study}=data.profile
 const {peak,total,price,low,balance,priceBalance,lag}=study
 const {shared,labels,keys}=sectorHistory(data)
 const sessions=portfolioDays(shared,keys,data.rates,'2026-12-23')
 const months=monthFactors(sessions)
 const endpoints=sessions.filter(r=>r.monthEnd)
 const sample=month(endpoints[1].date)+' – '+month(endpoints.at(-1).date)
 if(months.length!==endpoints.length-1||endpoints.at(-1).date!=='2026-11-30')throw Error(symbol+' sample dates')
 const plan={mix:[100,0,0,0],start:10000,deposit:0,every:1}, years=10,block=6,seed=43210
 const result=simulate(months,plan,years,block,seed)
 const opts={sector,plan,years,block,seed,result,labels,sample}
 const mc={src:'/images/research/'+key+'-monte-carlo-simulation-10-year.png',alt:altText(opts)}
 const checkpoints={count:result.count,below:result.below,steps:result.points.filter((_,i)=>i%12===0).map(({values:v},i)=>[i,v[1],v[0],v[2]])}
 const charts={mc,checkpoints,sample}
 const chart=drawFan(opts,logo)
 if(!chart.includes(sector.toUpperCase()+' SELECT SECTOR SPDR ETF')||chart.includes('XLF')||!chart.includes(symbol+' 10-year')) throw Error(symbol+' Monte Carlo labels')
 await sharp(Buffer.from(chart)).png({compressionLevel:9}).toFile('public'+mc.src)
 const image='/images/social/'+key+'-'+lag+'-days.png'
 const imageAlt=symbol+' regained its '+pretty(peak)+' peak on '+pretty(total)+' with payouts reinvested, '+lag+' days before its price recovered on '+pretty(price)+'.'
 const name=sector+' Select Sector SPDR ETF'
 const description='Explore '+symbol+' holdings and returns since '+data[symbol][0][0].slice(0,4)+'. Compare '+sector.toLowerCase()+' ETFs, test strategies and see how reinvesting distributions shortened recovery by '+lag+' days.'
 const entryFile=path+'entries/'+key+'.json'
 const {publication,notes}=read(entryFile)
 const updated={...publication,symbol,name,slug,title,path:'/'+slug+'/',description,image,imageAlt}
 fs.writeFileSync(entryFile,JSON.stringify({publication:updated,notes,charts},null,2)+'\n')
 const rows=data[symbol].filter(r=>r[0]>=peak&&r[0]<=price)
 const returns=rows.map(r=>[r[0],r[1]/rows[0][1]*10000,r[2]/rows[0][2]*10000])
 const a=returns.findIndex((r,i)=>i&&r[2]>=10000),b=returns.findIndex((r,i)=>i&&r[1]>=10000),l=returns.findIndex(r=>r[0]===low)
 if(rows[a][0]!==total||b!==rows.length-1||(Date.parse(price)-Date.parse(total))/86400000!==lag)throw Error('Check recovery dates for '+key)
 const navy='#10283a',green='#006950',blue='#315f9e',muted='#50636b',sand='#d9d7c9',red='#a53b2f'
 const values=returns.flatMap(r=>r.slice(1)), base=Math.max(0,Math.floor(Math.min(...values)/1000-0.3)*1000),ceiling=Math.max(...values)*1.015
 const x=i=>128+i/(rows.length-1)*1016,y=p=>477-224*(p-base)/(ceiling-base)
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#fbf6ea"/>'
 function txt(x,y,s,n,fill=navy,anchor='start',weight=600,font="Arial, sans-serif"){svg+='<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-weight="'+weight+'" font-size="'+n+'" fill="'+fill+'" text-anchor="'+anchor+'">'+s+'</text>'}
 function line(x,y,b,c,color=sand,dash='none',width=1.4){svg+='<path d="M'+x+' '+y+'L'+b+' '+c+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'}
 txt(54,48,symbol+'    /    '+sector.toUpperCase(),23,green)
 txt(1146,48,'TradingNInvestment',24,navy,'end')
 line(54,67,1146,67)
 txt(54,124,'Dividends cut '+symbol+'’s wait by '+lag.toLocaleString('en-US')+' days',50,navy,'start',700,'Georgia, serif')
 txt(55,164,'When did $10,000 invested at the '+pretty(peak)+' peak break even?',27,muted,'start',400)
 line(57,205,91,205,green,'none',5);txt(102,212,'Reinvested: '+pretty(total),21,green)
 line(413,205,447,205,blue,'none',5);txt(456,212,'Price only: '+pretty(price),21,blue)
 txt(1144,212,'Low with reinvestment: '+money(balance),20,red,'end')
 for(let n of [base,(base+10000)/2,10000]){line(128,y(n),1144,y(n),n===10000?'#7a898c':sand,n===10000?'6 6':'none');txt(116,y(n)+7,money(n),18,muted,'end')}
 for(let j=0;j<=6;j++){const i=Math.round((rows.length-1)*j/6);txt(x(i),516,month(rows[i][0]),18,muted,j===6?'end':j===0?'start':'middle',400)}
 for(let k of [1,2])svg+='<polyline fill="none" stroke="'+(k===1?blue:green)+'" stroke-width="2.3" stroke-linejoin="round" points="'+returns.map((r,i)=>x(i).toFixed(1)+','+y(r[k]).toFixed(1)).join(' ')+'"/>'
 function dot(i,k,c){svg+='<circle cx="'+x(i)+'" cy="'+y(returns[i][k])+'" r="6" fill="'+c+'" stroke="#fbf6ea" stroke-width="2"/>'}
 dot(a,2,green);dot(b,1,blue);dot(l,2,red)
 line(54,540,1146,540)
 txt(55,575,'At the first recovery, the price-only position was still worth '+money(priceBalance)+'.',25)
 txt(55,610,'Daily closes  •  '+month(peak)+' – '+month(price)+'  •  Yahoo Finance  /  TNI Research',19,muted,'start',400)
 svg+='</svg>'
 await sharp(Buffer.from(svg)).png({compressionLevel:9}).toFile('public'+image)
 console.log(symbol,sample,money(result.final[0]),money(balance))
}


