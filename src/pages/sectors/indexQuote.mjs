// Refresh the dashboard only. The return and risk studies use separate adjusted data.
export function indexQuote(study,quote){
 if(quote?.symbol!==study.symbol||quote.through<=study.through||
    quote.rows?.at(-1)?.[0]!==quote.through||quote.rows.length<2)return study
 const previous=quote.rows.find(([day])=>day===study.through)
 // A split or a non-overlapping archive makes it unsafe to splice price levels.
 if(!previous||Math.abs(previous[1]-study.rows.at(-1)[1])>.01)return quote
 const extra=quote.rows.filter(([day])=>day>study.through)
 return {...quote,rows:study.rows.concat(extra)}
}
