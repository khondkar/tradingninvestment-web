import {useRef,useState} from 'react'
import {Amount} from './Growth'
import {ChartTools,Icon} from './ChartTools'
import {date,format,money,navy,ink,teal} from './study.mjs'
import {holdings} from '../../../performance/generated/nvda-board.json'
import './nvdaExposure.css'

const positions=holdings.filter(row=>Number.isFinite(row.weight)).sort((a,b)=>b.weight-a.weight)
const percent=value=>format(value,2)+'%'
const category=row=>row.kind==='index'?'Indexes':'ETFs'
const csvColumns=['Fund or index','Snapshot','NVDA weight (%)','Equal allocation ($)','NVDA value ($)','Share of NVDA (%)','Holdings data source','TNI research']
const shortName=row=>row.name==='Nasdaq Composite'?'Nasdaq':row.name
const colors={
 XLK:'#2464b6',SPYG:'#e08b23',EFIV:'#7a58bc',SPYX:'#c14869',SPY:'#007966',
 SPYM:'#169bb1',QQQM:'#889831',SPTM:'#c45832',TQQQ:'#445084',DIA:'#bb51ad',
 'Nasdaq Composite':'#0285a5','S&P 500':'#36803f','Dow Jones':'#784563'
}
// Tickers link only to published TNI studies. Label related research by
// its subject when there is no standalone study for the fund.
const studies={
 XLK:['/xlk-stock-price-return-holdings-and-backtests/','XLK research'],
 SPY:['/spy-return-drawdown-recovery/','SPY research'],
 QQQM:['/qqqm-stock/','QQQM research'],
 TQQQ:['/tqqq-returns/','TQQQ research'],
 SPYG:['/sp-500-returns/#sp500-annual-chart','S&P 500 returns'],
 EFIV:['/average-stock-market-return/#sp500-holdings','S&P 500 holdings'],
 SPYX:['/sp-500-returns/#sp500-annual-returns','S&P 500 annual returns'],
 SPYM:['/spy-return-drawdown-recovery/#spy-expense-data','SPYM vs. SPY fees'],
 SPTM:['/average-stock-market-return/','Market returns'],
 DIA:['/stock-market-historical-returns/#dow-holdings','Dow 30 holdings'],
 'Nasdaq Composite':['/nasdaq-historical-annual-returns/','Nasdaq returns'],
 'S&P 500':['/sp-500-returns/','S&P 500 returns'],
 'Dow Jones':['/stock-market-historical-returns/','Dow returns']
}
function research(name){
 const [path,destination]=studies[name]
 return {href:'https://tradingninvestment.com'+path,destination}
}
const tau=2*Math.PI
const point=(angle,r)=>[260+r*Math.sin(angle),200-r*Math.cos(angle)].map(n=>+n.toFixed(2))

const sumWeights=rows=>rows.reduce((sum,row)=>sum+row.weight,0)

// Each slice is a share of the combined dollar exposure, not the weight
// within one ETF. A common allocation makes different portfolios comparable.
export function allocation(rows,amount){
 const totalWeight=sumWeights(rows)
 const weight=totalWeight/rows.length
 const perFund=amount/rows.length
 let start=0
 const slices=rows.map(row=>{
  const {name}=row
  const {href,destination}=research(name)
  const fraction=row.weight/totalWeight
  const end=start+tau*fraction,mid=(start+end)/2,large=fraction>.5?1:0
  const arc='M'+point(start,155)+' A155 155 0 '+large+' 1 '+point(end,155)+
   ' L'+point(end,104)+' A104 104 0 '+large+' 0 '+point(start,104)+' Z'
  const [x,y]=point(mid,165)
  start=end
  return {...row,value:perFund*row.weight/100,share:fraction*100,color:colors[name],
   href,destination,arc,mid,right:x>=260,y}
 })
 // Separate labels near twelve o'clock without changing the arc angles.
 for(const right of [true,false]){
  const side=slices.filter(s=>s.right===right).sort((a,b)=>a.y-b.y)
  let floor=16
  for(const s of side){s.y=Math.max(s.y,floor);floor=s.y+26}
  let ceiling=384
  for(const s of side.reverse()){s.y=Math.min(s.y,ceiling);ceiling=s.y-26}
 }
 return {slices,weight,perFund,total:amount*weight/100}
}

