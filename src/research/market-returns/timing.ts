import {dailyByYear} from './questionData'

export const timingYears=dailyByYear.map(y=>y.year)
export const maxMissed=20
export const scenarios=[
  {name:'Stayed invested',color:'#006756',dash:''},
  {name:'Missed best',color:'#b32e49',dash:''},
  {name:'Missed worst',color:'#185da9',dash:''},
  {name:'Missed both',color:'#6942a2',dash:'6 4'},
]
export type Focus=1|2|3
type Session={date:string;factor:number;index:number}
type Point=Session & {skip:0|1|2;values:number[]}
const bestFirst=(a:Session,b:Session)=>b.factor-a.factor||a.index-b.index
const worstFirst=(a:Session,b:Session)=>a.factor-b.factor||a.index-b.index

// Keep the prior December close, including for the very first January return.
let index=0
const history=dailyByYear.map(({year,opening,openingDate,days})=>{
  const sessions=days.map(({date,close},i)=>{
    const previous=i?days[i-1].close:opening
    if(date<=(i?days[i-1].date:openingDate))throw Error('Unordered market close '+date)
    return {date,factor:close/previous,index:++index}
  })
  // No session outside a year's first N can enter the full-period top N.
  const top=sessions.slice().sort(bestFirst).slice(0,maxMissed)
  const bottom=sessions.slice().sort(worstFirst).slice(0,maxMissed)
  return {year,openingDate,sessions,top,bottom}
})
export function timingStudy(first:number,last:number,n:number,annual:boolean){
  const years=history.filter(y=>y.year>=first&&y.year<=last)
  if(!Number.isInteger(n)||n<1||n>maxMissed||years[0]?.year!==first||years.at(-1)?.year!==last)
    throw Error('Invalid date range or day count')
  const high=years.flatMap(y=>y.top.slice(0,n))
  const low=years.flatMap(y=>y.bottom.slice(0,n))
  const best=new Set((annual?high:high.sort(bestFirst).slice(0,n)).map(d=>d.index))
  const worst=new Set((annual?low:low.sort(worstFirst).slice(0,n)).map(d=>d.index))
  let values=[1,1,1,1], min=1,max=1
  const points:Point[]=[{date:years[0].openingDate,index:years[0].sessions[0].index-1,
    factor:1,values,skip:0}]
  const events:Point[]=[]
  const ends:Point[]=[]
  for(const year of years){
    for(const d of year.sessions){
      const skip=best.has(d.index)?1:worst.has(d.index)?2:0
      // A skipped close-to-close interval earns zero. The next interval
      // still starts at its actual prior close, even after adjacent skips.
      values=values.map((v,i)=>(i&skip)?v:v*d.factor)
      min=Math.min(min,...values)
      max=Math.max(max,...values)
      const point:Point={...d,skip,values}
      points.push(point)
      if(skip)events.push(point)
    }
    ends.push(points.at(-1)!)
  }
  let closest=[events[0],events[1]]
  let gap=Infinity
  for(let i=1;i<events.length;i++){
    const a=events[i-1],b=events[i]
    if(a.skip!==b.skip&&b.index-a.index<gap){gap=b.index-a.index;closest=[a,b]}
  }
  return {first,last,n,annual,points,events,ends,values,min,max,closest,gap,
    days:points.length-1,count:best.size,span:first===last?String(first):first+'–'+last}
}
export type Study=ReturnType<typeof timingStudy>
const dateFormatter=new Intl.DateTimeFormat('en-US',{month:'short',year:'numeric',day:'numeric',timeZone:'UTC'})
export const dayLabel=(date:string)=>dateFormatter.format(new Date(date+'T00:00:00Z'))
const units=['',' thousand',' million',' billion',' trillion',' quadrillion',' quintillion',' sextillion',' septillion',' octillion',' nonillion']
function magnitude(x:number){
  const exponent=Math.floor(Math.log10(x))
  const power=String(exponent).split('').map(d=>d==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')
  const base=+(x/10**exponent).toFixed(1)
  return (base===1?'':base+'×')+'10'+power
}
export function dollar(x:number,short=false){
  if(short&&(x>=1e15||x<.01))return '$'+magnitude(x)
  if(x>0&&x<.01)return '<$0.01'
  if(x>=1e33)return '$'+magnitude(x)
  const unit=x>=(short?1e3:1e6)?Math.floor(Math.log10(x)/3):0
  const digits=unit?(short?1:2):x<100?2:0
  return '$'+(x/1000**unit).toLocaleString('en-US',{maximumFractionDigits:digits})+
    (short?['','K','M','B','T']:units)[unit]
}
export const signedMove=(factor:number)=>(factor>1?'+':'')+((factor-1)*100).toFixed(2).replace('-','−')+'%'
export function studyText(s:Study,amount:number,focus:Focus){
  const total=s.count*(focus===3?2:1)
  const count=s.n===1?'day':s.n+' days'
  const label=focus===3?(s.n===1?'best and worst days':s.n+' best and '+s.n+' worst days'):
    (focus===1?'best ':'worst ')+count
  const title='What if you missed the '+label+(s.first===s.last?' in '+s.last:s.annual?' each year':' over '+s.span)+'?'
  const diff=(s.values[focus]/s.values[0]-1)*100
  const percent=Math.abs(diff)
  const change=percent<.000001?'No change':percent>=1e5?dollar(s.values[focus]/s.values[0]).slice(1)+'× as much':
    (percent<.1?'<0.1':percent>=99.95&&diff<0?'>99.9':percent.toLocaleString('en-US',{maximumFractionDigits:1}))+'% '+(diff<0?'less':'more')
  const countLabel=total.toLocaleString('en-US')+' of '+s.days.toLocaleString('en-US')
  const summary=dollar(amount)+' ended at '+dollar(s.values[focus]*amount)+' instead of '+dollar(s.values[0]*amount)+'.'
  const fraction=100*total/s.days
  const share=(fraction<.01?'<0.01':fraction.toFixed(2))+'%'
  const description=title+' '+s.span+'. '+scenarios.map((v,i)=>v.name+' '+dollar(s.values[i]*amount)).join('. ')+'.'
  return {title,change,share,comparison:'ending wealth vs. staying invested',countLabel,description,summary}
}
export function downloadTiming(s:Study,amount:number,name:string){
  const rows=['Date,Day,Price return (%),'+scenarios.map(v=>v.name+' (USD)').join(',')]
  s.points.forEach((p,i)=>rows.push([p.date,i===0?'Opening':p.skip===1?'Best':p.skip===2?'Worst':'',
    i===0?'':((p.factor-1)*100).toFixed(8),...p.values.map(v=>(amount*v).toFixed(2))].join(',')))
  const url=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download=name+'.csv'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
