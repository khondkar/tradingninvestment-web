import { baseline, snapshots } from './snapshots'

// One-step matches only. Do not trace acquisitions or spin-offs across multiple decades.
const successors = new Map([
  ['Union Carbide & Carbon', 'Union Carbide'],
  ['The Texas Company', 'Texaco'],
  ['Standard Oil of New Jersey', 'Exxon'],
  ['Standard Oil of Indiana', 'Amoco'],
  ['Exxon', 'ExxonMobil'],
])

const rankings = [baseline, ...snapshots]
export function previousRank(year: number, name: string) {
  const previous = rankings.find(row => row.year === year - 10)
  if (!previous) return undefined
  return previous.companies.findIndex(([prior]) =>
    prior === name || successors.get(prior) === name) + 1
}

const decades = rankings.flatMap(({ year }) => {
  const next = rankings.find(row => row.year === year + 10)
  if (!next) return []
  const returning = next.companies.filter(([name]) => previousRank(next.year, name))
  return [{ year, returning }]
})

export function Turnover() {
  return <section id="turnover" className="tower-turn" aria-labelledby="turn-title">
    <div>
      <span className="tower-year">Nine full decades · 1929–2019</span>
      <h2 id="turn-title">Who made the top ten again ten years later?</h2>
      <p>Eight of the ten companies on the 1939 list appeared again in 1949. Only three of the 1989 leaders made the 1999 list. General Electric and IBM kept their places in the group. We counted ExxonMobil as Exxon’s successor.</p>
      <p>Across all nine comparisons, <strong>51 of 90 entries (56.7%)</strong> appeared on both lists. The other <strong>39 (43.3%)</strong> were absent a decade later. A company can lose its place even as its market value grows.</p>
      <p>In 2009, for example, ExxonMobil led at $322.7 billion. By 2019, even the smallest company on the list, Walmart, was worth $337 billion.</p>
      <a href="/research-media/market-cap-towers/TNI-top-ten-turnover-1929-2019.csv" download>Download all 90 company comparisons (CSV)</a>
    </div>
    <div>
      <h3>Companies in both rankings, out of ten</h3>
      <p className="turn-hint">Select a decade to see the names in ending rank order.</p>
      {decades.map(({ year, returning }) => <details key={year}>
        <summary>
          <span>{year}–{year + 10}</span>
          <span className="turn-track" aria-hidden="true">{Array.from({ length: 10 }, (_, i) =>
            <i key={i} className={i < returning.length ? 'turn-kept' : undefined}/>)}</span>
          <strong>{returning.length}<span className="turn-unit"> / 10</span></strong>
        </summary>
        <p>{returning.map(([name]) => name).join(' · ')}</p>
      </details>)}
    </div>
    <details className="turn-method">
      <summary>How we matched companies and counted repeat appearances</summary>
      <p>We compared each December ranking with the one exactly ten years later. Each company counts once per starting list, regardless of rank. A company can appear in several periods or leave and return between dates. The December 2026 snapshot is only seven years after 2019, so it is outside this calculation.</p>
      <p>Matching names exactly gives 46 of 90. Four name changes bring the count to 50. We matched <a href="https://www.thc.texas.gov/public/upload/preserve/survey/survey/Guide%20Gas%20Stations.pdf#page=104">The Texas Company to Texaco</a>, <a href="https://apps.sos.wv.gov/business/corporations/organization.aspx?org=103400">Union Carbide &amp; Carbon to Union Carbide</a>, <a href="https://corporate.exxonmobil.com/locations/united-kingdom/our-history">Standard Oil of New Jersey to Exxon</a> and <a href="https://www.encyclopedia.chicagohistory.org/pages/2863.html">Standard Oil of Indiana to Amoco</a>.</p>
      <p>Counting <a href="https://corporate.exxonmobil.com/locations/united-kingdom/our-history">ExxonMobil as the successor to Exxon</a> after the 1999 merger adds one more. Excluding that match gives 50 of 90 (55.6%). We did not count spin-offs as continuations. These comparisons measure membership at two dates and say nothing about shareholder returns or whether a business closed.</p>
      <p>We used TNI’s December rankings below, transcribed from the original film. The CSV gives each starting rank, ending rank where applicable and the reason for each match.</p>
    </details>
  </section>
}
