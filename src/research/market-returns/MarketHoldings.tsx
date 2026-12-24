import { useState } from 'react'
import list from '../../data/market-today/constituents.json'
import studies from '../generated/holding-studies.json'
import { pct } from './report'

// Match a specific share class, including vendor spellings like BRK-B.
const tickerKey = (ticker: string) => ticker.toUpperCase().replaceAll('-', '.')
const stocks = [...list.constituents].sort((a, b) => a.ticker.localeCompare(b.ticker, 'en'))
  .map(stock => ({ ...stock, articles: studies.stocks.filter(item => tickerKey(item.symbol) === tickerKey(stock.ticker)) }))
const covered = stocks.filter(stock => stock.articles.length)
const sectorSymbols: Record<string, string> = {
  'Communication Services': 'XLC', 'Consumer Discretionary': 'XLY', 'Consumer Staples': 'XLP',
  Energy: 'XLE', Financials: 'XLF', 'Health Care': 'XLV', Industrials: 'XLI',
  'Information Technology': 'XLK', Materials: 'XLB', 'Real Estate': 'XLRE', Utilities: 'XLU',
}
const sectorFund = (name: string) => studies.sectorFunds.find(fund => fund.symbol === sectorSymbols[name])
const colors = ['#0c786b','#325f96','#b26927','#8158a0','#b64059','#3f889b','#737c34','#a9647f','#43526e','#cd9237','#598b63']
const sectors = [...new Set(stocks.map(r => r.sector))]
  .map(name => ({ name, size: stocks.filter(r => r.sector === name).length }))
  .sort((a, b) => b.size - a.size)
const csv = [['Ticker','Company','Sector','Industry'], ...stocks.map(r => [r.ticker, r.company, r.sector, r.industry])]
  .map(row => row.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(',')).join('\r\n')
const download = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + csv)
const modes = ['Stocks', 'TNI research', 'Sectors'] as const
const counts = [stocks.length, covered.length, sectors.length]

function SectorLink({ name }: { name: string }) {
  const fund = sectorFund(name)
  if (!fund) return null
  return <a className="mr-sector-link" href={fund.path} title={fund.title}
    aria-label={fund.symbol + ' ETF research for ' + name}>{fund.symbol} <span aria-hidden="true">↗</span></a>
}

function StockName({ stock }: { stock: typeof stocks[number] }) {
  const [primary, ...related] = stock.articles
  if (!primary) return <>{stock.ticker}<small>{stock.company}</small></>
  return <>
    <a className="mr-stock-link" href={primary.path} title={primary.title}>
      {stock.ticker} <span aria-hidden="true">↗</span><small>{stock.company}</small>
    </a>
    {related.map(article => <a className="mr-stock-story" href={article.path} key={article.path}>{article.title}</a>)}
  </>
}

export default function Holdings() {
  const [mode, select] = useState<typeof modes[number]>('Stocks')
  const [query, setQuery] = useState('')
  const [sector, setSector] = useState('')
  const search = query.trim().toLowerCase()
  const matches = (mode === 'TNI research' ? covered : stocks).filter(r => (!sector || r.sector === sector) &&
    (r.ticker + ' ' + r.yahoo_symbol + ' ' + r.company).toLowerCase().includes(search))
  function drill(name: string) {
    if (mode === 'Sectors') select('Stocks')
    setSector(name)
    setQuery('')
  }
  return <section id="sp500-holdings" className="tq-content">
    <div className="tq-heading">
      <h2>S&amp;P 500 holdings</h2>
      <a href={list.source_url}>Constituent list · Sep 16, 2026 ↗</a>
    </div>
    <p className="tq-muted">The index includes <b>{stocks.length} securities</b> across <b>{sectors.length} sectors</b>. Some companies have more than one share class. Select a linked ticker to open its TNI stock research.</p>
    <div className="look">
      <div><strong>Securities by sector</strong><span>Choose a sector to filter stocks or an ETF ticker to read its study.</span></div>
      <div className="mixstrip">{sectors.map(({ name, size }, i) =>
        <button type="button" key={name} title={name + ' · ' + size} aria-label={'Show ' + size + ' securities in ' + name}
          onClick={() => drill(name)} style={{ width: 100 * size / stocks.length + '%', background: colors[i] }}/>)}</div>
      <div className="mixkeys">{sectors.map(({ name, size }, i) =>
        <div className="mr-sector" key={name}>
          <button type="button" onClick={() => drill(sector === name && mode !== 'Sectors' ? '' : name)} aria-pressed={sector === name && mode !== 'Sectors'}>
            <i style={{ background: colors[i] }}/>{name} <strong>{size}</strong>
          </button>
          {mode !== 'Sectors' && <SectorLink name={name}/>}
        </div>)}</div>
    </div>
    <div className="tq-tools">
      <div className="tq-switch" role="group" aria-label="Holdings view">{modes.map((m, i) =>
        <button type="button" key={m} aria-pressed={mode === m} onClick={() => select(m)}>{m} ({counts[i]})</button>)}</div>
      {mode !== 'Sectors' && <>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search holdings" placeholder="Ticker or company"/>
        <select value={sector} aria-label="Filter holdings by sector" onChange={e => setSector(e.target.value)}>
          <option value="">All sectors</option>{sectors.map(s => <option key={s.name}>{s.name}</option>)}
        </select>
      </>}
      <a download="sp500-constituents.csv" href={download}>↓ CSV</a>
    </div>
    {mode !== 'Sectors' ? <div key={mode + ':' + sector + ':' + query} className="tq-scroll tq-long" tabIndex={0} role="region" aria-label="Matching securities">
      <table className="tq-table">
        <thead><tr><th>Stock ({matches.length})</th><th>Sector</th><th>Industry</th></tr></thead>
        <tbody>{matches.map(r => <tr key={r.ticker}>
          <th scope="row"><StockName stock={r}/></th><td>{r.sector}</td><td>{r.industry}</td>
        </tr>)}</tbody>
      </table>
      {!matches.length && <p role="status">No holdings matched your search. <button type="button" onClick={() => drill('')}>Clear filters</button></p>}
    </div> : <div className="tq-scroll"><table className="tq-table">
      <thead><tr><th>Sector</th><th>ETF</th><th>Securities</th><th>Share of count</th></tr></thead>
      <tbody>{sectors.map(({ name, size }, i) => <tr key={name}>
        <th scope="row"><button type="button" onClick={() => drill(name)}><i className="dot" style={{ background: colors[i] }}/>{name}</button></th>
        <td>{sectorFund(name) ? <SectorLink name={name}/> : sectorSymbols[name] ?? '—'}</td>
        <td>{size}</td><td>{pct(100 * size / stocks.length)}</td>
      </tr>)}</tbody>
    </table></div>}
  </section>
}