function Allocation({model,plot,active,focus}){
 const {slices,total,weight}=model
 const selected=slices.find(s=>s.name===active)
 const cash=money(total,2)
 return <svg ref={plot} className="nx-allocation" viewBox="0 0 520 400"
  role="group" aria-label="Share of total NVIDIA exposure. Select a slice to open TNI research."
  onPointerLeave={()=>focus('')} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))focus('')}}>
  {slices.map(row=>{
   const {name,href,color,destination,arc,right,y,mid}=row
   const label=shortName(row)
   const link=name+' · '+money(row.value,2)+' · '+percent(row.share)+' of NVDA exposure · Open '+destination
   return <a key={name} href={href} target="_blank" rel="noopener" className="nx-slice" aria-label={link}
     onPointerEnter={()=>focus(name)} onFocus={()=>focus(name)} data-highlight={name===active?'on':selected?'dim':undefined}>
     <path d={arc} fill={color} stroke="white" strokeWidth="2.4" strokeLinejoin="round"/>
     <polyline points={[point(mid,153),point(mid,164),[right?438:82,y],[right?445:75,y]].join(' ')}
      fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round"/>
     <text x={right?450:70} y={y+5} fill={navy} fontSize={label.length>5?15:17} fontWeight="680"
      textAnchor={right?'start':'end'}>{label}</text>
    </a>
  })}
  <g className="nx-total" textAnchor="middle" pointerEvents="none">
   <text x="260" y="166" fill={ink} fontWeight="570" fontSize="19">NVDA exposure</text>
   <text x="260" y="215" fill={navy} fontSize={Math.min(41,313/cash.length)} fontWeight="740" letterSpacing="-1.3">{cash}</text>
   <text x="260" y="248" fill={teal} fontWeight="680" fontSize="22">{percent(weight)}</text>
  </g>
  {selected&&<g data-cursor="" textAnchor="middle" pointerEvents="none">
   <circle cx="260" cy="200" r="103" fill="white"/>
   <text x="260" y="154" fill={navy} fontWeight="700" fontSize="22">{shortName(selected)}</text>
   <text x="260" y="198" fill={navy} fontWeight="720" fontSize={Math.min(35,300/money(selected.value,2).length)}>{money(selected.value,2)}</text>
   <text x="260" y="226" fill={ink} fontSize="16">{percent(selected.share)} of NVDA</text>
   <text x="260" y="254" fill={teal} fontWeight="650" fontSize="14">{selected.destination} ↗</text>
  </g>}
 </svg>
}

const filters=['ETFs','Indexes','All']
const groups=Object.fromEntries(filters.map(key=>[key,positions.filter(row=>key==='All'||category(row)===key)]))
const snapshot=Object.fromEntries(positions.map(row=>[row.name,row]))
const dollars=value=>money(value,value%1?2:0)
const provider=name=>({
 QQQM:'Invesco',TQQQ:'ProShares','Nasdaq Composite':'TNI Nasdaq data','Dow Jones':'TNI Dow data',
 'S&P 500':'State Street index'
})[name]??'State Street'

function AsOf({day}){
 return <time data-tni-cutoff="" dateTime={day}>{date(day)}</time>
}

function HoldingSources({model,amount}){
 const {slices,total,perFund,weight}=model
 return <details id="nvda-holding-sources">
  <summary><Icon name="info" size={16}/>Weights, dates and sources</summary>
  <p data-tni-method="">Divide {dollars(amount)} equally among the {slices.length} portfolios. Multiply each allocation by its NVIDIA weight and add the results. Each slice shows the row’s share of the total NVIDIA value.</p>
  <div className="nx-scroll" tabIndex={0} role="region" aria-label="NVIDIA weights and observation dates">
   <table id="nvda-weights-table">
    <caption>NVIDIA weights by portfolio · {dollars(perFund)} per position</caption>
    <thead><tr><th scope="col">Portfolio</th><th scope="col">As of</th><th scope="col">NVDA weight</th><th scope="col">NVDA value</th><th scope="col">Share of NVDA</th></tr></thead>
    <tbody>{slices.map(row=><tr key={row.name}>
     <th scope="row"><a href={row.href} target="_blank" rel="noopener" title={row.destination+' · TNI'}>{row.name} ↗</a>
      <small>{provider(row.name)}</small></th>
     <td><AsOf day={row.date}/></td><td>{percent(row.weight)}</td><td>{money(row.value,2)}</td><td>{percent(row.share)}</td>
    </tr>)}</tbody>
    <tfoot><tr><th scope="row" colSpan={2}>Combined</th><td>{percent(weight)}</td><td>{money(total,2)}</td><td>100%</td></tr></tfoot>
   </table>
  </div>
  <p>Portfolio links open TNI research. The CSV includes the source for each weight. We round only after calculating each figure, so the displayed amounts may not add up exactly.</p>
  <p data-tni-limitations="">Snapshot dates vary. Prices and portfolio changes can move these weights between reports. Index rows represent hypothetical portfolios that match their benchmarks. State Street reports the S&amp;P 500 separately from SPY.</p>
 </details>
}

