export function measureDeclines(sessions, key) {
  const episodes = [], drawdowns = []
  let peak = sessions[0], low = peak
  function record(recovery) {
    const loss = 100 * (low[key] / peak[key] - 1)
    // An exact 10% loss can land just above -10 in binary floating point.
    if (loss <= -10 + 100 * Number.EPSILON) episodes.push({peak: peak.date, trough: low.date, recovery, loss: +loss.toFixed(4)})
  }
  for (const day of sessions) {
    if (day[key] >= peak[key]) { record(day.date); peak = low = day }
    else if (day[key] < low[key]) low = day
    drawdowns.push(+(100 * (day[key] / peak[key] - 1)).toFixed(4))
  }
  record(null)
  return {episodes, drawdowns}
}

export function declines(sessions, key) {
  const {episodes, drawdowns} = measureDeclines(sessions, key)
  const worst = [...episodes].sort((a,b) => a.loss - b.loss)[0]
  const days = (a,b) => (Date.parse(b) - Date.parse(a)) / 86400000
  const summary = {max_drawdown_pct: worst.loss, peak_date: worst.peak, trough_date: worst.trough,
    recovery_date: worst.recovery, calendar_days_peak_to_trough: days(worst.peak, worst.trough),
    calendar_days_trough_to_recovery: worst.recovery && days(worst.trough, worst.recovery),
    total_calendar_days_underwater: worst.recovery && days(worst.peak, worst.recovery),
    current_drawdown_pct: drawdowns.at(-1)}
  return {episodes, drawdowns, summary}
}
