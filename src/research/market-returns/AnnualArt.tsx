import {useId,useRef,useState,useEffect,type PointerEvent} from 'react'
import {signed,type AnnualRow,type AnnualStory} from './annualStory'
import {date,pct} from './report'
const ink='#0a253b',muted='#36526a',sea='#006653',green='#007b64',soft='#64b7a9',
      berry='#a42948',red='#c44460',blue='#28589a'
type Art={s:AnnualStory;grid:boolean;width:number;active?:number;print?:boolean}

function bands(s:AnnualStory,w:number,small:boolean){
  const vals=[s.hits,s.middle,s.down], colors=[green,soft,red]
  const txt=[sea,'#215d58',berry]
  const labels=small?[s.target+'% or more','0% to <'+s.target+'%','Losses']:['Up '+s.target+'% or more','0% to under '+s.target+'%','Losing years']
  const totalWidth=w-2
  const unit=totalWidth/s.n
  const size=small?Math.min(34,w*.091):Math.min(46,w*.054)
  const fs=small?Math.min(14,w*.039):Math.min(19,w*.0235)
  return <g>
    {vals.map((v,i)=>{
      const offset=i*(w/3)
      const start=(i===0?0:i===1?vals[0]:vals[0]+vals[1])*unit+1
      return <g key={i}>
        <g transform={'translate('+(offset+(small?1:7))+',0)'} fill={txt[i]}>
          <text y={size+1} fontWeight="750" fontSize={size} letterSpacing="-1.4">{v}</text>
          <text y={small?size+22:size-2} x={small?0:size*(String(v).length*.58+.26)} fontSize={fs} fontWeight="680" letterSpacing="-.24">{labels[i]}</text>
        </g>
        {i!==0&&<line x1={offset-(small?6:11)} x2={offset-(small?6:11)} y1="9" y2={small?size+22:size+3} stroke="#cfdee2"/>}
        {Array.from({length:v},(_,k)=><rect key={k} x={start+k*unit} y={small?size+34:size+18}
          width={Math.max(1,unit-Math.min(unit*.16,1.35))} height={small?11:15} rx={Math.min(1.6,unit*.2)} fill={colors[i]}/>)}
      </g>
    })}
  </g>
}

