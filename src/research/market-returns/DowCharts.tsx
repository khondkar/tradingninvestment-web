import { WriterButtons } from './WriterTools'
import { useRef, useState, type MouseEvent } from 'react'
import { dowPath } from '../../dowArchive'

const archive = '/wp-content/uploads/'
const charts = [
  { year: 1920, end: 1940, title: 'The 1929 crash and the Great Depression', file: '2015/12/Dow-Jones-History-1920-to-1940-r43.jpg', width: 736, height: 606 },
  { year: 1941, end: 1960, title: 'The long recovery to the 1929 high', file: '2016/03/Dow-Jones-History-1941-to-1960-...png', width: 1707, height: 840 },
  { year: 1961, end: 1980, title: 'The 1973–74 bear market', file: '2016/03/Dow-Jones-Industrial-Average-History-Chart-1961-to-1980.jpg', width: 2084, height: 1697 },
  { year: 1981, end: 1990, title: 'Black Monday and the rebound', file: '2016/03/Dow-Jones-Industrial-Average-History-Chart-1981-to-1990.jpg', width: 2084, height: 1697 },
  { year: 1991, end: 2000, title: 'The dot-com boom', file: '2016/03/Dow-Jones-Industrial-Average-History-Chart-1991-to-2000.jpg', width: 1808, height: 1455 },
].map(c => ({...c, years: c.year + '–' + c.end, url: archive + c.file}))

export default function DowCharts() {
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const current = charts[index]
  function show(i: number) {
    setZoom(false)
    setIndex((i + charts.length) % charts.length)
    stage.current?.scrollTo(0,0)
  }
  function open(e: MouseEvent<HTMLAnchorElement>, i: number) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || !dialog.current?.showModal) return
    e.preventDefault()
    show(i)
    dialog.current.showModal()
  }
  return <section className="mr-section mr-archive" id="dow-charts" aria-labelledby="mr-archive-heading">
    <div className="mr-tag">TradingNInvestment archive</div>
    <h2 id="mr-archive-heading">Dow Jones history in five charts</h2>
    <p>These original charts from 2015 and 2016 show the Dow’s price movements from 1920 to 2000. The calculator above covers the broader U.S. market.</p>
    <div className="mr-prints">
      {charts.map((c,i) => <div key={c.year} className="mr-archive-chart"><a className="mr-print" href={c.url} onClick={e => open(e,i)} aria-haspopup="dialog">
        <div className="mr-print-image"><img src={c.url} width={c.width} height={c.height}
          alt={'Dow Jones Industrial Average chart, ' + c.years} loading="lazy" decoding="async"/></div>
        <div className="mr-print-text"><span>{c.years}</span><strong>{c.title}</strong></div>
        <svg viewBox="0 0 20 20" width="20" height="20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true">
          <path d="M12 3h5v5m-5 0 5-5M8 17H3v-5m5 0-5 5"/>
        </svg>
      </a><WriterButtons includeShare target="img"/></div>)}
    </div>
    <div className="mr-archive-end">
      <a href={dowPath}>Explore the 100-year Dow chart →</a>
      <a href="#rolling-returns">Back to calculator ↑</a>
    </div>
    <dialog className="mr-viewer" ref={dialog} aria-labelledby="mr-view-title"
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}
      onKeyDown={e => {
        if (zoom) return
        if (e.key === 'ArrowLeft') show(index - 1)
        if (e.key === 'ArrowRight') show(index + 1)
      }}>
      <div className="mr-view-body">
        <div className="mr-view-title">
          <div id="mr-view-title" aria-live="polite"><span>Dow Jones · {current.years}</span><strong>{current.title}</strong></div>
          <button type="button" aria-label="Close chart" onClick={()=>dialog.current?.close()}>×</button>
        </div>
        <div className="mr-view-image" data-zoom={zoom} ref={stage} tabIndex={zoom ? 0 : undefined}>
          <img src={current.url} alt={'Dow Jones Industrial Average, ' + current.years} loading="lazy"
            onClick={()=>setZoom(!zoom)} />
        </div>
        <div className="mr-view-buttons">
          <button type="button" aria-label="Previous chart" onClick={()=>show(index-1)}>←</button>
          <b>{index + 1} / {charts.length}</b>
          <button type="button" aria-label="Next chart" onClick={()=>show(index+1)}>→</button>
          <button type="button" aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?'Fit chart':'Zoom in'}</button>
        </div>
        <WriterButtons includeShare target=".mr-view-image img"/>
        <div className="mr-view-links">
          <a href={dowPath+'#dow-'+current.year}>Read the {current.years} history →</a>
          <a href={current.url} target="_blank" rel="noopener">Original image ↗</a>
        </div>
      </div>
    </dialog>
  </section>
}
