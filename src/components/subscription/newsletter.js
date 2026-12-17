import { prepareTrial } from './trialFrame.js'

// Loaded once on each published page. Account trials use their own endpoint.
(() => {
  const template = document.getElementById('tni-email-dialog-template')
  if (!template) return
  const kitAction = 'https://app.kit.com/forms/10046716/subscriptions'
  const download = '/data/tni-annual-price-returns.csv'
  const shownKey = 'tni-newsletter-view'
  const pauseKey = 'tni-newsletter-pause-until'
  const day = 86400000
  const inFlight = new WeakSet()
  const started = new WeakSet()
  const fallback = new WeakSet()
  const offers = new WeakMap()
  let slide, priorFocus, timer
  let seen = false

  function track(step, placement = 'popup', reason) {
    const params = { placement, offer: 'annual_returns', ...(reason ? { reason } : {}) }
    const event = 'newsletter_' + step
    if (typeof window.gtag === 'function') window.gtag('event', event, params)
    else (window.dataLayer ??= []).push({ event, ...params })
  }

  function paused() {
    if (seen) return true
    try {
      return !!sessionStorage.getItem(shownKey) || Number(localStorage.getItem(pauseKey)) > Date.now()
    } catch { return false }
  }

  function pause(days) {
    seen = true
    try {
      const until = Math.max(Number(localStorage.getItem(pauseKey)) || 0, Date.now() + days * day)
      localStorage.setItem(pauseKey, String(until))
    } catch { /* Storage can be disabled. */ }
  }

  function removeSlide(dismissed = false) {
    if (!slide) return
    if (dismissed) {
      pause(7)
      track('dismiss')
    }
    const restore = slide.contains(document.activeElement)
    offers.get(slide.querySelector('form'))?.destroy()
    slide.remove()
    slide = null
    if (restore && priorFocus?.isConnected) priorFocus.focus({ preventScroll: true })
    priorFocus = null
  }

  function inView(id) {
    const rect = document.getElementById(id)?.getBoundingClientRect()
    return rect && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight
  }

  function check() {
    clearTimeout(timer)
    const competing = inView('start-trial') || inView('tni-sitewide-email') ||
      document.querySelector('dialog[open], [aria-modal="true"], #study-video[data-in-view]') ||
      document.fullscreenElement
    if (slide) {
      if (competing && !slide.contains(document.activeElement) && !slide.querySelector('[aria-busy="true"], .tni-lab-offer:not([hidden])')) {
        removeSlide()
      }
      return
    }
    if (paused() || document.hidden) return
    const delay = window.scrollY >= 160 ? 8000 : 18000
    const wait = delay - performance.now()
    if (wait > 0 || competing || document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')) {
      timer = setTimeout(check, wait > 0 ? wait : 1500)
      return
    }
    slide = template.content.firstElementChild.cloneNode(true)
    slide.querySelector('.tni-kit-close').addEventListener('click', () => removeSlide(true))
    slide.addEventListener('focusin', event => {
      if (event.relatedTarget instanceof HTMLElement && !slide.contains(event.relatedTarget)) {
        priorFocus = event.relatedTarget
      }
    })
    document.body.appendChild(slide)
    seen = true
    try { sessionStorage.setItem(shownKey, '1') } catch { /* Session only. */ }
    track('view')
  }

  function placement(form) {
    if (!(form instanceof HTMLFormElement) || form.action !== kitAction) return
    if (slide?.contains(form)) return 'popup'
    if (form.closest('#tni-sitewide-email')) return 'footer'
  }

  function responseBox(form) {
    let box = form.parentElement.querySelector('.tni-news-response')
    if (!box) {
      box = document.createElement('div')
      box.className = 'tni-news-response'
      box.setAttribute('role', 'status')
      box.tabIndex = -1
      form.after(box)
    }
    return box
  }

  function nextStep(box, label, url) {
    const link = document.createElement('a')
    link.className = 'tni-news-next'
    link.textContent = label
    link.href = url
    box.appendChild(link)
    return link
  }

  function verificationURL(value) {
    try {
      const url = new URL(value)
      if (url.protocol === 'https:' && !url.username && !url.password &&
          /(^|\.)(kit|convertkit)\.com$/.test(url.hostname)) return url.href
    } catch { /* Use the original Kit form if a challenge cannot be opened. */ }
  }

  function prepareOffer(form, where) {
    if (offers.has(form)) return offers.get(form)
    const offer = document.createElement('div')
    offer.className = 'tni-lab-offer'
    offer.hidden = true
    const host = document.createElement('div')
    const skip = document.createElement('button')
    skip.type = 'button'
    skip.textContent = 'Skip account setup'
    offer.append(host, skip)
    const box = responseBox(form)
    box.after(offer)
    function close() {
      offers.get(form)?.destroy()
      offers.delete(form)
      box.focus({ preventScroll: true })
    }
    skip.onclick = close
    const panel = prepareTrial(host, null, step => track(step, where))
    const entry = {
      show(address) {
        offer.hidden = false
        panel.open(address)
      },
      destroy() {
        panel.destroy()
        offer.remove()
      },
    }
    offers.set(form, entry)
    return entry
  }

  async function subscribe(form, where) {
    const box = responseBox(form)
    const submit = form.querySelector('button[type="submit"]')
    const email = form.elements.namedItem('email_address')
    const original = submit.textContent
    const data = new FormData(form)
    // A slow newsletter provider must never delay the optional password offer.
    prepareOffer(form, where).show(email.value.trim())
    if (where === 'popup') {
      slide.querySelector('.tni-kit-coverage').hidden = true
      slide.querySelector('.tni-kit-pitch').hidden = true
    }
    data.set('host', location.origin + location.pathname)
    inFlight.add(form)
    submit.disabled = true
    email.readOnly = true
    form.setAttribute('aria-busy', 'true')
    submit.textContent = 'Subscribing…'
    box.replaceChildren()
    track('submit', where)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
      const response = await fetch(kitAction, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
        credentials: 'omit',
        referrerPolicy: 'origin',
        signal: controller.signal,
      })
      if (response.status === 429) {
        box.textContent = 'Too many attempts. Please try again later.'
        track('error', where, 'limited')
        return
      }
      if (response.status === 400 || response.status === 422) {
        box.textContent = 'Kit couldn’t accept this address. Check it and try again.'
        track('error', where, 'invalid')
        return
      }
      if (!response.ok) throw new Error('Request failed')
      const result = await response.json()
      if (result.status === 'quarantined' || result.consent?.enabled) {
        const url = verificationURL(result.consent?.enabled ? result.consent.url : result.url)
        if (!url) throw new Error('Verification unavailable')
        track('verification', where)
        box.textContent = 'Kit needs one more step to finish your signup.'
        const verify = nextStep(box, 'Continue with Kit ↗', url)
        verify.rel = 'noopener noreferrer'
        verify.target = '_blank'
        return
      }
      if (result.status !== 'success') throw new Error('No confirmation')
      pause(365)
      track('accepted', where)
      form.hidden = true
      form.reset()
      if (where === 'popup' && slide?.contains(form)) {
        slide.querySelector('h2').textContent = 'Your returns table is ready'
        slide.querySelector('.tni-kit-pitch').hidden = true
      }
      box.textContent = ''
      const link = nextStep(box, 'Download the CSV ↓', download)
      link.download = 'TNI-annual-price-returns.csv'
      link.addEventListener('click', () => track('download_click', where))
    } catch {
      // No automatic second POST if Kit received the first one but the response was lost.
      fallback.add(form)
      track('error', where, 'unconfirmed')
      box.textContent = 'We couldn’t confirm your signup. Check your inbox or try again directly with Kit.'
      nextStep(box, 'Download the returns table', download).download = 'TNI-annual-price-returns.csv'
    } finally {
      clearTimeout(timeout)
      inFlight.delete(form)
      submit.disabled = false
      email.readOnly = false
      form.removeAttribute('aria-busy')
      submit.textContent = fallback.has(form) ? 'Try again on Kit ↗' : original
    }
  }

  document.addEventListener('focusin', event => {
    const form = event.target.form
    const where = placement(form)
    if (where && !fallback.has(form)) prepareOffer(form, where)
  })
  document.addEventListener('input', event => {
    const form = event.target.form
    const where = placement(form)
    if (where && form.parentElement.querySelector('.tni-lab-offer:not([hidden])')) {
      // A rejected newsletter address may be edited and submitted again.
      offers.get(form)?.destroy()
      offers.delete(form)
    }
    if (where && !started.has(form)) {
      started.add(form)
      track('start', where)
    }
  })
  document.addEventListener('submit', event => {
    const form = event.target
    const where = placement(form)
    if (!where || event.defaultPrevented) return
    if (fallback.has(form)) {
      track('fallback', where)
      return
    }
    event.preventDefault()
    if (!inFlight.has(form)) void subscribe(form, where)
  })
  document.addEventListener('keydown', event => {
    if (!event.defaultPrevented && event.key === 'Escape') removeSlide(true)
  })
  document.addEventListener('visibilitychange', check)
  window.addEventListener('pageshow', check)
  window.addEventListener('scroll', check, { passive: true })
  check()
})()