function ExposureGuide({model,amount,filter}){
 const {slices,total,perFund,weight}=model
 const first=slices[0]
 const leaders=slices.slice(0,slices.length<=3?1:3)
 const contribution=leaders.reduce((n,row)=>n+row.share,0)
 const group=filter==='All'?groups.ETFs.length+' ETFs and '+groups.Indexes.length+' index portfolios':
  slices.length+(filter==='ETFs'?' ETFs':' index portfolios')
 const dates=slices.map(row=>row.date).sort()
 const spy=snapshot.SPY,xlk=snapshot.XLK
 const direct=amount*.10,viaSpy=amount*.60*spy.weight/100,viaXlk=amount*.30*xlk.weight/100
 const exampleTotal=direct+viaSpy+viaXlk
 return <section className="nx-reading" id="nvda-exposure-guide" aria-labelledby="nvda-exposure-heading">
  <div className="nx-takeaway">
   <h2 id="nvda-exposure-heading">How much of this portfolio is NVIDIA?</h2>
   <p data-tni-finding="" aria-live="polite">With {dollars(amount)} split equally across {group}, NVIDIA accounts for an estimated <strong>{money(total,2)} ({percent(weight)})</strong>.{' '}
    {first.kind==='index'?'The ':''}{leaders.length===1?<>{first.name} represents</>:<>{first.name}, {leaders[1].name} and {leaders[2].name} represent</>} {percent(100*leaders.length/slices.length)} of the portfolio and <strong>{percent(contribution)}</strong> of its NVIDIA exposure.</p>
   <p className="nx-dates">Holdings snapshots · <AsOf day={dates[0]}/>{dates[0]!==dates.at(-1)&&<> to <AsOf day={dates.at(-1)}/></>}</p>
  </div>
  <div className="nx-questions">
   <details id="nvda-weight-vs-share"><summary>Why does the slice differ from the weight?<Icon name="drop"/></summary>
    <p>On <AsOf day={first.date}/>, NVIDIA made up <strong>{percent(first.weight)}</strong> of {first.kind==='index'?'the ':''}{first.name}. That weight applies to one allocation of {dollars(perFund)}.</p>
    <p>The resulting {money(first.value,2)} is <strong>{percent(first.share)}</strong> of the combined {money(total,2)} in NVIDIA shares. The donut uses this second percentage. Change the investment amount and the dollars move in proportion, while the slices keep their sizes.</p>
   </details>
   <details id="nvda-etf-index-comparison"><summary>How do the ETFs and indexes compare?<Icon name="drop"/></summary>
    <p>Each row splits {dollars(amount)} across a different group. The ETF and index portfolios differ by {money(amount*Math.abs(sumWeights(groups.ETFs)/groups.ETFs.length-sumWeights(groups.Indexes)/groups.Indexes.length)/100,2)} in NVIDIA shares, even though the individual holdings vary widely.</p>
    <div className="nx-scroll" tabIndex={0} role="region" aria-label="Equal allocation comparisons">
     <table id="nvda-group-weights">
      <caption>Equal allocations of {dollars(amount)} by group</caption>
      <thead><tr><th scope="col">Group</th><th scope="col">Per position</th><th scope="col">NVDA weight</th><th scope="col">NVDA value</th></tr></thead>
      <tbody>{filters.map(key=>{
       const rows=groups[key],average=sumWeights(rows)/rows.length
       return <tr key={key} data-current={filter===key}>
        <th scope="row">{key} ({rows.length})</th><td>{dollars(amount/rows.length)}</td><td>{percent(average)}</td><td>{money(amount*average/100,2)}</td>
       </tr>
      })}</tbody>
     </table>
    </div>
    <p>The combined view allocates money to both SPY and a portfolio matching the S&amp;P 500. Both include many of the same stocks, so counting positions alone can overstate diversification.</p>
    <p>The <a href={research('TQQQ').href}>TQQQ study</a> separates shares from derivatives. Here, TQQQ contributes only the NVIDIA shares it holds directly. Nasdaq-100 swaps and futures also affect its returns, so this table cannot measure its full sensitivity to NVDA.</p>
   </details>
   <details id="nvda-direct-and-indirect"><summary>What if I also own NVIDIA shares?<Icon name="drop"/></summary>
    <p>Consider a separate example with 10% in NVDA shares, 60% in <a href={research('SPY').href}>SPY</a> and 30% in <a href={research('XLK').href}>XLK</a>. The fund weights below come from <AsOf day={spy.date}/>{spy.date!==xlk.date&&<> and <AsOf day={xlk.date}/>, respectively</>}.</p>
    <ul>
     <li><strong>Direct shares</strong> contribute {money(direct,2)}.</li>
     <li><strong>SPY</strong> adds {money(viaSpy,2)} from {dollars(amount*.60)} at a {spy.weight}% NVIDIA weight.</li>
     <li><strong>XLK</strong> adds {money(viaXlk,2)} from {dollars(amount*.30)} at an {xlk.weight}% NVIDIA weight.</li>
    </ul>
    <p>That puts <strong>{money(exampleTotal,2)} of {dollars(amount)} ({percent(100*exampleTotal/amount)})</strong> in NVIDIA. The two funds add {money(viaSpy+viaXlk,2)} beyond the direct holding. To repeat this calculation for your portfolio, use each fund’s actual balance and weight on the same date.</p>
   </details>
  </div>
 </section>
}

