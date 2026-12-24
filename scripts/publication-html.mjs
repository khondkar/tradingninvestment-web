const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function researchChartImage(publisher, src, name, caption, width, height) {
  const url = new URL(src, publisher.url).href
  // TNI publishes the reuse terms and licensing contact on the same page.
  const license = new URL('/research-license/', publisher.url).href
  return {
    '@type': 'ImageObject', url, contentUrl: url, name, caption, width, height,
    creditText: 'TradingNInvestment Research', creator: publisher,
    copyrightNotice: 'Copyright © TradingNInvestment. All rights reserved.',
    license, acquireLicensePage: license,
  }
}

export function applySocialImage(html, image, alt = '', metadata = {}) {
  if (!html.includes('</head>')) throw new Error('Missing document head')
  // Remove only image-related social metadata; retain all unrelated metadata.
  html = html.replace(/<meta\b[^>]*>/gi, (tag) => /\b(?:property|name)\s*=\s*["'](?:og:image(?::[^"']*)?|twitter:image(?::[^"']*)?|twitter:card)["']/i.test(tag) ? '' : tag)
  // Put the verified image near the start of the head, ahead of inline styles.
  const tags = [`<meta property="og:image" content="${escape(image)}" />`]
  if (metadata.width && metadata.height) {
    tags.push(`<meta property="og:image:width" content="${metadata.width}" />`,
      `<meta property="og:image:height" content="${metadata.height}" />`)
  }
  if (metadata.format === 'png') tags.push('<meta property="og:image:type" content="image/png" />')
  if (alt) tags.push(`<meta property="og:image:alt" content="${escape(alt)}" />`)
  tags.push('<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:image" content="${escape(image)}" />`)
  if (alt) tags.push(`<meta name="twitter:image:alt" content="${escape(alt)}" />`)
  const insert = /<title\b[^>]*>[\s\S]*?<\/title>/i
  const social = tags.join('\n') + '\n'
  return insert.test(html) ? html.replace(insert, title => title + '\n' + social)
    : html.replace('</head>', () => social + '</head>')
}

// The publication pass sees the final server-rendered H1 and byline. Only use
// this fallback for published articles whose own template supplies no schema.
function articleFromPage(html, image, item) {
  const origin = 'https://tradingninvestment.com'
  const url = origin + item.path
  const plain = text => text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/&(amp|quot|lt|gt|#0*39|apos|nbsp);/g, (_,key) =>
      ({amp:'&',quot:'"',lt:'<',gt:'>',nbsp:' '})[key] ?? "'")
  const body = html.split('</head>')[1] ?? ''
  const title = body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)
  const byline = body.match(/<a\b(?=[^>]*\brel="author")(?=[^>]*\bhref="(\/about\/[^"]*)")[^>]*>([^<]+)<\/a>/i)
  if (!title || !byline || !plain(title[1]) || !plain(byline[2]) ||
      !html.match(/<link\b[^>]*rel="canonical"[^>]*>/i)?.[0].includes('href="'+url+'"')) {
    throw new Error('Confirm the rendered headline, author and canonical URL for ' + item.path)
  }
  const article = {
    '@context':'https://schema.org', '@type':'Article', '@id':url+'#article',
    url, mainEntityOfPage:{'@type':'WebPage','@id':url},
    headline:plain(title[1]), description:item.description, image,
    author:{'@type':'Person',name:plain(byline[2]),url:origin+byline[1]},
    publisher:{'@type':'Organization',name:'TradingNInvestment',url:origin+'/'},
  }
  const encoded = JSON.stringify(article).replace(/</g,'\\u003c')
  return html.replace('</head>', () => '<script type="application/ld+json">'+encoded+'</script>\n</head>')
}

export function applyArticleImage(html, image, alt = '', metadata = {}, item) {
  html = applySocialImage(html, image, alt, metadata)
  let hasArticle = false
  html = html.replace(/(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi, (all,start,text,end) => {
    const data = JSON.parse(text)
    function visit(value) {
      if (Array.isArray(value)) { value.forEach(visit); return }
      if (!value || typeof value !== 'object') return
      const types = Array.isArray(value['@type']) ? value['@type'] : [value['@type']]
      if (types.some((type) => ['Article','BlogPosting','NewsArticle','ScholarlyArticle','TechArticle','Report'].includes(type))) {
        hasArticle = true
        value.image = image
      }
      if (value['@graph']) visit(value['@graph'])
    }
    visit(data)
    return start + JSON.stringify(data).replace(/</g,'\\u003c') + end
  })
  return item && !hasArticle ? articleFromPage(html, image, item) : html
}
