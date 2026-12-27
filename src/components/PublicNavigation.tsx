import { useEffect, useRef, useState } from 'react'
import HomeSearch from './home/HomeSearch'
import { publicLab, trialUrl } from './home/homeLinks'
import { equityScanners } from './market/ScannerLinks'
import './PublicNavigation.css'

const paths = {
  pulse:'M2 12h5l3-8 4 16 3-8h5',
  search:'M20 20l-5-5M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0',
  down:'M6 9l6 6 6-6', menu:'M3 5h18M3 12h18M3 19h18',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  stock:'M3 4v16h18M6 15l5-6 4 3 6-8',
  stack:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  bars:'M4 20V9h4v11zM10 20V4h4v16zM16 20V13h4v7z',
  clock:'M21 12A9 9 0 1 1 3 12a9 9 0 1 1 18 0M12 6v6l4 2',
  risk:'M12 3 3 7v6c0 4 6 8 9 9 3-1 9-5 9-9V7zM8 12l3 3 5-6',
  book:'M12 6C9 4 6 4 2 4v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v15',
  candle:'M4 6h4v8H4zM6 2v4m0 8v5m5-9h4v8h-4zM13 6v4m0 8v4M18 5h3v7h-3zM19.5 2v3m0 7v4',
  calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h2m4 0h3',
  share:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
}
export function Icon({name, size = 17}:{name:keyof typeof paths, size?:number}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={paths[name]}/></svg>
}
type Tab = [string, string, keyof typeof paths]
const groups = {
  'Stock Market Today': [
    ['/stock-market-today/','Overview','grid'],
    ['/stock-market-today/heatmap/','Heatmap & scanner','bars'],
    ['/stock-market-today/sector-health/','Sector health','stock'],
    ['/stock-market-today/market-sentiment/','Market Sentiment','pulse'],
    ['/stock-market-today/earnings-calendar/','Earnings calendar','calendar'],
    ['/research/scanners/leveraged-etf/','ETF scanner','stack'],
  ],
  Research: [
    ['/research/','Overview','grid'], ['/research/stocks/','Stocks','stock'],
    ['/research/etfs/','ETFs','stack'], ['/research/indexes/','Indexes','bars'],
    ['/research/market-history/','Market history','clock'],
    ['/research/market-risk/','Risk & drawdowns','risk'],
    ['/research/archive/','All articles','book'],
  ],
  Trading: [
    ['/trading/','Overview','grid'], ['/trading/strategies/','Strategies','stock'],
    ['/trading/candlestick-patterns/','Candlesticks','candle'],
    ['/trading/research/','Trading research','book'], ['/trading/tools/','Tools','stack'],
    ['/trading/brokerage/','Brokerage','bars'],
  ],
  About: [
    ['/about/','About TNI','grid'], ['/about/#kamal-khondkar','Kamal Khondkar','book'],
    ['/about/#work','Work with TNI','stock'], ['/research-license/','Research license','risk'],
  ],
} satisfies Record<string, Tab[]>
type Group = keyof typeof groups
const names = Object.keys(groups) as Group[]
const signIn = 'https://app.tradingninvestment.com/sign-in'
const app = 'https://app.tradingninvestment.com/'

function sectionFor(path:string):Group {
  if (path.startsWith('/stock-market-today/') || path.startsWith('/research/scanners/')) return 'Stock Market Today'
  if (path.startsWith('/trading/') || path.includes('doji-')) return 'Trading'
  if (path === '/about/' || path === '/research-license/') return 'About'
  return 'Research'
}

function selectedTab(group:Group,path:string) {
  const tabs:Tab[] = groups[group]
  const found = tabs.findIndex(([href],i)=>i>0 && path.startsWith(href))
  if (found>0) return found
  if (group==='Trading' && path.includes('doji-')) return 2
  if (group!=='Research' || path==='/research/') return 0
  if (/^\/(research\/market-crashes|top-10-us-companies-|stock-market-crash|100-years-dow|average-stock-market)/.test(path)) return 4
  if (/^\/(research\/history-and-risk|stock-market-correction)/.test(path)) return 5
  if (/^\/(sp-500-|nasdaq-(monthly|historical)|stock-market-historical)/.test(path)) return 3
  if (/^\/(x[l][a-z]|spy|s?qqqm?|qld|tqqq|iwm|upro|soxl|snxx|nvdl|tsll|amdl)-/.test(path)) return 2
  if (/-stock-(returns|price|yearly)|^\/(nvda-returns|ant-stock|look-berkshire)/.test(path)) return 1
  return 6
}

