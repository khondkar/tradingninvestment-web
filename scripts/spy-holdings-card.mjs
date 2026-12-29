import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {dots,holdingGroups} from '../src/pages/sectors/spy/holdingDots.mjs'

const navy='#0b2137',teal='#007966',ink='#425c70',silver='#d6e2e9'
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const text=(x,y,size,value,color=navy,weight=700,anchor='start',spacing=0)=>
 '<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" letter-spacing="'+spacing+'">'+escape(value)+'</text>'
const dollars=n=>'$'+Math.round(n).toLocaleString('en-US')
const rule=(x,y,end)=>'<path d="M'+x+' '+y+'H'+end+'" stroke="#d4e3e8" stroke-width="1.5"/>'
const svg=(height,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="'+height+'" viewBox="0 0 1200 '+height+'" font-family="Arial, Helvetica, sans-serif"><rect width="1200" height="'+height+'" fill="white"/>'+body+'</svg>'

// Publication assets run before build-index-funds, so read its original input.
export function spySnapshot(){
 const archive=fs.readFileSync(new URL('data/index-funds/SPY.json.gz.b64',import.meta.url),'utf8')
 const {stocks,profile}=JSON.parse(gunzipSync(Buffer.from(archive,'base64')))
 const {rows,groups,total,groupAt}=holdingGroups(stocks,10)
 if(rows.length!==10 || !(total>0&&total<100) || rows.some((r,i)=>!Number.isFinite(r.weight)||r.weight<=0||(i&&r.weight>rows[i-1].weight)))throw Error('Check SPY holdings and order')
 const date=new Date(profile.holdDate+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
 return {rows,groups,total,groupAt,date,profile}
}

function footer(y,date){
 const logo=fs.readFileSync(new URL('../public/favicon.svg',import.meta.url),'utf8')
 return rule(56,y,1144)+'<g transform="translate(56 '+(y+22)+') scale(.6)">'+logo.slice(logo.indexOf('<defs>'),logo.indexOf('</svg>'))+'</g>'+
  text(106,y+50,25,'TradingNInvestment',navy,700,'start',-.7)+text(1144,y+49,22,'SPY holdings  ·  '+date,ink,500,'end')
}

export function spyDonut({groupAt,groups,total},cx,cy,diameter){
 const vertices=dots.map(({x,y},i)=>{
  const k=groupAt(i)
  return '<circle cx="'+x+'" cy="'+y+'" r="3.85" fill="'+(k<0?silver:groups[k].color)+'"/>'
 })
 const share=Number(total.toFixed(2))+'%'
 const centered=(y,size,value,tone,spacing=0)=>text(230,y,size,value,tone,700,'middle',spacing)
 return '<g transform="translate('+cx+' '+cy+') scale('+diameter/460+') translate(-230 -230)">'+vertices.join('')+
  centered(194,21,'Top 10',ink)+centered(249,share.length>5?52:60,share,navy,-2.5)+centered(284,25,'of SPY',teal)+'</g>'
}

export function spyHoldingsCard(data=spySnapshot()){
 const amt=Math.round(data.total*100)
 return svg(630,[
  spyDonut(data,302,274,490),
  text(606,119,24,'S&P 500 ETF',teal,700,'start',2),
  text(600,220,94,'Inside SPY',navy,700,'start',-5),
  text(606,281,35,'Where $10,000 goes',ink,500,'start',-1),
  rule(606,324,1144),
  text(603,395,58,dollars(amt),teal,700,'start',-2),
  text(1144,390,32,'Top 10 holdings',navy,600,'end',-.9),
  text(603,477,58,dollars(10000-amt),navy,700,'start',-2),
  text(1144,472,32,'Rest of SPY',ink,600,'end',-.9),
  footer(545,data.date)
 ].join(''))
}
