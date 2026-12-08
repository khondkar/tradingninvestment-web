// Input: chronologically ordered DJIA daily closing levels. Output: article data, including
// exact turning points and a smaller series for plotting on the historical time axis.
import fs from 'node:fs'
import { measureDeclines } from './research/daily-drawdowns.mjs'

const [header, ...records] = fs.readFileSync(0, 'utf8').trim().split(/\r?\n/)
if (header !== 'Date,Close') throw Error('Expected a Date,Close Dow archive')
const sessions = records.map((row, i) => {
  const [date, value] = row.split(',')
  const close = Number(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(close) || close <= 0 || (i && date <= records[i - 1].slice(0, 10))) {
    throw Error('Invalid Dow price row: ' + row)
  }
  return {date, close}
})
const {episodes, drawdowns} = measureDeclines(sessions, 'close')
const first = sessions.find(row => row.date >= '1921-01-01')
const last = sessions.at(-1)
const high = sessions.reduce((peak, row) => row.close >= peak.close ? row : peak)
// Use the first actual close on or after each calendar anniversary. Cap Feb 29 at
// the last day of February when the anniversary year is not a leap year.
const end = new Date(last.date + 'T00:00:00Z')
const windows = [1, 2, 3, 5, 10, 20].map(years => {
  const year = end.getUTCFullYear() - years
  const month = end.getUTCMonth()
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const anniversary = new Date(Date.UTC(year, month, Math.min(end.getUTCDate(), lastDay))).toISOString().slice(0, 10)
  return {years, firstDate:sessions.find(row => row.date >= anniversary && row.date >= first.date).date}
})
const dailyStart = windows.at(-1).firstDate
const episodeDates = new Set([first.date, last.date, high.date])
const daily = new Map(sessions.map(row => [row.date, row.close]))
// Also show a smaller open decline in Recovery, while keeping the historical 10% cutoff.
if (high.date !== last.date && !episodes.some(e => e.peak === high.date)) {
  const trough = sessions.slice(sessions.indexOf(high)).reduce((low, row) => row.close < low.close ? row : low)
  episodes.push({peak:high.date, trough:trough.date, recovery:null, loss:100*(trough.close/high.close-1)})
}
const events = episodes.filter(e => !e.recovery || e.recovery >= first.date).map(e => {
  for (const day of [e.peak, e.trough, e.recovery]) episodeDates.add(day)
  return {...e, loss:+e.loss.toFixed(4), peakClose:daily.get(e.peak), troughClose:daily.get(e.trough),
    recoveryClose:e.recovery ? daily.get(e.recovery) : null}
})
const extrema = new Map()
for (const [i, row] of sessions.entries()) {
  const month = row.date.slice(0, 7)
  let bounds = extrema.get(month)
  if (!bounds) { bounds = {high:i, low:i}; extrema.set(month, bounds) }
  if (drawdowns[i] >= drawdowns[bounds.high]) bounds.high = i
  if (drawdowns[i] < drawdowns[bounds.low]) bounds.low = i
}
for (const {high, low} of extrema.values()) {
  episodeDates.add(sessions[high].date)
  episodeDates.add(sessions[low].date)
}
const points = sessions.flatMap(({date, close}, i) =>
  date >= dailyStart || episodeDates.has(date) ? [[date, close, drawdowns[i]]] : [])
process.stdout.write(JSON.stringify({firstDate:first.date, through:last.date, currentClose:last.close,
  currentDrawdown:drawdowns.at(-1), peakDate:high.date, peakClose:high.close, windows, events, points})+'\n')
