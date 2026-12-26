// The four 2024–26 dividend levels are US cents per original MMM share.
// The chart, accessible table and calculator all read the same distribution records.
export function mmmPayments(dist) {
  const rows=dist.filter(([d])=>d>='2024-01-01'&&d<'2027-01-01')
  const cents=rows.map(([,amount])=>Math.round(100*amount))
  const quarters=rows.map(([d])=>(Number(d.slice(0,4))-2024)*4+Math.floor((Number(d.slice(5,7))-1)/3))
  if (rows.length!==12 || quarters.some((q,i)=>i!==q) ||
      cents.join(',')!=='151,70,70,70,73,73,73,73,78,78,78,78') {
    throw new Error('Check 3M quarterly cash dividend data for 2024–26')
  }
  const cut=cents[0]-cents[1]
  const restored=cents.at(-1)-cents[1]
  const paid=cents.slice(1).reduce((a,b)=>a+b,0)
  const flat=cents[0]*(cents.length-1)
  return {cents,cut,restored,paid,flat,percent:(100*restored/cut).toFixed(1),drop:(100*cut/cents[0]).toFixed(1)}
}

export function mmmCash(payments,shares) {
  if (!Number.isSafeInteger(shares)||shares<1||shares>1000000) return null
  const {paid,flat}=payments
  return {original:shares,solv:Math.floor(shares/4),fraction:(shares%4)/4,
    cash:shares*paid,atOldRate:shares*flat,difference:shares*(flat-paid)}
}
