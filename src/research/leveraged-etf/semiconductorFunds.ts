// Annual operating expenses as published by VanEck, Direxion and ProShares.
// The fund pages linked in the comparison describe each fee and any waivers.
export const expenseRatios = {smh:'0.35%', soxl:'0.75%', usd:'0.94%'} as const
export const expenseReviewDate = '2026-12-17'
export type FundVolumes = Record<keyof typeof expenseRatios, number>

export function averageFundVolumes(csv: string, sessions: {date: string}[]): FundVolumes {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  const dates = sessions.slice(-50)
  if (header !== 'Date,SMH,SOXL,USD' || dates.length !== 50 || lines.length !== 50)
    throw Error('Expected 50 trading sessions of semiconductor ETF volume')
  const totals = {smh:0, soxl:0, usd:0}
  lines.forEach((line,i) => {
    const [date, ...cells] = line.split(',')
    const values = cells.map(Number)
    if (date !== dates[i].date || values.length !== 3 || values.some(n => !Number.isSafeInteger(n) || n <= 0))
      throw Error('Invalid semiconductor ETF volume for ' + dates[i].date)
    totals.smh += values[0]
    totals.soxl += values[1]
    totals.usd += values[2]
  })
  return {
    smh: Math.round(totals.smh / 50),
    soxl: Math.round(totals.soxl / 50),
    usd: Math.round(totals.usd / 50),
  }
}

export const compactShares = (n: number) => n.toLocaleString('en-US', {
  notation:'compact', minimumFractionDigits:2, maximumFractionDigits:2,
})
