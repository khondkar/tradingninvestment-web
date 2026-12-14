import { useRef, useState } from 'react'
import type { RollingChart } from './rollingChart'
import { embedInfo } from './rollingEmbed'

export default function EmbedReturns({ chart, pause, demo }: {
  chart: RollingChart
  pause: () => void
  demo: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const [status, setStatus] = useState('')
  const { href, code } = embedInfo(chart)
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setStatus('Embed code copied.')
    } catch {
      field.current?.focus()
      field.current?.select()
      setStatus('Code selected. Use Copy on your device.')
    }
  }
  return <>
    <button type="button" className="mr-embed" aria-haspopup="dialog" onClick={() => {
      pause()
      setStatus('')
      dialog.current?.showModal()
    }}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>Embed
    </button>
    <dialog className="mr-share" ref={dialog} aria-labelledby="mr-share-title">
      <form method="dialog">
        <div><h3 id="mr-share-title">Embed this chart</h3><button aria-label="Close" type="submit">×</button></div>
        <p>Paste this code into an HTML block on your site. Readers can explore other periods starting from {chart.label(chart.index)}.</p>
        {demo && <p className="mr-draft">Preview only. The embed will load after publication.</p>}
        <textarea ref={field} readOnly value={code} onFocus={e => e.target.select()} spellCheck={false}
          rows={5} aria-label="HTML embed code" />
        <div>
          <button className="mr-copy" type="button" onClick={() => void copy()}>Copy code</button>
          {!demo && <a href={href} target="_blank" rel="noopener">Preview chart ↗</a>}
        </div>
        <span role="status">{status}</span>
      </form>
    </dialog>
  </>
}
