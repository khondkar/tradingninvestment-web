// The Lab owns the password field and session. Only send the address to its
// own frame, never in a URL, an analytics event or a newsletter request.
const origin = 'https://app.tradingninvestment.com'
const signup = origin + '/trial-signup.html'

export function prepareTrial(host, onEdit, track) {
  const frame = document.createElement('iframe')
  frame.title = 'Create your Prediction Lab password'
  frame.referrerPolicy = 'no-referrer'
  frame.style.cssText = 'display:block;width:100%;height:224px;border:none;background:transparent'
  frame.src = signup + '?embed=1'
  const status = document.createElement('div')
  status.setAttribute('role', 'status')
  const edit = document.createElement('button')
  edit.type = 'button'
  edit.textContent = 'Change email'
  edit.onclick = onEdit
  status.append('Opening password setup… ')
  if (onEdit) status.append(edit)
  let ready = false
  let address = ''
  let timeout
  function send() {
    if (ready && address) frame.contentWindow?.postMessage({
      type: 'trial:start', email: address, editInFrame: !onEdit,
    }, origin)
  }
  function receive(event) {
    if (event.origin !== origin || event.source !== frame.contentWindow || !host.isConnected) return
    const { type, height } = event.data || {}
    if (type === 'trial:ready') {
      ready = true
      send()
      return
    }
    if (!address) return
    if (type === 'trial:shown') {
      clearTimeout(timeout)
      status.hidden = true
      frame.style.display = 'block'
      if (Number.isFinite(height)) frame.style.height = Math.min(550, Math.max(120, height)) + 'px'
    }
    if (type === 'trial:edit') onEdit?.()
    if (type === 'trial:error') track('trial_request_error')
    if (type === 'trial:submit') track('trial_request_submit')
    if (type === 'trial:complete') {
      track('trial_request_confirmed')
      window.location.assign(origin + '/prediction-lab')
    }
  }
  window.addEventListener('message', receive)
  frame.style.display = 'none'
  host.replaceChildren(status, frame)
  return {
    open(email) {
      address = email
      timeout = setTimeout(() => {
        const link = document.createElement('a')
        link.href = signup
        link.textContent = 'Open signup in Prediction Lab'
        status.replaceChildren(link)
        if (onEdit) status.append(' · ', edit)
      }, 6500)
      send()
    },
    destroy() {
      address = ''
      clearTimeout(timeout)
      window.removeEventListener('message', receive)
      host.replaceChildren()
    },
  }
}
