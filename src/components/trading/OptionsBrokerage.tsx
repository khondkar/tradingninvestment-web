import { Fragment, useRef, useState } from 'react'
import { directory } from './regularBrokers'
import { commission, feeModel, matchOptions, maxContracts, optionsFor, optionsReviewed, type OptionBroker } from './optionBrokers'
import { BrokerDirectory, Icon, Name, Website } from './BrokerageUI'
import './OptionsBrokerage.css'

const brokers = optionsFor(directory)
const limit = 4
const presets = [1, 5, 10, 25, maxContracts]
const models = [...new Set(brokers.map(feeModel))]
const reviewed = new Date(optionsReviewed).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })
const money = (cents?: number) => cents === undefined ? '—' : '$' + (cents / 100).toFixed(2)
const terms = (b: OptionBroker) => b.minimum ? money(b.minimum) + ' min. per order'
  : b.openingCap ? money(b.openingCap) + ' cap per leg' : feeModel(b)

function Sources({b}: {b: OptionBroker}) {
  return <div className="rb-sources">
    <a href={b.source} target="_blank" rel="noopener noreferrer">Official pricing <Icon name="open"/></a>
    {b.extraSource && <a href={b.extraSource} target="_blank" rel="noopener noreferrer">Additional terms <Icon name="open"/></a>}
  </div>
}

function Breakdown({b, qty}: {b: OptionBroker, qty: number}) {
  const cost = commission(b, qty)
  return <>
    <div>
      <div><h3>{b.plan}</h3><p>{b.note}</p></div>
      <div><h3>Commission breakdown</h3>
        {cost ? <dl className="ob-breakdown">
          <div><dt>Buy to open × {qty}</dt><dd>{money(cost.open)}</dd></div>
          <div><dt>Sell to close × {qty}</dt><dd>{money(cost.close)}</dd></div>
          <div><dt>Round trip</dt><dd>{money(cost.total)}</dd></div>
        </dl> : <p>Enter a whole number from 1 to {maxContracts}.</p>}
      </div>
    </div>
    <Sources b={b}/>
  </>
}

function ContractCalculator({value, qty, update}: {value: string, qty: number, update: (value: string) => void}) {
  return <div className="rb-calc">
    <label htmlFor="ob-qty">Contracts per order</label>
    <div className="ob-stepper">
      <button type="button" disabled={qty <= 1} aria-label="One fewer contract" onClick={()=>update(String(qty - 1))}>−</button>
      <input id="ob-qty" type="number" inputMode="numeric" min={1} max={maxContracts} step={1} value={value}
        onChange={e=>update(e.target.value)} onFocus={e=>e.target.select()} aria-invalid={!qty} aria-describedby="ob-impact"/>
      <button type="button" disabled={qty >= maxContracts} aria-label="One more contract" onClick={()=>update(String(qty + 1))}>+</button>
    </div>
    <div className="rb-presets">{presets.map(n=>
      <button type="button" key={n} aria-pressed={qty===n} onClick={()=>update(String(n))}>{n}</button>)}
    </div>
    <p id="ob-impact" role="status">{qty ? <>At $0.65 per contract each way, the round trip costs <strong>{money(130 * qty)}</strong>.</> : <>Enter a whole number from 1 to {maxContracts}.</>}</p>
  </div>
}

function Method() {
  return <section className="rb-method" id="options-method">
    <h2>How we calculate options commissions</h2>
    <div>
      <section><h3>One order each way</h3><p>We model a U.S. retail account buying a single stock option and later selling the same number of contracts. We assume one fill per order, standard online routing and the first volume tier. Each broker’s order minimum or opening cap applies separately.</p></section>
      <section><h3>Why order size matters</h3><p>At $0.65 each way, 10 contracts cost $13 and 25 cost $32.50. A broker charging $1 to open with a $10 cap per leg and $0 to close charges $10 in both examples. A $1 minimum on each order can make a one-contract round trip cost $2.</p></section>
      <section><h3>What the estimate excludes</h3><p>Premiums, bid–ask spreads, exchange, clearing, routing and regulatory fees, subscriptions, account charges and rebates are excluded. Index options, spreads, exercise, assignment and expiration can have different costs.</p></section>
    </div>
    <p>Options involve risk. A buyer can lose the entire premium. Read the <a href="https://www.theocc.com/company-information/documents-and-archives/options-disclosure-document" target="_blank" rel="noopener noreferrer">OCC options disclosure</a> and check each broker’s fee schedule. For share purchases, see <a href="/trading/brokerage/regular/">stock and ETF brokers</a>.</p>
  </section>
}

