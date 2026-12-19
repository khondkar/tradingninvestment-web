import type {Close} from './quoteSeries'

const windows=['1W','1M','3M','6M','YTD','1Y','3Y','5Y'] as const
export type WindowName=typeof windows[number]

export function priceWindows(rows:Close[]){
  const [last,price]=rows.at(-1)!
  const end=new Date(last+'T00:00:00Z')
  const year=end.getUTCFullYear(),month=end.getUTCMonth(),day=end.getUTCDate()
  return windows.flatMap(label=>{
    const n=parseInt(label)
    const m=month-(label.endsWith('M')?n:n*12)
    // Clamp month-end anniversaries (e.g. March 31 -> February 28).
    const cutoff=new Date(label==='YTD'?Date.UTC(year-1,11,31):
      label==='1W'?Date.UTC(year,month,day-7):
      Date.UTC(year,m,Math.min(day,new Date(Date.UTC(year,m+1,0)).getUTCDate()))).toISOString().slice(0,10)
    let i=rows.length-1
    while(i>=0&&rows[i][0]>cutoff)i--
    if(i<0||i===rows.length-1)return []
    return [{label,start:i,percent:100*(price/rows[i][1]-1)}]
  })
}
