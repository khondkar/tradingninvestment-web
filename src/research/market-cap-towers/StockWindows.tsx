import { baseline, snapshots, type Snapshot } from './snapshots'
import { previousRank } from './Turnover'

// Derived cumulative percentages, rounded only after compounding the published
// calendar returns. Key by historical name and year to avoid ticker reuse.
const pairs: [number, string, string, number, number][] = [
  [1969, "IBM", 'IBM', 167, -37.4],
  [1969, "Standard Oil of New Jersey", 'XOM', -31.5, 35.6],
  [1969, "General Electric", 'GE', -16.9, -0.7],
  [1979, "IBM", 'IBM', 85.6, 141],
  [1979, "Exxon", 'XOM', 133.5, 160.6],
  [1979, "General Electric", 'GE', 87.8, 180.6],
  [1979, "Standard Oil of California", 'CVX', 188.7, 16.8],
  [1989, "Exxon", 'XOM', 191.3, 53.8],
  [1989, "General Electric", 'GE', 166.2, 83.5],
  [1989, "IBM", 'IBM', -8.8, -4.8],
  [1989, "Philip Morris", 'MO', 403.3, 67.9],
  [1989, "Merck", 'MRK', 454.2, 67.9],
  [1989, "Bristol-Myers Squibb", 'BMY', 169, 27.6],
  [1999, "Microsoft", 'MSFT', 1428, -48.4],
  [1999, "General Electric", 'GE', 565.9, -21.5],
  [1999, "Cisco Systems", 'CSCO', 2644.9, -63.9],
  [1999, "Walmart", 'WMT', 572.6, -21.1],
  [1999, "ExxonMobil", 'XOM', 209.4, 43.4],
  [1999, "Intel", 'INTC', 940.9, -42.2],
  [1999, "IBM", 'IBM', 512.6, -5.6],
  [1999, "Citigroup", 'C', 730.6, 36.8],
  [2009, "ExxonMobil", 'XOM', 46.7, 54.4],
  [2009, "Microsoft", 'MSFT', 23.7, 73.8],
  [2009, "Walmart", 'WMT', 10.1, 81.7],
  [2009, "Apple", 'AAPL', 554.4, 287.2],
  [2009, "Johnson & Johnson", 'JNJ', 15.6, 91.3],
  [2009, "Procter & Gamble", 'PG', 23.6, 75.8],
  [2009, "IBM", 'IBM', 43, 34.8],
  [2009, "JPMorgan Chase", 'JPM', 24.4, 67.6],
  [2009, "AT&T", 'T', 51.2, 72.8],
  [2009, "General Electric", 'GE', -50, 96.5],
  [2019, "Apple", 'AAPL', 189.5, 251.9],
  [2019, "Microsoft", 'MSFT', 278.2, 179.5],
  [2019, "Alphabet", 'GOOGL', 152.4, 183.7],
  [2019, "Amazon", 'AMZN', 495.4, 137.4],
  [2019, "Facebook", 'META', 163.1, 186.4],
  [2019, "Berkshire Hathaway", 'BRK-B', 50.8, 100.1],
  [2019, "JPMorgan Chase", 'JPM', 154.1, 98.7],
  [2019, "Johnson & Johnson", 'JNJ', 60, 13.9],
  [2019, "Visa", 'V', 196.8, 74.3],
  [2019, "Walmart", 'WMT', 56.8, 145.8],
]

