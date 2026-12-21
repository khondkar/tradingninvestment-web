import { prepareTrial } from './trialFrame.js'

// Loaded once on each published page. Account trials use their own endpoint.
(() => {
  const template = document.getElementById('tni-email-dialog-template')
  if (!template) return
  const kitAction = 'https://app.kit.com/forms/10046716/subscriptions'
  const market = template.content.querySelector('[data-market]').dataset.market
  const report = '/data/tni-recovery-report.html?asset=' + encodeURIComponent(market)
  const compact = window.matchMedia('(max-width: 900px)')
  const subscriberKey = 'tni-newsletter-subscribed-until'
  const day = 86400000
  const inFlight = new WeakSet()
  const started = new WeakSet()
  const fallback = new WeakSet()
  const offers = new WeakMap()
  let slide, priorFocus, timer
  let seen = false
  let visibleAt = document.hidden ? null : performance.now()
  let elapsed = 0

  function track(step, placement = 'popup', reason) {
    const params = { placement, offer: 'recovery_report', market, ...(reason ? { reason } : {}) }
    const event = 'newsletter_' + step
    if (typeof window.gtag === 'function') window.gtag('event', event, params)
    else (window.dataLayer ??= []).push({ event, ...params })
  }

  function subscribed() {
    try {
      const until = localStorage.getItem(subscriberKey)
      if (until) return Number(until) > Date.now()
      // Earlier releases used the same setting for a 7-day dismissal and
      // a year after Kit acceptance. Only the longer pause identifies a signup.
      const prior = Number(localStorage.getItem('tni-newsletter-pause-until'))
      if (prior <= Date.now() + 7 * day || !Number.isFinite(prior)) return false
      try { localStorage.setItem(subscriberKey, String(prior)) } catch { /* Read-only storage. */ }
      return true
    } catch { return false }
  }

  function rememberSignup() {
    seen = true
    try {
      localStorage.setItem(subscriberKey, String(Date.now() + 365 * day))
    } catch { /* Storage can be disabled. */ }
  }

  function removeSlide(dismissed = false) {
    if (!slide) return
    if (dismissed) track('dismiss')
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
    const competing = inView('tni-sitewide-email') ||
      document.querySelector('dialog[open], [aria-modal="true"], #study-video[data-in-view]') ||
      document.fullscreenElement
    if (slide) {
      if (competing && !slide.contains(document.activeElement) && !slide.querySelector('[aria-busy="true"], .tni-lab-offer:not([hidden])')) {
        removeSlide()
      }
      return
    }
    // Each loaded page gets one invitation, even on short pages. Changing
    // chart tabs, scrolling or returning to this document doesn't restart it.
    if (seen || document.hidden || visibleAt === null || subscribed()) return
    const wait = 20000 - elapsed - (performance.now() - visibleAt)
    if (wait > 0 || competing || document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')) {
      timer = setTimeout(check, wait > 0 ? wait : 1500)
      return
    }
    slide = template.content.firstElementChild.cloneNode(true)
    const teaser = slide.querySelector('.tni-kit-teaser')
    const details = slide.querySelector('#tni-kit-details')
    const folded = compact.matches || window.scrollY < 320 || inView('start-trial') ||
      !!document.querySelector('.tq-board:hover')
    teaser.hidden = !folded
    details.hidden = folded
    if (folded) {
      slide.setAttribute('aria-label', 'Free recovery report')
      slide.removeAttribute('aria-labelledby')
    }
    teaser.addEventListener('click', () => {
      teaser.setAttribute('aria-expanded', 'true')
      teaser.hidden = true
      details.hidden = false
      slide.removeAttribute('aria-label')
      slide.setAttribute('aria-labelledby', 'tni-kit-heading')
      slide.querySelector('input').focus({ preventScroll: true })
      track('expand')
      track('view')
    })
    slide.querySelector('.tni-kit-close').addEventListener('click', () => removeSlide(true))
    slide.addEventListener('focusin', event => {
      if (event.relatedTarget instanceof HTMLElement && !slide.contains(event.relatedTarget)) {
        priorFocus = event.relatedTarget
      }
    })
    document.body.appendChild(slide)
    seen = true
    track(folded ? 'teaser_view' : 'view')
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

  function showReport(box, where) {
    const link = nextStep(box, 'Open my recovery report →', report)
    link.target = '_blank'
    link.rel = 'noopener'
    link.addEventListener('click', () => track('report_open', where))
    const files = document.createElement('div')
    files.className = 'tni-files'
    for (const [text, path, kind] of [
      ['Drawdowns CSV', '/data/tni-drawdowns.csv', 'drawdowns'],
      ['Annual returns CSV', '/data/tni-annual-price-returns.csv', 'annual_returns'],
    ]) {
      const file = document.createElement('a')
      file.textContent = text
      file.href = path
      file.download = ''
      file.addEventListener('click', () => track('download_click', where, kind))
      files.appendChild(file)
    }
    box.appendChild(files)
  }

  async function subscribe(form, where) {
    const box = responseBox(form)
    const submit = form.querySelector('button[type="submit"]')
    const email = form.elements.namedItem('email_address')
    const original = submit.textContent
    const data = new FormData(form)
    const address = email.value.trim()
    data.set('email_address', address)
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
        verify.addEventListener('click', () => track('verification_click', where))
        showReport(box, where)
        return
      }
      if (result.status !== 'success') throw new Error('No confirmation')
      rememberSignup()
      track('accepted', where)
      form.hidden = true
      form.reset()
      if (where === 'popup' && slide?.contains(form)) {
        slide.querySelector('h2').textContent = 'Your recovery report is ready'
        for (const el of slide.querySelectorAll('.tni-kit-coverage,.tni-kit-pitch,.tni-kit-basis,small')) el.hidden = true
      } else if (where === 'footer') {
        removeSlide()
      }
      box.textContent = 'Check your inbox for any confirmation email from TNI.'
      showReport(box, where)
      // Newsletter readers choose whether to share their email with Prediction Lab.
      const trial = document.createElement('button')
      trial.className = 'tni-optional-trial'
      trial.type = 'button'
      trial.textContent = 'Optional · Try Prediction Lab →'
      trial.addEventListener('click', () => {
        trial.remove()
        track('trial_click', where)
        prepareOffer(form, where).show(address)
      }, { once: true })
      box.appendChild(trial)
      box.focus({ preventScroll: true })
    } catch {
      // No automatic second POST if Kit received the first one but the response was lost.
      fallback.add(form)
      track('error', where, 'unconfirmed')
      box.textContent = 'We couldn’t confirm your signup. Check your inbox or try again directly with Kit.'
      showReport(box, where)
    } finally {
      clearTimeout(timeout)
      inFlight.delete(form)
      submit.disabled = false
      email.readOnly = false
      form.removeAttribute('aria-busy')
      submit.textContent = fallback.has(form) ? 'Try again on Kit ↗' : original
    }
  }

  // A reader has opened the article's dedicated Kit signup dialog.
  document.addEventListener('tni:csv-signup', () => {
    seen = true
    clearTimeout(timer)
    removeSlide()
  })
  document.addEventListener('input', event => {
    const form = event.target.form
    const where = placement(form)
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
  document.addEventListener('visibilitychange', () => {
    if (visibleAt !== null) elapsed += performance.now() - visibleAt
    visibleAt = document.hidden ? null : performance.now()
    check()
  })
  const footer = document.getElementById('tni-sitewide-email')
  if (footer && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .4)) {
        track('view', 'footer')
        observer.disconnect()
      }
    }, { threshold: .4 })
    observer.observe(footer)
  }
  window.addEventListener('pageshow', check)
  window.addEventListener('scroll', check, { passive: true })
  check()
})()
