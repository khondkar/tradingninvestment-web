import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { cutoff, market, ranking, years } from './history'
import { toCsv } from './csvExport'
import { kitAction, subscribed, subscribeForCsv } from './csvSignup'
import annual from './TNI-five-year-returns.csv?raw'
import turnover from './TNI-top-ten-turnover-1929-2019.csv?raw'

type FileKey = 'all' | 'turnover' | 'legacy' | number
const RequestCsv = createContext<(file:FileKey)=>void>(()=>{})

function label(file:FileKey) {
  if (file==='turnover') return '90 comparisons of the top ten across decades'
  if (file==='legacy') return 'Earlier annual-return study'
  return file==='all' ? 'All 11 rankings, 1929–2026' : file+' ranking and five-year history'
}

function download(file:FileKey) {
  let name:string, text:string
  if (file==='legacy') {
    name='TNI-five-year-returns'
    text=annual
  } else if (file==='turnover') {
    name='TNI-top-ten-turnover-1929-2019'
    text=turnover
  } else {
    name='TNI-five-year-history'+(file==='all' ? '' : '-'+file)
    const chosen = file==='all' ? years : [file]
    text=toCsv(chosen.flatMap(y=>[market(y),...ranking(y)]),cutoff)
  }
  const link=document.createElement('a')
  const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}))
  link.href=url
  link.download=name+'.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}

export function CsvButton({file='all',className='',children}: {
  file?:FileKey, className?:string, children:ReactNode
}) {
  const request=useContext(RequestCsv)
  return <button type="button" className={('mh-csv '+className).trim()} data-csv={file}
    aria-haspopup="dialog" onClick={()=>request(file)}>{children}</button>
}

export function CsvDownloads({children}:{children:ReactNode}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const pending=useRef<AbortController|null>(null)
  const accepted=useRef(false)
  const [file,setFile]=useState<FileKey>('all')
  const [busy,setBusy]=useState(false)
  const [ready,setReady]=useState(false)
  const [error,setError]=useState('')
  const [verify,setVerify]=useState('')
  useEffect(()=>()=>pending.current?.abort(),[])

  function request(selected:FileKey) {
    if (accepted.current || subscribed()) {
      download(selected)
      return
    }
    setFile(selected)
    setError('')
    setVerify('')
    setReady(false)
    document.dispatchEvent(new Event('tni:csv-signup'))
    dialog.current?.showModal()
    input.current?.focus()
  }

  function reset() {
    pending.current?.abort()
    pending.current=null
    setBusy(false)
    if (input.current) input.current.value=''
  }

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || !input.current) return
    const controller=new AbortController()
    pending.current=controller
    const timer=setTimeout(()=>controller.abort(),15000)
    setBusy(true)
    setError('')
    setVerify('')
    const result=await subscribeForCsv(input.current.value,location.origin+location.pathname,controller.signal)
    clearTimeout(timer)
    if (pending.current!==controller) return
    pending.current=null
    setBusy(false)
    if (result.state==='error') return setError(result.message)
    if (result.state==='verify') return setVerify(result.url)
    accepted.current=true
    setReady(true)
    if (input.current) input.current.value=''
    if (dialog.current?.open) download(file)
  }

  return <RequestCsv.Provider value={request}>
    {children}
    <dialog className="mh-signup" ref={dialog} aria-labelledby="mh-signup-title"
      aria-describedby="mh-file" onClose={reset}>
      <button type="button" className="mh-close" aria-label="Close" onClick={()=>dialog.current?.close()}>×</button>
      <span className="tower-year">TNI Research · Free CSV</span>
      <h2 id="mh-signup-title">{ready ? 'Your CSV is ready' : 'Please subscribe to download'}</h2>
      <p id="mh-file">{label(file)}</p>
      {ready ? <div role="status">
        <p>Your download should start automatically. Check your inbox for any confirmation email from TNI.</p>
        <button type="button" className="mh-download" onClick={()=>download(file)}>Download CSV again</button>
      </div> : <form action={kitAction} method="post" onSubmit={submit} aria-busy={busy}>
        <p>Get new TradingNInvestment research by email and access all CSVs in this article. Unsubscribe anytime.</p>
        <label htmlFor="mh-address">Email address</label>
        <input ref={input} id="mh-address" name="email_address" type="email" autoComplete="email"
          placeholder="you@example.com" maxLength={254} required readOnly={busy}/>
        {error && <p role="alert">{error}</p>}
        {verify && <p role="status"><a href={verify} target="_blank" rel="noopener noreferrer">Finish signup with Kit ↗</a>, then return and submit again with the same email.</p>}
        <button type="submit" className="mh-download" disabled={busy}>{busy ? 'Subscribing…' : 'Subscribe & download CSV'}</button>
        <small>Already subscribed? Enter the same email address.</small>
      </form>}
    </dialog>
  </RequestCsv.Provider>
}
