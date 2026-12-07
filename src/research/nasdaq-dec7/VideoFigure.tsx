import { useRef, useState } from 'react'
import scenes from './scenes.json'
import { nasdaqOpenVideo } from './publication'

export type MediaMap = Record<string, string>
const base = '/research-media/nasdaq-dec7/scenes/'
export default function VideoFigure({title, ids, media = {}}: {title: string, ids: number[], media?: MediaMap}) {
  const [selection,setSelection] = useState(ids[0])
  const [playing,setPlaying] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const view = scenes[selection]
  const file = (id: string, ext: string) => media[id+'.'+ext] || base+id+'.'+ext
  const stamp = Math.floor(view.start/60)+':'+String(view.start%60).padStart(2,'0')
  return <figure className="video-figure" data-scenes={ids.map(i=>scenes[i].id).join(' ')}>
    <h3>{title}</h3>
    {ids.length>1 && <div className="view-buttons" aria-label={title+' views'}>{[...ids].sort((a,b)=>a-b).map(i=><a key={i} href={file(scenes[i].id,'webp')} aria-current={selection===i?'true':undefined} onClick={e=>{e.preventDefault();setPlaying(false);setSelection(i)}}>{scenes[i].label}</a>)}</div>}
    <div className="plate" style={{aspectRatio:selection===0?'1848 / 858':'1824 / 684'}}>
      {playing ? <video key={view.id} src={file(view.id,'mp4')} poster={file(view.id,'webp')} autoPlay muted controls playsInline preload="none" aria-label={view.label+' chart animation'} /> :
        <button className="plate-zoom" type="button" onClick={()=>dialog.current?.showModal()} aria-label={'Enlarge '+view.label+' chart'}><img src={file(view.id,'webp')} loading="lazy" decoding="async" alt={view.label+'. '+view.caption}/></button>}
    </div>
    <div className="figure-actions"><button type="button" onClick={()=>setPlaying(v=>!v)}>{playing?'Show still':'▷ Replay chart'}</button><button type="button" onClick={()=>dialog.current?.showModal()}>Enlarge</button><a href={nasdaqOpenVideo.url+'&t='+view.start+'s'}>Watch at {stamp} ↗</a></div>
    <figcaption>{view.caption}</figcaption>
    {ids.length > 1 && <noscript>{ids.filter(i=>i!==ids[0]).map(i=><figure key={i}><img src={file(scenes[i].id,'webp')} loading="lazy" alt={scenes[i].label}/><figcaption>{scenes[i].caption}</figcaption></figure>)}</noscript>}
    <dialog ref={dialog} className="figure-dialog" onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}><div><header><strong>{view.label}</strong><button type="button" onClick={()=>dialog.current?.close()}>Close ×</button></header><div className="zoom-scroll"><img src={file(view.id,'webp')} loading="lazy" alt={view.caption}/></div><p>{view.caption}</p></div></dialog>
  </figure>
}
