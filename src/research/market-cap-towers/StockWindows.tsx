import { CsvButton } from './CsvDownloads'
import { previousRank } from './Turnover'
import { dateLabel, daysLabel, historyLink, market, percent, ranking, years, type Period } from './history'

function HistoryDate({date}: {date:string}) {
  return <time dateTime={date}>{dateLabel(date)}</time>
}

function DeclineDates({period, side}: {period:Period, side:string}) {
  return <li><strong>{side}</strong> · Peak <HistoryDate date={period.peak}/> · Low <HistoryDate date={period.trough}/> · {period.recovered
    ? <>Recovered <HistoryDate date={period.recovered}/> ({daysLabel(period.underwaterDays)} below peak)</>
    : 'Still below peak at the end of follow-up'}</li>
}

function Comparison({ period:w }: {period: Period}) {
  return <>
    <td className={w.gain<0 ? 'mh-loss' : 'mh-positive'}>{percent(w.gain)}</td>
    <td className="mh-loss">{percent(w.drawdown)}</td>
    <td>{daysLabel(w.recoveryDays)}
      <small>{w.recovered ? <><HistoryDate date={w.recovered}/>{w.recovered > w.end && ' *'}</> : 'Pending'}</small>
    </td>
  </>
}

export function StockWindows({year}: {year:number}) {
  const list = ranking(year)
  const count = list.filter(r=>r.before).length
  const interim = year === 2026
  return <div className="mh-list" id={'returns-'+year}>
    <h3>{year} ranking · {count ? 'Five-year history' : 'Top 10 by market cap'}</h3>
    {count ? <p>Recovery starts at the lowest close. * Recovered after the five-year period. Select a company to see its chart.</p>
      : <p>Complete daily stock histories are unavailable for this ranking. The <a href={'#history-'+year+'-0'}>Dow chart</a> shows the broader market.</p>}
    <table className={'mh-table' + (count ? ' mh-full' : '')}>
      <caption>Top 10 U.S. companies on <HistoryDate date={list[0].rankDate}/>{count>0 && ' · ' + count + ' of 10 with daily history'}</caption>
      <thead><tr>
        <th scope="col">Rank &amp; company</th>
        {count ? <><th scope="col">5 years</th><th scope="col">Return</th><th scope="col">Max drop</th><th scope="col">Recovery</th></>
          : <th scope="col">Market cap</th>}
      </tr></thead>
      {list.map(row=>{
        const {name, rank, before, after} = row
        const prior = previousRank(year,name)
        return <tbody key={name}><tr>
          <th scope="rowgroup" rowSpan={before ? 2 : 1}>
            {before ? <a href={historyLink(row)}>{rank}. {name} ↗</a> : rank+'. '+name}
            <small>{count>0 && row.cap}{count>0 && prior!==undefined && ' · '}
              {prior!==undefined && <>{prior ? '#'+prior : 'Outside top 10'} in {year-10}</>}
            </small>
          </th>
          {!count ? <td>{row.cap}</td> : before ?
            <><th scope="row">Before</th><Comparison period={before}/></> :
            <td colSpan={4} className="mh-missing">{interim ? 'Less than 5 years of public history' : 'Daily history unverified'}</td>}
        </tr>
        {before && <tr><th scope="row">After</th>{after ? <Comparison period={after}/> :
          <td colSpan={3} className="mh-missing">Pending · December 2031</td>}</tr>}
        </tbody>
      })}
    </table>
    <details className="mh-dates-list">
      <summary>Peak, low and recovery dates for {count ? 'the ' + year + ' ranking' : 'the Dow in the ' + year + ' study'}</summary>
      <p>Each period starts with a new peak. The dates trace its worst decline and how long it took to regain that peak.</p>
      {[...list, market(year)].map(row => row.before && <div key={row.rank}>
        <a href={historyLink(row)}>{row.name}{!row.rank && ' (price index)'} ↗</a>
        <ul>
          <DeclineDates period={row.before} side={'5 years before ' + year}/>
          {row.after && <DeclineDates period={row.after} side={'5 years after ' + year}/>}
        </ul>
      </div>)}
    </details>
    <div className="mh-table-actions">
      <CsvButton file={year}>Download {year} CSV ↓</CsvButton>
      <a href="#five-year-returns">Back to the charts ↑</a>
    </div>
  </div>
}

