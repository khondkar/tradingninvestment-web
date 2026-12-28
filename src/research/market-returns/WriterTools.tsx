import {useState, useRef, useEffect, useMemo} from 'react'
import {createPortal} from 'react-dom'
import type {Story} from './writerImage'
import './WriterTools.css'

type Request = {node:Element;quick:boolean;share?:boolean}
export function toolsFor(node:Element,quick=false,share=false) {
  document.dispatchEvent(new CustomEvent('tni:market-figure',{detail:{node,quick,share}}))
}
export function WriterButtons({target,scope,includeShare=false}:{target?:string;scope?:string;includeShare?:boolean}){
  // Some studies have a Share button of their own beside the CSV export.
  const actions=includeShare?['PNG','Share','Embed']:['PNG','Customize & embed']
  return <div className="mr-writer" role="group" aria-label="Use this chart">
    {actions.map(action=><button key={action} type="button" aria-haspopup={action==='PNG'?undefined:'dialog'} onClick={e=>{
      const parent=e.currentTarget.parentElement!.parentElement!
      const root=scope?parent.closest(scope):parent
      const figure=target?root?.querySelector(target):root
      if(figure)toolsFor(figure,action==='PNG',action==='Share')
    }}>
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={action==='PNG'?'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5':action==='Share'?'M12 15V3M7 8l5-5 5 5M6 11H4v10h16V11h-2':'M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18'}/>
      </svg>{action}
    </button>)}
  </div>
}
function download(url:string,name:string){
  const a=document.createElement('a'); a.href=url;a.download=name
  document.body.appendChild(a);a.click();a.remove()
}
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function Panel({story,render,done}:{story:Story;render:typeof import('./writerImage').renderStory;done:()=>void}){
  const dlg=useRef<HTMLDialogElement>(null)
  const [caption,change]=useState('')
  const [theme,tint]=useState('sea')
  const [width,setWidth]=useState(1600)
  const [email,format]=useState(false)
  const [message,say]=useState('')
  const [fallback,show]=useState('')
  useEffect(()=>{dlg.current?.showModal()},[])
  const image=useMemo(()=>render(story,caption,theme,width,email),[story,render,caption,theme,width,email])
  const cite='Kamal Khondkar, “'+story.title+'” TradingNInvestment, Average Stock Market Return. '+story.href
  const embed='<figure style="margin:1em auto;max-width:'+width+'px"><a href="'+esc(story.href)+'"><img style="display:block;width:100%;height:auto" src="'+image+'" alt="'+esc([story.alt,caption].filter(Boolean).join(' '))+'"></a><figcaption>Source: <a href="'+esc(story.href)+'">Kamal Khondkar, TradingNInvestment</a></figcaption></figure>'
  const copy=async (text:string,label:string)=>{
    show('')
    try{await navigator.clipboard.writeText(text);say(label+' copied.')}
    catch{show(text);say('Select the text below to copy it.')}
  }
  function file(){
    const url=URL.createObjectURL(new Blob(['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(story.title)+'</title>'+embed+'</html>'],{type:'text/html'}))
    download(url,story.name.replace('.png','.html'));setTimeout(()=>URL.revokeObjectURL(url),40000)
  }
  return <dialog className="mr-paper-dialog" ref={dlg} aria-labelledby="mp-title" onClose={done}
    onClick={e=>{if(e.target===e.currentTarget)dlg.current?.close()}}>
    <div>
      <header><h2 id="mp-title">Customize &amp; embed</h2><button type="button" aria-label="Close chart options" onClick={()=>dlg.current?.close()}>×</button></header>
      <div className="mp-layout">
        <div className="mp-paper"><img alt={story.alt} src={image}/></div>
        <div className="mp-edit">
          {story.email&&<label>Chart layout<select value={email?'email':'wide'} onChange={e=>{
            format(e.currentTarget.value==='email');say('');show('')
            if(width>1600)setWidth(1600)
          }}>
            <option value="wide">Wide</option>
            <option value="email">Email and mobile</option>
          </select></label>}
          <label>Caption<input value={caption} maxLength={110} placeholder="Optional note" onChange={e=>{change(e.target.value);say('');show('')}}/></label>
          <div>
            <label>Accent<select value={theme} onChange={e=>{tint(e.target.value);say('');show('')}}>
              <option value="sea">Teal</option><option value="blue">Blue</option><option value="ink">Navy</option>
            </select></label>
            <label>PNG width<select value={width} onChange={e=>{setWidth(+e.target.value);say('');show('')}}>
              {(email?[960,1200,1600]:[960,1200,1600,2000]).map(w=><option key={w} value={w}>{w} px</option>)}
            </select></label>
          </div>
          <button type="button" className="mp-primary" onClick={()=>download(image,story.name)}>Download PNG</button>
          <button type="button" onClick={()=>void copy(embed,'HTML')}>Copy HTML embed</button>
          <button type="button" onClick={file}>Save HTML file</button>
          <div><button type="button" onClick={()=>void copy(cite,'Citation')}>Copy citation</button>
            <button type="button" onClick={()=>void copy(story.alt,'Alt text')}>Copy alt text</button></div>
          <p role="status">{message}</p>
          {fallback&&<textarea aria-label="Copy manually" readOnly onFocus={e=>e.currentTarget.select()} value={fallback}/>}
          <p>The HTML contains a static image of this view and a source link. If an editor removes inline images, upload the PNG and include the citation.</p>
          <a href="https://tradingninvestment.com/research-license/" target="_blank" rel="noopener">Attribution and reuse ↗</a>
        </div>
      </div>
    </div>
  </dialog>
}

export default function WriterTools(){
  const [active,present]=useState<{story:Story;render:typeof import('./writerImage').renderStory}|null>(null)
  const [notice,setNotice]=useState('')
  useEffect(()=>{
    let busy=false,timer=0
    const open=(e:Event)=>{
      const {node,quick,share}=(e as CustomEvent<Request>).detail
      if(busy||!node)return
      busy=true;window.clearTimeout(timer);setNotice('Preparing chart…')
      void import('./writerImage').then(async ({makeStory,renderStory})=>{
        const story=await makeStory(node,!quick&&!share)
        if(share){
          const url=renderStory(story,'','sea',1600)
          const bytes=Uint8Array.from(atob(url.split(',')[1]),a=>a.charCodeAt(0))
          const file=new File([bytes],story.name,{type:'image/png'})
          const {sharePreview}=await import('../../chart-sharing/mount')
          sharePreview({title:story.title,url:story.href},file)
        }else if(quick) download(renderStory(story,'','sea',1600),story.name)
        else present({story,render:renderStory})
        setNotice('')
      }).catch(()=>{setNotice('The chart could not be saved. Try again when the chart is visible.');timer=window.setTimeout(()=>setNotice(''),5000)})
        .finally(()=>{busy=false})
    }
    document.addEventListener('tni:market-figure',open)
    return ()=>{document.removeEventListener('tni:market-figure',open);window.clearTimeout(timer)}
  },[])
  return typeof document==='undefined'?null:createPortal(<>
    {active&&<Panel {...active} done={()=>present(null)}/>}
    {notice&&<div className="mp-notice" role="status">{notice}</div>}
  </>,document.body)
}
