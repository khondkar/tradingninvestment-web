import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const analytics = /<script id="tni-analytics">[\s\S]*?<\/script>/
const canonical = readFileSync(path.join(root, 'index.html'), 'utf8').match(analytics)?.[0]
const referral = readFileSync(new URL('./ai-referral.js', import.meta.url), 'utf8')
const pages = new Set([
  'stock-market-today/', 'stock-market-today/market-sentiment/',
  'stock-market-today/sector-health/', 'stock-market-today/heatmap/',
  'stock-market-breadth-today/', 'average-stock-market-return/',
  '100-years-dow-jones-industrial-average-djia-events-history-chart/'
])

// Generated documents can bypass the main app's <head>. Run after static generation.
export function installReferrals(dist) {
  if (!canonical) throw Error('Missing production analytics initializer')
  let count = 0
  for (const entry of readdirSync(dist, {recursive: true})) {
    const route = entry.replaceAll('\\','/')
    if (!/(^|\/)index\.html$/.test(route) || /(^|\/)(embed|embeds|preview|sentiment-demo)(\/|$)/.test(route)) continue
    const file = path.join(dist,entry)
    const before = readFileSync(file,'utf8')
    if (before.includes('id="tni-ai-referral"')) continue
    let html = before
    if (!analytics.test(html) && pages.has(route.slice(0,-10))) {
      if (/googletagmanager\.com|\bgtag\(/.test(html)) throw Error('Review existing analytics in '+route)
      html = html.replace('</head>', () => canonical+'\n</head>')
    }
    if (!analytics.test(html)) continue
    html = html.replace(analytics, snippet => {
      // Strip calculator parameters from the automatically generated initial page view as well.
      const safe = snippet.replace("window.gtag('config', id);",
        "window.gtag('config', id, new URLSearchParams(location.search).has('amount') ? {page_location: location.origin + location.pathname} : {});")
      return safe+'\n<script id="tni-ai-referral">\n'+referral+'\n</script>'
    })
    writeFileSync(file,html)
    count++
  }
  return count
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const count = installReferrals(path.resolve(process.argv[2] || path.join(root, 'dist')))
  console.log('Installed AI referral attribution on '+count+' pages.')
}
