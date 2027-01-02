import {useState} from 'react'
import snapshot from './xlu-fundamentals.json'
import '../utilities-fundamentals.css'

const {funds}=snapshot
type Ticker=keyof typeof funds
type Metric='forwardPE'|'pb'|'pe'|'growth'
const tickers=Object.keys(funds) as Ticker[]
const metrics:Record<Metric,[string,string]>={
  forwardPE:['Forward P/E','Price per dollar of forecast earnings'],
  pb:['Price / book (P/B)','Price per dollar of book value'],
  pe:['P/E','Price per dollar of earnings'],
  growth:['Est. EPS growth','Estimated earnings growth over 3–5 years']
}
const views:Record<Metric,string>={forwardPE:'Forward P/E',pe:'P/E',pb:'Price / book',growth:'EPS growth'}
const compact:Record<Metric,string>={forwardPE:'Fwd P/E',pe:'P/E',pb:'P/B',growth:'Growth'}
const formatDate=(d:string)=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const quote=(t:Ticker)=>'https://stockanalysis.com/etf/'+t.toLowerCase()+'/'
const show=(key:Metric,value:number)=>value.toFixed(2)+(key==='growth'?'%':'×')
const ordinal=(n:number)=>n+(['','st','nd','rd'][n]||'th')
const start=206, sweep=308
const sectors=tickers.filter(t=>t!=='SPY')
const maxValue=(key:Metric)=>Math.max(...tickers.map(t=>funds[t][key]))
const rankBy=(key:Metric)=>[...sectors].sort((a,b)=>funds[a][key]-funds[b][key])
const sourcesCSV=[
  ['Ticker','Name','Role','Forward P/E (x)','P/B (x)','Estimated 3-5 year EPS growth (%)','State Street as of','State Street source','P/E (x)','Stock Analysis observed','Stock Analysis source'],
  ...tickers.map(t=>[t,funds[t].name,t==='SPY'?'Market benchmark':'Sector',funds[t].forwardPE,funds[t].pb,funds[t].growth,snapshot.issuerDate,funds[t].source,funds[t].pe,snapshot.peObserved,quote(t)])
].map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')
const rad=(deg:number)=>deg*Math.PI/180
const xy=(r:number,a:number)=>[r*Math.sin(rad(a)),-r*Math.cos(rad(a))].map(x=>+x.toFixed(3))
const arc=(r:number,from:number,to:number,clockwise=true)=>
  'A'+r+' '+r+' 0 '+(Math.abs(to-from)>180?1:0)+' '+(clockwise?1:0)+' '+xy(r,to)

// Equal-angle positions encode rank. Only the two continuous inner arcs encode magnitude.
function wedge(a:number,b:number,outer:number){
  const inner=151, round=7
  const i=round/inner*180/Math.PI,o=round/outer*180/Math.PI
  return [
    'M'+xy(inner+round,a),'L'+xy(outer-round,a),
    'Q'+xy(outer,a)+' '+xy(outer,a+o),arc(outer,a+o,b-o),
    'Q'+xy(outer,b)+' '+xy(outer-round,b),'L'+xy(inner+round,b),
    'Q'+xy(inner,b)+' '+xy(inner,b-i),arc(inner,b-i,a+i,false),
    'Q'+xy(inner,a)+' '+xy(inner+round,a),'Z'
  ].join(' ')
}

