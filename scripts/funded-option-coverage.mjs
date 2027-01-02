// Keep the firm guides lightweight. Only the catalog download carries the full rows.
export function optionCoverage(options){
  return Object.entries(Object.groupBy(options,o=>o.firmId)).map(([id,rows])=>{
    const quotes=rows.flatMap(row=>[row,...row.checks])
    const dates=quotes.map(q=>q.date).filter(Boolean).sort()
    return {
      id,name:rows[0].firm,count:rows.length,profile:rows[0].profile,
      from:dates[0],through:dates.at(-1),
      providers:[...new Set(quotes.map(q=>q.provider))].sort(),
      matched:rows.filter(r=>r.status==='matched').length,
      disputed:rows.filter(r=>r.status==='conflict').length
    }
  })
}
