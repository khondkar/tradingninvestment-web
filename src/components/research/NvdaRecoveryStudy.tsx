import ChartEmbedAction from './ChartEmbedAction'
import {useState} from 'react'
import {cash,day,change} from '../../research/industryCase'
import {declines,summary,graphicAlt,speed,count} from '../../research/nvdaDrawdowns'

export default function NvdaRecoveryStudy(){
  const [index,choose]=useState(1)
  const episode=declines[index]
  const {first,low,last,path,year}=episode
  const [position,seek]=useState<number|null>(null)
  const selected=position==null?low:path[position]
  return <section className="tq-library" id="nvda-study" aria-labelledby="nvda-study-heading">
    <h2 id="nvda-study-heading">Which NVIDIA crash kept investors waiting the longest?</h2>
    <p>{summary}</p>
    <figure style={{margin:'1rem 0'}}>
      <img src="/images/social/nvda-study-og.png" width="1200" height="630" loading="lazy"
        data-tni-chart="NVDA recovery times after the 2002, 2007 and 2021 peaks" alt={graphicAlt} style={{width:'100%',height:'auto'}}/>
      <ChartEmbedAction asset={"NVDA"} chart="study"/>
      <div className="tq-scroll">
        <table className="tq-table">
          <caption>What happened to $10,000 invested at each peak?</caption>
          <thead><tr><th scope="col">Peak</th><th scope="col">Low</th><th scope="col">Value at low</th><th scope="col">Price recovered</th><th scope="col">Total wait</th></tr></thead>
          <tbody>{declines.map(d=><tr key={d.year}>
            <th scope="row">{day(d.first.date)}</th><td>{day(d.low.date)}</td>
            <td>{cash(d.low.value)}</td><td>{day(d.last.date)}</td><td>{count(d.elapsed)} days</td>
          </tr>)}</tbody>
        </table>
      </div>
      <figcaption className="tq-muted">Recovery is the first split-adjusted close at or above the earlier high. The chart and table exclude dividends and count calendar days. We selected these three declines in hindsight.</figcaption>
    </figure>
    <p>{speed}</p>
    <div style={{borderBlock:'1px solid #cad8dc',paddingBlock:'1rem'}}>
      <div className="tq-heading">
        <h3>Follow one $10,000 purchase</h3>
        <div className="tq-switch" role="group" aria-label="Choose an NVIDIA peak">
          {declines.map((d,i)=><button type="button" key={d.year} aria-pressed={i===index}
            onClick={()=>{choose(i);seek(null)}}>{d.year}</button>)}
        </div>
      </div>
      <p>From {day(first.date)}, the price fell {episode.drop}% over {count(episode.down)} days. The climb back took {count(episode.up)} more days.</p>
      <label htmlFor="nvda-study-date">Move the end date</label>
      <input id="nvda-study-date" type="range" min={0} max={path.length-1} value={position??path.indexOf(low)}
        aria-valuetext={day(selected.date)+' · '+cash(selected.value)} onChange={e=>seek(Number(e.target.value))}
        style={{display:'block',width:'100%',minHeight:44,accentColor:'#006b55',cursor:'pointer',margin:0}}/>
      <div className="tq-switch" role="group" aria-label="Choose a point in the recovery">
        {[first,low,last].map((row,i)=><button key={row.date} type="button" aria-pressed={row===selected}
          onClick={()=>seek(path.indexOf(row))}>{[year+' high','Low','Recovery'][i]}</button>)}
      </div>
      <output htmlFor="nvda-study-date" style={{display:'block',marginTop:16}}>
        <strong>{day(selected.date)} · NVDA price return {change(selected.value)}</strong>
        <span style={{display:'flex',flexWrap:'wrap',gap:'8px 28px',marginTop:6}}>
          <span>Price only <b>{cash(selected.value)}</b></span>
          <span>Dividends reinvested <b>{cash(selected.total)}</b></span>
        </span>
      </output>
      <p className="tq-muted">Both balances use fractional shares with no additional deposits, taxes or trading costs. Reinvested balances use adjusted closes.</p>
    </div>
    <p>Check the <a href="https://investor.nvidia.com/stock-info/historical-price-lookup/default.aspx">NVIDIA price archive</a> or <a href="#nvda-drawdown">explore every drawdown since 1999</a>.</p>
    <a href="#nvda-period-returns">Compare annual returns for NVDA and six ETFs →</a>
  </section>
}
