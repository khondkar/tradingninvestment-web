// Each dot represents one tenth of one percent of assets. Sorting by angle
// keeps the holdings in contiguous wedges, clockwise from twelve o'clock.
export const colors=['#007966','#4164bd','#7458b2','#bc516e','#c57521','#006c86','#609862','#2499a7','#968438','#546685','#91859d']
export const dots=Array.from({length:10},(_,i)=>{
 const count=73+6*i
 return Array.from({length:count},(_,j)=>{
  const t=2*Math.PI*(j+.5)/count,r=125+i*10.3
  return {t,x:(230+Math.sin(t)*r).toFixed(2),y:(230-Math.cos(t)*r).toFixed(2)}
 })
}).flat().sort((a,b)=>a.t-b.t)

export function holdingGroups(stocks,limit){
 const rows=stocks.slice(0,limit)
 const total=Number(rows.reduce((v,r)=>v+r.weight,0).toFixed(2))
 const groups=rows.slice(0,10).map((s,i)=>({...s,color:colors[i]}))
 if(limit>10)groups.push({ticker:'Next '+(limit-10),weight:total-groups.reduce((v,r)=>v+r.weight,0),color:colors[10]})
 // Round the cumulative boundary, so the wedges always add up to the total.
 const ranges=[]
 for(const g of groups)ranges.push((ranges.at(-1)??0)+g.weight*10)
 const groupAt=i=>ranges.findIndex(stop=>i<Math.round(stop))
 return {rows,groups,total,groupAt}
}
