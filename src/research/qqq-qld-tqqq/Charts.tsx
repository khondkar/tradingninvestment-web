import { useEffect, useId, useRef, useState } from 'react'
import results from './results.json'

export const years = [1, 2, 3, 5, 10] as const
export type Horizon = typeof years[number]
export const study = results.windows
export const media = '/research-media/qqq-qld-tqqq'
const moneyFormat = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0})
export const dollars = (n: number) => moneyFormat.format(n)
export const pct = (n: number) => (n < 0 ? '−' : '+') + Math.abs(n).toLocaleString('en-US', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + '%'
export const label = (r: {fund: string, monthly: boolean}) => r.fund + (r.monthly ? ' monthly' : ' buy & hold')
const prettyDate = (s: string) => new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'})
type Point = [string, number]

export function Chart({id, title, caption, moments=[]}: {moments?: [string,string][], id: keyof typeof results.plots, title: string, caption: string}) {
  const plot = results.plots[id]
  const [points, setPoints] = useState<Point[]>([])
  const [position, setPosition] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const positionRef = useRef(1)
  const clipId = useId()
  const labelId = useId()
  const low = plot.ticks[0], high = plot.ticks[plot.ticks.length - 1]
  const valueText = (v: number) => plot.unit === 'usd' ? dollars(v) : v.toFixed(1) + '%'
  const ix = Math.round(position * (points.length - 1))
  const [when, value] = points[ix] ?? [plot.last, plot.end]
  const x = points.length > 1 ? ix / (points.length - 1) : 1
  const y = 100 * (high - value) / (high - low)

  useEffect(() => {
    if (!playing) return
    const start = performance.now() - positionRef.current * 7000
    let frame = 0
    const advance = (now: number) => {
      const progress = Math.min(1, (now - start) / 7000)
      positionRef.current = progress
      setPosition(progress)
      if (progress < 1) frame = requestAnimationFrame(advance)
      else setPlaying(false)
    }
    frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  async function playback(moment?: string) {
    if (playing) { setPlaying(false); if (!moment) return }
    let sessions = points
    if (!points.length) {
      setLoading(true)
      setFailed(false)
      try {
        const response = await fetch(media + '/' + id + '.json')
        if (!response.ok) throw new Error('Unable to load the trading sessions')
        const data: Point[] = await response.json()
        setPoints(data)
        sessions = data
      } catch { setFailed(true); return }
      finally { setLoading(false) }
    }
    if (moment) {
      const i = sessions.findIndex(p => p[0] === moment)
      if (i >= 0) { positionRef.current = i/(sessions.length-1); setPosition(positionRef.current) }
      return
    }
    if (positionRef.current >= 1) { positionRef.current = 0; setPosition(0) }
    setPlaying(true)
  }

  return <figure className="bt-figure">
    <h3 id={labelId}>{title}</h3>
    <div className="bt-chart-canvas" role="img" aria-labelledby={labelId} aria-label={caption}>
      <div className="bt-grid">{plot.ticks.map(tick => <div className="bt-gridline" key={tick} style={{top: (high-tick)/(high-low)*100+'%'}}><span>{plot.unit === 'pct' ? tick+'%' : tick >= 1000 ? '$'+tick/1000+'k' : dollars(tick)}</span></div>)}</div>
      {plot.baseline !== null && <div className="bt-base" style={{top: (high-plot.baseline)/(high-low)*100+'%'}}/>}
      <svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id={clipId}><rect width={1000*x} height="300"/></clipPath></defs><image href={media+'/'+id+'.svg'} width="1000" height="300" preserveAspectRatio="none" clipPath={'url(#'+clipId+')'}/></svg>
      <span className="bt-point" style={{left:x*100+'%',top:y+'%',background:plot.color}}/>
      <span className="bt-point-value" style={{left:Math.min(100,Math.max(0,x*100))+'%',top:y+'%',transform:'translate('+ (x>.78 ? '-105%' : '5%') +','+ (y<20 ? '30%' : '-125%') +')'}}>{valueText(value)}</span>
    </div>
    <div className="bt-axis"><span>{prettyDate(plot.first)}</span><span>{prettyDate(plot.last)}</span></div>
    <div className="bt-legend">{plot.legend.map(([name,color,dash]) => <span key={String(name)}><i style={{borderColor:String(color), borderTopStyle:dash?'dashed':'solid'}}/>{String(name)}</span>)}</div>
    <div className="bt-controls"><button type="button" disabled={loading} onClick={()=>playback()}>{loading?'Loading…':playing?'Pause':position>0 && position<1?'Resume':'Replay chart'}</button>
      <span>{plot.focus} · {prettyDate(when)}</span>
      {points.length>0 && <input type="range" aria-label={'Trading session for '+title} min={0} max={points.length-1} value={ix} onChange={e=>{setPlaying(false);positionRef.current = +e.target.value/(points.length-1);setPosition(positionRef.current)}}/>}
    </div>
    {moments.length>0 && <div className="bt-stops">{moments.map(([d,name])=><button key={d} type="button" disabled={loading} onClick={()=>playback(d)}>{name}</button>)}</div>}
    {failed && <p role="status">Replay could not load. Select Replay chart to retry.</p>}
    <figcaption>{caption}</figcaption>
  </figure>
}

export function Finish({n}: {n: Horizon}) {
  const w = study[n], [first, second] = w.results
  return <div className="bt-finish">
    <strong>{n}-year winner · {label(first)}</strong>
    <p>{dollars(w.budget)} grew to <b>{dollars(first.value)} ({pct(first.pct)})</b>. The lead over {label(second)} was <b>{dollars(w.margin)}</b>, or {w.pp.toFixed(2)} percentage points.</p>
    <details><summary>See all eight {n}-year finishes</summary><div className="bt-scroll"><table><thead><tr><th>Rank</th><th>Account</th><th>Ending balance</th><th>Return</th></tr></thead><tbody>
      {w.results.map((r,i)=><tr key={label(r)}><td>{i+1}</td><th scope="row">{label(r)}</th><td>{dollars(r.value)}</td><td>{pct(r.pct)}</td></tr>)}
    </tbody></table></div></details>
  </div>
}

export function SummaryBars({split = false}: {split?: boolean}) {
  return <figure className="bt-bars"><h3>{split?'How did the two ways of buying the split compare?':'How far ahead was the winner?'}</h3>
    {years.map(n=>{
      const w=study[n]
      const pair=split ? w.results.filter(r=>r.fund==='50/50 QQQ/QLD') : w.results.slice(0,2)
      return <div className="bt-pair" key={n}><div><b>{n} {n===1?'year':'years'}</b><span>{split?'Schedule gap':'Winning margin'} <b>{(pair[0].pct-pair[1].pct).toFixed(2)} pp</b></span></div>
        {pair.map((r,i)=><div className="bt-track" key={label(r)}><span>{split?(r.monthly?'Monthly':'Buy & hold'):label(r)}</span><div><i style={{width:100*r.pct/pair[0].pct+'%',background:i?'#9cabb7':'#137764'}}/></div><b>{pct(r.pct)}</b></div>)}</div>
    })}
    <figcaption>Each pair uses its own scale to show the gap within that window. Labels give cumulative returns. A percentage point (pp) is the difference between two returns.</figcaption>
  </figure>
}

export function CrashComparison() {
  const [monthly, setMonthly] = useState(false)
  const subset = results.risk.filter(r => r.name.endsWith('monthly') === monthly)
  return <figure className="bt-bars"><h3>What remained of each $100 at the worst close?</h3>
    <label className="bt-schedule">Purchase schedule <select value={monthly?'monthly':'once'} onChange={e=>setMonthly(e.target.value==='monthly')}><option value="once">Buy &amp; hold</option><option value="monthly">Monthly buys</option></select></label>
    {subset.map(r=><div className="bt-pair" key={r.name}><div><b>{r.name.split(monthly?' monthly':' buy & hold')[0]}</b><span>Gain needed to recover <b>{pct(r.bounce)}</b></span></div>
      <div className="bt-crash-track"><div><i style={{width:(100+r.dd)+'%'}}/></div><b>${(100+r.dd).toFixed(2)}</b></div></div>)}
    <figcaption>Each bar starts from the account’s own peak of $100. The colored portion is what remained at its trough. Monthly balances include any cash still waiting to buy.</figcaption></figure>
}

export function RiskTable() {
  return <div className="bt-scroll" role="region" aria-label="Drawdown and recovery table" tabIndex={0}><table><caption>Worst drawdown for each ten-year account</caption><thead><tr>{['Account','Fall from peak','Peak','Trough','Recovered','Calendar days from peak'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>
    {results.risk.map(r=><tr key={r.name}><th scope="row">{r.name}</th><td>{pct(r.dd)}</td><td>{prettyDate(r.peak)}</td><td>{prettyDate(r.low)}</td><td>{prettyDate(r.recovery)}</td><td>{r.days.toLocaleString('en-US')}</td></tr>)}</tbody></table></div>
}