type WheelProps={symbol:Ticker,field:Metric,peer:Ticker,plain:boolean,choose:(t:Ticker)=>void}
function SectorWheel({symbol,field,peer,plain,choose}:WheelProps){
  const ordered=rankBy(field)
  const rank=symbol==='SPY'?null:ordered.indexOf(symbol)+1
  const step=sweep/ordered.length
  const ceiling=maxValue(field)
  const primary=show(field,funds[symbol][field])
  const position=rank===null?'Market benchmark':ordinal(rank)+' of 11 sectors'
  const description=symbol+' · '+position+' · '+views[field]+'. Outer arc, '+symbol+' '+primary+'. Inner arc, '+peer+' '+show(field,funds[peer][field])+'.'
  return <svg className="xf-wheel" viewBox="-237 -237 474 463" role={plain?'img':'group'} aria-label={description}>
    <title>{description}</title>
    {ordered.map((t,j)=>{
      const mid=start+(j+.5)*step
      const fixed=t===symbol,selected=t===peer
      const [x,y]=xy(fixed||selected?191:187,mid)
      const value=show(field,funds[t][field])
      const label=t+' · '+funds[t].name+', '+value+', '+ordinal(j+1)+' of 11 sectors'
      const interactive=!plain&&!fixed
      const shade='hsl(207 48% '+(96-1.65*j)+'%)'
      return <g key={t} data-symbol={t} className={interactive?'xf-pick':undefined}
        role={interactive?'button':'img'} tabIndex={interactive?0:undefined}
        aria-label={(interactive?'Compare with ':'')+label} aria-pressed={interactive?selected:undefined}
        onClick={interactive?()=>choose(t):undefined}
        onKeyDown={interactive?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(t)}}:undefined}>
        <title>{label}</title>
        <path d={wedge(mid-step/2+.6,mid+step/2-.6,fixed||selected?232:223)}
          fill={fixed?'#007763':selected?'#345ac3':shade}/>
        <text x={x} y={y-3} fill={fixed||selected?'white':'#122f48'} className="xf-symbol">{t}</text>
        <text x={x} y={y+17} fill={fixed||selected?'white':'#264765'} className="xf-value">{value}</text>
      </g>
    })}
    <g aria-hidden="true">
      {([symbol,peer] as Ticker[]).map((t,j)=>{
        const r=j===0?132:112, ratio=funds[t][field]/ceiling
        const track='M'+xy(r,start)+' '+arc(r,start,start+sweep)
        return <g key={j} fill="none" strokeLinecap="round" strokeWidth="13">
          <path stroke="#eaf0f5" d={track}/>
          <path className="xf-arc" data-fund={t} stroke={j===0?'#007763':'#345ac3'}
            d={track} pathLength="1" strokeDasharray={ratio+' 1'}/>
        </g>
      })}
      <text y="-40" className="xf-core-symbol" fill="#007763">{symbol}</text>
      <text y="9" className="xf-core-value" fill="#102a42">{primary}</text>
      <text y="40" className="xf-core-rank" fill="#415a70">{position}</text>
      <text x="-34" y="170" className="xf-end" fill="#48637b">LOW</text>
      <text x="34" y="170" className="xf-end" fill="#48637b">HIGH</text>
      <path d="M0 156V173" stroke="#aec1cf" strokeWidth="1.5"/>
    </g>
  </svg>
}

function Comparison({symbol,field,peer,plain,select}:{symbol:Ticker,field:Metric,peer:Ticker,plain:boolean,select:(m:Metric)=>void}){
  const a=funds[symbol][field],b=funds[peer][field]
  const growth=field==='growth'
  const spread=growth?Math.abs(a-b).toFixed(2)+' percentage points':Math.abs(100*(a/b-1)).toFixed(1)+'%'
  const name={forwardPE:'forward P/E',pe:'P/E',pb:'price-to-book ratio',growth:'estimated EPS growth'}[field]
  const next=growth?'forwardPE':'growth'
  return <div className="xf-story">
    <div className="xf-kicker">{field==='pe'?'Stock Analysis':'State Street'} · {formatDate(field==='pe'?snapshot.peObserved:snapshot.issuerDate)}</div>
    <div aria-live="polite" aria-atomic="true">
      <h3>{symbol}’s {name} was <em>{spread} {a<b?'below':'above'}</em> {peer}’s</h3>
      <div className="xf-pair">
        {([symbol,peer] as Ticker[]).map((t,j)=><div key={t} className="xf-fund">
          <span className="xf-swatch" aria-hidden="true"/>
          <div><strong>{t}</strong><small>{funds[t].name}</small></div>
          <b>{show(field,funds[t][field])}</b>
          <span className="xf-hidden">{j===0?'Outer':'Inner'} comparison arc</span>
        </div>)}
      </div>
    </div>
    <div className="xf-reading">{growth?
      <>Analysts estimate growth in earnings per share over 3–5 years. Dividends and changing valuations also affect ETF returns.</>:
      field==='pb'?<>Investors paid ${a.toFixed(2)} per dollar of book value in {symbol} and ${b.toFixed(2)} in {peer}. Asset intensity varies across sectors.</>:
      field==='forwardPE'&&symbol==='XLU'&&peer==='SPY'?<>The 3–5 year earnings growth estimate for XLU was <b>{show('growth',funds[symbol].growth)}</b>, less than half SPY’s <b>{show('growth',funds.SPY.growth)}</b>.</>:
      <>Investors paid ${a.toFixed(2)} per dollar of {field==='forwardPE'?'forecast ':''}earnings in {symbol} and ${b.toFixed(2)} in {peer}.</>}
    </div>
    {!plain&&<button className="xf-explore" type="button" onClick={()=>select(next)}>
      {growth?'How much did investors pay for earnings?':'How fast could earnings grow?'} <span aria-hidden="true">→</span>
    </button>}
  </div>
}

