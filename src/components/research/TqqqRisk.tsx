import { useMemo, useState } from 'react'
import { riskValue, type RiskPoint } from '../../research/leveraged-etf/fundRisk'
import { selectPairRange, type PairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import SoxlSeries from './SoxlSeries'
import { createRiskComparison, riskProfile, tickers as fundTickers, volatilityContext } from '../../research/leveraged-etf/tqqqRisk'
import { sourceCsv } from '../../research/leveraged-etf/soxlDownloads'
import { pct } from './IndexReturnControls'
import { date } from './IndexRiskSections'
import styles from './TqqqRisk.css?raw'

const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const usd = (value:number) => Math.abs(value)<1 ? value.toLocaleString('en-US',{style:'currency',currency:'USD'}) : money.format(value)
const riskMeasures = (benchmark:string) => [
  ['total','Total return',true],['drawdown','Max drawdown',true],['rebound','Gain to recover',true],
  ['volatility','Volatility',true],['downside','Downside deviation',true],['ulcer','Ulcer Index',true],
  ['underwater','Days below peak',true],['beta','Beta vs. '+benchmark,false],
  ['sharpe','Sharpe',false],['sortino','Sortino',false],['omega','Omega',false],
  ['calmar','Calmar',false],['martin','Martin',false],
] as const
type History = Record<string,RiskPoint[]>
type Props = {history:History, tickers?:readonly [string,string,string], range:PairRange, setRange:(range:PairRange)=>void, ytd:boolean}
type Tools = ReturnType<typeof createRiskComparison<string>>
type Comparison = NonNullable<ReturnType<Tools['tailComparison']>>
type Measure = 'mean'|'cutoff'|'worst'
const measures = [['mean','Average'],['cutoff','Cutoff'],['worst','Worst']] as const

function TailBars({result,amount,tail,horizon,metric,setMetric}:{
  result:Comparison,amount:number|null,tail:number,horizon:number,metric:Measure,setMetric:(m:Measure)=>void
}) {
  const metricName = metric==='mean'?'Average return':metric==='cutoff'?'Return at the cutoff':'Worst return'
  const unit=horizon===1?'days':horizon+'-day periods'
  const values=result.funds.map(f=>metric==='worst'?f.worst:f.tail?.[metric]??null)
  const scale=Math.max(1e-8,...values.map(n=>Math.abs(n??0)))
  return <div className="tr-bars">
    <div className="tr-heading">
      <h3>{metric==='worst'?'Worst '+(horizon===1?'day':horizon+'-day return'):metric==='cutoff'?'Cutoff for the worst '+tail+'%':'Average on the worst '+tail+'% of '+unit}</h3>
      <div className="tr-toggle" role="group" aria-label="Loss measure">
        {measures.map(([key,label])=><button type="button" key={key} aria-pressed={metric===key} onClick={()=>setMetric(key)}>{label}</button>)}
      </div>
    </div>
    {values[0]===null?<p>Choose a longer history for the worst {tail}%. At least {100/tail} observations are needed.</p>:
      <div role="group" aria-label={metricName+' by asset'} aria-live="polite">
        {result.funds.map((fund,i)=>{
          const v=values[i]!
          return <div className="tr-bar" key={fund.key}>
            <b>{fund.key.toUpperCase()}</b>
            <span className="tr-track" aria-hidden="true"><i style={{width:(Math.abs(v)/scale*100)+'%',background:v>0?'#008371':undefined}}/></span>
            <span>{pct(100*v)}</span>
            <strong>{amount===null?'—':usd(amount*v)}</strong>
          </div>
        })}
      </div>}
    <div className="tr-note">
      {metric==='mean'?'Expected shortfall (CVaR). ':metric==='cutoff'?'Historical value at risk (VaR). ':''}
      Based on {result.n.toLocaleString('en-US')} {unit} per asset. The dates can differ.{horizon>1?' Windows overlap.':''}
    </div>
  </div>
}

function Replay({result,horizon,rows,firstYear,onReplay,fullStress,recoveryTrail}:{
  result:Comparison,horizon:number,rows:History,firstYear:string,recoveryTrail:Tools["recoveryTrail"],onReplay:()=>void,fullStress:boolean
}) {
  const primary=result.funds[2].key.toUpperCase()
  const through=rows[result.funds[2].key].at(-1)!.date
  const gap = result.funds[2].matched
  const trail=useMemo(()=>recoveryTrail(rows,result),[rows,result,recoveryTrail])
  const lines=useMemo(()=>trail.lines.map((line,i)=>({
    ...line,label:line.key.toUpperCase(),color:['#057e78','#305e9b','#bd3d45'][i],
  })),[trail])
  return <section className="tr-replay">
    <div className="tr-heading">
      <h3>What happened on {primary}’s worst {horizon===1?'day':horizon+'-day stretch'}?</h3>
      <button type="button" className="tr-preset" onClick={onReplay}>
        {fullStress?'Back to 1-year view':'See the worst 21-day stretch since '+firstYear}
      </button>
    </div>
    <div className="tr-note">{date(result.from)} to {date(result.to)} · Same dates for all three assets</div>
    <table aria-label={'Returns and recovery after the worst '+primary+' window'}>
      <thead><tr><th>Asset</th><th>Return</th><th>Gain needed</th><th>Recovery</th></tr></thead>
      <tbody>{result.funds.map(({key,matched:m})=><tr key={key}>
        <th scope="row">{key.toUpperCase()}</th>
        <td>{pct(m.change*100)}</td><td>{m.change<0?pct(m.rebound*100):'—'}</td>
        <td>{m.wait===null?'Still below':m.wait===0?'At or above':<>{m.wait} {m.wait===1?'day':'days'}<small>{date(m.recovered!)}</small></>}</td>
      </tr>)}</tbody>
    </table>
    <div className="tr-note">{gap.change<0&&<>{primary} needed a <b>{riskValue(gap.rebound*100,true)}</b> gain to break even. </>}
      Recovery counts calendar days after {date(result.to)} to reach the starting value. Data ends {date(through)}.</div>
    <div className="tr-trail">
      <h4>Return since {date(result.from)}</h4>
      <SoxlSeries key={result.from+trail.through} rows={trail.rows} series={lines}
        label={lines.map(l=>l.label).join(', ')+' total returns from the same starting close'}/>
      <div className="tr-note">Zero marks the starting value. The chart ends when every asset has regained that value or the data ends.</div>
    </div>
  </section>
}

export function TqqqVolatilityContext({points,days,symbol='TQQQ'}:{points:RiskPoint[],days:number,symbol?:string}) {
  const context=useMemo(()=>volatilityContext(points,days),[points,days])
  if(!context) return null
  const rank=context.below/context.count*100
  return <div className="tr-rank">
    <strong>{days}-day volatility was higher than {rank.toFixed(1)}% of earlier readings.</strong>
    <div aria-hidden="true"><i style={{left:Math.min(99.5,rank)+'%'}}/></div>
    <small>{context.current.toFixed(2)}% annualized as of {date(points.at(-1)!.date)} · {context.count.toLocaleString('en-US')} earlier {symbol} windows since {date(context.first)}</small>
  </div>
}

export default function TqqqRisk({history,range,setRange,ytd,tickers=fundTickers}:Props) {
  const primary=tickers[2].toUpperCase()
  const benchmark=tickers[0].toUpperCase()
  const profileRows=riskMeasures(benchmark)
  const {tailComparison,recoveryTrail}=useMemo(()=>createRiskComparison<string>(tickers,tickers[2]),[tickers])
  const [metric,setMetric]=useState<Measure>('mean')
  const [amount,setAmount]=useState('10000')
  const [horizon,setHorizon]=useState(1)
  const [tail,setTail]=useState(5)
  const rows=useMemo(()=>Object.fromEntries(tickers.map(key=>[key,selectPairRange(history[key],range)])),[history,range,tickers])
  const fullStress=range==='ALL' && horizon===21
  function replay() {
    setRange(fullStress?'1Y':'ALL')
    setHorizon(fullStress?1:21)
    setMetric(fullStress?'mean':'worst')
  }
  const full=range!=='YTD'||!ytd
  const profiles=useMemo(()=>tickers.map(key=>riskProfile(rows[key],rows[tickers[0]],full)),[rows,full,tickers])
  const result=useMemo(()=>tailComparison(rows,horizon,tail),[rows,horizon,tail,tailComparison])
  const start=rows[tickers[2]][0].date, end=rows[tickers[2]].at(-1)!.date
  const value=Number(amount)>=.01 && Number(amount)<=1e9 ? Number(amount):null
  const csv=sourceCsv([
    ['Start','End','Asset','Sessions per window','Tail (%)','Windows','VaR loss (%)','Expected shortfall loss (%)','Worst return (%)','Worst end',primary+' worst start',primary+' worst end','Same dates return (%)','Calendar days to recover',...profileRows.map(([,name,unit])=>name+(unit?' (%)':''))],
    ...profiles.map((p,i)=>{
      const f=result?.funds[i]
      return [start,end,tickers[i].toUpperCase(),horizon,tail,result?.n??0,
        f?.tail?-100*f.tail.cutoff:'',f?.tail?-100*f.tail.mean:'',f?100*f.worst:'',f?.worstDate??'',
        result?.from??'',result?.to??'',f?100*f.matched.change:'',f?.matched.wait??'',
        ...profileRows.map(([key])=>p[key]??'')]
    }),
  ],primary.toLowerCase()+'-returns')
  return <div className="tr-pane">
    <style>{styles.replaceAll('#tqqq-risk','#'+primary.toLowerCase()+'-risk')}</style>
    <div className="tr-controls">
      <label>Amount ($)<input type="number" min="0.01" max="1000000000" step="0.01" inputMode="decimal"
        value={amount} onChange={e=>setAmount(e.target.value)} aria-invalid={value===null}/></label>
      <label>Holding period<select value={horizon} onChange={e=>setHorizon(+e.target.value)}>
        {[1,5,21].map(n=><option value={n} key={n}>{n} {n===1?'day':'days'}</option>)}</select></label>
      <label>Tail size<select aria-label="Worst percentage" value={tail} onChange={e=>{setTail(+e.target.value);if(metric==='worst')setMetric('mean')}}>
        {[1,5,10].map(n=><option value={n} key={n}>{n}%</option>)}</select></label>
    </div>
    {value===null&&<div role="alert">Enter $0.01 to $1 billion.</div>}
    {result?<><TailBars result={result} amount={value} tail={tail} horizon={horizon} metric={metric} setMetric={setMetric}/>
      <Replay firstYear={history[tickers[2]][0].date.slice(0,4)} recoveryTrail={recoveryTrail} result={result} horizon={horizon} rows={rows} fullStress={fullStress} onReplay={replay}/></>:
      <p>There are too few closes. Choose a shorter holding period or a longer history.</p>}
    <div className="tr-heading">
      <h3>Risk and return</h3>
      <a href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)}
        download={'TNI-risk-'+start+'-'+end+'-'+horizon+'d-'+tail+'pct.csv'}>Download CSV ↓</a>
    </div>
    <div className="tr-note">{date(start)} to {date(end)} · Daily closes with distributions reinvested</div>
    <table aria-label={benchmark+', '+tickers[1].toUpperCase()+' and '+primary+' risk measures'}>
      <thead><tr><th>Measure</th>{tickers.map(k=><th scope="col" key={k}>{k.toUpperCase()}</th>)}</tr></thead>
      <tbody>{profileRows.map(([key,label,unit])=><tr key={key}><th scope="row">{label}</th>
        {profiles.map((p,i)=><td key={tickers[i]}>{riskValue(p[key],unit)}</td>)}</tr>)}</tbody>
    </table>
    <details className="tr-method">
      <summary>How to read these numbers</summary>
      <p>The holding period uses trading days. Tail size selects the fraction of lowest returns. We reinvest distributions and compare the same closing dates. The dollar chart starts each window with the amount shown. Historical results cannot predict future losses.</p>
      <p><b>Value at risk</b> is the loss at the selected cutoff. <b>Expected shortfall</b> averages the worst returns, weighting the last observation to cover exactly the chosen percentage. The chart shows returns with their signs. The CSV reports VaR and expected shortfall as losses. Small samples can depend on a single day.</p>
      <p>The recovery comparison selects {primary}’s lowest return over the chosen holding period. It uses the first such window in a tie. “Still below” means no closing recovery by {date(end)}.</p>
      <p><b>Gain to recover</b> is the rebound needed from the largest peak-to-trough loss. <b>Below peak</b> counts the share of subsequent closes below the running high. The <a href="https://www.tangotools.com/ui/ui.htm">Ulcer Index</a> is the root mean square of daily percentage drawdowns including the starting close.</p>
      <p><b>Beta</b> is the slope of daily total returns against {benchmark}. <b>Omega</b> divides the sum of daily gains above the Treasury return by the sum of shortfalls. <b>Martin</b> divides the difference between annualized asset and compounded cash returns by the Ulcer Index. Martin and Calmar are omitted for a partial calendar year. A dash also indicates insufficient observations or a zero denominator.</p>
      <p>Adjusted closes come from Yahoo Finance for {tickers.map((k,i)=><span key={k}>{i?', ':''}<a href={'https://finance.yahoo.com/quote/'+k.toUpperCase()+'/history/'}>{k.toUpperCase()}</a></span>)}. Cash returns use <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month U.S. Treasury yields</a>. See the formulas below the annual table for the other measures.</p>
    </details>
  </div>
}
