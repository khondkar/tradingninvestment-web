export type NasdaqFund = 'qqq' | 'qld' | 'tqqq'
export type NasdaqPoint = { date: string; qqq: number; qld: number; tqqq: number }
export type ComparisonFrequency = 'Yearly' | 'Monthly' | 'Weekly' | 'Daily'

export const nasdaqFunds = [
  { key: 'qqq', ticker: 'QQQ', label: 'Nasdaq-100', color: '#075ac8' },
  { key: 'qld', ticker: 'QLD', label: '2× daily', color: '#00704a' },
  { key: 'tqqq', ticker: 'TQQQ', label: '3× daily', color: '#b22238' },
] as const

function periodEnd(date: string, frequency: ComparisonFrequency): string {
  const stamp = new Date(`${date}T00:00:00Z`)
  switch (frequency) {
    case 'Yearly':
      return `${stamp.getUTCFullYear()}-12-31`
    case 'Monthly':
      return new Date(Date.UTC(stamp.getUTCFullYear(), stamp.getUTCMonth() + 1, 0)).toISOString().slice(0, 10)
    case 'Weekly':
      stamp.setUTCDate(stamp.getUTCDate() + (5 - stamp.getUTCDay() + 7) % 7)
      return stamp.toISOString().slice(0, 10)
    case 'Daily':
      return date
  }
}

export function periodPairs<T extends {date:string}>(data: T[], frequency: ComparisonFrequency, nextSession: string) {
  const groups = new Map<string, T>()
  for (const point of data) groups.set(periodEnd(point.date, frequency), point)
  const closes = [...groups.entries()]
  const nextEnd = periodEnd(nextSession, frequency)
  // The final trading day can precede a Friday holiday or a weekend month-end.
  return closes.slice(1).map(([end, point], index) => ({
    point, previous:closes[index][1], partial:end===nextEnd,
  })).reverse()
}

export function comparisonPeriods(data: NasdaqPoint[], frequency: ComparisonFrequency, nextSession: string) {
  return periodPairs(data,frequency,nextSession).map(({point,previous,partial}) => {
    return {
      date: point.date,
      partial,
      qqq: (point.qqq / previous.qqq - 1) * 100,
      qld: (point.qld / previous.qld - 1) * 100,
      tqqq: (point.tqqq / previous.tqqq - 1) * 100,
    }
  })
}