export default function UtilitiesSnapshot({plain,symbol='XLU'}:{plain:boolean,symbol?:'XLU'|'SPY'|'XLC'}){
  const choices=tickers.filter(t=>t!==symbol)
  const initial=symbol==='SPY'?'XLC':'SPY'
  const id=symbol.toLowerCase()+'-fundamentals'
  const [peer,choose]=useState<Ticker>(initial)
  const [field,select]=useState<Metric>('forwardPE')
  const x=funds[symbol],y=funds[peer]
  const rows=(Object.keys(metrics) as Metric[]).map(k=>({
    field:k,label:metrics[k][0],hint:metrics[k][1],a:x[k],b:y[k],display:(v:number)=>show(k,v)
  }))
  const csv=[['Metric',symbol,peer,'Date','Source'],...rows.map(r=>[r.label,r.display(r.a),r.display(r.b),r.field==='pe'?snapshot.peObserved:snapshot.issuerDate,r.field==='pe'?'Stock Analysis':'State Street'])].map(row=>row.map(s=>'"'+s+'"').join(',')).join('\r\n')
  return <section id={id} className="xu-fund" aria-labelledby={id+'-title'}>
    <div className="xf-head">
      <h2 id={id+'-title'}>{symbol} fundamentals</h2>
      <div className="xf-tools">
        {!plain&&<label>Compare <select value={peer} onChange={e=>choose(e.target.value as Ticker)}>
          {choices.map(t=><option key={t} value={t}>{t} · {funds[t].name}</option>)}
        </select></label>}
        <a download={symbol+'-vs-'+peer+'-fundamentals.csv'} href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+csv)} aria-label={'Download '+symbol+' and '+peer+' fundamentals as CSV'}>↓ CSV</a>
      </div>
    </div>
    <div className="xf-board">
      {!plain&&<div className="xf-tabs" role="group" aria-label="Rank sectors by">
        {(Object.keys(views) as Metric[]).map(k=><button key={k} type="button" aria-pressed={k===field} onClick={()=>select(k)} aria-label={views[k]}>
            <span className="xf-tab-name">{views[k]}</span><span className="xf-tab-short">{compact[k]}</span>
          </button>)}
      </div>}
      <div className="xf-graphic">
        <div className="xf-figure">
          <SectorWheel {...{symbol,field,peer,choose,plain}}/>
          <div className="xf-direction">{plain?'11 sectors':'Select a sector'} · Low to high clockwise
            {!plain&&peer!==initial&&<button type="button" onClick={()=>choose(initial)}>Reset to {initial}</button>}
          </div>
        </div>
        <Comparison {...{symbol,field,peer,plain,select}}/>
      </div>
      <div className="xf-legend">
        <span>Comparison arcs · 0 to {show(field,maxValue(field))} {field==='growth'?'estimated growth':views[field]}
        </span>
        <span><img src="/favicon.svg" width="20" height="20" alt="" aria-hidden="true"/>TradingNInvestment</span>
      </div>
    </div>
    <table aria-label={symbol+' and '+peer+' fund fundamentals'}>
      <caption className="xf-hidden">Valuation ratios and estimated earnings growth. The difference is {symbol} minus {peer}. Growth differences are in percentage points.</caption>
      <thead><tr><th scope="col"><span className="xf-full">Valuation &amp; earnings</span><span className="xf-short">Metric</span></th><th scope="col">{symbol}</th><th scope="col">{peer}</th><th scope="col"><span className="xf-full">{symbol} − {peer}</span><span className="xf-short">Gap</span></th></tr></thead>
      <tbody>{rows.map(r=>{
        const delta=r.a-r.b
        return <tr key={r.field} data-current={field===r.field}>
          <th scope="row">{r.label}<small>{r.hint}</small></th>
          <td>{r.display(r.a)}</td><td>{r.display(r.b)}</td>
          <td>{delta>0?'+':delta<0?'−':''}{Math.abs(delta).toFixed(2)}{r.field==='growth'?' pp':'×'}</td>
        </tr>
      })}</tbody>
    </table>
    <div className="xf-sources">
      <div>Forward P/E, P/B and EPS growth · State Street, <time dateTime={snapshot.issuerDate}>{formatDate(snapshot.issuerDate)}</time> · <a data-tni-source="" href={funds[symbol].source}>{symbol} ↗</a> · <a href={funds[peer].source}>{peer} ↗</a></div>
      <div>P/E · Stock Analysis, observed <time data-tni-cutoff="" dateTime={snapshot.peObserved}>{formatDate(snapshot.peObserved)}</time> · <a data-tni-source="" href={quote(symbol)}>{symbol} ↗</a> · <a href={quote(peer)}>{peer} ↗</a></div>
    </div>
    <details><summary>How did we rank the sectors?</summary>
      <p>On {formatDate(snapshot.issuerDate)}, {symbol} traded at {show('forwardPE',x.forwardPE)} forecast earnings. {symbol==='SPY'?'SPY is the market benchmark.':symbol+' had the '+ordinal(rankBy('forwardPE').indexOf(symbol)+1)+' lowest forward P/E among the 11 Select Sector SPDR funds.'} A lower multiple alone does not establish that a fund is undervalued.</p>
      <a className="xf-all" download={symbol+'-11-sectors-and-SPY.csv'} href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+sourcesCSV)}>Download all 11 sectors, SPY and sources (CSV) ↓</a>
      <p>Read clockwise from the lower left. The eleven Select Sector SPDR funds are sorted from lowest to highest {views[field]}. Equal segments show rank, not portfolio weights. SPY tracks the broader market and is excluded from the sector ranking.</p>
      <p>The green outer arc shows {symbol} and the blue inner arc shows {peer}. Both start at zero. A full sweep equals the largest {views[field]} among the eleven funds and SPY ({show(field,maxValue(field))}). Compare angles, since the arcs have different radii.</p>
      <p>For valuation multiples, the headline shows the percentage difference relative to {peer} using ({symbol} ÷ {peer} − 1) × 100. Growth differences are in percentage points.</p>
      <p>EPS means earnings per share. State Street reports the mean 3–5 year estimate for the underlying holdings. Revisions to these estimates can change the comparison.</p>
      <p>Forward P/E uses next fiscal year’s estimated earnings. Price to book uses reported book value. Stock Analysis supplies the separate P/E figure and may use a different method. The gap is {symbol} minus {peer}, in multiples or percentage points (pp).</p>
    </details>
    {!plain&&<a className="xc-next" href={'#'+symbol.toLowerCase()+'-compare'}>Compare {symbol} with {symbol==='XLU'?'VPU, FUTY, XLE and SPY':symbol==='XLC'?'VOX, FCOM, XLK and SPY':'other ETFs'} →</a>}
  </section>
}
