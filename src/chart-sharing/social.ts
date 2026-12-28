export const chartNetworks = ['LinkedIn', 'X', 'Facebook'] as const
export type ChartNetwork = typeof chartNetworks[number]

// Never send a local file path, private query parameters or imported data to a composer.
export function articleUrl(fragment?:string) {
  const url=new URL('https://tradingninvestment.com')
  if (location.protocol==='file:' || location.protocol==='about:') {
    const canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href
    if (canonical?.startsWith(url.origin+'/')) url.pathname=new URL(canonical).pathname
  } else url.pathname=location.pathname
  if(fragment)url.hash=fragment
  return url
}

// Keep the full chart URL (including the chosen session, filters and section)
// inside a single query parameter of the platform's composer.
export function chartShareUrl(network: ChartNetwork, {title, url}: {title: string; url: string}) {
  const destination = new URL({
    LinkedIn: 'https://www.linkedin.com/sharing/share-offsite/',
    X: 'https://x.com/intent/tweet',
    Facebook: 'https://www.facebook.com/sharer/sharer.php',
  }[network])
  if (network === 'X') {
    const text = Array.from(title.replace(/\s+/g, ' ').trim())
    destination.searchParams.set('text', text.length > 120 ? text.slice(0, 119).join('') + '…' : text.join(''))
  }
  destination.searchParams.set(network === 'Facebook' ? 'u' : 'url', url)
  return destination.href
}
