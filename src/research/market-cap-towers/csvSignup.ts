// Same Kit list and expiry as the TNI newsletter popup. Never persist an email.
const key = 'tni-newsletter-subscribed-until'
const day = 86400000
export const kitAction = 'https://app.kit.com/forms/10046716/subscriptions'

export function subscribed() {
  try {
    const until = localStorage.getItem(key)
    if (until) return Number(until) > Date.now()
    // A short pause used to indicate a dismissed popup, not a subscription.
    const prior = Number(localStorage.getItem('tni-newsletter-pause-until'))
    return Number.isFinite(prior) && prior > Date.now() + 7 * day
  } catch { return false }
}

type Signup = {state:'accepted'} | {state:'verify', url:string} | {state:'error', message:string}
export async function subscribeForCsv(address:string, host:string, signal:AbortSignal):Promise<Signup> {
  const data = new FormData()
  data.set('email_address', address.trim())
  data.set('host', host)
  const unconfirmed: Signup = {state:'error', message:'We couldn’t confirm your signup. Please check your connection and try again.'}
  try {
    const response = await fetch(kitAction, {
      method:'POST', headers:{Accept:'application/json'}, body:data,
      credentials:'omit', referrerPolicy:'origin', signal,
    })
    if (response.status === 429) return {state:'error',message:'Too many attempts. Please try again later.'}
    if ([400,422].includes(response.status)) return {state:'error',message:'Please check your email address and try again.'}
    if (!response.ok) return unconfirmed
    const result = await response.json()
    if (result.status === 'quarantined' || result.consent?.enabled) {
      const url = new URL(result.consent?.enabled ? result.consent.url : result.url)
      if (url.protocol !== 'https:' || url.username || url.password || !/(^|\.)(kit|convertkit)\.com$/.test(url.hostname)) return unconfirmed
      return {state:'verify', url:url.href}
    }
    if (result.status !== 'success' || signal.aborted) return unconfirmed
    try { localStorage.setItem(key, String(Date.now() + 365 * day)) } catch { /* Allow this page only. */ }
    return {state:'accepted'}
  } catch { return unconfirmed }
}