export default function NvdaExposure({selection,set,compact}){
 const plot=useRef(null)
 const [filter,filterBy]=useState('All')
 const [active,focus]=useState('')
 const [expanded,expand]=useState(true)
 const {amount}=selection
 const model=allocation(groups[filter],amount)
 const {slices,perFund}=model
 const list=compact&&!expanded?slices.slice(0,5):slices
 const maximum=slices[0].weight
 const csv=slices.map(row=>[row.name,row.date,row.weight,perFund.toFixed(2),row.value.toFixed(2),row.share.toFixed(6),row.path,row.href])
 const group=filter==='All'?'portfolios':filter==='ETFs'?'ETFs':'indexes'
 const split=money(perFund,perFund%1?2:0)+' each'
 function changeFilter(next){
  filterBy(next)
  expand(next==='All')
  focus('')
 }
 return <section id="nvda-holdings" data-study="holdings" className="sr-ui nx-exposure" aria-label="NVIDIA exposure across funds and indexes">
  <div className="sr-row nx-head">
   <div className="sr-title">Investment <Amount amount={amount} set={set} label="Investment for NVIDIA exposure in dollars"/></div>
   <div role="group" aria-label="Filter NVDA holdings" className="sr-periods">
    {filters.map(key=><button key={key} onClick={()=>changeFilter(key)} aria-pressed={filter===key}>{key}</button>)}
   </div>
  </div>
  <figure className="nx-body" aria-labelledby="nvda-exposure-heading">
   <div className="nx-figure">
    <div className="nx-split">{slices.length} {group} · {split}</div>
    <Allocation {...{model,plot,active,focus}}/>
    <div className="nx-hint">Select a slice to read TNI research ↗</div>
   </div>
   <div className="nx-list" data-large={amount>=1000000}>
    <div className="nx-row nx-labels" aria-hidden="true"><span>{filter==='All'?'Portfolio':filter==='ETFs'?'ETF':'Index'}</span><span>NVDA weight</span><span>NVDA value</span></div>
    <div onPointerLeave={()=>focus('')}>
     {list.map(row=><a className="nx-row" key={row.name} href={row.href} title={row.destination+" · TNI"} target="_blank" rel="noopener"
       data-active={row.name===active} onPointerEnter={()=>focus(row.name)} onFocus={()=>focus(row.name)} onBlur={()=>focus('')}
       aria-label={row.name+', NVIDIA weight '+percent(row.weight)+', '+money(row.value,2)+', open '+row.destination}>
       <b><i style={{background:row.color}}/>{shortName(row)}</b>
       <span className="nx-rate"><i aria-hidden="true"><i style={{width:100*row.weight/maximum+'%',background:row.color}}/></i>{percent(row.weight)}</span>
       <strong>{money(row.value,2)}</strong>
     </a>)}
    </div>
    {compact&&slices.length>5&&<button type="button" className="nx-toggle" aria-expanded={expanded} onClick={()=>expand(!expanded)}>
      {expanded?'Show top 5':'Show all '+slices.length+' '+group} <Icon name="drop" size={15}/>
    </button>}
   </div>
  </figure>
  <ChartTools plot={plot} symbol="NVDA" file={'exposure-'+filter.toLowerCase()}
    title={'NVIDIA exposure across '+slices.length+' '+group} note={money(amount,amount%1?2:0)+' split equally · '+split+' · Slices show each portfolio’s share of the combined NVDA value'}
    rows={[csvColumns,...csv]} source="TNI · Individual holdings snapshots">
   <HoldingSources model={model} amount={amount}/>
  </ChartTools>
  <ExposureGuide {...{model,amount,filter}}/>
 </section>
}