export default function OptionsBrokerage() {
  const [value, setValue] = useState('10')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState('name')
  const [open, setOpen] = useState('')
  const [ids, setIds] = useState<string[]>([])
  const modal = useRef<HTMLDialogElement>(null)
  const qty = /^\d+$/.test(value) && Number(value) <= maxContracts ? Number(value) : 0
  const results = matchOptions(brokers, search, filter, sort, qty)
  const chosen = ids.map(id=>brokers.find(b=>b.id === id)!)
  const largest = Math.max(1, ...brokers.map(b=>commission(b, qty)?.total ?? 0))
  const remove = (id: string) => setIds(current=>current.filter(item=>item !== id))
  const toggle = (id: string) => setOpen(current=>current === id ? '' : id)
  const check = (b: OptionBroker) => <input type="checkbox" aria-label={'Compare '+b.name}
    checked={ids.includes(b.id)} disabled={ids.length>=limit && !ids.includes(b.id)}
    onChange={e=>e.target.checked ? setIds(current=>[...current,b.id].slice(0,limit)) : remove(b.id)}/>
  const rows: [string, (b: OptionBroker)=>string][] = [
    ['Round trip', b=>money(commission(b, qty)?.total)],
    ['Buy to open', b=>money(commission(b, qty)?.open)],
    ['Sell to close', b=>money(commission(b, qty)?.close)],
    ['Open per contract', b=>money(b.rate)],
    ['Close per contract', b=>money(b.closeRate ?? b.rate)],
    ['Pricing rule', terms],
    ['Account or tier', b=>b.plan],
    ['Exceptions', b=>b.note],
  ]
  return <div className="rb ob">
    <div className="rb-top">
      <nav aria-label="Breadcrumb"><a href="/trading/">Trading</a> / <a href="/trading/brokerage/">Brokerage</a> / <b>Options</b></nav>
      <span><Icon name="calendar"/> Reviewed <time dateTime={optionsReviewed}>{reviewed}</time></span>
    </div>
    <header className="rb-hero">
      <div className="rb-lead">
        <div className="rb-eyebrow">U.S. stock options</div>
        <h1>Options broker fees</h1>
        <p>What does it cost to open and close a trade? Compare commissions at {brokers.length} brokers for the same single-leg stock option.</p>
        <a href="#options-method">How we calculate commissions <Icon name="down"/></a>
      </div>
      <ContractCalculator value={value} qty={qty} update={setValue}/>
    </header>

    <section className="rb-list" aria-labelledby="ob-heading">
      <div className="rb-head">
        <div><h2 id="ob-heading">Broker comparison <span aria-live="polite">{results.length}</span></h2>
          <p>{ids.length === limit ? 'Four selected. Deselect a broker to add another.' : 'Select 2–4 brokers to compare side by side.'}</p></div>
        <div className="rb-actions">
          <BrokerDirectory directory={brokers} compared={brokers.length}/>
          <button type="button" className="rb-primary" onClick={()=>modal.current?.showModal()}><Icon name="compare"/> Compare ({ids.length})</button>
        </div>
      </div>
      <div className="rb-filters">
        <label className="rb-search"><Icon name="search"/><input type="search" placeholder="Search brokers" aria-label="Search brokers" value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <div className="rb-chips">{models.map(label=>
          <button type="button" key={label} aria-pressed={filter===label} onClick={()=>setFilter(filter===label?'':label)}>{filter===label&&<Icon name="check"/>}{label}</button>)}
        </div>
        <select aria-label="Sort brokers" value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="name">Name A–Z</option><option value="low">Lowest round trip</option><option value="high">Highest round trip</option>
        </select>
      </div>
      {ids.length>0&&<div className="rb-selection">
        {chosen.map(b=><button key={b.id} type="button" onClick={()=>remove(b.id)} aria-label={'Remove '+b.name}>{b.name} <Icon name="close"/></button>)}
        <button type="button" onClick={()=>setIds([])}>Clear selection</button>
      </div>}
      <div className="ob-assumptions">
        <strong>{qty ? qty + (qty===1 ? ' contract' : ' contracts') + ' each way' : 'Check contract count'}</strong>
        <span>Commissions only. Other charges may apply.</span>
      </div>
      <div className="rb-table">
        <table aria-label="U.S. stock option broker commissions">
          <thead><tr>
            <th scope="col">Broker</th><th scope="col">Open <small>Per contract</small></th>
            <th scope="col">Close <small>Per contract</small></th><th scope="col">Pricing rule</th>
            <th scope="col">Round trip <small>Open + close</small></th>
            <th scope="col">Website</th><th scope="col"><span className="tni-tr-sr">Details</span></th>
          </tr></thead>
          <tbody>{results.map(b=>{
            const cost = commission(b, qty)
            return <Fragment key={b.id}>
              <tr className={'rb-row'+(ids.includes(b.id)?' picked':'')+(open===b.id?' expanded':'')}>
                <th scope="row"><span className="rb-id">{check(b)}
                  <button type="button" onClick={()=>toggle(b.id)} aria-expanded={open===b.id}><Name b={b}/></button>
                </span></th>
                <td data-label="Open per contract">{money(b.rate)}</td>
                <td data-label="Close per contract">{money(b.closeRate ?? b.rate)}</td>
                <td data-label="Pricing rule">{terms(b)}</td>
                <td data-label="Round trip"><span className="ob-total">
                  <b>{money(cost?.total)}</b>
                  {cost && <span className="rb-track" aria-hidden="true"><span style={{width:(100*cost.total/largest)+'%'}}/></span>}
                </span></td>
                <td className="rb-website"><Website b={b}/></td>
                <td><button className="rb-disclose" type="button" aria-label={b.name+' terms and sources'} aria-expanded={open===b.id} onClick={()=>toggle(b.id)}><Icon name="down"/></button></td>
              </tr>
              <tr className="rb-extra" hidden={open!==b.id}><td colSpan={7}><Breakdown b={b} qty={qty}/></td></tr>
            </Fragment>
          })}</tbody>
        </table>
        {!results.length && <div className="rb-empty"><b>No brokers match.</b>
          <button type="button" onClick={()=>{setFilter('');setSearch('')}}>Reset filters</button></div>}
      </div>
      <p className="rb-foot">Expand a broker for the calculation, pricing tier and official sources. A $0 commission can still leave exchange, clearing or regulatory charges.</p>
    </section>

    <Method/>

    <dialog ref={modal} className="rb-dialog ob-compare" aria-labelledby="ob-compare-title">
      <div className="rb-head"><h2 id="ob-compare-title">Compare brokers</h2>
        <button type="button" className="rb-disclose" aria-label="Close comparison" onClick={()=>modal.current?.close()}><Icon name="close"/></button>
      </div>
      <div className="ob-pick">
        <select value="" aria-label="Add a brokerage to comparison" disabled={ids.length>=limit}
          onChange={e=>{if(e.target.value)setIds([...ids,e.target.value])}}>
          <option value="">{ids.length===limit?'Four brokers selected':'Add a brokerage'}</option>
          {brokers.filter(b=>!ids.includes(b.id)).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        {chosen.map(b=><button type="button" key={b.id} aria-label={'Remove '+b.name} onClick={()=>remove(b.id)}>{b.name} <Icon name="close"/></button>)}
      </div>
      <p>{chosen.length<2 ? 'Choose two to four brokers to compare.' : qty ? 'Commissions for '+qty+' to open and '+qty+' to close. Other fees excluded.' : 'Enter a valid contract count on the main page to calculate commissions.'}</p>
      {chosen.length>=2&&<div className="rb-scroll" tabIndex={0} role="region" aria-label="Selected brokers">
        <table>
          <thead><tr><th scope="col">Feature</th>{chosen.map(b=><th scope="col" key={b.id}><Name b={b}/></th>)}</tr></thead>
          <tbody>{rows.map(([label,format])=><tr key={label}><th scope="row">{label}</th>{chosen.map(b=><td key={b.id}>{format(b)}</td>)}</tr>)}
            <tr><th scope="row">Website</th>{chosen.map(b=><td key={b.id}><Website b={b}/></td>)}</tr>
            <tr><th scope="row">Sources</th>{chosen.map(b=><td key={b.id}><Sources b={b}/></td>)}</tr>
          </tbody>
        </table>
      </div>}
    </dialog>
  </div>
}
