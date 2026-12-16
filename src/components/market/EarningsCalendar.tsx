import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { marketApiBase } from '../../hooks/useMarketTodaySnapshot'
import snapshot from '../../data/market-today/earnings-calendar.json'
import './EarningsCalendar.css'

const BankEarningsPreview2026Q3 = lazy(() => import('./BankEarningsPreview2026Q3'))
const JpmEarnings2026Q3 = lazy(() => import('./JpmEarnings2026Q3'))
const nasdaq = 'https://www.nasdaq.com/market-activity/earnings'
const issuer: Record<string, string> = {
  'MU/2026-12-17': 'https://investors.micron.com/news/press-release/2026/Micron-Technology-to-Report-Fiscal-First-Quarter-Results-on-December-17-2026/',
  'NKE/2026-12-17': 'https://investors.nike.com/news-events/press-releases/detail/580/nike-inc-announces-second-quarter-fiscal-2027-earnings-and-conference-call',
  'DRI/2026-12-18': 'https://investor.darden.com/news-releases/news-release-details/darden-restaurants-release-fiscal-2027-second-quarter-results',
}
const timings = { 'pre-market': 'Before open', 'post-market': 'After close', unspecified: 'Unspecified' }
const ranges = { week: 'This week', next: 'Next week', upcoming: 'Upcoming', reported: 'Reported', all: 'All dates' }
type Range = keyof typeof ranges
type Move = { date: string; close: number; change: number }
type EarningsEvent = {
  ticker: string
  company: string
  sector: string
  report_date: string
  period: string | null
  timing: keyof typeof timings
  eps_estimate: number | null
  actual_eps: number | null
  surprise: number | null
  analysts: number | null
  prices?: { base: number; day1: Move | null; day5: Move | null }
}

const events = snapshot.earnings as EarningsEvent[]
const zone = 'America/New_York'
const eastern = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
const updated = new Date(snapshot.generated_at_utc)
const timestamp = updated.toLocaleString('en-US', {
  timeZone: zone, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
})
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = (n: number | null) => n == null ? '—' : dollars.format(n)
const count = (n: number) => n + (n === 1 ? ' report' : ' reports')
const dateOf = (day: string) => new Date(day + 'T12:00:00Z')
const add = (day: string, n: number) => new Date(+dateOf(day) + 86400000 * n).toISOString().slice(0, 10)
const label = (day: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) =>
  dateOf(day).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
const history = (ticker: string) => 'https://finance.yahoo.com/quote/' + encodeURIComponent(ticker.replace('.', '-')) + '/history/'

function Percent({ value }: { value?: number | null }) {
  if (value == null) return <>—</>
  return <b className={value > 0 ? 'ec-up' : value < 0 ? 'ec-down' : ''}>
    {value > 0 && '+'}{value.toFixed(2)}%
  </b>
}

function Tools() {
  return <div className="ec-tools">
    <a href="https://app.tradingninvestment.com/prediction-lab" target="_blank" rel="noreferrer">Prediction Lab <span aria-hidden="true">↗</span></a>
    <a href="https://app.tradingninvestment.com/live/news" target="_blank" rel="noreferrer">News Agent <span aria-hidden="true">↗</span></a>
  </div>
}