function ExtraLinks({name}:{name:Group}) {
  if(name==='Trading') return <>
    <a href="/trading/brokerage/regular/">Regular brokerage</a>
    <a href="/trading/brokerage/options/">Options brokerage</a>
    <a href="/trading/brokerage/funded-accounts/">Funded accounts</a>
  </>
  if(name==='Stock Market Today') return <>{equityScanners.map(({title,path})=>
    <a key={path} href={path}>{title} · Sign in ↗</a>)}</>
  return null
}

function Links({name}:{name:Group}) {
  return <>{groups[name].map(([href,title])=><a key={href} href={href}>{title}</a>)}<ExtraLinks name={name}/></>
}

function SectionTabs({group,path}:{group:Group,path:string}) {
  const row=useRef<HTMLDivElement>(null)
  const [hash,setHash]=useState('')
  const selected=selectedTab(group,path+hash)
  useEffect(()=>{
    const update=()=>setHash(window.location.hash)
    update()
    window.addEventListener('hashchange',update)
    return ()=>window.removeEventListener('hashchange',update)
  },[])
  useEffect(()=>{
    const bar=row.current!
    const tabs=Array.from(bar.querySelectorAll<HTMLAnchorElement>('.pub-tab'))
    const menu=bar.querySelector('details')!
    // Always keep the active destination visible, even for deep links.
    function fit() {
      bar.dataset.fit='true'
      tabs.forEach(tab=>tab.hidden=false)
      menu.hidden=true
      if(bar.scrollWidth<=bar.clientWidth) return
      menu.hidden=false
      const gap=parseFloat(getComputedStyle(bar).columnGap)
      let room=bar.clientWidth-tabs[selected].offsetWidth-menu.offsetWidth-gap-2
      const hidden=tabs.map((tab,i)=>{
        if(i===selected)return false
        if(tab.offsetWidth+gap>room)return true
        room-=tab.offsetWidth+gap
        return false
      })
      tabs.forEach((tab,i)=>tab.hidden=hidden[i])
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(bar)
    void document.fonts.ready.then(()=>{if(bar.isConnected)fit()})
    return ()=>observer.disconnect()
  },[group,selected])
  return <div className="pub-section">
    <div className="pub-wrap pub-tabs" ref={row} role="navigation" aria-label={group+' sections'}>
      {groups[group].map(([url,title,icon],i)=>
        <a key={url} className="pub-tab" aria-current={selected===i?'page':undefined} href={url}><Icon name={icon}/>{title}</a>
      )}
      <details className="pub-more"><summary>More <Icon name="down" size={15}/></summary>
        <div className="pub-panel"><Links name={group}/></div>
      </details>
    </div>
  </div>
}

export default function PublicNavigation({pathname}:{pathname:string}) {
  const path=pathname.replace(/\/+$/,'')+'/'
  const home=path==='/'
  const group=sectionFor(path)
  const header=useRef<HTMLElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const [shareStatus,setShareStatus]=useState('')
  const [searchReady,setSearchReady]=useState(!path.startsWith('/100-years-dow-jones-'))
  const pendingSearch=useRef(false)
  const prefix=home?'':'/'
  function closeMenus(target?:EventTarget|null) {
    header.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(menu=>{
      if(!target || !menu.contains(target as Node))menu.open=false
    })
  }
  function search() {
    closeMenus()
    if(!searchReady) { pendingSearch.current=true; setSearchReady(true); return }
    dialog.current?.showModal()
    dialog.current?.querySelector('input')?.focus({preventScroll:true})
  }
  useEffect(()=>{
    if(searchReady && pendingSearch.current) {
      pendingSearch.current=false
      dialog.current?.showModal()
      dialog.current?.querySelector('input')?.focus({preventScroll:true})
    }
  },[searchReady])
  useEffect(()=>{
    function outside(event:Event){closeMenus(event.target)}
    function key(event:KeyboardEvent){
      if(event.key==='Escape'){
        header.current?.querySelector<HTMLElement>('details[open]>summary')?.focus()
        closeMenus()
      }
      if(event.key==='/'&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&!document.querySelector('dialog[open]')&&
        !(event.target as HTMLElement)?.closest?.('input,select,textarea,[contenteditable]')){
        event.preventDefault()
        search()
      }
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',key)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
      document.removeEventListener('keydown',key)
    }
  },[])
  async function share(){
    try{
      const url=window.location.href
      const native=typeof navigator.share==='function'
      if(native) await navigator.share({title:document.title,url})
      else {
        await navigator.clipboard.writeText(url)
        setShareStatus('Link copied')
      }
      window.gtag?.('event','page_share',{platform:native?'native':'copy_link',page_path:window.location.pathname})
    }catch(error){
      if(!(error instanceof DOMException && error.name==='AbortError'))setShareStatus('Copy the address from your browser')
    }
  }
  return <>
    <header className="pub-header" ref={header} id="header" onClick={e=>{
      if((e.target as HTMLElement).closest('a'))closeMenus()
    }}>
      <div className="pub-wrap pub-bar">
        <a className="pub-logo" href={home?'#home':'/'} aria-label="TradingNInvestment home">
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f766e"/><path d="M7 22l6-8 5 4 7-10" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          <span>TradingNInvestment<small>RESEARCH · DATA · INTELLIGENCE</small></span>
        </a>
        <nav className="pub-wide" aria-label="Main navigation">
          {names.map(name=><div key={name} className="pub-destination" data-active={!home&&group===name||undefined}>
            <a href={groups[name][0][0]}>{name}</a>
            {name!=='About'&&<details>
              <summary aria-label={'Browse '+name}><Icon name="down" size={15}/></summary>
              <div className="pub-panel"><Links name={name}/></div>
            </details>}
          </div>)}
          <a className="pub-work" href={prefix+'#work'}>Work with TNI</a>
          <div className="pub-destination"><a href={app}>TNI APP</a>
            <details><summary aria-label="TNI APP tools"><Icon name="down" size={15}/></summary>
              <div className="pub-panel"><a href={publicLab}>Prediction Lab</a><a href="https://app.tradingninvestment.com/live/news">News Agent</a></div>
            </details>
          </div>
        </nav>
        <div className="pub-actions">
          <button type="button" aria-label="Search TradingNInvestment" aria-haspopup="dialog" aria-controls="tni-search-dialog" onClick={search}><Icon name="search" size={22}/></button>
          <a className="pub-login" href={signIn}>Sign in</a>
          <a className="pub-trial" data-placement="navigation" href={prefix+trialUrl}>Start free</a>
          <details className="pub-mobile">
            <summary aria-label="Menu"><Icon name="menu" size={23}/></summary>
            <nav aria-label="More links" className="pub-panel">
              <a href="/">Home</a>
              {names.map(name=><a key={name} href={groups[name][0][0]}>{name}</a>)}
              <a href="/research/stocks/">Stocks</a><a href="/research/etfs/">ETFs</a>
              <a href={prefix+'#work'}>Work with TNI</a>
              <a href={app}>TNI APP</a><a href={publicLab}>Prediction Lab</a><a href="https://app.tradingninvestment.com/live/news">News Agent</a>
              <a href={prefix+'#results'}>Signal results</a><a href={signIn}>Sign in</a>
              <a href={prefix+trialUrl}>Start free</a>
              {!home&&<button type="button" onClick={share}>Share this page</button>}
            </nav>
          </details>
          {!home&&<button type="button" className="pub-share" aria-label="Share this page" onClick={share}><Icon name="share" size={18}/></button>}
        </div>
      </div>
      {!home&&<SectionTabs group={group} path={path}/>}
      {shareStatus&&<button className="pub-notice" type="button" onClick={()=>setShareStatus('')} aria-live="polite">{shareStatus} ×</button>}
    </header>
    <dialog id="tni-search-dialog" className="pub-search" ref={dialog} aria-label="Search TradingNInvestment" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
      {searchReady && <><div className="searchhead"><h2>Search TNI</h2><button type="button" aria-label="Close search" onClick={()=>dialog.current?.close()}>×</button></div>
      <HomeSearch mode="dialog"/></>}
    </dialog>
  </>
}
