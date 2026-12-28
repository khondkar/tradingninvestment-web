// Keep article bundles small. Only the build loads the full research registry.
export function holdingStudies(items, peers, now = Date.now()) {
  const published = items.filter(item => item.symbol &&
    (!item.publishedAt || Date.parse(item.publishedAt) <= now))
  const peerNames = new Map(peers.map(p => [p.ticker, p.name]))
  const directory = new Map()
  function add(symbol, name, type, item, comparison = false) {
    const key = symbol.toUpperCase().replaceAll('-', '.')
    if (!name || !item.title || !/^\/[a-z0-9./_-]+\/$/i.test(item.path)) {
      throw new Error('Invalid research listing for ' + symbol)
    }
    if (!directory.has(key)) directory.set(key, {symbol, name, type, comparison, articles: []})
    const entry = directory.get(key)
    if (!entry.articles.some(a => a.path === item.path)) {
      entry.articles.push({path: item.path, title: item.title})
    }
  }
  // Prefer a dedicated performance article to a topical study or comparison.
  const eligible = published.filter(i => !i.categories.includes('index') &&
    (i.categories.includes('stock') || i.categories.includes('etf')))
  eligible.sort((a,b) => Number(b.kind === 'annual') - Number(a.kind === 'annual'))
  for (const item of eligible) {
    const name = item.symbol === 'SNXX' ? 'Tradr 2X Long SNDK Daily ETF' : item.name
    add(item.symbol, name, item.categories.includes('stock') ? 'Stock' : 'ETF', item)
  }
  for (const item of eligible) {
    for (const symbol of item.additionalEtfSymbols ?? []) {
      const name = directory.get(symbol)?.name ?? peerNames.get(symbol)
      add(symbol, name, 'ETF', item, true)
    }
  }
  return [...directory.values()].sort((a,b) => a.symbol.localeCompare(b.symbol, 'en'))
}
