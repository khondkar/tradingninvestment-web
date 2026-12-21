const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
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

export function applyArticleImage(html, image, alt = '', metadata = {}) {
  html = applySocialImage(html, image, alt, metadata)
  return html.replace(/(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi, (all,start,text,end) => {
    const data = JSON.parse(text)
    function visit(value) {
      if (Array.isArray(value)) { value.forEach(visit); return }
      if (!value || typeof value !== 'object') return
      const types = Array.isArray(value['@type']) ? value['@type'] : [value['@type']]
      if (types.some((type) => ['Article','BlogPosting','NewsArticle','ScholarlyArticle'].includes(type))) value.image = image
      if (value['@graph']) visit(value['@graph'])
    }
    visit(data)
    return start + JSON.stringify(data).replace(/</g,'\\u003c') + end
  })
}
