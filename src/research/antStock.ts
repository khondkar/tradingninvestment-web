export type Point = {date:string, close:number, adjusted:number}
export const change = (from:number,to:number)=>100*(to/from-1)
export const offer = 83
export const openingTrade = 111.50
export function prices(rows:(string|number)[][], adjusted:number[]):Point[]{
  if(rows.length!==adjusted.length||rows.length<3)throw Error('Incomplete ANT history')
  return rows.map(([day,close],i)=>({date:String(day),close:Number(close),adjusted:adjusted[i]}))
}

export function align(rows:Point[],other:(string|number)[][]){
  const byDay=new Map(other.map(([d,v])=>[String(d),Number(v)]))
  return rows.map(row=>byDay.get(row.date))
}

export function declines(levels:number[]){
  const events:{peak:number,trough:number,loss:number,recovered:number|null}[]=[]
  let peak=0, active:typeof events[number]|undefined
  const series=levels.map((value,i)=>{
    if(value>=levels[peak]){
      if(active)active.recovered=i
      active=undefined
      peak=i
      return 0
    }
    const loss=change(levels[peak],value)
    if(!active){
      active={peak,trough:i,loss,recovered:null}
      events.push(active)
    }else if(loss<active.loss){
      active.loss=loss
      active.trough=i
    }
    return loss
  })
  return {events:events.sort((a,b)=>a.loss-b.loss),series,peak}
}

const mean=(a:number[])=>a.reduce((sum,n)=>sum+n,0)/a.length
const daily=(a:number[])=>a.slice(1).map((v,i)=>change(a[i],v))
const centered=(a:number[])=>{const avg=mean(a);return a.map(x=>x-avg)}
const dot=(a:number[],b:number[])=>a.reduce((s,v,i)=>s+v*b[i],0)
export function risk(values:number[],market:number[]){
  if(values.length!==market.length||values.length<3)throw Error('Need at least two matched returns')
  const returns=daily(values), x=centered(returns), y=centered(daily(market))
  const xx=dot(x,x),yy=dot(y,y),xy=dot(x,y)
  const losses=returns.filter(r=>r<0)
  const tail=[...returns].sort((a,b)=>a-b).slice(0,Math.ceil(returns.length*.1))
  return {
    dailyVol:Math.sqrt(xx/(returns.length-1)),best:Math.max(...returns),worst:Math.min(...returns),
    down:losses.length,meanLoss:losses.length?mean(losses):null,tail:mean(tail),count:tail.length,
    beta:yy?xy/yy:null,correlation:xx&&yy?xy/Math.sqrt(xx*yy):null,
    drawdown:Math.min(...declines(values).series),
  }
}

export function purchase(levels:number[],amount:number){
  const n=amount/levels[0]
  return {shares:n,ending:n*levels.at(-1)!,low:n*Math.min(...levels),gain:change(levels[0],levels.at(-1)!)}
}

export const realGain=(total:number,inflation:number)=>100*((1+total/100)/(1+inflation/100)-1)
export function monthly(history:Point[]){
  const ends=new Map<string,number>()
  history.forEach((p,i)=>ends.set(p.date.slice(0,7),i))
  let start=history[0]
  return Array.from(ends.values()).map(i=>{
    const end=history[i]
    const row={start,end,price:change(start.close,end.close),total:change(start.adjusted,end.adjusted)}
    start=end
    return row
  })
}
