export function track(name: string, ticker: string) {
  const w = window as Window & {
    gtag?: (...args: unknown[]) => void
    dataLayer?: Record<string, unknown>[]
  }
  const params = { ticker, source: 'homepage_mini_lab' }
  if (w.gtag) w.gtag('event', name, params)
  else (w.dataLayer ??= []).push({ event: name, ...params })
}

// Only record steps and placement. The app handles all account credentials.
export function trialEvent(action: string, placement = 'hero') {
  const w = window as Window & {
    gtag?: (...args: unknown[]) => void
    dataLayer?: Record<string, string>[]
  }
  const params = { placement, design: 'instant_trial' }
  if (w.gtag) w.gtag('event', action, params)
  else (w.dataLayer ??= []).push({ event: action, ...params })
}
