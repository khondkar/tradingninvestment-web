import {useState,useRef,useEffect,type PointerEvent} from 'react'
import {ticks} from 'd3'
import {amountLabel} from './amount'
import {mark} from './compoundMath'
import {change,compactMoney,label,type TenYear,type DecadeStory} from './decadeData'

const ink='#092236',slate='#385169',blue='#225899',sea='#006a58',red='#ab2848'
const tones={cash:blue,real:sea}
const measures=['cash','real'] as const
function symbol(key:'cash'|'real',x:number,y:number,r:number){
  return key==='cash'?<circle cx={x} cy={y} r={r} fill={blue} stroke="white" strokeWidth="1.4"/>:
   <path d={'M'+x+' '+(y-r*1.25)+'l'+r*1.25+' '+r*1.25+'l-'+r*1.25+' '+r*1.25+'l-'+r*1.25+' -'+r*1.25+'Z'} fill={sea} stroke="white" strokeWidth="1.35"/>
}
function legend(w:number,amount:number){
  const small=w<670,fs=small?Math.min(14,w*.0398):Math.min(17.5,w*.0225)
  const val=compactMoney(amount)
  return <g fontSize={fs} fontWeight="655">
    {measures.map((k,i)=>{
      const pos=i===0?1:w*(small?.292:.279)
      return <g key={k} transform={'translate('+pos+' 0)'}>
        <line x1="0" x2={small?18:29} y1="14" y2="14" stroke={tones[k]} strokeWidth="2.5"/>
        {symbol(k,small?9:14,14,small?4.4:6)}
        <text x={small?22:36} y={14+fs*.34} fill={tones[k]}>{i?'Buying power':small?'Balance':'Account balance'}</text>
      </g>
    })}
    <g transform={'translate('+(w-3)+' 0)'}>
      <text y={14+fs*.34} textAnchor="end" fontSize={Math.min(fs,w*(small?.235:.28)/((val.length+6)*.56))} fill={slate}>{(small?'':'Start ')+val+(small?' start':'')}</text>
      <line x1={small?-w*.295:-Math.min(w*.354,fs*(val.length+6)*.59+30)} x2={small?-w*.25:-Math.min(w*.32,fs*(val.length+6)*.59+5)} y1="14" y2="14" stroke="#628097" strokeDasharray="3 3" strokeWidth="1.7"/>
    </g>
  </g>
}
function lossMap(s:DecadeStory,w:number){
  const small=w<670,mini=w<380
  const left=small?Math.min(136,w*.346):Math.min(225,w*.236),step=(w-left)/s.all.length
  const fs=small?Math.min(14,w*.041):Math.min(18,w*.022)
  const title=s.rolling?'Start year':'Decade'
  const h=small?22:27,gap=small?28:34
  const mapTop=small?27:31
  const shape=(k:'cash'|'real',r:TenYear,i:number)=>{
    const loss=r[k]<1
    const pad=s.rolling?Math.min(step*.1,.68):small?1:2
    const cellWidth=step-2*pad
    return <g key={i} transform={'translate('+(left+step*i)+' 0)'} data-start={r.start} data-result={loss?'loss':'gain'}>
      <rect width={step} height={h} fill="transparent"/>
      <rect x={pad} y={s.rolling&&!loss?3:0} width={cellWidth} height={s.rolling&&!loss?h-6:h} rx={s.rolling?1:small?3:5}
        fill={loss?'#ba3450':s.rolling?'#aeddd1':'#dcf2eb'}/>
      {!s.rolling&&<path d={'M'+(step/2-4.2)+' '+h/2+'h8.4'+(loss?'':'m-4.2 -4.2v8.4')} stroke={loss?'white':'#11755f'} strokeLinecap="round" strokeWidth="2"/>}
    </g>
  }
  return <g>
    <text y="16" x="0" fill={slate} fontSize={small?12:15} fontWeight="630">{small?'Losses':title}</text>
    {s.all.map((r,i)=>{
      if(s.rolling&&i!==0&&i!==s.all.length-1&&((r.start%(small?40:20)!==0)||step*i<(small?43:66)||step*(s.all.length-1-i)<(small?43:66)))return null
      if(!s.rolling&&small&&i%3!==0)return null
      const xx=left+step*(i+.5)
      return <g key={i}>
        <text x={xx} y={small?15:17} textAnchor={s.rolling&&i===0?'start':s.rolling&&i===s.all.length-1?'end':'middle'}
          fill={slate} fontSize={small?(mini?11.4:12.5):s.rolling?15:Math.min(15,step*.30)} fontWeight="650">{s.rolling||small?r.start:r.start+'s'}</text>
        {small&&!s.rolling&&<line x1={xx} y1="19" x2={xx} y2="25" stroke="#7490a3"/>}
      </g>
    })}
    {measures.map((k,i)=>{
      const count=k==='cash'?s.cashDown:s.realDown
      const text=k==='cash'?'Lost dollars':'Lost buying power'
      return <g key={k}>
        {small&&<g fontWeight="630">
          <text x="0" y={mapTop+i*gap+16} fontSize={Math.min(14,w*.039)}>{i?'Buying power':'Balance'}</text>
          <text x={left-8} textAnchor="end" y={mapTop+i*gap+16} fontSize={Math.min(15,w*.044)} fill={red} fontWeight="730">{count}</text>
        </g>}
        {!small&&<text x="0" y={mapTop+i*gap+h*.7} fontSize={fs} fontWeight="640" fill={ink}>
          <tspan fill={red} fontWeight="750">{count}</tspan> {text.toLowerCase()}
        </text>}
        <g transform={'translate(0 '+(mapTop+i*gap)+')'}>{s.all.map((r,j)=>shape(k,r,j))}</g>
      </g>
    })}

  </g>
}

