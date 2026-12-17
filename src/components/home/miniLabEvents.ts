export function track(name: string, ticker: string) {
  const w = window as Window & {
    gtag?: (...args: unknown[]) => void
    dataLayer?: Record<string, unknown>[]
  }
  const params = { ticker, source: 'homepage_mini_lab' }
  if (w.gtag) w.gtag('event', name, params)
  else (w.dataLayer ??= []).push({ event: name, ...params })
}

// This is the request step only. Activation happens in the app after password setup.
export function trialEvent(action: string, placement = 'hero') {
  const w = window as Window & {
    gtag?: (...args: unknown[]) => void
    dataLayer?: Record<string, string>[]
  }
  const params = { placement, design: 'email_only_trial' }
  if (w.gtag) w.gtag('event', action, params)
  else (w.dataLayer ??= []).push({ event: action, ...params })
}
