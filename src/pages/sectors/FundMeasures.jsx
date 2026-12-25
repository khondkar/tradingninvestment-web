import {date} from '../../components/research/IndexRiskSections'
import {riskValue} from '../../research/leveraged-etf/fundRisk'

const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'})
const percent=n=>(n>0?'+':'')+riskValue(n,true)
const riskMeasures=[
 ['sharpe','Sharpe ratio',n=>riskValue(n),'Excess return per unit of risk'],
 ['sortino','Sortino ratio',n=>riskValue(n),'Excess return per unit of downside risk'],
 ['volatility','Annualized volatility',n=>riskValue(n,true),'Size of daily swings, annualized'],
 ['downside','Downside deviation',n=>riskValue(n,true),'Shortfalls below the Treasury rate'],
 ['calmar','Calmar ratio',n=>riskValue(n),'Annualized return divided by the largest drawdown']
]
const purchaseMeasures=[
 ['value','Ending value',money],
 ['change','Total return',percent],
 ['loss','Max drawdown',percent]
]

function MeasureBars({items,measures}){
 return <div className="ix-measures" aria-live="polite">{measures.map(([key,title,format,note])=>{
  const values=items.map(v=>v.metrics[key]).filter(Number.isFinite)
  const min=Math.min(0,...values),max=Math.max(0,...values)
  const position=v=>100*((v-min)/(max-min||1)),zero=position(0)
  return <section key={key} data-field={key} aria-label={title}>
   <div className="ix-caption">{title}</div>
   {items.map(({ticker,color,metrics})=>{
    const value=metrics[key],valid=Number.isFinite(value),end=valid?position(value):zero
    return <div className="ix-row" key={ticker}>
     <div><b style={{color}}>{ticker}</b><strong data-loss={value<0}>{valid?format(value):'—'}</strong></div>
     <div className="ix-track" aria-hidden="true">
      {valid&&<i style={{left:Math.min(end,zero)+'%',width:Math.abs(end-zero)+'%',background:color}}/>}
      {valid&&zero>0&&<span style={{left:zero+'%'}}/>}
     </div>
    </div>
   })}
   {note&&<small>{note}</small>}
  </section>
 })}</div>
}

export function RiskBars({items}){
 return <MeasureBars items={items} measures={riskMeasures}/>
}
export function PurchaseBars({result,palette}){
 const items=result.funds.map((metrics,i)=>({metrics,ticker:metrics.symbol,color:palette[i]}))
 return <div className="ix-purchase">
  <div className="ix-period">{date(result.start)} – {date(result.end)} · Distributions reinvested</div>
  <MeasureBars items={items} measures={purchaseMeasures}/>
 </div>
}