function timeline(s:AnnualStory,list:AnnualRow[],width:number,height:number,active:number|undefined,shade:string){
  const small=width<620,axis=small?41:61, right=width-(small?6:10)
  const inner=right-axis,part=inner/list.length
  const bar=Math.min(small?35:63,part*(part<5?.79:part<10?.78:.71))
  const x=(i:number)=>axis+part*(i+.5)
  const {mode,target}=s
  const data=s.selected.map(r=>r[mode])
  const top=Math.max(20,Math.ceil(Math.max(...data)/20)*20)
  const bottom=Math.min(0,Math.floor(Math.min(...data)/20)*20)
  const room=small?29:48,base=height-(small?26:40)
  const plotH=base-2*room
  const y=(v:number)=>room+(top-v)*plotH/(top-bottom)
  const size=small?11.8:15.5
  const ticks=Array.from({length:(top-bottom)/20+1},(_,i)=>top-i*20)
  const detailed=part>=(small?61:78)
  const all=list.filter(r=>!r.is_ytd)
  const local=all.map(r=>r[mode])
  const high=all[local.indexOf(Math.max(...local))],low=all[local.indexOf(Math.min(...local))]
  const showTarget=target<=top&&s.sign!=='Negative'
  const first=x(0),last=x(list.length-1)
  const count=Math.min(list.length,Math.max(2,Math.floor(inner/(small?52:79))))
  let years=Array.from({length:count},(_,i)=>count===1?0:Math.round(i*(list.length-1)/(count-1)))
  // Round ticks when the underlying years are continuous. Filtered lists use the actual dates.
  if(s.sign==='All'&&list.length>count&&count>2){
    const step=[2,5,10,20,25,30,40,50].find(v=>part*v>=(small?45:58))??50
    const candidates=list.map((_,i)=>i).filter(i=>list[i].year%step===0&&x(i)-first>(small?51:58)&&last-x(i)>(small?51:58))
    if(candidates.length)years=[0,...candidates,list.length-1]
  }
  const second=(primary:AnnualRow,up:boolean)=>{
    if(small||all.length<96||inner<740||s.sign!=='All')return undefined
    return all.filter(r=>(up?r[mode]>0:r[mode]<0)&&Math.abs(x(list.indexOf(r))-x(list.indexOf(primary)))>inner*.28)
      .sort((a,b)=>(up?-1:1)*(a[mode]-b[mode]))[0]
  }
  const nextHigh=second(high,true),nextLow=second(low,false)
  const flag=(row:AnnualRow,up:boolean)=>{
    if(!row||detailed||all.length<2||(!up&&row===high))return null
    const xx=x(list.indexOf(row)),yy=y(row[mode])
    const label=row.year+'   '+signed(row[mode])
    const tag=Math.min((small?14:18),width*.044)
    const cx=Math.max(axis+tag*3.6,Math.min(xx,right-tag*3.6))
    const ty=up?room-(small?12:19):base-room+(small?21:30)
    const color=row[mode]<0?berry:sea
    return <g fill={color} pointerEvents="none">
      <path d={'M'+xx+' '+yy+' V'+(ty+(up?6:-tag))+' H'+cx} stroke={color} strokeWidth="1.35" strokeDasharray="2 2" fill="none"/>
      <circle cx={xx} cy={yy} r={small?3.3:5} fill={color} stroke="white" strokeWidth="1.4"/>
      <text x={cx} y={ty} textAnchor="middle" fontSize={tag} fontWeight="730" letterSpacing="-.35">{label}</text>
    </g>
  }
  return <g>
    {showTarget&&<rect x={axis} y={room} width={inner} height={y(target)-room} fill="#edf8f4"/>}
    {bottom<0&&<rect x={axis} y={y(0)} width={inner} height={y(bottom)-y(0)} fill="#fff5f6"/>}
    {ticks.map(t=><g key={t}>
      <line x1={axis} x2={right} y1={y(t)} y2={y(t)} stroke={t===0?'#829aaa':'#cfdee3'}
        strokeDasharray={t?'3 4':undefined} strokeWidth={t?1:1.3}/>
      {(!showTarget||t===target||Math.abs(y(t)-y(target))>size*1.4)&&
        <text x={axis-6} textAnchor="end" y={y(t)+size*.34} fill={t===target&&showTarget?sea:muted}
          fontSize={size} fontWeight={t===0||t===target?720:560}>{t<0?'−'+(-t):t}%</text>}
    </g>)}
    {showTarget&&<>
      <path d={'M'+axis+' '+y(target)+'H'+right} stroke="#148673" strokeDasharray="5 4" strokeWidth="1.25" fill="none"/>
      {!ticks.includes(target)&&<text x={axis-6} textAnchor="end" y={y(target)+size*.34}
        fontSize={size} fill={sea} fontWeight="700">{target}%</text>}
    </>}
    {list.map((r,i)=>{
      const v=r[mode],xx=x(i),yy=y(v),isActive=r.year===active,up=v>=0
      const tone=r.is_ytd?blue:v<0?red:v===0?muted:v>=target?green:soft
      const barH=Math.max(v===0?1:1.1,Math.abs(y(0)-yy))
      const topY=up?y(0)-barH:y(0)
      const radius=Math.min(bar/2,3.6,barH/2),a=xx-bar/2
      const d=up?'M'+a+' '+y(0)+' V'+(topY+radius)+' q0 -'+radius+' '+radius+' -'+radius+' h'+(bar-2*radius)+' q'+radius+' 0 '+radius+' '+radius+' V'+y(0)+'Z':
        'M'+a+' '+y(0)+' V'+(y(0)+barH-radius)+' q0 '+radius+' '+radius+' '+radius+' h'+(bar-2*radius)+' q'+radius+' 0 '+radius+' -'+radius+' V'+y(0)+'Z'
      return <g key={r.year} data-year={r.year} data-return={v}>
        {isActive&&<path d={'M'+xx+' '+room+' V'+(base-room)} stroke={ink} strokeDasharray="3 3" strokeWidth="1.2"/>}
        <path d={d} fill={tone}/>
        {r.is_ytd&&<path d={d} fill={'url(#'+shade+')'}/>}
        {detailed&&<text x={xx} y={yy+(up?-10:21)} textAnchor="middle" fontWeight="720" fontSize={Math.min(16,part*.214)}
          fill={r.is_ytd?blue:up?sea:berry}>{signed(v)}</text>}
        {isActive&&<circle cx={xx} cy={yy} r={small?4.5:6.2} fill={ink} stroke="white" strokeWidth="2"/>}
        <rect x={xx-part/2} width={part} height={height} fill="transparent"/>
      </g>
    })}
    <g pointerEvents="none">
      {years.map(i=><text key={i} x={x(i)} y={height-6} fontSize={size} fontWeight="640" fill={list[i].is_ytd?blue:muted}
         textAnchor={list.length===1?'middle':x(i)===first&&part<45?'start':x(i)===last&&part<45?'end':'middle'}>
        {list[i].is_ytd?'YTD':list[i].year}
      </text>)}
      {flag(high,true)}{flag(low,false)}{nextHigh&&flag(nextHigh,true)}{nextLow&&flag(nextLow,false)}
    </g>
  </g>
}

