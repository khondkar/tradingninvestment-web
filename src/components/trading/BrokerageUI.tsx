import { useRef } from 'react'
import type { Brokerage } from './regularBrokers'
import './RegularBrokerage.css'

export function Icon({name}: {name: 'search'|'down'|'compare'|'open'|'close'|'calendar'|'check'|'list'}) {
  const paths = {
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    list:'M8 6h13M8 12h13M8 18h13M3 6h.25M3 12h.25M3 18h.25', down:'m6 9 6 6 6-6', compare:'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4',
    open:'M6 18 18 6M7 6h11v11', close:'M6 6l12 12M18 6 6 18',
    calendar:'M6 3v4m12-4v4M3 10h18M3 5h18v16H3z', check:'m4 12 5 5L20 6',
  }
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}

export function Name({b}:{b:Brokerage}) {
  return <span className="rb-name"><span aria-hidden="true" style={{backgroundColor:b.color}}>{b.mark}</span>
    <span>{b.name}{b.id === 'ibkr' && <small>IBKR Lite</small>}</span></span>
}
export function Website({b}:{b:Brokerage}) {
  return <a className="rb-visit" href={b.website} target="_blank" rel="noopener noreferrer"
    aria-label={'Visit '+b.name+' website (opens in a new tab)'}>Visit site <Icon name="open"/></a>
}

type DirectoryProps = {
  directory: Brokerage[]
  compared: number
}

export function BrokerDirectory({directory, compared}: DirectoryProps) {
  const picker = useRef<HTMLDialogElement>(null)
  return <>
    <button type="button" className="rb-directory" aria-haspopup="dialog"
      onClick={()=>picker.current?.showModal()}><Icon name="list"/> All brokerages ({directory.length})</button>
    <dialog className="rb-dialog rb-picker" ref={picker} aria-labelledby="rb-picker-title">
      <div className="rb-head">
        <h2 id="rb-picker-title">All brokerages ({directory.length})</h2>
        <button type="button" className="rb-disclose" aria-label="Close brokerage list" onClick={()=>picker.current?.close()}><Icon name="close"/></button>
      </div>
      <p>Each link opens the broker’s official site in a new tab.{compared < directory.length && <> We compare fees for {compared} of these {directory.length} firms.</>}</p>
      <ul className="rb-options">
        {directory.map(b=><li key={b.id}><Name b={b}/><Website b={b}/></li>)}
      </ul>
    </dialog>
  </>
}
