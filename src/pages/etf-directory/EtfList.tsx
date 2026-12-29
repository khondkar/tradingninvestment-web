import { memo, useEffect, useRef } from 'react'
import { funds, lookup, mountDirectory } from './directory.mjs'
import './directory.css'

type Entry = typeof funds[number]
const categories = [
  ['ETF', 'etf-list', 'Leveraged and inverse ETF list'],
  ['ETP', 'etp-list', 'Other leveraged and inverse ETPs'],
  ['L&I product', 'hk-list', 'Hong Kong leveraged and inverse products'],
] as const

// One directory entry per original listing or additional European ISIN.
// Keep the issuer's alternative symbols together under the same product.
const groups = categories.map(([type, id, title]) => {
  const rows = funds.filter(f => f.type === type)
  const buckets = new Map<string, Entry[]>()
  for (const row of rows) {
    const label = row.candidate ? 'Europe · ' + row.issuer : row.market === 'US' ? 'United States' : row.market
    const bucket = buckets.get(label) ?? []
    bucket.push(row)
    buckets.set(label, bucket)
  }
  const lists = Array.from(buckets).sort(([a],[b]) => a.localeCompare(b,'en'))
  for (const [,list] of lists) list.sort((a,b) => a.sym.localeCompare(b.sym,'en'))
  return {id, title, count: rows.length, lists}
})

function Target({row}: {row: Entry}) {
  if (row.factor == null) return <>Check terms</>
  return <>{row.factor > 0 ? '+' : '−'}{Math.abs(row.factor)}×</>
}

const DirectoryList = memo(function DirectoryList() {
  return <section className="etf-list-index" aria-label="ETF and ETP lists">
    {groups.map(({id,title,count,lists}) => <section key={id} id={id}>
      <h2>{title} <span>{count.toLocaleString('en-US')}</span></h2>
      {id === 'etf-list' && <p>Browse by market or issuer. Some ETFs trade on multiple exchanges, so one fund can have several listings. A daily 2× or 3× target applies to one session. Returns over longer periods can differ substantially.</p>}
      {id === 'etp-list' && <p>These products have a different legal structure from ETFs. Check each issuer’s documents for the terms and risks.</p>}
      {lists.map(([label,rows]) => <details key={label}>
        <summary>{label} <span>{rows.length} {rows.length === 1 ? 'entry' : 'entries'}</span></summary>
        {rows[0].candidate && <p>Issuer references only. Trading status and prices are pending verification. Each ISIN appears once, with its alternative tickers.</p>}
        <div className="etf-list-scroll" role="region" aria-label={label + ' ' + title} tabIndex={0}>
          <table>
            <caption>{label} · {title}</caption>
            <thead><tr><th scope="col">Ticker</th><th scope="col">Name and exposure</th><th scope="col">Target</th><th scope="col">Listing details</th></tr></thead>
            <tbody>{rows.map(row => <tr key={row.id}>
              <th scope="row">{lookup[row.tr] ? <a href={lookup[row.tr]}>{row.sym}</a> : row.sym}</th>
              <td>{row.name}<small>{row.x}</small></td>
              <td><Target row={row}/><small>{row.dir}</small></td>
              <td>{row.candidate ? row.lines.map(t => [t.ticker,t.venue,t.ccy].filter(Boolean).join(' · ')).join(' / ') : [row.venue,row.ccy].filter(Boolean).join(' · ')}
                {row.isin && <small>{row.isin}</small>}
                {lookup[row.src] && <a href={lookup[row.src]} aria-label={row.sym+' source'}>Source ↗</a>}
              </td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>)}
    </section>)}
  </section>
})

export function EtfList({scope}: {scope: string}) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (host.current) return mountDirectory(host.current, scope)
  }, [scope])
  return <main id="tni-fund-study">
    <div className="etfApp">
      <h1>Leveraged ETF list &amp; scanner</h1>
      <div ref={host} />
      <DirectoryList/>
    </div>
  </main>
}