type Area={l:number;r:number;h:number;t:number}
function paths(r:TenYear,area:Area,lo:number,hi:number,detail:boolean,small:boolean,active?:number,log=false){
  const x=(i:number)=>area.l+i*(area.r-area.l)/10
  const y=(v:number)=>area.t+area.h*(log?Math.log(hi/v)/Math.log(hi/lo):(hi-v)/(hi-lo))
  const coords=(k:'cash'|'real')=>r.trail.map((p,i)=>x(i).toFixed(2)+','+y(p[k]).toFixed(2))
  const dy=y(1),sw=detail?(small?2.6:3.7):small?1.95:2.85
  return <g>
    <rect x={area.l} y={dy} width={area.r-area.l} height={Math.max(0,area.t+area.h-dy)} fill="#fdf1f3" opacity=".65"/>
    <polygon points={coords('cash').concat(coords('real').reverse()).join(' ')} fill="#b1e6dc" opacity=".60"/>
    <line x1={area.l} x2={area.r} y1={dy} y2={dy} stroke="#698097" strokeWidth={detail?1.6:1.1} strokeDasharray="4 4"/>
    {measures.map(k=><polyline key={k} data-path={k} points={coords(k).join(' ')} stroke={tones[k]} fill="none" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"/>)}
    <circle cx={area.l} cy={dy} r={detail?5:small?3.1:4.4} fill={ink} stroke="white" strokeWidth="1.4"/>
    {detail&&r.trail.slice(1,-1).map((p,j)=><g key={j}>{measures.map(k=><circle key={k} cx={x(j+1)} cy={y(p[k])}
       r={small?2.8:4.2} fill={tones[k]} stroke="white" strokeWidth="1.25"/>)}</g>)}
    {symbol('cash',area.r,y(r.cash),detail?6.8:small?3.9:5.3)}
    {symbol('real',area.r,y(r.real),detail?6.8:small?3.9:5.3)}
    {active!==undefined&&<g>
      <line x1={x(active)} x2={x(active)} y1={area.t} y2={area.t+area.h} stroke={ink} strokeDasharray="3 3" strokeWidth="1.45"/>
      {symbol('cash',x(active),y(r.trail[active].cash),6)}
      {symbol('real',x(active),y(r.trail[active].real),6)}
    </g>}
  </g>
}
function compare(s:DecadeStory,w:number,rowH:number,small:boolean){
  const hi=Math.max(1.2,...s.show.flatMap(r=>r.trail.flatMap(p=>[p.cash,p.real])))*1.035
  const lo=Math.min(0.8,...s.show.flatMap(r=>r.trail.flatMap(p=>[p.cash,p.real])))*.89
  const mini=w<360
  const box=small?{l:6,r:w*.465-7,t:38,h:rowH-50}:{l:w*.188,r:w*.586,t:12,h:rowH-24}
  return s.show.map((r,i)=>{
    const outcome=r.cash<1&&r.real<1?'Lost both':r.cash<1?'Dollar loss':r.real<1?'Real loss':'Gained both'
    const start=label(r,s.rolling)
    return <g key={r.start} data-start={r.start} transform={'translate(0 '+(rowH*i)+')'}>
      <rect width={w} height={rowH} fill="transparent" className="ld-hit"/>
      <line x1="0" x2={w} stroke="#d0dfe6"/>
      <text x="1" y={small?23:rowH*.42} fontWeight="740" fontSize={small?mini?16:18:Math.min(s.rolling?22:27,w*(s.rolling?.026:.034))} letterSpacing="-.55">{start}</text>
      <text x={small?w-2:1} textAnchor={small?'end':'start'} y={small?22:rowH*.69} fontSize={small?mini?12:14:Math.min(15.6,w*.0195)} fill={slate} fontWeight="580">CPI {change(r.prices)}</text>
      {small&&<text x={w*.489} y="22" textAnchor="middle" fontSize={mini?11.6:13} fill={r.cash<1&&r.real<1?red:slate} fontWeight="650">{outcome}</text>}
      {paths(r,box,lo,hi,false,small,undefined,s.rolling)}
      {measures.map((k,j)=>{
        const val=compactMoney(s.amount*r[k]),p=change(r[k]),isDown=r[k]<1
        const top=small?46+j*31:rowH*.44
        const tx=small?w*.514:w*(j===0?.788:.993)
        const size=small?Math.min(17,w*.049,w*.235/(val.length*.56)):Math.min(27,w*.032,w*.15/(val.length*.55))
        const ps=small?Math.min(15,w*.044,w*.202/(p.length*.56)):Math.min(19,w*.025)
        return <g key={k} fontWeight="710">
          {symbol(k,small?tx-10:tx-Math.min(w*.162,size*val.length*.532+13),top-size*.32,small?4.65:6)}
          <text x={tx} y={top} textAnchor={small?'start':'end'} fontSize={size} fill={tones[k]} letterSpacing="-.5">{val}</text>
          <text x={small?w-1:tx} y={small?top:rowH*.73} textAnchor="end" fontWeight="660" fontSize={ps} fill={isDown?red:sea}>{p}</text>
        </g>
      })}
    </g>
  })
}
function single(s:DecadeStory,w:number,h:number,small:boolean,active?:number){
  const r=s.focus!,point=r.trail[active??10]
  const vals=r.trail.flatMap(p=>[p.cash,p.real])
  const max=Math.max(...vals),min=Math.min(...vals),pad=(max-min)*.085
  const lo=Math.max(0,min-pad),hi=max+pad
  const ticksY=ticks(lo*s.amount,hi*s.amount,small?4:5)
  const fs=small?12:16
  const l=Math.max(small?43:68,...ticksY.map(v=>mark(v).length*fs*.59+8))
  const area={l,r:w-(small?18:25),t:small?103:116,h:h-(small?139:164)}
  const y=(v:number)=>area.t+area.h*(hi-v)/(hi-lo)
  return <g>
    <text x="1" y="20" fontSize={small?15:19} fontWeight="710">{active===undefined?r.span:active===0?'At the start':'End of '+point.year}</text>
    <text x={w-2} textAnchor="end" y="20" fontSize={small?14:18} fontWeight="650" fill={slate}>CPI {change(point.prices)}</text>
    {measures.map((k,i)=>{
      const tx=i?w*.515:0
      const v=compactMoney(s.amount*point[k])
      const size=Math.min(small?24:40,w*.44/(v.length*.54))
      return <g key={k}>
        <text x={tx} y={small?55:72} fontSize={size} fill={tones[k]} fontWeight="740" letterSpacing="-.7">{v}</text>
        <text x={tx} y={small?78:98} fontSize={small?14:18} fill={point[k]<1?red:sea} fontWeight="680">{change(point[k])}</text>
      </g>
    })}
    {ticksY.map(v=><g key={v}>
      <line x1={area.l} x2={area.r} y1={y(v/s.amount)} y2={y(v/s.amount)} stroke="#c6dce1" strokeDasharray="3 5"/>
      <text x={area.l-7} y={y(v/s.amount)+fs*.3} fontSize={fs} textAnchor="end" fill={slate}>{mark(v)}</text>
    </g>)}
    {r.trail.map((p,i)=>!small||i%2===0?<text key={i} x={area.l+(area.r-area.l)*i/10} y={h-9} fontSize={fs} fill={slate} textAnchor="middle">{i?p.year:'Start'}</text>:null)}
    {paths(r,area,lo,hi,true,small,active)}
    {r.trail.map((_,i)=>{
      const step=(area.r-area.l)/10
      return <rect key={i} data-point={i} x={area.l+step*(i-.5)} width={step} y={area.t} height={area.h+21} fill="transparent"/>
    })}
  </g>
}
export function DecadeArt({s,width,active,print=false}:{s:DecadeStory;width:number;active?:number;print?:boolean}){
  const small=width<670,rowH=small?102:Math.min(112,82+width*.027)
  const top=s.focus?0:small?90:116
  const graph=top+(small?39:46)
  const detailH=small?340:452
  const h=graph+(s.focus?detailH:s.show.length*rowH)+2
  return <svg xmlns="http://www.w3.org/2000/svg" width={width} height={h} viewBox={'0 0 '+width+' '+h} fill={ink} fontWeight="600"
    role="img" aria-label={s.description} fontFamily={print?'Arial,sans-serif':'Instrument Sans,Segoe UI,Arial,sans-serif'}>
    <rect width={width} height={h} fill="white"/>
    {!s.focus&&lossMap(s,width)}
    <g transform={'translate(0 '+top+')'}>{legend(width,s.amount)}</g>
    <g transform={'translate(0 '+graph+')'}>{s.focus?single(s,width,detailH,small,active):compare(s,width,rowH,small)}</g>
  </svg>
}
export function DecadePlot({s,choose}:{s:DecadeStory;choose:(year:number)=>void}){
  const ref=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(1000)
  const [active,inspect]=useState<number>()
  useEffect(()=>{
    const host=ref.current!
    const sync=()=>{if(host.clientWidth)resize(host.clientWidth)}
    sync()
    const observer=new ResizeObserver(sync)
    observer.observe(host)
    return ()=>observer.disconnect()
  },[])
  const find=(e:PointerEvent<HTMLDivElement>)=>{
    if(!s.focus)return
    const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-point]')
    if(hit&&ref.current?.contains(hit))inspect(Number(hit.getAttribute('data-point')))
    else if(e.pointerType==='mouse')inspect(undefined)
  }
  const year=s.focus?.trail[active??10]
  return <>
    <div ref={ref} className="ld-plot" role={s.focus?'slider':'group'} tabIndex={s.focus?0:undefined}
      aria-label={s.focus?'Inspect a year':'Decades by outcome'} aria-valuemin={s.focus?0:undefined} aria-valuemax={s.focus?10:undefined}
      aria-valuenow={s.focus?active??10:undefined}
      aria-valuetext={year?(active===0?'Starting balance '+amountLabel(s.amount):year.year+' balance '+compactMoney(s.amount*year.cash)+', buying power '+compactMoney(s.amount*year.real)):undefined}
      onPointerMove={e=>{if(e.pointerType==='mouse'||e.buttons)find(e)}} onPointerDown={find} onPointerLeave={e=>{if(e.pointerType==='mouse')inspect(undefined)}}
      onPointerCancel={()=>inspect(undefined)} onBlur={()=>inspect(undefined)}
      onClick={e=>{
        const item=(e.target as Element).closest('[data-start]')
        if(item)choose(Number(item.getAttribute('data-start')))
      }}
      onKeyDown={e=>{
        if(!s.focus)return
        const i=active??10,keys:Record<string,number>={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i+1,ArrowDown:i-1,Home:0,End:10}
        if(e.key==='Escape')inspect(undefined)
        if(e.key in keys){e.preventDefault();inspect(Math.min(10,Math.max(0,keys[e.key])))}
      }}>
      <DecadeArt s={s} width={width} active={active}/>
    </div>
    <div hidden aria-hidden="true" className="ld-print"><DecadeArt s={s} width={1000} print/></div>
    <div hidden aria-hidden="true" className="ld-email"><DecadeArt s={s} width={480} print/></div>
  </>
}
