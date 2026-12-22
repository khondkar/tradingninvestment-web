export type Observation = {date:string, tqqq:number, qqq:number, qld:number}

// Round each quoted close to cents before subtracting, including on ex-dividend days.
export function dailyMove(closes:number[]) {
  const current=Math.round(closes.at(-1)!*100)
  const prior=Math.round(closes.at(-2)!*100)
  if(!(current>0 && prior>0)) throw Error('Two positive closes required')
  return {close:current/100,previous:prior/100,change:(current-prior)/100,percent:(current-prior)/prior*100}
}

export function compareInvestment(history:Observation[],start:string,end:string,amount:number) {
  return compareAssets(history,['tqqq','qld','qqq'],start,end,amount)
}

export function compareAssets<K extends string>(history:({date:string}&Record<K,number>)[],keys:readonly K[],start:string,end:string,amount:number) {
  if(!Number.isFinite(amount)||amount<=0||!start||!end||start<history[0].date||end>history.at(-1)!.date||start>=end) return null
  const rows=history.filter(r=>r.date>=start && r.date<=end)
  if(rows.length<2) return null
  const funds=keys.map(key=>{
    let peak=rows[0], worstPeak=peak, low=peak, loss=0
    for(const row of rows) {
      if(row[key]>=peak[key]) peak=row
      const drawdown=row[key]/peak[key]-1
      if(drawdown<loss){loss=drawdown;worstPeak=peak;low=row}
    }
    const ratio=rows.at(-1)![key]/rows[0][key]
    const recovery=loss<0?rows.find(row=>row.date>low.date && row[key]>=worstPeak[key])?.date:undefined
    return {symbol:key.toUpperCase(),value:ratio*amount,change:(ratio-1)*100,loss:loss*100,
      lost:(worstPeak[key]-low[key])/rows[0][key]*amount,peak:worstPeak.date,low:low.date,recovery}
  })
  return {start:rows[0].date,end:rows.at(-1)!.date,funds}
}