function ReturnValue({ value, scale, period }: { value?: number, scale: number, period: string }) {
  const width = Math.abs(value ?? 0) / scale * 50
  return <span className="win-value">
    <span className="win-period">{period}</span>
    {value === undefined ? <span aria-label="Unverified">—</span> : <>
      <span>{value > 0 ? '+' : ''}{value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</span>
      <span aria-hidden="true" className="win-axis">
        <i style={{ width: width + '%', left: (value < 0 ? 50 - width : 50) + '%',
          background: value < 0 ? '#a84029' : 'var(--green)' }}/>
      </span>
    </>}
  </span>
}

export function StockWindows({ snapshot: { year, companies } }: { snapshot: Snapshot }) {
  const interim = year === 2026
  const available = pairs.filter(([date]) => date === year)
  const scale = Math.max(1, ...available.flatMap(([, , , a, b]) => [Math.abs(a), Math.abs(b)]))
  const date = interim ? 'December 4, 2026' : 'December ' + year
  return <div className="win-panel" id={'returns-' + year}>
    <table className="win-grid">
      <caption>{date} · Top 10 U.S. companies by market cap</caption>
      <thead><tr>
        <th scope="col">Company ranking</th>
        <th scope="col">Market cap</th>
        <th scope="col">5-year returns
          {!interim && <span className="win-split win-labels">
            <span>Before <span>{year - 5}–{year}</span></span>
            <span>After <span>{year}–{year + 5}</span></span>
          </span>}
        </th>
      </tr></thead>
      <tbody>{companies.map(([name, value], i) => {
        const row = available.find(([, company]) => company === name)
        const symbol = row?.[2]
        const prior = previousRank(year, name)
        return <tr key={name}>
          <th scope="row">
            <span className="win-company">{i + 1}. {name}</span>
            {symbol && <> <a href={'https://totalrealreturns.com/n/' + (symbol === 'WMT' ? 'WMT,MSFT' : symbol)}
              aria-label={'Return source for ' + name + ' (' + symbol + ')'}>{symbol}</a></>}
            {prior !== undefined && <small className="win-prior">{prior ? '#' + prior : 'Outside top 10'} in {year - 10}</small>}
          </th>
          <td>{value}</td>
          <td>{interim ? <span className="win-pending">Pending</span> : <span className="win-split">
            <ReturnValue period="Before" value={row?.[3]} scale={scale}/>
            <ReturnValue period="After" value={row?.[4]} scale={scale}/>
          </span>}</td>
        </tr>
      })}</tbody>
    </table>
    {interim ? <p>This is an interim ranking. The five-year follow-up ends in December 2031.</p> :
      <p>{available.length} of 10 return pairs available. {available.length < 10 && 'A dash means unverified. '}
        {available.length > 0 && 'Returns include reinvested dividends. Select a ticker for its source. '}
        <a href="#return-method" onClick={() => document.getElementById('return-method')?.setAttribute('open', '')}>Return method</a>
        {year !== 1929 && <> · <a href="#turnover">Compare rankings</a></>}
      </p>}
  </div>
}

const snapshotsForGuide = [baseline, ...snapshots].filter(row => row.year <= 2019)
  .map(({ year }) => [year, pairs.filter(([date]) => date === year).length])

export function ReturnGuide() {
  return <section className="win-guide" id="five-year-returns">
    <span className="tower-year">Shareholder returns · 1929–2019</span>
    <h2>How did the top ten perform before and after each ranking?</h2>
    <p>All ten companies on the 2019 list gained over the next five years. Their results ranged from <strong>+13.9% for Johnson &amp; Johnson</strong> to <strong>+251.9% for Apple</strong>. Amazon led the five years before the ranking at +495.4%. It gained another 137.4% in the five years after.</p>
    <p>The 1999 list tells a different story. Cisco gained 2,644.9% in the five years ending that December, then lost 63.9% through December 2004. Six of the eight companies with complete pairs lost money in the second period.</p>
    <nav aria-label="Five-year returns by ranking year">
      {snapshotsForGuide.map(([year, count]) => <a key={year} href={'#returns-' + year}>{year} <small>{count}/10</small></a>)}
    </nav>
    <p>The counts show how many companies have both five-year returns. We verified <strong>41 of 100 entries</strong>, including all ten in 2009 and 2019. We could not verify complete pairs for 1929 through 1959.</p>
    <a download href="/research-media/market-cap-towers/TNI-five-year-returns.csv">Download all 100 rows with dates and sources (CSV)</a>
    <details id="return-method">
      <summary>Return calculation, data sources and limitations</summary>
      <p>For each December ranking, we measure five years ending at that close and five beginning there. For 1929 the windows run from December 1924 to December 1929 and December 1929 to December 1934. For 2019 we compound calendar years 2015–2019 and 2020–2024 separately.</p>
      <p>We multiply the five annual growth factors (1 + annual return as a decimal), subtract one and express the result as a percentage. We use nominal total returns with dividends reinvested, before fees and taxes. Values are cumulative. Annual inputs are rounded by the provider. In each table, bars use one scale for both periods. Losses extend left and gains extend right. Market capitalization does not measure shareholder return.</p>
      <p>Annual figures come from <a href="https://totalrealreturns.com/">Total Real Returns</a>. Each linked ticker opens its series. Use the WMT column for Walmart. We cross-checked available overlapping years against TNI’s adjusted-close data for Apple, Microsoft, Alphabet, Amazon, Johnson &amp; Johnson and JPMorgan Chase.</p>
      <p>We follow the provider’s continuous series through renames, mergers and distributions. XOM covers Jersey Standard and Exxon, CVX covers Standard Oil of California, MO covers Philip Morris and META covers Facebook. We use Alphabet Class A and Berkshire Class B. BMY and C include predecessor histories. The 2009 AT&amp;T row uses the <a href="https://investors.att.com/stockholder-services/cost-basis-guide/events">SBC series</a>, which cannot stand in for the earlier AT&amp;T.</p>
      <p>Missing pairs include delisted stocks, ambiguous successors and histories too short for either window. Excluding these can bias comparisons. The ranking selects companies after the first five years, so the earlier gains are descriptive. The comparison cannot establish whether entering the top ten changed later returns.</p>
    </details>
  </section>
}
