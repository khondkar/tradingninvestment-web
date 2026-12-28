import { complete, start } from './report'
import type { RollingChart } from './rollingChart'

const turn = Math.PI * 2
function wheelPoint(angle:number, radius:number) {
  return [+(200 + Math.sin(angle)*radius).toFixed(2), +(200 - Math.cos(angle)*radius).toFixed(2)]
}
function arc(radius:number,a:number,b:number) {
  return 'M'+wheelPoint(a,radius).join(' ')+' A'+radius+' '+radius+' 0 '+Number(b-a>Math.PI)+' 1 '+wheelPoint(b,radius).join(' ')
}
function shade(rate:number) {
  if(rate===0) return '#5b7288'
  const band=Math.min(4,Math.floor(Math.abs(rate)/10))
  return (rate>0 ? ['#27aca2','#00988a','#007e71','#006a5e','#005348']
    : ['#ed8979','#de625d','#ca4751','#b5314c','#912340'])[band]
}

// The outside arcs measure shares of years. Allocate whole dots to the
// concentric tracks by circumference, keeping exactly one per observation.
export function calendarRing(first:number,last:number,key:RollingChart['focus']['key']) {
  const rows = complete.slice(first-start,last-start+1).map(row=>({year:row.year,rate:row[key]}))
    .sort((a,b)=>b.rate-a.rate || a.year-b.year)
  const n=rows.length
  const tracks=n>=118?[111,133,155,177]:n>=70?[116,145,174]:n>=40?[123,165]:[145]
  const total=tracks.reduce((s,r)=>s+r,0)
  const arcs:{d:string;tone:string}[]=[]
  const marks:{year:number;rate:number;cx:number;cy:number;r:number;tone:string;d:string}[]=[]
  let offset=0
  for(const sign of [1,0,-1]){
    const group=rows.filter(row=>Math.sign(row.rate)===sign)
    const count=group.length
    if(!count)continue
    const a=offset*turn/n, b=(offset+=count)*turn/n
    const edge=Math.min(.025,(b-a)*.16)
    arcs.push({d:arc(193,a+edge,b-edge),tone:sign>0?'#007868':sign<0?'#bd4054':'#52667a'})
    const cells=tracks.map((radius,i)=>{
      const exact=count*radius/total
      return {radius,i,size:Math.floor(exact),fraction:exact%1}
    })
    const extra=count-cells.reduce((s,c)=>s+c.size,0)
    for(const cell of [...cells].sort((x,y)=>y.fraction-x.fraction).slice(0,extra))cell.size++
    const slots=cells.flatMap(({radius,size})=>Array.from({length:size},(_,i)=>{
      const gap=Math.min(.018,(b-a)*.05)
      const step=(b-a-2*gap)/size
      return {angle:a+gap+(i+.5)*step,radius,step}
    })).sort((x,y)=>x.angle-y.angle)
    const dotRadius=Math.min([0,16,15,11,8.9][tracks.length],...slots.map(s=>s.step*s.radius*.424))
    slots.forEach(({radius,angle},i)=>{
      const {rate,year}=group[i]
      const [cx,cy]=wheelPoint(angle,radius)
      const half=Math.PI/n-.021
      const mid=a+(i+.5)*turn/n
      marks.push({year,rate,cx,cy,r:dotRadius,tone:shade(rate),
        d:n<26?arc(145,mid-half,mid+half):''})
    })
  }
  return {arcs,marks}
}

export function wheelSummary(chart:RollingChart) {
  const {current,focus,length,dividends} = chart
  const rows = complete.slice(current.start-complete[0].year, current.end-complete[0].year+1)
  const up = rows.filter(row=>row[focus.key]>0).length
  const down = rows.filter(row=>row[focus.key]<0).length
  const {price,total} = dividends[length-1]
  // Use the original balances, never the abbreviated millions or billions.
  const ratio = total/price
  const multiple = Number.isFinite(ratio) && price>0
    ? ratio.toFixed(ratio>=100 ? 0 : ratio>=10 ? 1 : 2)+'×' : null
  return {up,down,flat:length-up-down,multiple}
}
