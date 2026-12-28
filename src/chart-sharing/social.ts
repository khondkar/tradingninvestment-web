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

// X's web intent cannot attach a File. For PNG posts leave the URL out so
// X won't substitute the article's social card for the selected view.
export function xImageComposer(title: string) {
  const destination = new URL('https://x.com/intent/tweet')
  const text = Array.from(title.replace(/\s+/g, ' ').trim())
  destination.searchParams.set('text', text.length > 120 ? text.slice(0, 119).join('') + '…' : text.join(''))
  return destination
}

// Keep the full chart URL (including the chosen session, filters and section)
// inside a single query parameter of the platform's composer.
export function chartShareUrl(network: ChartNetwork, {title, url}: {title: string; url: string}) {
  const destination = network === 'X' ? xImageComposer(title) : new URL({
    LinkedIn: 'https://www.linkedin.com/sharing/share-offsite/',
    Facebook: 'https://www.facebook.com/sharer/sharer.php',
  }[network])
  destination.searchParams.set(network === 'Facebook' ? 'u' : 'url', url)
  return destination.href
}
