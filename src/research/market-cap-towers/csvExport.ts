import type { Leader, Period } from './history'

function marketCapUsd(label:string) {
  if (!label) return ''
  const match = /^\$(\d+(?:\.\d+)?)([MBT])$/.exec(label)
  if (!match) throw Error('Invalid market cap ' + label)
  return Math.round(Number(match[1]) * ({M:1e6,B:1e9,T:1e12} as Record<string,number>)[match[2]])
}

export function toCsv(rows: Leader[], cutoff: string) {
  const fields = ['start','end','sessions','gain','drawdown','peak','trough','declineDays',
    'recovered','recoveryDays','underwaterDays','recoveredByEnd'] as const
  const quote = (v:unknown) => '"' + String(v ?? '').replaceAll('"','""') + '"'
  const flatten = (w:Period|null) => fields.map(key => !w ? '' : key === 'recoveredByEnd'
    ? w.recovered && w.recovered <= w.end ? 'Yes' : 'No' : w[key])
  const records = rows.map(r => [
    r.year, r.rank || '', r.name, marketCapUsd(r.cap), r.cap, r.symbol, r.rankDate,
    r.rank === 0 ? 'Dow price index, excludes dividends' : r.symbol ? 'Adjusted close, USD' : 'Unverified',
    r.after ? 'Both periods' : r.year === 2026 ? 'After pending' : 'Unavailable',
    ...flatten(r.before), ...flatten(r.after), cutoff, r.source,
  ])
  const header = ['Ranking year','Rank','Name','Market cap USD','Market cap as shown','Series','Ranking close','Basis','Coverage',
    ...['Before','After'].flatMap(prefix => fields.map(k => prefix + ' ' + k + (['gain','drawdown'].includes(k)?' (%)':''))),
    'Recovery observation cutoff','Source']
  return [header,...records].map(r => r.map(quote).join(',')).join('\n') + '\n'
}
