import {useState} from 'react'
import {date} from './IndexRiskSections'
import {pct} from './IndexReturnControls'
import {investment} from '../../research/stockBoard'
import {selectPairRange,type PairRange} from '../../research/leveraged-etf/uproTqqqComparison'
import {ComparePicker,CompareStats} from './ComparePicker'
import {useCompareTickers} from './useCompareTickers'
import {money} from '../../research/leveraged-etf/tqqqStrategies'
import SoxlSeries from './SoxlSeries'
import {marketCapEmbedUrl,marketCapVideoUrl} from '../../research/market-cap-towers/publication'
import './NvdaPanels.css'

export function createStockPanels<K extends string,S extends string,B extends string,P extends string=never>({
  assets,stock,market,holdings,funds,company,holdingNote,comparisonNote,videos,calculatorPeers,
}:{
  assets:readonly [K,S,B],company:string,
  stock:({date:string,price:number}&Record<K,number>)[],
  market:{rows:({date:string}&Record<K|S|B,number>)[],through:string},
  holdings:readonly {name:string,weight:number|null,date:string,path:string}[],funds:string[],
  holdingNote:string,comparisonNote:string,
  calculatorPeers?:{rows:({date:string}&Record<P,number>)[],keys:P[]},
  videos:{title:string,detail:string,article:string,id:string,link?:string}[],
}){
  const [asset,sector,benchmark]=assets
  const ticker=asset.toUpperCase()
  const colors=['#057e78','#305e9b','#b65d23']
  const defaultPeers=assets.map((key,i)=>({key,ticker:key.toUpperCase(),label:'',color:colors[i]}))
  const tone=(n:number)=>n<0?'tq-down':n>0?'tq-up':''
  function Options({labels,active,choose,label}:{labels:string[],active:string,choose:(name:string)=>void,label:string}){
    return <div className="tq-switch" role="group" aria-label={label}>
      {labels.map(name=><button key={name} type="button" aria-pressed={name===active} onClick={()=>choose(name)}>{name==='ALL'?'All':name}</button>)}
    </div>
  }

  const hasIndexes=holdings.some(row=>!funds.includes(row.name))
  function Holdings(){
    const [entry,change]=useState('10000')
    const [mode,setMode]=useState('All')
    const amount=Number(entry)
    const valid=amount>=1&&amount<=1e8
    const visible=holdings.filter(r=>mode==='All'||(mode==='ETFs')===funds.includes(r.name))
    const maximum=Math.max(...holdings.map(r=>r.weight??0),1)
    return <section id={asset+'-holdings'} className="tq-content nv-holdings">
      <div className="tq-heading">
        <h2>How much {company} do you own?</h2>
        {hasIndexes&&<Options labels={['All','ETFs','Indexes']} active={mode} choose={setMode} label={'Filter '+ticker+' holdings'}/>}
      </div>
      <div className="nv-controls">
        <label>Investment ($)<input type="number" min="1" max="100000000" step="any" value={entry} onChange={e=>change(e.target.value)} aria-invalid={!valid}/></label>
        <span>Each row shows the {company} share of your investment.</span>
      </div>
      {!valid&&<div role="alert">Enter $1 to $100 million.</div>}
      <table className="tq-table nv-weights">
        <thead><tr><th>Fund or index</th><th aria-label={ticker+' weight'}>Weight</th><th aria-label={ticker+' value'}>Value</th></tr></thead>
        <tbody>{visible.map(row=><tr key={row.name}>
          <th scope="row"><a href={row.path}>{row.name} ↗</a><small>{date(row.date)}</small></th>
          <td>{row.weight?.toFixed(2)}%<i style={{width:100*(row.weight??0)/maximum+'%'}}/></td>
          <td><strong>{valid&&row.weight!=null?(amount*row.weight/100).toLocaleString('en-US',{style:'currency',currency:'USD'}):'—'}</strong></td>
        </tr>)}</tbody>
      </table>
      <p className="tq-muted">Each row uses its own snapshot date. {hasIndexes&&'Index rows assume a portfolio that matches the index. '}{holdingNote}</p>
      <a href={'#'+asset+'-compare'}>Compare {company} with {calculatorPeers?'six ETFs':sector.toUpperCase()+' and '+benchmark.toUpperCase()} →</a>
    </section>
  }

  const latest=stock.at(-1)!.date
  const peerKeys=calculatorPeers?.keys??[sector,benchmark]
  function Calculator(){
    const [amount,edit]=useState('10000')
    const [start,from]=useState(()=>selectPairRange(stock,'5Y')[0].date)
    const [end,to]=useState(latest)
    const [basis,setBasis]=useState('Total return')
    const n=Number(amount)
    const total=basis==='Total return'
    const rows=stock.filter(p=>p.date>=start&&p.date<=end)
    const valid=start&&end&&start>=stock[0].date&&end<=latest&&rows.length>=2&&n>=1&&n<=1e8
    const result=valid?investment(rows,total?asset:'price',n):null
    const first=rows[0]?.date??'', last=rows.at(-1)?.date??''
    const matched=market.rows.filter(r=>r.date>=first&&r.date<=last)
    const aligned=matched.length>=2&&matched[0].date===first&&matched.at(-1)?.date===last
    const comparison=calculatorPeers?.rows.filter(r=>r.date>=first&&r.date<=last)
    const peers=aligned&&total?(calculatorPeers && comparison
      ? calculatorPeers.keys.map(key=>investment(comparison,key,n))
      : [investment(matched,sector,n),investment(matched,benchmark,n)]):[]
    const labels=[asset,...peerKeys]
    return <section className="tq-content" id={asset+'-calculator'}>
      <div className="tq-heading"><h2>{ticker} investment calculator</h2>
        <Options labels={['Total return','Price return']} active={basis} label="Investment return method" choose={setBasis}/>
      </div>
      <p className="tq-muted">What would one purchase be worth? Try any two dates since {date(stock[0].date)}.</p>
      <div className="tq-inputs">
        <label>Amount in USD<input type="number" min="1" max="100000000" step="any" value={amount} onChange={e=>edit(e.target.value)}/></label>
        <label>Buy date<input type="date" value={start} min={stock[0].date} max={latest} onChange={e=>from(e.target.value)}/></label>
        <label>End date<input type="date" value={end} min={stock[0].date} max={latest} onChange={e=>to(e.target.value)}/></label>
      </div>
      <Options labels={['1Y','3Y','5Y','10Y','ALL']} label="Calculator period" active={['1Y','3Y','5Y','10Y','ALL'].find(r=>end===latest&&start===selectPairRange(stock,r as PairRange)[0]?.date)??''}
        choose={r=>{from(selectPairRange(stock,r as PairRange)[0].date);to(latest)}}/>
      {result?<><div className="tq-note" aria-live="polite"><strong>{money(n)} became {money(result.ending)} · {pct(100*result.change)}</strong>
        <br/>{date(first)} – {date(last)} · {total?'Dividends reinvested':'Price only'}</div>
        <div className="tq-scroll"><table className="tq-table"><thead><tr><th>Asset</th><th>Ending value</th><th>Return</th><th>Max drop</th></tr></thead>
          <tbody>{[result,...peers].map((r,i)=><tr key={labels[i]}>
            <th scope="row">{labels[i].toUpperCase()}</th><td>{money(r.ending)}</td><td className={tone(r.change)}>{pct(100*r.change)}</td><td>{pct(100*r.worst)}</td>
          </tr>)}</tbody>
        </table></div>
        <p>{ticker}’s deepest loss from an earlier peak was <strong>{pct(100*result.worst)}</strong> on {date(result.low)}.</p>
        <p className="tq-muted">Uses the first and last trading closes inside the dates, with fractional shares and no taxes or costs. {(!aligned||!total)&&<>{calculatorPeers?'ETF':sector.toUpperCase()+' and '+benchmark.toUpperCase()} comparisons require total returns and matching dates from {date(market.rows[0].date)} through {date(market.through)}.</>}</p>
        <a href={'#'+asset+'-strategy-lab'}>Test monthly investments in Strategy Lab →</a>
      </>:<p role="alert">Choose two different trading closes in order and an amount from $1 to $100 million.</p>}
    </section>
  }

  function Compare(){
    const [range,choose]=useState<PairRange>('1Y')
    const [mode,setMode]=useState('Growth')
    const [focus,setFocus]=useState({group:'',ticker:'All'})
    const {rows,available,active,assets:lines,stats,picker,custom,selection}=useCompareTickers(market.rows,defaultPeers,range)
    const show=focus.group===selection?focus.ticker:'All'
    const draw=mode==='Drawdown'
    const series=lines.map(({key,ticker,color})=>{
      let peak=Number(rows[0][key])
      const values=rows.map(row=>{
        const close=Number(row[key])
        if(draw)peak=Math.max(peak,close)
        return (close/peak-1)*100
      })
      return {key,label:ticker,color,values}
    })
      .filter(s=>show==='All'||show===s.label)
    return <section className="tq-content nv-compare soxl-compare" id={asset+'-compare'}>
      <div className="tq-heading"><h2>{custom?ticker+' performance comparison':defaultPeers.map(p=>p.ticker).join(' vs. ')}</h2>
        <Options label="Comparison period" labels={available} active={active} choose={r=>choose(r as PairRange)}/>
      </div>
      <ComparePicker picker={picker}/>
      <p className="tq-muted">{date(rows[0].date)} – {date(rows.at(-1)!.date)} · Total returns with dividends reinvested</p>
      <div className="tq-tools">
        <Options label="Chart measure" labels={['Growth','Drawdown']} active={mode} choose={setMode}/>
        <div className={custom?'cp-lines':''}>
          <Options label="Chart assets" labels={['All',...lines.map(a=>a.ticker)]} active={show}
            choose={ticker=>setFocus({group:selection,ticker})}/>
        </div>
      </div>
      <SoxlSeries key={selection+active+mode+show} rows={rows} series={series} label={show+' · '+(draw?'Decline from rolling high':'Cumulative total return')}/>
      {custom?<CompareStats stats={stats}/>:<table className="tq-table nv-stats">
        <thead><tr><th>Measure</th>{assets.map(k=><th key={k}>{k.toUpperCase()}</th>)}</tr></thead>
        <tbody>
          <tr><th scope="row">Total return</th>{stats.map((s,i)=><td key={i} className={tone(s.total)}>{pct(s.total)}</td>)}</tr>
          <tr><th scope="row">Ending value of $10,000</th>{stats.map((s,i)=><td key={i}>{money(s.ending)}</td>)}</tr>
          <tr><th scope="row">Max drawdown</th>{stats.map((s,i)=><td key={i}>{pct(s.drawdown)}</td>)}</tr>
          <tr><th scope="row">Days to recover from low</th>{stats.map((s,i)=><td key={i}>{s.lowToRecovery??'Still below'}</td>)}</tr>
        </tbody>
      </table>}
      <p className="tq-muted">{comparisonNote} Both can hold {ticker}. Drawdowns start at the first close in the selected period and recovery counts calendar days.</p>
      <a href={'#'+asset+'-risk'}>Compare losses on {company}’s worst days →</a>
    </section>
  }

  const videoCount=videos.length
  function Videos({visible}:{visible:boolean}){
    const [index,setIndex]=useState(0)
    const selected=videos[index]
    return <section className="tq-content" id={asset+'-video'}>
      <h2 aria-live="polite">{selected.title}</h2>
      <p className="tq-muted">{selected.detail}</p>
      {visible&&<iframe title={selected.title} className="tq-player" src={selected.id?'https://www.youtube-nocookie.com/embed/'+selected.id:marketCapEmbedUrl}
        referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen/>}
      {videos.map((v,i)=><article key={v.article} className="tq-film">
        <button type="button" aria-pressed={index===i} onClick={()=>{
          setIndex(i)
          document.getElementById(asset+'-video')?.scrollIntoView({block:'start',behavior:'instant'})
        }}>▶ {v.title}</button>
        <a href={v.article}>{v.link??"Open study"} →</a> · <a href={v.id?'https://youtu.be/'+v.id:marketCapVideoUrl} target="_blank" rel="noopener">YouTube ↗</a>
      </article>)}
    </section>
  }
  return {Holdings,Calculator,Compare,Videos,videoCount}
}