function matrix(s:AnnualStory,columns:number,width:number,rowHeight:number,active?:number){
  const left=width<520?0:4
  const cell=(width-2*left)/columns
  const first=Math.floor(s.selected[0].year/columns)*columns
  const fs=Math.min(17,cell*.193)
  return s.selected.map(r=>{
    const v=r[s.mode],i=r.year-first,xx=(i%columns)*cell+left,yy=Math.floor(i/columns)*rowHeight
    const dark=r.is_ytd||v>=s.target||v<=-20
    const bg=r.is_ytd?blue:v<0?v<=-20?berry:'#ffe0e4':v>=s.target?green:v===0?'#eff2f4':'#cff0e6'
    const foreground=dark?'white':v<0?'#792339':'#074739'
    return <g key={r.year} data-year={r.year} data-return={v} transform={'translate('+xx+','+yy+')'} textAnchor="middle" fill={foreground}>
      <rect x="1.4" y="1.4" width={cell-2.8} height={rowHeight-2.8} rx="5" fill={bg} stroke={active===r.year?ink:undefined} strokeWidth="2.4"/>
      <text x={cell/2} y={rowHeight*.4} fontSize={Math.min(15,cell*(r.is_ytd?.174:.22))} fontWeight="610">{r.is_ytd?r.year+' YTD':r.year}</text>
      <text x={cell/2} y={rowHeight*.775} fontSize={Math.min(fs,cell*1.46/signed(v).length)} fontWeight="720" letterSpacing="-.35">{signed(v)}</text>
    </g>
  })
}
export function AnnualArt({s,grid,width,active,print}:Art){
  const shade='annual'+useId().replace(/\W/g,'')
  const small=width<620,cols=width<345?4:width<700?5:10
  const {selected:list}=s, first=list[0],end=list.at(-1)!
  const head=s.n?(small?Math.min(34,width*.091)+60:Math.min(46,width*.054)+55):0
  const split=small&&list.length>86
  const single=small?(split?210:298):Math.round(Math.min(463,width*.33+99))
  const rowH=width<700?49:57
  const gridH=(Math.floor(end.year/cols)-Math.floor(first.year/cols)+1)*rowH
  const splitAt=Math.ceil(list.length/2)
  const chartH=grid?gridH:split?single*2+13:single
  const tail=print&&(s.ytd||s.summary)?small?74:53:0
  const h=head+chartH+tail
  return <svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label={s.description}
    fontFamily={print?'Arial,sans-serif':'Instrument Sans,Segoe UI,Arial,sans-serif'} width={width} height={h}
    viewBox={'0 0 '+width+' '+h} fontWeight="600" fill={ink}>
    <defs>
      <pattern id={shade} patternUnits="userSpaceOnUse" width="6" height="6">
        <path d="M-1 1L1 -1M0 6L6 0M5 7L7 5" stroke="white" strokeOpacity=".82" strokeWidth="1.25"/>
      </pattern>
    </defs>
    <rect width={width} height={h} fill="white"/>
    {s.n>0&&bands(s,width,small)}
    <g transform={'translate(0,'+head+')'}>
      {grid?matrix(s,cols,width,rowH,active):split?<>
        {timeline(s,list.slice(0,splitAt),width,single,active,shade)}
        <g transform={'translate(0,'+(single+13)+')'}>{timeline(s,list.slice(splitAt),width,single,active,shade)}</g>
      </>:timeline(s,list,width,single,active,shade)}
    </g>
    {tail>0&&<g transform={'translate(0 '+(h-tail+14)+')'}>
      <rect width={width} height={tail-14} rx="5" fill="#edf4fd"/>
      {s.ytd&&<text x={small?width/2:12} textAnchor={small?'middle':'start'} y={s.summary&&small?22:25} fontSize={small?15:17} fill="#184d88" fontWeight="700">{s.partial}</text>}
      {!!s.summary&&<text x={small||!s.ytd?width/2:width-12} y={small&&s.ytd?46:25} fontSize={small?15:17} fill={ink} textAnchor={small||!s.ytd?'middle':'end'}>{s.n} full {s.n===1?'year':'years'} · Average {signed(s.summary.mean)} · Median {signed(s.summary.median)}</text>}
    </g>}
  </svg>
}

