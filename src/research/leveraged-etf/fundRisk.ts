export type TreasuryPoint = [date: string, annualPercent: number]
export type RiskPoint = {date: string, close: number, daily: number, cash: number | null}
const days = (date:string) => Date.parse(date) / 86400000
const scale = Math.sqrt(252)

export function parseTreasury(csv:string): TreasuryPoint[] {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  if (header !== 'Date,DGS3MO' || !lines.length) throw Error('Expected Treasury yields')
  return lines.map((line,i) => {
    const [date, rate] = line.split(',')
    if (!Number.isFinite(days(date)) || !rate || !Number.isFinite(+rate) || (i && date <= lines[i-1].slice(0,10)))
      throw Error('Invalid Treasury yield on ' + date)
    return [date,+rate]
  })
}

// A close is the anchor for the next return. Carry the last available Treasury
// yield over bond holidays only, without looking ahead to the ending session.
export function riskSeries<K extends string>(rows: ({date:string} & Record<K,number>)[], key:K, rates:TreasuryPoint[]): RiskPoint[] {
  let rate = -1
  return rows.map((row,i) => {
    const {date} = row, close = row[key], prev = rows[i-1]
    if (!Number.isFinite(close) || close <= 0 || !Number.isFinite(days(date)) || (prev && prev.date >= date))
      throw Error('Invalid adjusted price history on ' + date)
    if (!prev) return {date, close, daily:0, cash:null}
    while (rate+1 < rates.length && rates[rate+1][0] <= prev.date) rate++
    const start = days(prev.date)
    const cash = rate < 0 || start - days(rates[rate][0]) > 7 ? null
      : rates[rate][1] / 100 * (days(date) - start) / 365
    return {date, close, daily:close / prev[key] - 1, cash}
  })
}

function sampleDeviation(values:number[]) {
  const mean = values.reduce((sum,v) => sum+v,0) / values.length
  return Math.sqrt(values.reduce((sum,v) => sum+(v-mean)**2,0) / (values.length-1))
}

export function riskMetrics(points:RiskPoint[], allowCalmar = true) {
  const first = points[0], last = points.at(-1)!
  const returns = points.slice(1)
  const n = returns.length
  const volatility = n >= 2 ? sampleDeviation(returns.map(p=>p.daily))*scale*100 : null
  let peak = first.close, drawdown = 0
  const excess:number[] = []
  for (const point of returns) {
    peak = Math.max(peak,point.close)
    drawdown = Math.min(drawdown,point.close/peak - 1)
    if (point.cash != null) excess.push(point.daily-point.cash)
  }
  const growth = last.close/first.close
  const years = (days(last.date)-days(first.date))/365.25
  const calmar = allowCalmar && n >= 2 && drawdown < 0 ? (growth**(1/years)-1)/-drawdown : null
  const summary = {volatility, calmar, total:(growth-1)*100, drawdown:drawdown*100}
  if (n < 2 || excess.length !== n) return {...summary, sharpe:null, sortino:null, downside:null}
  const mean = excess.reduce((sum,v)=>sum+v,0)/n
  const deviation = sampleDeviation(excess)
  const downside = Math.sqrt(excess.reduce((sum,v)=>sum+Math.min(v,0)**2,0)/n)
  return {...summary, sharpe: deviation > 1e-12 ? mean/deviation*scale : null,
    sortino: downside > 1e-12 ? mean/downside*scale : null, downside:downside*scale*100}
}

export type RiskMetrics = ReturnType<typeof riskMetrics>

export function riskValue(value:number | null, percent = false) {
  if (value == null || !Number.isFinite(value)) return '—'
  return (Math.abs(value) < .005 ? 0 : value).toFixed(2) + (percent ? '%' : '')
}

export function annualRisk(points:RiskPoint[], ytd:boolean) {
  const history = []
  // Skip the partial launch year. Include the prior close for January's first return.
  for (let i=1; i<points.length; i++) {
    const year = points[i].date.slice(0,4)
    if (year === points[i-1].date.slice(0,4)) continue
    const start = i-1
    while (i+1 < points.length && points[i+1].date.startsWith(year)) i++
    const partial = i === points.length-1 && ytd
    history.push({label:year+(partial ? ' YTD' : ''), start:points[start].date, end:points[i].date,
      metrics:riskMetrics(points.slice(start,i+1), !partial)})
  }
  return history.reverse()
}

// Use pre-period sessions for the first window shown in a shorter chart.
export function rollingVolatility(points:RiskPoint[], window:number, from:string) {
  if (!Number.isInteger(window) || window < 2) throw Error('Expected at least two returns')
  const result = []
  for (let i=window; i<points.length; i++) {
    if (points[i].date < from) continue
    const daily = points.slice(i-window+1,i+1).map(p => p.daily)
    result.push({...points[i], volatility:sampleDeviation(daily)*scale*100})
  }
  return result
}
