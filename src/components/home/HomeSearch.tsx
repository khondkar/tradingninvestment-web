import { useEffect, useRef, useState } from 'react'
import './SiteSearch.css'

type Catalog = typeof import('./searchCatalog')
type Props = {
  mode?: 'site' | 'dialog' | 'research'
  value?: string
  onQuery?: (text:string) => void
  placeholder?: string
}

export default function HomeSearch({mode='site',value,onQuery,placeholder}:Props) {
  const [open,setOpen] = useState(false)
  const [text,setText] = useState('')
  const [catalog,setCatalog] = useState<Catalog>()
  const [failed,setFailed] = useState(false)
  const [active,setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const query = (value ?? text).trim()
  const id = mode === 'research' ? 'tni-library' : 'tni-site'
  const results = !catalog || !open ? [] : query
    ? catalog.findMatches(query,window.location.pathname)
    : catalog.popular

  function close() {
    setOpen(false)
    setActive(-1)
  }
  async function load() {
    if (catalog) return catalog
    setFailed(false)
    try {
      const data = await import('./searchCatalog')
      setCatalog(data)
      return data
    } catch {
      setFailed(true)
    }
  }
  function show() {
    setOpen(true)
    if (!catalog) void load()
  }
  function dismiss() {
    close()
    root.current?.closest('dialog')?.close()
    root.current?.closest('aside')?.removeAttribute('data-reveal')
    input.current?.blur()
  }
  useEffect(() => {
    if (mode === 'research') return
    const shortcut = (e:KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented ||
          document.querySelector('dialog[open],[aria-modal="true"]:not([hidden])') ||
          (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]'))) return
      e.preventDefault()
      if (mode === 'dialog') document.getElementById('find')?.click()
      else input.current?.focus()
    }
    document.addEventListener('keydown',shortcut)
    return () => document.removeEventListener('keydown',shortcut)
  }, [mode])
  useEffect(() => {
    if (!open) return
    // The software keyboard can shrink the visible area without changing CSS vh.
    const viewport = window.visualViewport
    const resize = () => {
      const height = viewport?.height ?? window.innerHeight
      list.current?.style.setProperty('--search-height',height+'px')
    }
    resize()
    viewport?.addEventListener('resize',resize)
    // A touch on a result may blur the keyboard before the link receives a click.
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    return () => {
      viewport?.removeEventListener('resize',resize)
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
    }
  }, [open])
  useEffect(() => {
    if (!open || !list.current) return
    if (active < 0) list.current.scrollTop = 0
    else document.getElementById(id+'-match-'+active)?.scrollIntoView({block:'nearest'})
  }, [active,query,open,id])
  return <div ref={root} className={'tni-global-search tni-query-'+mode}>
    <form role="search" aria-label={mode==='research'?'Search research':'Search TradingNInvestment'} onSubmit={async e=>{
      e.preventDefault()
      if (!query && active < 0) { input.current?.focus(); show(); return }
      setOpen(true)
      const data = await load()
      if (!data || input.current?.value.trim() !== query || !list.current || list.current.hidden) return
      const choices = query ? data.findMatches(query,window.location.pathname) : data.popular
      const hit = choices[Math.max(0,active)]
      if (hit) {
        dismiss()
        window.location.assign(hit.path)
      } else input.current.focus()
    }}>
      <label htmlFor={id+'-query'}>{mode==='research' ? placeholder : 'Search TNI'}</label>
      <div className="tni-query-wrap">
        <input id={id+'-query'} ref={input} type="search" role="combobox" aria-autocomplete="list"
          aria-expanded={open} aria-controls={id+'-results'} aria-activedescendant={open && active>=0 ? id+'-match-'+active : undefined}
          placeholder={placeholder || 'Ticker, company or topic'} value={value ?? text} autoComplete="off"
          autoCapitalize="none" spellCheck={false} enterKeyHint="search"
          onFocus={show} onClick={show} onChange={e=>{
            if (onQuery) onQuery(e.target.value)
            else setText(e.target.value)
            setActive(-1)
            show()
          }}
          onKeyDown={e=>{
            if (e.nativeEvent.isComposing) return
            if (e.key==='Escape') { e.preventDefault(); dismiss() }
            if (e.key==='ArrowDown'||e.key==='ArrowUp') {
              e.preventDefault()
              show()
              setActive(i=>results.length ? (e.key==='ArrowDown' ? Math.min(i+1,results.length-1) : Math.max(0,i-1)) : -1)
            }
          }}/>
        <button type="submit" aria-label="Search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button>
      </div>
      {mode !== 'dialog' && open && <button type="button" className="tni-query-done" onClick={dismiss}>Done</button>}
    </form>
    <div className="tni-matches" ref={list} hidden={!open}>
      <div role="status">{failed ? 'Search could not load.' : !catalog ? 'Loading search…' : query ? results.length ? 'Top matches' : 'No matches. Try a ticker or a shorter phrase.' : 'Popular searches'}</div>
      {failed && <button type="button" onClick={show}>Retry</button>}
      <ul id={id+'-results'} role="listbox" aria-label="Destinations">
        {results.map((item,i)=><li key={item.path} role="option" aria-selected={i===active} id={id+'-match-'+i}>
          <a href={item.path} onClick={e=>{
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
            dismiss()
          }}>{item.title}</a>
        </li>)}
      </ul>
    </div>
  </div>
}
