// Run from the repository root after updating the dated XLU inputs.
import fs from 'node:fs'
import sharp from 'sharp'
import {drawWeights,drawIncome} from './xlu-social.mjs'
import {backtest,optimize,monthFactors,portfolioDays,simulate} from '../src/research/leveraged-etf/tqqqStrategies.ts'
import {sectorHistory} from '../src/pages/sectors/series.mjs'
import {drawFan,altText} from '../src/pages/xlf/fan.mjs'
import {utilitiesStudy} from '../src/pages/sectors/study/utilities.mjs'
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'))
const file='src/pages/sectors/entries/xlu.json'
const entry=read(file)
const data=read('src/pages/sectors/xlu.json')
const {profile}=data
const {study}=profile
const {shared,keys,labels}=sectorHistory(data)
const sessions=portfolioDays(shared,keys,data.rates,profile.nextSession)
const format=(d,options={month:'short',year:'numeric'})=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{...options,timeZone:'UTC'})
const ends=sessions.filter(r=>r.monthEnd)
const sample=format(ends[1].date)+' – '+format(ends.at(-1).date)
const plan={mix:[100,0,0,0],start:10000,deposit:0,every:1}, years=10,block=6,seed=43210
const result=simulate(monthFactors(sessions),plan,years,block,seed)
const opts={sector:profile.sector,plan,years,block,seed,result,labels,sample}
const mc={src:'/images/research/xlu-monte-carlo-simulation-10-year.png',alt:altText(opts)}
const checkpoints={count:result.count,below:result.below,steps:result.points.filter((_,i)=>i%12===0).map(({values:v},i)=>[i,v[1],v[0],v[2]])}
const portfolio=backtest(sessions.filter(r=>r.date>='2019-12-31'&&r.date<='2025-12-31'),{mix:[50,0,50,0],start:10000,deposit:0,every:0})
const fit=optimize(sessions,'2022-12-31',30)
const lab={balance:portfolio.results[0].balance,allocation:fit.winner.mix.map((w,i)=>w?w+'% '+labels[i]:'').filter(Boolean).join(' · ')}
entry.charts={mc,checkpoints,sample,lab}
fs.writeFileSync(file,JSON.stringify(entry,null,2)+'\n')
const save=(svg,path)=>sharp(Buffer.from(svg)).png({compressionLevel:9}).toFile('public'+path)
await save(drawFan(opts,read('src/pages/xlf/mc-meta.json').logo),mc.src)
const {publication}=entry
const {path:history, snapshots,days}=utilitiesStudy(data)
const navy='#0b2339',teal='#007661',slate='#425c73',blue='#3859ba',gold='#ae501e'
const mark=fs.readFileSync('public/favicon.svg','utf8')
const label=(x,y,size,value,color=navy,w=700,anchor='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+w+'" text-anchor="'+anchor+'">'+value+'</text>'
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const line=(x,y,x2,y2,c,w=2,extra='')=>'<path d="M'+x+' '+y+' L'+x2+' '+y2+'" stroke="'+c+'" stroke-width="'+w+'" '+extra+'/>'
const date=d=>format(d,{month:'short',day:'numeric',year:'numeric'})
const canvas=(color,content)=>'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Arial,sans-serif"><rect width="1200" height="630" fill="'+color+'"/>'+content+'</svg>'
const dates=snapshots.slice(2).map(r=>r.day)
const names=['Dividends reinvested','Dividends saved','Share price alone']
const elapsed=d=>(Date.parse(d)-Date.parse(study.peak))/86400000
await drawWeights({data,mark,date,filename:'public'+publication.card.image,master:process.env.XLU_OG_MASTER})
await drawIncome({data,mark,filename:'public'+publication.researchCard.image,master:process.env.XLU_CARD_MASTER})
const x=d=>127+1000*elapsed(d)/elapsed(study.price)
const y=v=>504-(v-5000)*.034
const paths=['total','cash','price'],colors=[teal,blue,gold]
const plot=label(54,52,22,'XLU   /   $10,000 INVESTED DEC 10, 2007',teal)+
 label(52,112,47,'Reinvesting beat saving cash by '+days+' days')+
 [5000,7500,10000,12500].map(v=>line(127,y(v),1127,y(v),v===10000?'#708ca1':'#dae5e9',v===10000?2:1.5,v===10000?'stroke-dasharray="6 5"':'')+label(108,y(v)+7,20,'$'+v.toLocaleString('en-US'),slate,500,'end')).join('')+
 paths.map((k,i)=>{
  const left=[122,510,883][i]
  return circle(left,156,7,colors[i])+label(left+18,164,23,names[i],colors[i])+
    label(left+18,198,29,date(dates[i]),navy)+
    '<path d="M'+history.map(r=>x(r.day).toFixed(1)+' '+y(r[k]).toFixed(1)).join(' L')+'" fill="none" stroke="'+colors[i]+'" stroke-width="3" stroke-linejoin="round"/>'
 }).join('')+
 dates.map((d,i)=>circle(x(d),y(snapshots[2+i][paths[i]]),10,'white')+circle(x(d),y(snapshots[2+i][paths[i]]),6.7,colors[i])).join('')+
 [[study.peak,'Dec 2007'],['2010-01-01','2010'],['2012-01-01','2012'],['2014-01-01','2014']].map(([d,l])=>label(x(d),534,20,l,slate,500,'middle')).join('')+
 line(54,553,1146,553,'#cbdce1')+
 '<g transform="translate(54 574) scale(.53)">'+mark.slice(mark.indexOf('<defs>'),mark.indexOf('</svg>'))+'</g>'+
 label(101,599,22,'TradingNInvestment')+label(1145,599,20,'First close back to $10,000   /   State Street and Yahoo Finance',slate,500,'end')
await sharp(Buffer.from(canvas('white',plot)),{density:216}).resize(1200,630).png({compressionLevel:9}).toFile('public'+publication.image)
