import type {ReactNode} from 'react'

export function NumberInput({title,value,onChange,max,min=0,step=1}:{
  title:string,value:string,onChange:(v:string)=>void,max:number,min?:number,step?:number
}) {
  return <label>{title}<input type="number" value={value} inputMode="decimal" min={min} max={max} step={step}
    onChange={event=>onChange(event.target.value)}/></label>
}
export function Summary({items}:{items:[string,string][]}){
  return <dl className="tl-metrics" aria-live="polite">{items.map(([title,value])=>
    <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
}
export function Note({children}:{children:ReactNode}){
  return <div className="tl-callout">{children}</div>
}
export function Warning({message}:{message:string}){
  return <div className="tl-warning" role="alert">{message}</div>
}
export function Sources({children}:{children:ReactNode}) {
  return <details className="tl-notes"><summary>How this works &amp; sources</summary>
    {children}
    <p>Amounts are nominal USD. Fractional shares, no investor taxes, transaction costs or slippage. Historical and hypothetical results do not predict future performance.</p>
  </details>
}
