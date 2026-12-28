// Inline after TNI's existing, production-only Google Analytics initialization.
(() => {
  const sites = ['https://tradingninvestment.com', 'https://www.tradingninvestment.com']
  if (!sites.includes(location.origin) || window.top !== window || typeof window.gtag !== 'function' || window.tniReferralSent) return
  const providers = {
    chatgpt: ['chatgpt.com', 'chat.openai.com'],
    claude: ['claude.ai'],
    perplexity: ['perplexity.ai'],
    gemini: ['gemini.google.com'],
    copilot: ['copilot.microsoft.com'],
    grok: ['grok.com'],
    deepseek: ['chat.deepseek.com'],
    mistral: ['chat.mistral.ai']
  }
  let referrer = ''
  if (document.referrer) {
    try {
      const url = new URL(document.referrer)
      if (!['https:', 'http:'].includes(url.protocol) || /(^|\.)tradingninvestment\.com$/.test(url.hostname)) return
      referrer = url.hostname
    } catch { return }
  }
  const source = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase()
  const names = Object.keys(providers)
  const observed = names.find(name => providers[name].some(host => referrer === host || referrer.endsWith('.' + host)))
  const tagged = names.find(name => name === source || providers[name].includes(source))
  if (!observed && !tagged) return
  window.tniReferralSent = true
  window.gtag('event', 'ai_referral', {
    ai_source: observed || tagged,
    attribution_method: observed ? 'referrer' : 'utm_source',
    page_location: location.origin + location.pathname,
    page_referrer: referrer ? 'https://' + referrer + '/' : ''
  })
})()
