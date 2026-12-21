import { readFile, writeFile, readdir } from 'node:fs/promises'
import path from 'node:path'

const popup = await readFile(
  'src/components/subscription/TniKitSubscriptionPopup.html', 'utf8'
)
const action = popup.match(
  /action=["'](https:\/\/app\.kit\.com\/forms\/\d+\/subscriptions)["']/
)?.[1]

if (!action || !/name=["']email_address["']/.test(popup)) {
  throw Error('Could not verify the existing TNI Kit form.')
}

const marker = 'id="tni-sitewide-email"'
const signup = `
<aside ${marker} aria-label="Email newsletter" data-tni-footer="research"
  style="background:#102c39;color:white;padding:28px clamp(18px,5vw,72px);font:16px/1.5 system-ui">
  <div style="max-width:1100px;margin:auto">
    <strong style="font-size:22px">How long would your money take to recover?</strong>
    <p>Try your own investment amount across 10 stocks, ETFs and indexes. Subscribe for free TNI backtests by email and open the interactive recovery report now. Unsubscribe anytime.</p>
    <form action="${action}" method="post" target="_blank" rel="noopener"
      style="display:flex;flex-wrap:wrap;gap:8px">
      <input type="email" name="email_address" autocomplete="email"
        aria-label="Email address" placeholder="Your email address" required
        style="box-sizing:border-box;max-width:100%;padding:12px;border:1px solid #abc;border-radius:6px;font:inherit">
      <button type="submit"
        style="padding:12px 20px;border:0;border-radius:6px;background:#9debd7;color:#102c39;font:inherit;font-weight:700;cursor:pointer">
        Get the free report →
      </button>
    </form>
  </div>
</aside>`

let checked = 0
async function visit(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!['assets', 'embed'].includes(entry.name)) await visit(file)
      continue
    }
    if (!entry.name.endsWith('.html')) continue
    let html = await readFile(file, 'utf8')
    if (!/<\/body>/i.test(html) ||
        /<meta[^>]+http-equiv=["']?refresh/i.test(html)) continue
    if (html.includes('<aside '+marker)) {
      html = html.replace(/<aside id="tni-sitewide-email"[\s\S]*?<\/aside>/i, () => signup.trim())
      await writeFile(file, html)
    } else if (!html.includes(marker)) {
      html = html.replace(/<\/body>/i, () => signup + '\n</body>')
      await writeFile(file, html)
    }
    if (html.split(marker).length !== 2) {
      throw Error(`Duplicate newsletter section in ${file}`)
    }
    checked++
  }
}

await visit('dist')
if (!checked) throw Error('No built HTML pages found.')
console.log(`Verified one newsletter section on ${checked} pages. Form: ${action}`)
