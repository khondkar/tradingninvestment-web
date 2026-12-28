import {useEffect,useRef,useState,type MouseEvent} from 'react'
import {ticks} from 'd3'
import {dollars,spoken} from './compoundMath'
import {buyingPower,type InflationStory} from './inflationData'
import {pct} from './report'

const ink='#091f36',muted='#385067',teal='#006959',blue='#235896',rose='#a02c46',rule='#d3e1e7'
function layout(w:number){
  const small=w<636,tiny=w<347
  const font=small?Math.max(12,Math.min(17,w*.038)):Math.min(18,14+w*.003)
  const rates=small?font*5.5+5:108
  const top=rates+font*4.8+8,base=top+(small?155:215)
  const left=font*3.3,right=w-10,foot=base+font*2.75
  const height=foot+font*7.25
  return {w,height,font,small,tiny,rates,top,base,left,right,foot}
}
type Props={s:InflationStory;w:number;pick:number;mode:'wide'|'email'|'screen'}
function Art({s,w,pick,mode}:Props){
  const {height,font,small,tiny,rates,top,base,left,right,foot}=layout(w)
  const {points,n,nominal,real,first}=s
  const current=points[pick]
  const year=pick?'End of '+current.year:'Start of '+first
  const rateSize=small?Math.min(w*.075,38):Math.min(w*.053,51)
  const raw=points.map(p=>p.power),min=Math.min(...raw),max=Math.max(...raw)
  // Include the starting benchmark, allowing deflation to lift the line above it.
  const span=Math.max(max-min,4)
  const low=Math.max(0,min-span*.12),high=max+span*.095
  const x=(i:number)=>left+(right-left)*i/n
  const y=(v:number)=>top+(base-top)*(high-v)/(high-low)
  const line=raw.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join('')
  const anchor=y(100),area=line+'L'+right+' '+anchor+'Z'
  const tickYears=ticks(first-1,s.last,Math.min(n,small?4:8))
    .map(year=>year-first+1).filter(i=>x(i)-left>font*5.55&&right-x(i)>font*4.1)
  const peak=raw.indexOf(max),tag=x(peak)+font*4.9
  const showHigh=pick===n&&max>110&&tag+font*7.8<right&&anchor-y(max)>font*3.8&&
    raw.every((v,i)=>x(i)<tag||x(i)>tag+font*7.8||y(v)-y(max)>font*1.15)
  const values=ticks(low,high,4).filter(v=>Math.abs(y(v)-anchor)>font*1.35)
  const key='ip-'+mode
  const color=current.power<100?rose:current.power>100?teal:ink
  const single=n===1,selected=pick!==n
  const screen=mode==='screen'
  const headings=small?['Average','CAGR','After inflation']:['Average annual return','Compound growth','Growth after inflation']
  const fs=small?Math.min(w*.041,font):font*1.05
  const topLabel=small?rates*.255:25,topPct=small?rates*.725:83
  const value=buyingPower(current.power)
  const cashLabel='Buying power of $100'
  const refLabel='In dollars from the start of '+first
  const pad=small?Math.round(w*.035):22
  const startLabel=(small&&s.startMoney.length>10?dollars(s.amount):s.startMoney)+' invested'
  return <svg width={w} height={height} xmlns="http://www.w3.org/2000/svg" viewBox={'0 0 '+w+' '+height}
    fontFamily={screen?'inherit':'Arial, sans-serif'} fill={ink} fontWeight="650" fontSize={font} aria-hidden="true">
    <defs>
      {([[teal,top],[rose,base]] as const).map(([c,v],j)=><linearGradient key={j} id={key+'-fill'+j} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={anchor} y2={v}>
        <stop offset="0" stopColor={c} stopOpacity=".035"/><stop offset="1" stopColor={c} stopOpacity=".23"/>
      </linearGradient>)}
      <clipPath id={key+'-up'}><rect x="0" y="0" width={w} height={anchor}/></clipPath>
      <clipPath id={key+'-down'}><rect x="0" y={anchor} width={w} height={height-anchor}/></clipPath>
    </defs>
    {[nominal.mean,nominal.cagr,real.cagr].map((v,i)=>{
      const tx=w*(i+.5)/3,txt=pct(v),size=Math.min(rateSize,(w*.3)/(txt.length*.56))
      return <g key={i} textAnchor="middle">
        <text x={tx} y={topLabel} fill={muted} fontSize={fs} letterSpacing="-.025em">{headings[i]}</text>
        <text x={tx} y={topPct} fill={v<0?rose:[ink,blue,teal][i]} fontWeight="760" fontSize={size} letterSpacing="-.05em">{txt}</text>
        {i!==2&&<path d="M-3 -6L3 0L-3 6" transform={'translate('+(w*(i+1)/3)+' '+(topPct-rateSize*.35)+') scale('+(small?.75:1.25)+')'} stroke="#83a2ae" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>}
      </g>
    })}
    <path d={'M0 '+rates+'H'+w} stroke={rule}/>
    <text x="1" y={rates+font*2.1} fontSize={font*(small?1.32:1.55)} fontWeight="750" letterSpacing="-.04em">{cashLabel}</text>
    <text x="1" y={rates+font*3.6} fill={muted} fontSize={font*(tiny?.94:1)}>{refLabel}</text>
    <text x={w-2} y={rates+font*1.48} textAnchor="end" fill={muted}>{year}</text>
    <text x={w-2} y={rates+font*3.72} textAnchor="end" fill={color} fontWeight="770" letterSpacing="-.04em"
      fontSize={Math.min(font*(small?1.85:2.22),w*.34/(value.length*.55))}>{value}</text>
    {values.map(v=><g key={v}>
      <path d={'M'+left+' '+y(v)+'H'+right} stroke={rule} strokeWidth="1"/>
      <text x={left-9} y={y(v)+font*.35} textAnchor="end" fontSize={font*.9} fill={muted}>{'$'+v}</text>
    </g>)}
    {['up','down'].map((id,j)=><g key={id} clipPath={'url(#'+key+'-'+id+')'}>
      <path d={area} fill={'url(#'+key+'-fill'+j+')'}/>
      <path d={line} fill="none" stroke={j?rose:teal} strokeWidth={small?2.7:3.65} strokeLinejoin="round" strokeLinecap="round"/>
    </g>)}
    <text x={left-9} y={anchor+font*.35} textAnchor="end" fontWeight="740" fontSize={font*.94}>$100</text>
    <path d={'M'+left+' '+anchor+'H'+right} stroke="#4b687b" strokeWidth="1.4" strokeDasharray="5 5"/>
    <circle cx={left} cy={anchor} r={4} fill={ink}/>
    {showHigh&&<g fill={teal}>
      <path d={'M'+x(peak)+' '+y(max)+'H'+(tag-5)} stroke={teal} strokeDasharray="3 3" strokeWidth="1.25"/>
      <circle cx={x(peak)} cy={y(max)} r={4.5} stroke="white" strokeWidth="1.6"/>
      <text x={tag} y={y(max)+font*.32} fontWeight="750" stroke="white" strokeWidth="4" paintOrder="stroke">{points[peak].year} · {buyingPower(max)}</text>
    </g>}
    {selected&&<path d={'M'+x(pick)+' '+top+'V'+base} stroke={ink} strokeWidth="1.25" strokeDasharray="3 4"/>}
    <circle cx={x(pick)} cy={y(current.power)} r={9} fill={color} opacity=".16"/>
    <circle cx={x(pick)} cy={y(current.power)} r={6.2} fill={color} stroke="white" strokeWidth="2.25"/>
    {[0,...tickYears,n].map(i=><text key={i} x={x(i)} y={base+font*1.43} fill={muted} fontSize={font*.95} textAnchor={!i?'start':i===n?'end':'middle'}>
      {i?(single?'Dec '+first:points[i].year):'Jan '+first}</text>)}
    <g transform={'translate(0 '+foot+')'}>
      <rect width={w} height={height-foot-1} rx="16" fill="#f1f6f8"/>
      <text x={pad} y={font*1.7} fontSize={font*(tiny?.94:1.05)} fontWeight="710">{startLabel}</text>
      <text x={w-pad} y={font*1.7} textAnchor="end" fill={muted}>{year}</text>
      <path d={'M'+pad+' '+font*2.42+'H'+(w-pad)} stroke="#cddce4"/>
      {[current.balance,current.adjusted].map((v,i)=>{
        const tx=i?w/2+pad:pad
        const text=dollars(v)
        return <g key={i} fill={v<s.amount?rose:i?teal:blue}>
          <text x={tx} y={font*3.98} fontSize={font*(tiny?.93:1.04)}>{i?(small?'In '+first+' dollars':'Purchasing power in '+first+' dollars'):'Account balance'}</text>
          <text x={tx} y={height-foot-font*.96} fontWeight="755" fontSize={Math.min(font*(small?1.85:1.95),(w/2-2*pad)/(text.length*.56))} letterSpacing="-.043em">{text}</text>
        </g>
      })}
      <path d={'M'+(w/2)+' '+font*3.12+'V'+(height-foot-font*.9)} stroke="#c3d7de"/>
    </g>
  </svg>
}
export function InflationArt({s}:{s:InflationStory}){
  const ref=useRef<HTMLDivElement>(null)
  const [w,resize]=useState(1000),[index,change]=useState<number|null>(null)
  useEffect(()=>{
    const node=ref.current!
    const sync=()=>{if(node.clientWidth)resize(node.clientWidth)}
    const obs=new ResizeObserver(sync)
    sync();obs.observe(node)
    return ()=>obs.disconnect()
  },[])
  const pick=index??s.n
  const active=s.points[pick]
  const {left,right,top,base}=layout(w)
  function locate(e:MouseEvent<HTMLDivElement>){
    const box=e.currentTarget.getBoundingClientRect(),dx=e.clientX-box.x,dy=e.clientY-box.y
    if(dy<top-8||dy>base+16){if(e.type==='mousemove')change(null);return}
    change(Math.max(0,Math.min(s.n,Math.round(s.n*(dx-left)/(right-left)))))
  }
  return <>
    <div ref={ref} className="ip-screen" tabIndex={0} role="slider" aria-label="Inspect buying power and stock balance by year" aria-valuemin={0} aria-valuemax={s.n} aria-valuenow={pick}
      aria-valuetext={(pick?'End of '+active.year:'Start of '+s.first)+'. Buying power per $100, '+buyingPower(active.power)+'. Balance '+spoken(active.balance)+', worth '+spoken(active.adjusted)+' in starting dollars.'}
      onClick={locate} onMouseMove={locate} onMouseLeave={()=>change(null)} onBlur={()=>change(null)}
      onKeyDown={e=>{
        const moves:Record<string,number>={ArrowLeft:pick-1,ArrowDown:pick-1,ArrowRight:pick+1,ArrowUp:pick+1,Home:0,End:s.n,Escape:s.n}
        if(Object.hasOwn(moves,e.key)){e.preventDefault();change(Math.min(s.n,Math.max(0,moves[e.key])))}
      }}>
      <Art w={w} pick={pick} s={s} mode="screen"/>
    </div>
    <div hidden aria-hidden="true" className="ip-print"><Art w={1000} pick={s.n} s={s} mode="wide"/></div>
    <div hidden aria-hidden="true" className="ip-email"><Art w={480} pick={s.n} s={s} mode="email"/></div>
  </>
}
