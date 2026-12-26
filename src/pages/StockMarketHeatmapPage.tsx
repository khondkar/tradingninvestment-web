import MarketBenchmarkStrip from '../components/market/MarketBenchmarkStrip'
import MarketSectionNavigation from '../components/market/MarketSectionNavigation'
import { useMemo, useRef, useState, useEffect } from 'react'
import SP500DailyHeatmap, { StockDetails, formatReturn } from '../components/market/SP500DailyHeatmap'
import { useMarketTodaySnapshot, type MarketRecord } from '../hooks/useMarketTodaySnapshot'
import MarketSnapshotSharing from '../components/market/MarketSnapshotSharing'
import './StockMarketHeatmapPage.css'

export default function StockMarketHeatmapPage() {
  const snapshot = useMarketTodaySnapshot()
  const [sector, setSector] = useState('all')
  const [expanded, setExpanded] = useState(false)
  const [selected, setSelected] = useState<MarketRecord | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const stocks = useMemo(() => snapshot.constituents.filter(s => Number.isFinite(s.change_pct) && Number.isFinite(s.price)), [snapshot.constituents])
  const sectors = useMemo(() => [...new Set(stocks.map(s => s.sector))].sort(), [stocks])
  const visibleStocks = useMemo(
    () => sector === 'all'
      ? stocks
      : stocks.filter(s => s.sector === sector),
    [stocks, sector]
  )
  const gainers = useMemo(
    () => visibleStocks.filter(s => s.change_pct > 0)
      .sort((a, b) => b.change_pct - a.change_pct).slice(0, 5),
    [visibleStocks]
  )
  const losers = useMemo(
    () => visibleStocks.filter(s => s.change_pct < 0)
      .sort((a, b) => a.change_pct - b.change_pct).slice(0, 5),
    [visibleStocks]
  )
  useEffect(() => { if (selected && !dialog.current?.open) dialog.current?.showModal() }, [selected])
  useEffect(() => {
    function onKey(event: KeyboardEvent) { if (event.key === 'Escape') setExpanded(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  const up = visibleStocks.filter(stock => stock.change_pct > 0).length
  const down = visibleStocks.filter(stock => stock.change_pct < 0).length
  const flat = visibleStocks.length - up - down
  const stamp = snapshot.generated_at_et ? new Date(snapshot.generated_at_et).toLocaleString('en-US', {
    timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
  }) + ' ET' : 'Time unavailable'
  const briefName = (s: string) => s.replace('Information Technology', 'Technology').replace('Communication Services', 'Communication')
  function movers(title: string, rows: MarketRecord[], loss = false) {
    const maximum = Math.max(1, ...rows.map(s => Math.abs(s.change_pct)))
    return <section className={loss ? 'tni-hm-mover is-loss' : 'tni-hm-mover'}>
      <h3><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2 14 6-6 4 4 6-8m-6 0h6v6"/></svg>{title}</h3>
      <div className="tni-hm-stocks">{rows.map(s => <button type="button" className="tni-hm-stock" key={s.ticker} onClick={() => setSelected(s)} aria-label={`${s.company} (${s.ticker}), ${formatReturn(s.change_pct)}, view details`}>
        <span><strong>{s.ticker}</strong><small title={s.company}>{s.company}</small></span>
        <span className="tni-hm-result"><b>{formatReturn(s.change_pct)}</b><span className="tni-hm-bar"><span style={{width: `${Math.abs(s.change_pct) / maximum * 100}%`}} /></span></span>
      </button>)}{!rows.length && <p>No {loss ? 'declining' : 'advancing'} stocks in this snapshot.</p>}</div>
    </section>
  }
  return <div className={`tni-hm-layout${expanded ? ' is-expanded' : ''}`}>
    <MarketSectionNavigation active="/stock-market-today/heatmap/" />
    <main className="tni-hm-main">
      <header className="hm-heading">
        <div><h1>S&amp;P 500 Heatmap</h1>
          <p className="tni-hm-status"><svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 5v5l3 2"/></svg><time dateTime={snapshot.generated_at_et || undefined}>{stamp}</time><span className="hm-asof">{visibleStocks.length} stocks · Data may be delayed</span></p>
        </div>
        <div className="hm-breadth" aria-live="polite" aria-label="Breadth of selected stocks">
          <div><span><b>{up}</b> advancing</span><span><b>{flat}</b> flat</span><span><b>{down}</b> declining</span></div>
          <div className="hm-meter" aria-hidden="true">{!!up && <i style={{flex: up}}/>}{!!flat && <i className="hm-flat" style={{flex: flat}}/>}{!!down && <i className="hm-red" style={{flex: down}}/>}</div>
        </div>
      </header>
      <MarketBenchmarkStrip benchmarks={snapshot.benchmarks} />
      <div className="tni-hm-controls" id="heatmap-view">
        <label><span>Sector</span><select value={sector} onChange={e => setSector(e.target.value)}><option value="all">All {sectors.length} sectors</option>{sectors.map(s => <option key={s} value={s}>{briefName(s).replace('Consumer Discretionary', 'Discretionary')}</option>)}</select>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
        </label>
        <span className="tni-hm-period" aria-label="Timeframe, one day">1D</span>
        <div className="hm-scale" aria-label="Daily percentage change from minus five percent to plus five percent">
          <span>−5%</span><i aria-hidden="true"/><span>0%</span><i aria-hidden="true"/><span>+5%</span>
        </div>
        <span className="hm-key"><i aria-hidden="true"/>Top moves</span>
        <button type="button" className="hm-jump" onClick={()=>document.getElementById('top-movers')?.scrollIntoView()}>Movers ↓</button>
        <button type="button" className="hm-expand" aria-label={expanded ? 'Exit expanded view' : 'Expand heatmap'} aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>
          <svg width="18" height="18" viewBox="0 0 20 20" strokeWidth="1.9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true"><path d={expanded ? 'M7 2v5H2m16 0h-5V2M2 13h5v5m6 0v-5h5':'M2 7V2h5m6 0h5v5M2 13v5h5m6 0h5v-5'}/></svg>
          <span>{expanded ? 'Exit expanded view' : 'Expand'}</span>
        </button>
      </div>
      <div className="hm-workspace">
        <SP500DailyHeatmap stocks={stocks} sector={sector} onSelect={setSelected} />
        <section className="tni-hm-movers-in-view" id="top-movers" aria-label="Top ten movers in selected sector">
          <header><h2>Top movers</h2><span>{sector==='all'?'S&P 500':briefName(sector)}</span></header>
          <div className="tni-hm-movers">{movers('Gainers', gainers)}{movers('Losers', losers, true)}</div>
          <button type="button" className="hm-return" onClick={()=>document.getElementById('heatmap-view')?.scrollIntoView()}>Back to heatmap ↑</button>
        </section>
      </div>
      <section className="tni-hm-sector-preview" aria-labelledby="tni-hm-sector-title">
        <div><h2 id="tni-hm-sector-title">Sector leaders &amp; laggards</h2><p>Average daily stock change across the S&amp;P 500</p></div>
        <div className="tni-hm-sector-groups">
          {(['gainers', 'decliners'] as const).map(direction => {
            const rising = direction === 'gainers'
            const rows = (snapshot.sectors ?? []).filter(s => Number.isFinite(s.average_change_pct) && (rising ? s.average_change_pct > 0 : s.average_change_pct < 0)).sort((a,b) => rising ? b.average_change_pct - a.average_change_pct : a.average_change_pct - b.average_change_pct).slice(0,3)
            return <section className={rising?'hm-up':'hm-down'} key={direction}>
              <h3>{rising?'Leading sectors':'Lagging sectors'}</h3>
              {rows.map(item => <button key={item.sector} type="button" onClick={() => {
                setSector(item.sector)
                document.getElementById('heatmap-view')?.scrollIntoView()
              }} className="tni-hm-sector-tile" aria-label={'Show '+item.sector+' on heatmap'}>
                <span>{briefName(item.sector)}</span><b>{formatReturn(item.average_change_pct)}</b>
              </button>)}
              {!rows.length && <p>No {rising?'gaining':'declining'} sectors in this snapshot.</p>}
            </section>
          })}
        </div>
      </section>
      <section className="tni-hm-promotion tni-hm-tradingview-cta" aria-labelledby="tni-tradingview-title">
        <div className="tni-tv-copy"><span className="tni-tv-eyebrow">Advanced charts</span><h2 id="tni-tradingview-title">Explore technical indicators on TradingView</h2></div>
        <a href="https://www.tradingview.com/?aff_id=1172820" target="_blank" rel="sponsored noopener noreferrer">Analyze on TradingView <span aria-hidden="true">↗</span></a>
        <small className="tni-tv-disclosure">We may earn a commission if you buy through this link.</small>
      </section>
      <details className="tni-hm-walkthrough">
        <summary>Watch how to use the S&amp;P 500 heatmap</summary>
        <iframe
          title="How to Read an S&P 500 Heatmap to Spot Gainers and Weak Sectors"
          src="https://www.youtube-nocookie.com/embed/gQyjYwVpELM"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
        />
      </details>
      <MarketSnapshotSharing
        stocks={stocks}
        sectors={snapshot.sectors ?? []}
        sector={sector}
        timestamp={snapshot.generated_at_et}
      />
      <section className="tni-hm-guide"><h2>How to Read the S&amp;P 500 Heatmap</h2><p>Green shows a gain since the previous close. Red shows a decline. Larger tiles indicate bigger percentage moves in either direction. Gold dots mark the ten biggest moves in view and any move of at least 10%.</p><p>Choose a sector to inspect its stocks. Hover or tap a tile for the stock price, daily change and industry. Sector percentages are equal-weight averages of available stock returns.</p><p>Market data may be delayed. Price movements do not constitute investment recommendations.</p></section>
    </main>
    <dialog ref={dialog} className="tni-hm-dialog" aria-labelledby="tni-hm-detail-title" onClose={() => setSelected(null)} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <button type="button" className="tni-hm-close" onClick={() => dialog.current?.close()} aria-label="Close stock details">✕</button>
      {selected && <StockDetails stock={stocks.find(s => s.ticker === selected.ticker) ?? selected} titleId="tni-hm-detail-title" />}
    </dialog>
  </div>
}