export function AnnualPlot({s,grid}:{s:AnnualStory;grid:boolean}){
  const host=useRef<HTMLDivElement>(null)
  const [width,setWidth]=useState(1000)
  const [active,setActive]=useState<number>()
  const row=s.selected.find(r=>r.year===active)
  useEffect(()=>{
    const el=host.current!
    const size=()=>{if(el.clientWidth)setWidth(el.clientWidth)}
    size()
    const observer=new ResizeObserver(size)
    observer.observe(el)
    return ()=>observer.disconnect()
  },[])
  const find=(e:PointerEvent<HTMLDivElement>)=>{
    const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-year]')
    if(hit&&host.current?.contains(hit))setActive(Number(hit.getAttribute('data-year')))
    else if(e.pointerType==='mouse')setActive(undefined)
  }
  const cursor=row||s.selected.at(-1)!
  const at=s.selected.indexOf(cursor)
  const cols=width<345?4:width<700?5:10
  const rowHeight=width<700?49:57
  const header=s.n?(width<620?Math.min(34,width*.091)+60:Math.min(46,width*.054)+55):0
  const group=Math.floor(cursor.year/cols)-Math.floor(s.selected[0].year/cols)
  const tipY=header+group*rowHeight+(group>3?-152:rowHeight+1)
  const dataLabel=(r:AnnualRow)=>r.year+(r.is_ytd?' YTD':'')+' · '+signed(r[s.mode])
  return <>
    <div className="ya-interactive" ref={host} role="slider" aria-label="Inspect annual returns"
      aria-valuemin={1} aria-valuemax={s.selected.length} aria-valuenow={at+1} aria-valuetext={dataLabel(cursor)}
      tabIndex={0} onPointerDown={find} onPointerMove={e=>{if(e.pointerType==='mouse'||e.buttons)find(e)}}
      onPointerLeave={e=>{if(e.pointerType==='mouse')setActive(undefined)}}
      onPointerCancel={()=>setActive(undefined)} onBlur={()=>setActive(undefined)}
      onKeyDown={e=>{
        if(e.key==='Escape'){setActive(undefined);return}
        const keys:Record<string,number>={ArrowLeft:at-1,ArrowRight:at+1,ArrowDown:at-1,ArrowUp:at+1,Home:0,End:s.selected.length-1}
        if(e.key in keys){e.preventDefault();setActive(s.selected[Math.min(s.selected.length-1,Math.max(0,keys[e.key]))].year)}
      }}>
      <AnnualArt s={s} width={width} grid={grid} active={active}/>
      {row&&<div className="ya-pop" role="tooltip" style={{[at<s.selected.length/2?'right':'left']:'3%',...(grid?{top:tipY}:{} )}}>
        <strong>{dataLabel(row)}</strong>
        {(['price_return','total_return','real_total_return','inflation'] as const).map((k,i)=><div key={k}><span>{['Price','Total','Real','Inflation'][i]}
          {row.is_ytd?' · '+date(k==='real_total_return'||k==='inflation'?row.real_return_through:row.data_through).split(' ')[0]:''}</span>
          <b>{Number.isFinite(row[k])?pct(row[k]):'Pending'}</b></div>)}
      </div>}
    </div>
    <div className="ya-email" aria-hidden="true" hidden><AnnualArt s={s} grid={grid} width={480} print/></div>
    <div className="ya-print" aria-hidden="true" hidden><AnnualArt s={s} grid={grid} width={1000} print/></div>
  </>
}
