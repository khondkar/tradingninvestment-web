import {useLayoutEffect, useRef} from 'react'
import {addGalleryTools} from './galleryTools'

// The static tables are independent of the interactive market quote refresh.
const reference = typeof document === 'undefined' ? null : document.getElementById('market-reference')
export default function MarketReference(){
  const host=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if(!host.current || !reference)return
    host.current.append(reference)
    addGalleryTools()
  },[])
  return reference?<div ref={host}/>:null
}
