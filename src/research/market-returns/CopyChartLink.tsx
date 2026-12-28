import { useState } from 'react'

export default function CopyChartLink({ href }: { href: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    const url = new URL(href)
    if (['localhost', '127.0.0.1'].includes(location.hostname) && location.pathname === url.pathname) {
      url.protocol = location.protocol
      url.host = location.host
    }
    try {
      await navigator.clipboard.writeText(url.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy this chart link', url.href)
    }
  }
  return <button type="button" aria-live="polite" onClick={copy} title="Copy a link with these settings">{copied ? 'Copied' : 'Copy link'}</button>
}
