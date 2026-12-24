import type { TreasuryPoint } from '../leveraged-etf/fundRisk.ts'

export type IndexPoint = {date:string, nasdaq:number, dow:number, sp500:number}

export function parseStudy(csv:string, through:string, totalThrough:string) {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  if (header !== 'Date,Nasdaq,Dow,SP500,Treasury,XCMP') throw Error('Invalid Nasdaq study')
  const rates:TreasuryPoint[] = []
  const total:{date:string, xcmp:number}[] = []
  const prices:IndexPoint[] = []
  for (const line of lines) {
    const [date, nasdaq, dow, sp500, rate, xcmp] = line.split(',')
    const hasTotal = date >= '2003-09-25' && date <= totalThrough
    if (!(date > (prices.at(-1)?.date ?? '')) || !rate || !Number.isFinite(+rate) || !!xcmp !== hasTotal ||
        ![nasdaq,dow,sp500,...(hasTotal ? [xcmp] : [])].every(value => +value > 0 && Number.isFinite(+value)))
      throw Error('Invalid or missing index data on '+date)
    prices.push({date, nasdaq:+nasdaq, dow:+dow, sp500:+sp500})
    if (hasTotal) total.push({date,xcmp:+xcmp})
    rates.push([date,+rate])
  }
  if (prices[0].date !== '1971-02-05' || prices.at(-1)?.date !== through ||
      total[0].date !== '2003-09-25' || total.at(-1)?.date !== totalThrough)
    throw Error('Unexpected date range in Nasdaq study')
  return {prices,total,rates}
}
