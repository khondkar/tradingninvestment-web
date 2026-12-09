import { marketCapPublication } from './publication'
import { copyChartEmbed } from './copyChartEmbed'

export function ChartEmbed({ year, date, image }: { year: number; date: string; image: string }) {
  const origin = 'https://tradingninvestment.com'
  const source = origin + marketCapPublication.path + '#year-' + year
  const title = 'Top 10 U.S. companies by market cap, ' + date
  const code = `<figure style="margin:0;max-width:1536px">
  <a href="${source}">
    <img src="${origin}${image}" alt="${title}" width="1536" height="720" loading="lazy" style="display:block;width:100%;height:auto">
  </a>
  <figcaption>${title} · <a href="${source}">TNI Market Intelligence</a></figcaption>
</figure>`

  return <details className="tower-embed">
    <summary aria-label={'Embed the ' + year + ' chart'}>Embed chart</summary>
    <div className="tower-embed-panel">
      <label htmlFor={'embed-code-' + year}>Paste this HTML into your website to show the {year} chart.</label>
      <textarea id={'embed-code-' + year} readOnly spellCheck={false} rows={4} value={code} />
      <button type="button" onClick={event => void copyChartEmbed(event.currentTarget)}>Copy code</button>
      <span role="status" aria-live="polite" />
    </div>
  </details>
}