export function ReturnGuide() {
  const paired = years.flatMap(ranking).filter(r => r.after)
  const late = paired.filter(r => r.after?.recovered && r.after.recovered > r.after.end)
  return <section className="win-guide" id="history-findings">
    <span className="tower-year">What the rankings reveal</span>
    <h2>Did a big gain mean a smooth ride?</h2>
    <p>In <strong>{late.length} of {paired.length} historical cases</strong>, the stock regained the peak preceding its worst post-ranking drop only after the five-year window ended. The same company can appear in several rankings.</p>
    <p>Six of the eight companies we could track from 1999 lost money over the next five years. Only ExxonMobil and Citigroup had recovered from their worst declines by the end of 2004. <a href="#history-1999-3">Cisco Systems</a> fell 89.3% from its March 2000 peak. With dividends reinvested, it regained that peak in August 2021.</p>
    <p>All ten 2019 leaders gained through 2024. <a href="#history-2019-5">Facebook, now Meta</a>, gained 186.4% over those five years, even after falling 76.7% from its high. It took 442 days from the low to regain that peak. <a href="#history-2019-1">Apple</a> gained 251.9% with a 31.4% drawdown and a 74-day recovery.</p>
    <nav aria-label="Company tables by decade">
      {years.map(year => <a key={year} href={'#returns-'+year}>{year} <small>{ranking(year).filter(r=>r.before).length}/10</small></a>)}
    </nav>
    <p>The counts show how many stocks have daily histories. We have both periods for <strong>41 of 100 historical entries</strong> and the earlier five years for eight companies in the interim 2026 ranking. For 1929 through 1959, only the Dow price index has complete coverage here.</p>
    <CsvButton>Download the rankings, returns, drawdowns and recovery dates (CSV)</CsvButton>
    <details id="return-method">
      <summary>How we calculate returns, drawdowns and recovery</summary>
      <p>For each year-end ranking, we take the final trading close of December and the closes five calendar years earlier and later. Both windows include the ranking close. The interim ranking uses December 4, 2026, and the last session on or before December 4, 2021. Its five-year follow-up is pending.</p>
      <p>Stock results use <a href="https://help.yahoo.com/kb/SLN28256.html">Yahoo Finance adjusted closes</a> in U.S. dollars, including adjustments for splits and distributions. The total return is the ending adjusted close divided by the starting one, minus one. It is cumulative, before taxes and trading costs. The separate <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">Dow Jones Industrial Average</a> series measures price changes only and never replaces a missing stock.</p>
      <p>For each session we divide the close by the highest close so far in that window and subtract one. The most negative value is the maximum drawdown. We use the last matching high before that low and the first subsequent close at or above the high. A new window resets the high. Calculations use daily observations, even though charts condense the path to month ends and event dates.</p>
      <p>Recovery runs from the trough back to the previous peak. Total time below peak runs from peak to recovery. Both use calendar days. We follow the same peak beyond year five through December 4, 2026, marking any later recovery separately. Later prices never change the five-year return or drawdown. Reinvested dividends can shorten the wait compared with a price-only chart.</p>
      <p>The <CsvButton file="legacy">earlier annual-return file</CsvButton> compounded rounded calendar returns from <a href="https://totalrealreturns.com/">Total Real Returns</a>. This edition uses one daily series for every stock metric. Provider adjustments can produce material differences in older periods, especially the 1969 ranking and Bristol-Myers Squibb in 1989.</p>
      <p>We follow the provider’s historical series through renames and corporate actions. XOM covers Jersey Standard and Exxon, CVX covers Standard Oil of California, MO covers Philip Morris, and META covers Facebook. We use Alphabet Class A and Berkshire Class B. BMY and C include predecessors. The 2009 AT&amp;T series follows <a href="https://investors.att.com/stockholder-services/cost-basis-guide/events">SBC</a> and is unsuitable for earlier AT&amp;T rankings.</p>
      <p>Delisted companies, ambiguous successors and incomplete histories are excluded from performance calculations. These gaps can bias comparisons. The rankings are snapshots, so earlier gains describe companies selected at the end of that period. They do not tell us whether joining the top ten caused later performance.</p>
    </details>
  </section>
}
