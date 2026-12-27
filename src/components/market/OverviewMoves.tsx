import { direction } from './sectorData'
import { figureAttrs, money, percent, type MarketView, type Inspect } from './overviewData'
import { SectorTools } from './SectorTools'

type Props={v:MarketView;inspect:Inspect}
export function OverviewMoves({v,inspect}:Props){
  const max=Math.max(.01,...v.stocks.map(r=>Math.abs(r.change_pct)))
  return <section {...figureAttrs(v,'movers')}>
    <div className="sh-visual ov-movers">
      <div className="ov-blockhead">
        <h2>{v.pre?'Premarket':'S&P 500'} movers</h2>
        <button type="button" className="ov-textlink sh-control" onClick={()=>inspect({search:true})}>Search all stocks ↗</button>
      </div>
      <div className="ov-lists">
        {(['up','down'] as const).map(side=>{
          const rise=side==='up'
          const rows=v.stocks.filter(r=>direction(r.change_pct)===side)
          if(!rise)rows.reverse()
          return <div key={side} className={'ov-list ov-'+side}>
            <h3><span className={'sh-'+side}>{rise?'Gainers':'Losers'} <small>· {rows.length}</small></span>
              <span>Price</span><span>Change</span>
            </h3>
            {rows.slice(0,10).map(r=>
              <button key={r.ticker} type="button" data-symbol={r.ticker} className="ov-mover" onClick={()=>inspect({ticker:r.ticker})}>
                <span><b>{r.ticker}</b><small>{r.company}</small></span>
                <span>{money(+r.price.toFixed(2))}</span>
                <strong className={'sh-'+side}>{percent(r.change_pct)}<i style={{width:Math.abs(r.change_pct)*100/max+'%'}}/></strong>
              </button>)}
            {!rows.length&&<p>No {rise?'gainers':'losers'} in this session.</p>}
            {rows.length>0&&<button type="button" className="ov-textlink sh-control" onClick={()=>inspect({side})}>All {rows.length} {rise?'gainers':'losers'} →</button>}
          </div>
        })}
      </div>
      <p className="ov-note">Up to 10 stocks per side, ranked by change from the previous close. Both lists use the same scale.{v.pre?' Premarket quote times vary.':''}</p>
    </div>
    <SectorTools title={'Top movers · '+v.label} slug={(v.pre?'premarket':'daily')+'-movers'} note={v.stamp}/>
  </section>
}