export default function EarningsCalendar() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  const { year, month, day: dateNumber } = Object.fromEntries(eastern.formatToParts(now).map(p => [p.type, p.value]))
  const today = [year, month, dateNumber].join('-')
  const [range, setRange] = useState<Range>('week')
  const [day, setDay] = useState('')
  const [query, setQuery] = useState('')
  const [timing, setTiming] = useState('')
  const [selected, setSelected] = useState<EarningsEvent | null>(null)
  const weekly = range === 'week' || range === 'next'
  const daysSinceMonday = (dateOf(today).getUTCDay() + 6) % 7
  const monday = add(today, (range === 'next' ? 7 : 0) - daysSinceMonday)
  const days = Array.from({ length: 5 }, (_, i) => add(monday, i))
  const active = weekly && days.includes(day) ? day : ''
  const term = query.trim().toLowerCase()
  const exactTicker = term && events.some(e => e.ticker.toLowerCase() === term)
  const matches = events.filter(e => {
    if (timing && timing !== e.timing) return false
    if (exactTicker ? e.ticker.toLowerCase() !== term : !(e.ticker + ' ' + e.company).toLowerCase().includes(term)) return false
    if (weekly) return days.includes(e.report_date)
    if (range === 'upcoming') return e.report_date >= today && e.actual_eps == null
    if (range === 'reported') return e.actual_eps != null
    return true
  })
  const rows = active ? matches.filter(e => e.report_date === active) : matches
  const groups = new Map<string, EarningsEvent[]>()
  for (const event of rows) {
    const date = event.report_date
    if (!groups.has(date)) groups.set(date, [])
    groups.get(date)!.push(event)
  }
  const dates = [...groups.keys()]
  if (range === 'reported') dates.reverse()
  function choose(value: Range) {
    setRange(value)
    setDay('')
  }
  function reset() {
    choose('week')
    setQuery('')
    setTiming('')
  }
  const stale = +now - +updated > 48 * 3600000 || today > snapshot.through
  return <div className="ec">
    <header className="ec-intro">
      <div>
        <h1>S&amp;P 500 Earnings Calendar</h1>
        <p>Nasdaq earnings data · Updated <time dateTime={snapshot.generated_at_utc}>{timestamp} ET</time></p>
      </div>
      <Tools />
    </header>
    {stale && <p className="ec-warning" role="status">The latest update is overdue. This calendar covers dates through {label(snapshot.through)}. Check the issuer for changes.</p>}
    <section className="ec-controls" aria-label="Filter earnings">
      <div className="ec-toolbar">
        <div role="group" aria-label="Earnings dates" className="ec-tabs">
          {Object.entries(ranges).map(([key, name]) =>
            <button type="button" key={key} aria-pressed={range === key} onClick={() => choose(key as Range)}>{name}</button>)}
        </div>
        <div className="ec-filters">
          <label>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
            </svg>
            <input type="search" aria-label="Search ticker or company" placeholder="Ticker or company" value={query}
              onChange={e => {
                const value = e.target.value
                if (!term && value.trim()) choose('all')
                setQuery(value)
              }} />
          </label>
          <select aria-label="Reporting time" value={timing} onChange={e => setTiming(e.target.value)}>
            <option value="">All times</option>
            {Object.entries(timings).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </div>
      </div>
      {weekly && <div className="ec-week" role="group" aria-label="Filter by day">
        {days.map(date => {
          const n = matches.filter(e => e.report_date === date).length
          return <button type="button" key={date} aria-pressed={date === active}
            aria-current={date === today ? 'date' : undefined}
            aria-label={label(date) + ', ' + count(n)} onClick={() => setDay(active === date ? '' : date)}>
            <span>{date === today ? 'Today' : label(date, { weekday: 'short' })}</span>
            <strong>{label(date, { day: 'numeric', month: 'short' })}</strong>
            <small>{n}<span>{n === 1 ? ' report' : ' reports'}</span></small>
          </button>
        })}
      </div>}
      <div className="ec-status">
        <span role="status"><b>{count(rows.length)}</b> · {active ? label(active) : ranges[range]}</span>
        {active || timing || query || range !== 'week'
          ? <button type="button" onClick={reset}>Reset filters</button>
          : <span>Choose a company for details and news</span>}
      </div>
    </section>
    {dates.length ? <div className="ec-list">
      <table aria-label="Earnings estimates, results and price returns">
        <thead><tr>
          <th scope="col">Company</th><th scope="col">Time (ET)</th>
          <th scope="col">Est. EPS</th><th scope="col">Actual EPS</th><th scope="col">Surprise</th>
          <th scope="col">1-day return</th><th scope="col">5-day return</th>
        </tr></thead>
        {dates.map(date => <tbody key={date}>
          <tr className="ec-date"><th scope="rowgroup" colSpan={7}>
            {label(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            {date === today && <span>Today</span>}
          </th></tr>
          {groups.get(date)!.map(e => <tr className="ec-row" key={e.ticker}>
            <td>
              <button type="button" aria-haspopup="dialog" onClick={() => setSelected(e)}>
                <strong>{e.ticker}</strong><span>{e.company}</span>
              </button>
            </td>
            <td><span className={'ec-time ' + e.timing}>{timings[e.timing]}</span></td>
            <td data-label="Est. EPS">{money(e.eps_estimate)}</td>
            <td data-label="Actual EPS">{money(e.actual_eps)}</td>
            <td data-label="Surprise"><Percent value={e.surprise}/></td>
            <td data-label="1-day"><Percent value={e.prices?.day1?.change}/></td>
            <td data-label="5-day"><Percent value={e.prices?.day5?.change}/></td>
          </tr>)}
        </tbody>)}
      </table>
    </div> : <div className="ec-empty">
      <h2>{weekly && days[0] > snapshot.through ? 'This week is outside the available calendar' : 'No matching reports'}</h2>
      <p>Available dates run through {label(snapshot.through)}. Companies may announce or revise dates later.</p>
      <button type="button" onClick={() => { reset(); choose('all') }}>View all dates</button>
    </div>}
    <section className="ec-notes">
      <h2>How to read the calendar</h2>
      <p>Dates and estimates come from the <a href={nasdaq} target="_blank" rel="noreferrer">Nasdaq earnings calendar</a> for companies on TNI’s S&amp;P 500 list. Dates can change. Times refer to the U.S. market open and close. A dash means a figure is pending or unavailable.</p>
      <p>EPS is in U.S. dollars per share. Nasdaq’s reported EPS may differ from GAAP earnings. Surprise is the difference between reported and estimated EPS divided by the absolute estimate. A zero estimate has no percentage surprise.</p>
      <p>Price returns use Yahoo Finance closing prices from the report date to one and five trading sessions later, excluding dividends. For a premarket release, the first day’s reaction is already in the starting price.</p>
      <p>Daily coverage begins {label(snapshot.history_start)}. Earlier TNI bank reports are included separately. The current schedule extends through {label(snapshot.through)}.</p>
    </section>
    {selected && <Report event={selected} close={() => setSelected(null)}/>}
  </div>
}

function Report({ event: e, close }: { event: EarningsEvent; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  const release = issuer[e.ticker + '/' + e.report_date]
  const isJpm = e.ticker === 'JPM' && e.report_date === '2026-10-13'
  const isPreview = (e.ticker === 'BAC' || e.ticker === 'MS') && e.report_date === '2026-10-14'
  return <dialog ref={dialog} className="ec-modal" aria-labelledby="ec-company"
    onCancel={close} onClick={ev => { if (ev.target === ev.currentTarget) close() }}>
    <div className="earnings-drawer">
      <header className="earnings-drawer-header">
        <div><span>EARNINGS INTELLIGENCE</span><strong>TNI</strong></div>
        <button type="button" className="earnings-drawer-close" aria-label="Close report" onClick={close}>×</button>
      </header>
      <div className="earnings-drawer-company">
        <div className="earnings-drawer-ticker">{e.ticker}</div>
        <div><h2 id="ec-company">{e.company}</h2><p>{e.sector}</p></div>
      </div>
      <section className="ec-details">
        <h3>{label(e.report_date)} · {e.actual_eps == null ? 'Awaiting EPS' : 'Reported'}</h3>
        <p>{timings[e.timing]}{e.period && ' · Quarter ended ' + e.period.replace('/', ' ')}
          {e.analysts != null && ' · ' + e.analysts + (e.analysts === 1 ? ' analyst' : ' analysts')}</p>
        <dl>
          <div><dt>Est. EPS</dt><dd>{money(e.eps_estimate)}</dd></div>
          <div><dt>Actual EPS</dt><dd>{money(e.actual_eps)}</dd></div>
          <div><dt>Surprise</dt><dd><Percent value={e.surprise}/></dd></div>
        </dl>
        <p><a href={nasdaq} target="_blank" rel="noreferrer">Nasdaq calendar ↗</a>
          {release && <> · <a href={release} target="_blank" rel="noreferrer">Company announcement ↗</a></>}</p>
        {e.actual_eps != null && <>
          <h3>Price returns from the report-day close</h3>
          <div className="ec-price"><span>{label(e.report_date)}</span><strong>{money(e.prices?.base ?? null)}</strong><span>Base</span></div>
          {(['day1', 'day5'] as const).map(key => {
            const price = e.prices?.[key]
            return <div className="ec-price" key={key}>
              <span>{key === 'day1' ? '+1 session' : '+5 sessions'}{price && ' · ' + label(price.date, { month: 'short', day: 'numeric' })}</span>
              <strong>{money(price?.close ?? null)}</strong><span><Percent value={price?.change}/></span>
            </div>
          })}
          <p><a href={history(e.ticker)} target="_blank" rel="noreferrer">Yahoo Finance prices ↗</a> · Excludes dividends</p>
        </>}
      </section>
      <Tools />
      {(isJpm || isPreview) && <section className="ec-archive">
        <h3>TNI archive · {isJpm ? 'GAAP results' : 'Pre-earnings preview'}</h3>
        {isJpm && <p>GAAP diluted EPS below uses the company filing and can differ from the Nasdaq comparison above.</p>}
        <Suspense fallback={<p>Loading analysis…</p>}>
          {isJpm ? <JpmEarnings2026Q3 /> : <BankEarningsPreview2026Q3 ticker={e.ticker as 'BAC' | 'MS'} />}
        </Suspense>
      </section>}
      <RecentNews ticker={e.ticker}/>
    </div>
  </dialog>
}

type NewsStory = {
  headline: string
  summary: string
  source: string
  url: string
  time_published: string
  event_type: string
  impact_score: number
  impact_level: string
  direction: string
  confidence_score: number
}

function RecentNews({ ticker }: { ticker: string }) {
  const [stories, setStories] = useState<NewsStory[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 15000)
    let disposed = false
    async function load() {
      try {
        const response = await fetch(marketApiBase + '/news/live?ticker=' + encodeURIComponent(ticker) + '&limit=3', { signal: controller.signal })
        if (!response.ok) throw Error('News unavailable')
        const data = await response.json()
        if (!Array.isArray(data.stories)) throw Error('Missing news')
        if (!disposed) setStories(data.stories.slice(0, 3))
      } catch {
        if (!disposed) setFailed(true)
      } finally {
        clearTimeout(timer)
      }
    }
    void load()
    return () => { disposed = true; clearTimeout(timer); controller.abort() }
  }, [ticker])
  return <section className="earnings-drawer-news">
    <div className="earnings-drawer-news-heading">
      <div>
        <span className="earnings-drawer-section-label">TNI NEWS AGENT</span>
        <h3>Recent news for {ticker}</h3>
      </div>
    </div>
    {!stories?.length ? <div role="status" className="earnings-drawer-news-state">
      {failed ? 'News is temporarily unavailable.' : stories ? 'No recent stories for this ticker.' : 'Loading news…'}
    </div> : <div className="earnings-drawer-story-list">
      {stories.map((story, i) => <article className="earnings-drawer-story" key={story.url + i}>
        <div className="earnings-drawer-story-assessment">
          <span className={'earnings-news-direction ' + story.direction?.toLowerCase()}>{story.direction}</span>
          <span className="earnings-news-impact">{story.impact_level} IMPACT</span>
        </div>
        <div className="earnings-drawer-story-scores">
          <span>IMPACT<strong>{story.impact_score}</strong></span>
          <span>CONFIDENCE<strong>{story.confidence_score}%</strong></span>
          <span>EVENT<strong>{story.event_type}</strong></span>
        </div>
        <h4>{story.headline}</h4>
        <p>{story.summary}</p>
        <footer className="earnings-drawer-story-footer">
          <span>{story.source} · {story.time_published?.slice(0, 8).replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3')}</span>
          {/^https?:\/\//i.test(story.url) && <a href={story.url} target="_blank" rel="noreferrer">READ SOURCE ↗</a>}
        </footer>
      </article>)}
    </div>}
  </section>
}
