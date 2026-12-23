import {useEffect,useMemo,useRef,useState} from 'react'
import {commonCloses,comparisonWindow,makePeer,type ChartAsset,type Peer,type PeerKey} from '../../research/compareTickers'
import type {Library} from '../../research/customPortfolio'
import {loadHistory,loadLibrary} from '../../research/portfolioArchive'
import {pairStats,type PairRange} from '../../research/leveraged-etf/uproTqqqComparison'

export function useCompareTickers<K extends string,T extends {date:string}&Record<K,number>>(
  base:T[],defaults:readonly ChartAsset<K>[],requested:PairRange,
) {
  const host=useRef<HTMLDivElement>(null)
  const [catalog,setCatalog]=useState<Library>()
  const [attempt,retry]=useState(0)
  const [peers,setPeers]=useState<Peer[]>([])
  const [loading,setLoading]=useState('')
  const [error,setError]=useState('')
  const request=useRef<AbortController|null>(null)

  // A hidden Compare tab should not download even the catalog.
  useEffect(()=>{
    const target=host.current
    if(!target) return // Standalone charts omit the custom ticker picker.
    const controller=new AbortController()
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return
      observer.disconnect()
      loadLibrary(controller.signal).then(index=>{
        if(!controller.signal.aborted)setCatalog(index)
      }).catch(()=>{if(!controller.signal.aborted)setError('Ticker list unavailable.')})
    },{rootMargin:'300px'})
    observer.observe(target)
    return ()=>{controller.abort();observer.disconnect();request.current?.abort()}
  },[attempt])

  const common=useMemo(()=>commonCloses(base,peers),[base,peers])
  const {available,active,rows}=useMemo(()=>comparisonWindow(common,requested),[common,requested])
  const assets=useMemo<ChartAsset<K|PeerKey>[]>(()=>[...defaults,...peers],[defaults,peers])
  const stats=useMemo(()=>[
    ...defaults.map(asset=>({...asset,...pairStats(rows,asset.key)!})),
    ...peers.map(({key,ticker,color,label})=>({key,ticker,color,label,...pairStats(rows,key)!})),
  ],[defaults,peers,rows])
  const tickers=assets.map(a=>a.ticker)
  const options=Object.keys(catalog?.library??{}).filter(t=>t!=='CASH'&&!tickers.includes(t)).sort()
  const last=common.at(-1)!.date
  const trimmed=last<base.at(-1)!.date
  const limiting=peers.filter(p=>catalog?.library[p.ticker].to===last).map(p=>p.ticker)
  const notice=[
    active!==requested?'The selected tickers lack a full '+requested+' period. Showing all shared dates.':'',
    trimmed?'Shared history ends on '+last+(limiting.length?' for '+limiting.join(', '):'')+'.':'',
  ].filter(Boolean).join(' ')

  async function add(ticker:string) {
    if(!catalog||!options.includes(ticker)||loading)return
    const controller=new AbortController()
    request.current=controller
    setError('')
    setLoading(ticker)
    try{
      const history=await loadHistory(catalog,ticker,controller.signal)
      if(controller.signal.aborted)return
      const peer=makePeer(history,defaults.map(a=>a.ticker),peers)
      if(common.filter(r=>peer.prices.has(r.date)).length<2){
        setError(ticker+' has no shared trading period with this group.')
        return
      }
      setPeers([...peers,peer])
    }catch{
      if(!controller.signal.aborted)setError('Could not load '+ticker+'. Select it again to retry.')
    }finally{
      if(!controller.signal.aborted)setLoading('')
    }
  }

  function remove(ticker?:string) {
    request.current?.abort()
    setLoading('')
    setError('')
    setPeers(old=>ticker?old.filter(p=>p.ticker!==ticker):[])
  }
  const picker={host,peers,options,loading,error,notice,add,remove,ready:!!catalog,
    retry:()=>{setError('');retry(n=>n+1)}}
  return {common,rows,available,active,assets,stats,picker,custom:peers.length>0,selection:tickers.join('-')}
}
