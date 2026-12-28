import {memo} from 'react'

export type Sector = {name:string; size:number; color:string; symbol:string}
export const fraction=(n:number,total:number)=>(100*n/total).toFixed(1)+'%'
const ink='#091e31', dim='#36516a', sea='#006658'
const smallName:Record<string,string>={
 'Consumer Discretionary':'Discretionary','Communication Services':'Communication','Information Technology':'Technology'
}
const at=(r:number,a:number)=>[+(200+r*Math.sin(a)).toFixed(2),+(200-r*Math.cos(a)).toFixed(2)]
function arc(r:number,a:number,b:number){
  return 'M'+at(r,a).join(' ')+' A'+r+' '+r+' 0 0 1 '+at(r,b).join(' ')
}
// Divide each sector among concentric rings in proportion to circumference.
// Largest remainders ensure exactly one dot per listed security.
function dotGroup(size:number,start:number,end:number){
  const rings=[108,122,136,150,164,178]
  const weight=rings.reduce((s,r)=>s+r,0)
  const exact=rings.map(r=>size*r/weight)
  const counts=exact.map(Math.floor)
  const order=rings.map((_,i)=>i).sort((i,j)=>(exact[j]-counts[j])-(exact[i]-counts[i]))
  order.slice(0,size-counts.reduce((a,b)=>a+b,0)).forEach(i=>counts[i]++)
  const gap=.023
  return rings.flatMap((r,i)=>Array.from({length:counts[i]},(_,k)=>{
    const [cx,cy]=at(r,start+gap+(k+.5)*(end-start-2*gap)/counts[i])
    return <circle key={i+'-'+k} cx={cx} cy={cy} r={Math.min(4.28,(end-start-2*gap)*r/counts[i]*.43)}/>
  }))
}
type Chart={sectors:Sector[];total:number;companies:number;active:string}
type Events={onPick?:(name:string)=>void;onPoint?:(name:string)=>void}
const Dots=memo(function Dots({size,start,end}:{size:number;start:number;end:number}){
  return <>{dotGroup(size,start,end)}</>
})
export function SectorRing({sectors,total,companies,active,onPick,onPoint}:Chart&Events){
  const focus=sectors.find(s=>s.name===active)
  let offset=0
  return <g>
    {sectors.map(({name,size,color})=>{
      const a=offset*Math.PI*2/total,b=(offset+=size)*Math.PI*2/total
      const chosen=focus?.name===name
      return <g key={name} data-sector={name} fill={color} opacity={focus && !chosen ? .18 : 1}
        onPointerEnter={onPoint?e=>{if(e.pointerType==='mouse')onPoint(name)}:undefined}
        onPointerLeave={onPoint?()=>onPoint(''):undefined}
        onClick={onPick?()=>onPick(name):undefined}>
        <Dots size={size} start={a} end={b}/>
        <path d={arc(190,a+.02,b-.02)} fill="none" stroke={color} strokeWidth={chosen?7:4} strokeLinecap="round"/>
        {onPick&&<path d={arc(146,a,b)} fill="none" stroke="transparent" strokeWidth={100}/>}
      </g>
    })}
    <g textAnchor="middle" fill={ink} fontWeight="700" onClick={onPick&&focus?()=>onPick(''):undefined}>
      <circle cx="200" cy="200" r="94" fill="white"/>
      <text x="200" y="155" fontSize={focus?20:19} fill={dim}>{focus?(smallName[focus.name]||focus.name):companies+' companies'}</text>
      <text x="198" y="228" fontSize="79" letterSpacing="-4">{focus?.size??total}</text>
      <text x="200" y="262" fontSize="22" fill={sea}>{focus?fraction(focus.size,total)+' of '+total:'securities'}</text>
    </g>
  </g>
}

export function HoldingsPrint({narrow=false,...chart}:Chart&{narrow?:boolean}){
  const {sectors,active,total}=chart
  const w=narrow?480:1000, start=narrow?393:0,left=narrow?0:460, step=narrow?37:40
  const h=start+(sectors.length+1)*step
  return <svg xmlns="http://www.w3.org/2000/svg" width={w} height={h} viewBox={'0 0 '+w+' '+h} fontFamily="Arial, sans-serif" fill={ink} fontWeight="700">
    <g transform={narrow?'translate(47 0) scale(.965)':'translate(0 22) scale(1.08)'}><SectorRing {...chart}/></g>
    <g fontSize={narrow?16:18} fill={dim} transform={'translate(0 '+(start+step*.68)+')'}>
      <text x={left+6}>Sector</text><text x={w-175} textAnchor="end">ETF</text>
      <text x={w-95} textAnchor="end">Count</text><text x={w-6} textAnchor="end">Share</text>
    </g>
    {sectors.map(({name,size,symbol,color},i)=><g key={name} transform={'translate(0 '+(start+(i+1)*step)+')'} fontSize={narrow?17.4:19}>
      <path d={'M'+left+' 0H'+w} stroke="#d7e1e8"/>
      {active===name&&<rect x={left} width={w-left} height={step} rx={6} fill="#eaf6f3"/>}
      <circle cx={left+12} cy={step*.5} r={6.5} fill={color}/>
      <text x={left+28} y={step*.68}>{name}</text>
      <text x={w-175} y={step*.68} textAnchor="end" fontSize={narrow?16:17} fill={dim}>{symbol}</text>
      <text x={w-95} y={step*.68} textAnchor="end">{size}</text>
      <text x={w-6} y={step*.68} textAnchor="end" fill={sea}>{fraction(size,total)}</text>
    </g>)}
  </svg>
}
