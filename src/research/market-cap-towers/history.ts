import data from './history.json'

export type Period = {
  start: string
  end: string
  sessions: number
  gain: number
  drawdown: number
  peak: string
  trough: string
  declineDays: number
  recovered: string | null
  recoveryDays: number | null
  underwaterDays: number | null
  recovery: (string | number)[][]
  points: (string | number)[][]
}

export type Leader = {
  year: number
  rank: number
  name: string
  cap: string
  rankDate: string
  symbol: string | null
  source: string
  before: Period | null
  after: Period | null
}

const rows: Leader[] = data.records
export const cutoff = data.cutoff
export const years = rows.filter(r => !r.rank).map(r => r.year)
export const ranking = (year: number) => rows.filter(r => r.year === year && r.rank)
// Peak and trough dates can add observations within a month. Use the last
// close for each month on both the interactive chart and its publication art.
export const monthEnds = (period: Period) => period.points.filter(([date], i, all) =>
  String(date).slice(0, 7) !== String(all[i + 1]?.[0]).slice(0, 7))
export const market = (year: number) => rows.find(r => r.year === year && !r.rank)!
export const dateLabel = (date: string) => new Date(date).toLocaleDateString('en-US',
  { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
export const percent = (value: number) =>
  (value > 0 ? '+' : '') + value.toLocaleString('en-US',{minimumFractionDigits:1, maximumFractionDigits:1}) + '%'
export const daysLabel = (days: number | null) => days === null ? 'Still below peak' :
  days.toLocaleString('en-US') + (days === 1 ? ' day' : ' days')
export const historyLink = (row: Leader) => '#history-' + row.year + '-' + row.rank
