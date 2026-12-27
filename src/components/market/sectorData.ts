import type { MarketTodaySnapshot, SectorRecord } from '../../hooks/useMarketTodaySnapshot'

export const periods = [
  { key:'daily', label:'Daily', short:'Day', bin:.25, range:'Daily', description:'the day’s' },
  { key:'weekly', label:'Weekly', short:'Week', bin:1, range:'Weekly', description:'the week’s' },
  { key:'monthly', label:'Monthly', short:'Month', bin:1.25, range:'Month to date', description:'the month’s' },
  { key:'ytd', label:'Year to date', short:'YTD', bin:5, range:'Year to date', description:'the year’s' },
] as const
export type Period = typeof periods[number]['key']
export const palette = { up:'#007961', down:'#c03c54', flat:'#94a3b1' }
export const direction = (n:number) => n>0?'up':n<0?'down':'flat'
export const pct = (v:number) => (v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2)+'%'
export const share = (n:number,d:number) => d ? (n*100/d).toFixed(1)+'%' : '—'
export const brief = (s:string) => ({
  'Communication Services':'Communication',
  'Consumer Discretionary':'Discretionary',
  'Consumer Staples':'Staples',
  'Information Technology':'Technology',
}[s] ?? s)
export function stamp(raw:string) {
  const date=new Date(raw)
  if(!Number.isFinite(+date))return 'Time unavailable'
  return date.toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York',timeZoneName:'short'})
}

export function breadth(rows:SectorRecord[]){
  return rows.reduce((s,r)=>({
    up:s.up+r.advancing,down:s.down+r.declining,flat:s.flat+r.unchanged,stocks:s.stocks+r.stocks
  }),{up:0,down:0,flat:0,stocks:0})
}
export function sectorData(snapshot:MarketTodaySnapshot){
  const groups=periods.map(period=>{
    const h=snapshot.sector_horizons?.[period.key]
    // The daily view includes stocks without a full history for longer horizons.
    const daily=period.key==='daily'&&!!snapshot.sectors?.length&&!!snapshot.constituents?.length
    const rows=(daily?snapshot.sectors:h?.sectors??[]).filter(r=>r.stocks>0 && Number.isFinite(r.average_change_pct))
      .sort((a,b)=>b.average_change_pct-a.average_change_pct||a.sector.localeCompare(b.sector))
    const ranks=new Map<string,number>()
    let rank=0
    rows.forEach((s,i)=>{
      if(i===0||s.average_change_pct!==rows[i-1].average_change_pct)rank=i+1
      ranks.set(s.sector,rank)
    })
    const values=rows.map(s=>s.average_change_pct)
    const stocks=!daily&&h?.returns_by_sector
      ?Object.entries(h.returns_by_sector).flatMap(([sector,lookup])=>Object.entries(lookup)
        .filter(([,change_pct])=>Number.isFinite(change_pct))
        .map(([ticker,change_pct])=>({sector,ticker,change_pct})))
      :period.key==='daily'?snapshot.constituents.filter(s=>Number.isFinite(s.change_pct)).slice():[]
    stocks.sort((a,b)=>a.change_pct-b.change_pct||a.ticker.localeCompare(b.ticker))
    const time=daily?snapshot.generated_at_et:h?.updated_at_et
    return {...period,rows,ranks,stamp:stamp(time),time,stocks,
      byName:new Map(rows.map(s=>[s.sector,s])),breadth:breadth(rows),
      winners:values.filter(n=>n>0).length,losers:values.filter(n=>n<0).length,
      maxAbs:Math.max(.0001,...values.map(Math.abs))}
  })
  const names=[...new Set(groups.flatMap(g=>g.rows.map(s=>s.sector)))]
  const complete=names.filter(s=>groups.every(g=>g.ranks.has(s)))
  return {groups,names,complete}
}
export type HealthData=ReturnType<typeof sectorData>
export type Horizon=HealthData['groups'][number]

export function movement(g:Horizon){
  const useDown=g.losers>g.winners
  return {n:useDown?g.losers:g.winners,word:useDown?'fell':'rose',tone:useDown?'down':'up'}
}

// One wedge per sector, with area proportional to the number of securities.
// Allocate whole dots by circumference, preserving each sector's exact count.
export function wheel(rows:SectorRecord[]){
  const n=rows.reduce((t,row)=>t+row.stocks,0)
  const turn=Math.PI*2
  const gap=Math.min(.042,turn/(rows.length||1)*.11)
  const split=Math.ceil(rows.length/2)
  // Balance the two columns at the top and bottom, preserving sector areas.
  const leftSize=rows.slice(0,split).reduce((sum,r)=>sum+r.stocks,0)/n*(turn-rows.length*gap)+split*gap
  const offset=(leftSize-Math.PI)/2
  let cursor=0
  const point=(r:number,a:number)=>[180+r*Math.cos(a),180+r*Math.sin(a)]
  return rows.map((s,index)=>{
    const left=index<split
    if(index===split)cursor=0
    const sweep=(turn-rows.length*gap)*s.stocks/n
    const base=-Math.PI/2+offset
    const start=left?base-cursor-gap/2-sweep:base+cursor+gap/2,end=start+sweep
    cursor+=sweep+gap
    const arc=(r:number,a:number,b:number)=>'M'+point(r,a).join(' ')+' A'+r+' '+r+' 0 '+(b-a>Math.PI?1:0)+' 1 '+point(r,b).join(' ')
    const dots:{x:number;y:number;fill:string}[]=[]
    const rings=[104,115,126,137,148,159,170]
    const weight=rings.reduce((a,b)=>a+b,0)
    let sum=0,placed=0
    const coords:{x:number;y:number;angle:number}[]=[]
    for (const radius of rings){
      sum+=radius
      const count=Math.round(s.stocks*sum/weight)-placed
      placed+=count
      for(let j=0;j<count;j++){
        const angle=start+sweep*(j+.5)/count
        const [x,y]=point(radius,angle)
        coords.push({x,y,angle})
      }
    }
    coords.sort((a,b)=>a.angle-b.angle).forEach(({x,y},i)=>{
      const fill=i<s.advancing?palette.up:i<s.advancing+s.unchanged?palette.flat:palette.down
      dots.push({x,y,fill})
    })
    const mid=(start+end)/2
    const row=left?index:index-split
    const count=left?split:rows.length-split
    const y=360*(row+.5)/count
    const [x0,y0]=point(184,mid)
    const x1=left?-52:412
    const link='M'+x0+' '+y0+' C'+(left?Math.min(-14,x0-25):Math.max(374,x0+25))+' '+y0+' '+(left?-22:382)+' '+y+' '+x1+' '+y
    return {name:s.sector,sector:s,left,y,x1,link,dots,ring:arc(178,start,end),hit:arc(137,start-gap/2,end+gap/2-.0001),color:palette[direction(s.average_change_pct)]}
  })
}
