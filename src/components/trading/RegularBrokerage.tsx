import { Fragment, useRef, useState } from 'react'
import { brokers, directory, feeShare, filters, findBrokers, reviewed, type Broker, type Brokerage } from './regularBrokers'
import './RegularBrokerage.css'

const usd = (n: number) => '$' + n.toLocaleString('en-US')
const maxFee = Math.max(...brokers.map(b => b.transfer))
const limit = 4
const reviewDate = new Date(reviewed).toLocaleDateString('en-US', {timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric'})

function Icon({name}: {name: 'search'|'down'|'compare'|'open'|'close'|'calendar'|'check'|'list'}) {
  const paths = {
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    list:'M8 6h13M8 12h13M8 18h13M3 6h.25M3 12h.25M3 18h.25', down:'m6 9 6 6 6-6', compare:'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4',
    open:'M6 18 18 6M7 6h11v11', close:'M6 6l12 12M18 6 6 18',
    calendar:'M6 3v4m12-4v4M3 10h18M3 5h18v16H3z', check:'m4 12 5 5L20 6',
  }
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}

function Name({b}:{b:Brokerage}) {
  return <span className="rb-name"><span aria-hidden="true" style={{backgroundColor:b.color}}>{b.mark}</span>
    <span>{b.name}{b.id === 'ibkr' && <small>IBKR Lite</small>}</span></span>
}
function Website({b}:{b:Brokerage}) {
  return <a className="rb-visit" href={b.website} target="_blank" rel="noopener noreferrer"
    aria-label={'Visit '+b.name+' website (opens in a new tab)'}>Visit site <Icon name="open"/></a>
}
function Sources({b}:{b:Broker}) {
  const titles = {pricing:'Pricing',fractions:'Fractional shares',recurring:'Recurring orders',transfer:'Transfers'}
  return <div className="rb-sources">{Object.entries(b.sources).map(([key,url])=>
    <a key={key} href={url} target="_blank" rel="noopener noreferrer">{titles[key as keyof typeof titles]} <Icon name="open"/></a>)}</div>
}
function Fee({b, balance}:{b:Broker, balance:number}) {
  return <span className="rb-fee"><b>{usd(b.transfer)}{b.id==='vanguard'?'*':''}</b>
    <span className="rb-track" aria-hidden="true"><span style={{width:b.transfer/maxFee*100+'%'}}/></span>
    <span>{feeShare(b.transfer,balance)}</span></span>
}

export default function RegularBrokerage() {
  const [search,setSearch]=useState('')
  const [active,setActive]=useState<number[]>([])
  const [sort,setSort]=useState('name')
  const [amount,setAmount]=useState('5,000')
  const [open,setOpen]=useState('')
  const [ids,setIds]=useState<string[]>([])
  const picker=useRef<HTMLDialogElement>(null)
  const modal=useRef<HTMLDialogElement>(null)
  const amountText=amount.replaceAll(',','').trim()
  const balance=/^\d{1,12}(\.\d{0,2})?$/.test(amountText)?Number(amountText):0
  const results=findBrokers(search,active,sort)
  const chosen=ids.map(id=>brokers.find(b=>b.id===id)!)
  const addBroker = (id: string) => {
    setIds(current => current.length >= limit || current.includes(id) ? current : [...current, id])
  }
  const selections=(b:Broker)=><input type="checkbox" aria-label={'Compare '+b.name}
    checked={ids.includes(b.id)} disabled={ids.length>=limit&&!ids.includes(b.id)}
    onChange={e=>e.target.checked ? addBroker(b.id) : setIds(old=>old.filter(id=>id!==b.id))}/>
  const reset=()=>{setSearch('');setActive([]);setSort('name')}
  const toggle=(id:string)=>setOpen(open===id?'':id)
  const rows: [string,(b:Broker)=>string][]=[
    ['Online stock & ETF commission',()=>'$0 on eligible trades'],
    ['Fractional stock minimum',b=>b.stock?usd(b.stock):'Whole shares only'],
    ['Fractional ETF minimum',b=>b.etf===null?'Check terms':usd(b.etf)+(b.etfScope?' · '+b.etfScope:'')],
    ['Recurring purchases',b=>b.recurring],
    ['Full transfer out',b=>usd(b.transfer)+(b.id==='vanguard'?' if applicable':'')],
    ['Share of balance',b=>feeShare(b.transfer,balance)],
    ['Transfer terms',b=>b.conditions],['Order rules',b=>b.orders],['Automatic investing',b=>b.schedule],
  ]
  return <div className="rb">
    <div className="rb-top">
      <nav aria-label="Breadcrumb"><a href="/trading/">Trading</a> / <a href="/trading/brokerage/">Brokerage</a> / <b>Regular brokerage</b></nav>
      <span><Icon name="calendar"/> Reviewed <time dateTime={reviewed}>{reviewDate}</time></span>
    </div>
    <header className="rb-hero">
      <div className="rb-lead">
        <div className="rb-eyebrow">U.S. brokerage guide</div>
        <h1>Stock &amp; ETF brokers</h1>
        <p>The {brokers.length} brokers compared here offer $0 online trades on eligible U.S. stocks and ETFs. Fees to move your entire account range from $0 to <strong>{usd(maxFee)}</strong>.</p>
        <a href="#broker-method">How we compare fees <Icon name="down"/></a>
      </div>
      <div className="rb-calc">
        <label htmlFor="rb-amount">Account balance</label>
        <div className="rb-amount"><span>$</span><input id="rb-amount" value={amount} inputMode="decimal" maxLength={19}
          aria-describedby="rb-impact" aria-invalid={!balance} onFocus={e=>e.target.select()}
          onBlur={()=>{if(balance)setAmount(balance.toLocaleString('en-US',{maximumFractionDigits:2}))}}
          onChange={e=>setAmount(e.target.value)}/><small>USD</small></div>
        <div className="rb-presets">{[1000,5000,10000,25000].map(n=><button key={n} type="button" aria-pressed={balance===n}
          onClick={()=>setAmount(n.toLocaleString('en-US'))}>${n/1000}k</button>)}</div>
        <div id="rb-impact" role="status">{balance>0?<>A {usd(maxFee)} transfer fee is <strong>{feeShare(maxFee,balance)}</strong> of this balance.</>:'Enter a positive amount in U.S. dollars.'}</div>
      </div>
    </header>

    <section className="rb-list" aria-labelledby="rb-heading">
      <div className="rb-head">
        <div><h2 id="rb-heading">Broker comparison <span aria-live="polite">{results.length}</span></h2>
          <p>{ids.length===limit?'Four selected. Deselect a broker to add another.':'Select 2–4 brokers to compare side by side.'}</p></div>
        <div className="rb-actions">
          <button type="button" className="rb-directory" aria-haspopup="dialog"
            onClick={()=>picker.current?.showModal()}><Icon name="list"/> All brokerages ({directory.length})</button>
          <button type="button" className="rb-primary" onClick={()=>modal.current?.showModal()}><Icon name="compare"/> Compare ({ids.length})</button>
        </div>
      </div>
      <div className="rb-filters">
        <label className="rb-search"><Icon name="search"/><input type="search" aria-label="Search brokers" placeholder="Search brokers" value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <div className="rb-chips">{filters.map((filter,i)=><button type="button" key={i} aria-pressed={active.includes(i)}
          onClick={()=>setActive(v=>v.includes(i)?v.filter(j=>j!==i):[...v,i])}>{active.includes(i)&&<Icon name="check"/>}{filter.label}</button>)}</div>
        <select aria-label="Sort brokers" value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="name">Name A–Z</option><option value="fee">Lowest transfer fee</option><option value="stock">Lowest stock minimum</option>
        </select>
      </div>
      {ids.length>0&&<div className="rb-selection">{chosen.map(b=><button type="button" key={b.id} onClick={()=>setIds(ids.filter(id=>id!==b.id))} aria-label={'Remove '+b.name}>{b.name} <Icon name="close"/></button>)}
        <button type="button" onClick={()=>setIds([])}>Clear selection</button></div>}
      <div className="rb-table">
        <table aria-label="U.S. brokerage account comparison">
          <thead><tr><th scope="col">Broker</th><th scope="col">Stock min.</th><th scope="col">ETF min.</th>
            <th scope="col">Recurring buys</th><th scope="col">Full transfer out <small>Fee · % of balance</small></th>
            <th scope="col">Website</th><th scope="col"><span className="tni-tr-sr">Details</span></th></tr></thead>
          <tbody>{results.map(b=><Fragment key={b.id}>
            <tr className={'rb-row'+(ids.includes(b.id)?' picked':'')+(open===b.id?' expanded':'')}>
              <th scope="row"><span className="rb-id">{selections(b)}
                <button type="button" aria-expanded={open===b.id} onClick={()=>toggle(b.id)}><Name b={b}/></button></span></th>
              <td data-label="Stock min.">{b.stock?usd(b.stock):'Whole share'}</td>
              <td data-label="ETF min.">{b.etf===null?'Check terms':usd(b.etf)}{b.etfScope&&<small>{b.etfScope}</small>}</td>
              <td data-label="Recurring buys">{b.recurring}</td>
              <td data-label="Full transfer out"><Fee b={b} balance={balance}/></td>
              <td className="rb-website"><Website b={b}/></td>
              <td><button type="button" className="rb-disclose" aria-expanded={open===b.id} aria-label={b.name+' terms and sources'} onClick={()=>toggle(b.id)}><Icon name="down"/></button></td>
            </tr>
            <tr className="rb-extra" hidden={open!==b.id}><td colSpan={7}><div>
              <div><h3>Fractional orders</h3><p>{b.orders}</p></div>
              <div><h3>Recurring purchases</h3><p>{b.schedule}</p></div>
              <div><h3>Transfer terms</h3><p>{b.conditions}</p></div>
            </div><Sources b={b}/></td></tr>
          </Fragment>)}</tbody>
        </table>
        {!results.length&&<div className="rb-empty"><b>No brokers match these filters.</b><button type="button" onClick={reset}>Reset filters</button></div>}
      </div>
      <p className="rb-foot">Minimums apply to one-time purchases of eligible fractional shares. *Vanguard may waive its transfer fee. Expand a broker for terms and sources.</p>
    </section>

    <section id="broker-method" className="rb-method">
      <h2>How we compare fees</h2>
      <div><section><h3>Trading costs</h3><p>We compare standard self-directed U.S. taxable accounts and regular online trades in eligible listed securities. Spreads, fund expenses, regulatory fees and broker-assisted trades can still cost money.</p></section>
      <section><h3>Moving an account</h3><p>We use the sending broker’s published fee for transferring a full account to another firm. A cash withdrawal is a different transaction. The percentages divide each fee by the balance you enter, before waivers or reimbursements.</p></section>
      <section><h3>Order minimums</h3><p>The minimum is the smallest eligible purchase, separate from any balance needed to open an account. The table distinguishes a one-time order from an automatic investment plan.</p></section></div>
      <p>Source links lead to each broker’s own pricing and product disclosures. Terms may change. This comparison is for education and does not rank brokers.</p>
    </section>

    <dialog className="rb-dialog rb-picker" ref={picker} aria-labelledby="rb-picker-title">
      <div className="rb-head">
        <h2 id="rb-picker-title">All brokerages ({directory.length})</h2>
        <button type="button" className="rb-disclose" aria-label="Close brokerage list" onClick={()=>picker.current?.close()}><Icon name="close"/></button>
      </div>
      <p>Each link opens the broker’s official site in a new tab. We compare fees for {brokers.length} of these {directory.length} firms.</p>
      <ul className="rb-options">
        {directory.map(b=><li key={b.id}><Name b={b}/><Website b={b}/></li>)}
      </ul>
    </dialog>

    <dialog className="rb-dialog" ref={modal} aria-labelledby="rb-compare-title">
      <div className="rb-head"><h2 id="rb-compare-title">Compare brokers</h2><button type="button" className="rb-disclose" aria-label="Close comparison" onClick={()=>modal.current?.close()}><Icon name="close"/></button></div>
      <div className="rb-choose">{brokers.map(b=><label key={b.id}>{selections(b)}{b.name}</label>)}</div>
      {chosen.length<2?<p>Choose at least two brokers above. You can compare up to four.</p>:<>
        <p>{balance?'Account balance '+usd(balance)+'. ':''}Comparing {chosen.length} brokers. {chosen.length===4?'Uncheck one to switch brokers.':''}</p>
        <div className="rb-scroll" tabIndex={0} role="region" aria-label="Selected brokers"><table>
          <thead><tr><th scope="col">Feature</th>{chosen.map(b=><th scope="col" key={b.id}><Name b={b}/></th>)}</tr></thead>
          <tbody>{rows.map(([title,field])=><tr key={title}><th scope="row">{title}</th>{chosen.map(b=><td key={b.id}>{field(b)}</td>)}</tr>)}
          <tr><th scope="row">Broker website</th>{chosen.map(b=><td key={b.id}><Website b={b}/></td>)}</tr>
          <tr><th scope="row">Official sources</th>{chosen.map(b=><td key={b.id}><Sources b={b}/></td>)}</tr></tbody>
        </table></div></>}
    </dialog>
  </div>
}
