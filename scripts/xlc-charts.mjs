// Run from the repository root after updating the dated XLC inputs.
import fs from 'node:fs'
import sharp from 'sharp'
import {backtest,optimize,monthFactors,portfolioDays,simulate} from '../src/research/leveraged-etf/tqqqStrategies.ts'
import {sectorHistory} from '../src/pages/sectors/series.mjs'
import {drawFan,altText} from '../src/pages/xlf/fan.mjs'
import {dots,holdingGroups} from '../src/pages/sectors/spy/holdingDots.mjs'
import {companies} from '../src/pages/sectors/study/communication.mjs'
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'))
const file='src/pages/sectors/entries/xlc.json'
const entry=read(file)
const data=read('src/pages/sectors/xlc.json')
const {profile,XLC,stocks}=data
const {study}=profile
const {shared,keys,labels}=sectorHistory(data)
const sessions=portfolioDays(shared,keys,data.rates,profile.nextSession)
const format=(d,options={month:'short',year:'numeric'})=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{...options,timeZone:'UTC'})
const ends=sessions.filter(r=>r.monthEnd)
const sample=format(ends[1].date)+' – '+format(ends.at(-1).date)
const plan={mix:[100,0,0,0],start:10000,deposit:0,every:1}, years=10,block=6,seed=43210
const result=simulate(monthFactors(sessions),plan,years,block,seed)
const opts={sector:profile.sector,plan,years,block,seed,result,labels,sample}
const mc={src:'/images/research/xlc-monte-carlo-simulation-10-year.png',alt:altText(opts)}
const checkpoints={count:result.count,below:result.below,steps:result.points.filter((_,i)=>i%12===0).map(({values:v},i)=>[i,v[1],v[0],v[2]])}
const portfolio=backtest(sessions.filter(r=>r.date>='2019-12-31'&&r.date<='2025-12-31'),{mix:[50,0,50,0],start:10000,deposit:0,every:0})
const fit=optimize(sessions,'2022-12-31',30)
const lab={balance:portfolio.results[0].balance,allocation:fit.winner.mix.map((w,i)=>w?w+'% '+labels[i]:'').filter(Boolean).join(' · ')}
entry.charts={mc,checkpoints,sample,lab}
fs.writeFileSync(file,JSON.stringify(entry,null,2)+'\n')
const save=(svg,path)=>sharp(Buffer.from(svg)).png({compressionLevel:9}).toFile('public'+path)
await save(drawFan(opts,read('src/pages/xlf/mc-meta.json').logo),mc.src)
const navy='#0b2034',teal='#007762',slate='#41596d'
const label=(x,y,sz,txt,color=navy,anchor='start',w=700)=>'<text x="'+x+'" y="'+y+'" font-size="'+sz+'" fill="'+color+'" font-weight="'+w+'" text-anchor="'+anchor+'">'+txt+'</text>'
const mark=fs.readFileSync('public/favicon.svg','utf8')
const date=d=>format(d,{month:'short',day:'numeric',year:'numeric'})
const page=(body,source)=>'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Arial,sans-serif"><rect width="1200" height="630" fill="white"/>'+body+
 '<path d="M54 550H1146" stroke="#cedce3"/><g transform="translate(54 572) scale(.54)">'+mark.slice(mark.indexOf('<defs>'),mark.indexOf('</svg>'))+'</g>'+
 label(101,597,22,'TradingNInvestment')+label(1146,597,20,source,slate,'end',500)+'</svg>'
const {groups,total,groupAt}=holdingGroups(companies(stocks),2)
const money=n=>'$'+Math.round(n).toLocaleString('en-US')
const ring=dots.map(({x,y},i)=>'<circle cx="'+x+'" cy="'+y+'" r="4.18" fill="'+(groups[groupAt(i)]?.color??'#dae4eb')+'"/>').join('')
const card='<g transform="translate(42 36) scale(1.05)">'+ring+label(230,211,32,'XLC',slate,'middle')+label(230,265,45,total.toFixed(2)+'%',navy,'middle')+'</g>'+
 label(576,112,25,'XLC   /   COMMUNICATION SERVICES',teal)+label(576,196,56,'Two companies.')+label(576,259,56,'Nearly half of XLC.')+
 label(576,319,26,'Of every $10,000 invested',slate,'start',500)+groups.map(({name,weight,color},i)=>'<circle cx="588" cy="'+(379+i*67)+'" r="10" fill="'+color+'"/>'+label(616,390+i*67,32,name)+label(1138,390+i*67,36,money(100*weight),color,'end')).join('')
await save(page(card,'State Street  ·  '+date(profile.holdDate)),entry.publication.card.image)
const rows=XLC.filter(([d])=>d>=study.peak&&d<=study.price)
const x=d=>70+1060*(Date.parse(d)-Date.parse(study.peak))/(Date.parse(study.price)-Date.parse(study.peak))
const y=n=>460-(n-.45)*490
const line=(k,color)=>'<path d="M'+rows.map(r=>x(r[0]).toFixed(1)+','+y(r[k]/rows[0][k]).toFixed(1)).join(' L')+'" fill="none" stroke="'+color+'" stroke-width="3.4" stroke-linejoin="round"/>'
const fig=label(54,64,24,'XLC   /   RECOVERY FROM THE 2021 PEAK',teal)+label(54,129,49,'Reinvesting brought break-even '+study.lag+' days closer')+
 '<path d="M66 190.5H1136" stroke="#718599" stroke-dasharray="6 5"/>'+label(70,179,21,'$10,000 invested')+
 line(1,'#b15e27')+line(2,teal)+label(x(study.low),471,25,money(study.balance)+' at the low',navy,'middle')+
 label(70,517,22,date(study.peak),slate)+label(636,517,22,'Reinvested  ·  '+date(study.total),teal,'middle')+label(1134,517,22,'Price only  ·  '+date(study.price),'#a94e20','end')
await save(page(fig,'Yahoo Finance  ·  Daily closing values in USD'),entry.publication.image)
