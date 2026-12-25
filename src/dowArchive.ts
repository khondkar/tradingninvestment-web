// Legacy WordPress post and media IDs from the saved editions of the Dow article.
export const dowPath = '/100-years-dow-jones-industrial-average-djia-events-history-chart/'
const media = new Map<string, string>([
  ['266', 'attachment_266'], ['692', 'original-page-2'], ['700', 'dow-1941'],
  ['693', 'dow-1961'], ['705', 'original-page-3'], ['706', 'dow-1991'],
  ['769', 'dow-2001'], ['1057', 'original-page-4'], ['1297', 'attachment_1297']
])

export function dowQueryTarget(pathname: string, search: string) {
  if (!search || (pathname !== '/' && pathname !== '/index.php' && pathname !== dowPath)) return
  const query = new URLSearchParams(search)
  const id = query.get('attachment_id') ?? query.get('p')
  if (!id) return
  if (id === '249') {
    const page = query.get('page')
    return dowPath + (page && /^[234]$/.test(page) ? '#original-page-' + page : '')
  }
  const anchor = media.get(id)
  if (anchor) return dowPath + '#' + anchor
}

// Only restore known archive sections and chart names, never unrelated URLs.
export const dowArchiveLinks = new Map<string, string>([
  ['2','original-page-2'], ['3','original-page-3'], ['4','original-page-4'],
  ['dow-jones-history-1920-to-1940-r43','original-page-2'],
  ['dow-jones-history-1920-to-1940','original-page-2'],
  ['dow-jones-history-1941-to-1960','dow-1941'],
  ['dow-jones-industrial-average-history-chart-1961-to-1980','dow-1961'],
  ['dow-jones-industrial-average-history-chart-1981-to-1990','original-page-3'],
  ['dow-jones-industrial-average-history-chart-1991-to-2000','dow-1991'],
  ['dow-jones-chart-2001-2010','dow-2001'],
  ['dow-jones-chart-2011-to-2015','original-page-4'],
  ['dow-jones-inustrial-average-chart-2011-2016-com','dow-original-2011-2016'],
  ['dow-jones-inustrial-average-chart-100-years','attachment_1297'],
  ['dow-jones-industrial-average-history-chart','attachment_266']
])
