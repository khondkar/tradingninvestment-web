import {initialInvestment,investmentOutcome} from '../investment.mjs'

const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
function episode(series,start){
 const peak=series.findIndex(r=>r[0]===start)
 if(peak<0)throw Error("Missing high "+start)
 const all=series.slice(peak)
 const recovered=all.findIndex((r,i)=>i>0&&r[2]>=all[0][2])
 if(recovered<0)throw Error("Missing recovery after "+start)
 const rows=all.slice(0,recovered+1)
 const bottom=rows.reduce((a,b)=>a[2]<b[2]?a:b)
 const end=rows.at(-1)[0]
 return {year:start.slice(0,4),start,end,low:bottom[0],loss:100*(1-bottom[2]/rows[0][2]),time:days(start,end),series:rows.map(([day,,v])=>[days(start,day),100*(1-v/rows[0][2])])}
}

export function overview(data,history,peaks){
 const {symbol}=data.profile
 const {start,end}=initialInvestment(history)
 const results=investmentOutcome(history,10000,start,end)
 const benchmark=investmentOutcome(history.map(row=>({...row,rates:row.spyRates})),10000,start,end)
 const episodes=peaks.map(peak=>episode(data[symbol],peak))
 if(episodes.length!==2)throw Error('Choose two completed drawdowns for '+symbol)
 return {start,end,total:results[1],spy:benchmark[1],episodes,results,benchmark}
}
