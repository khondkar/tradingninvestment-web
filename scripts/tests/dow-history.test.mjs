// Run with node --test scripts/tests/dow-history.test.mjs (Node 24).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { writeDowImageSizes } from '../dow-archive-images.ts'
import { dowArchiveLinks, dowQueryTarget } from '../../src/dowArchive.ts'
import { dowRedirect, embedHistory, historyData, renderHistory } from '../dow-history.ts'
import { dowHistoryCard } from '../dow-history-card.ts'
import { decadeImages } from '../dow-story.ts'

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const csv = read('src/data/market/dow/daily.csv')

test('preserve the 31 image sizes referenced by archived Dow articles', async t => {
  const output = await mkdtemp(join(tmpdir(), 'tni-dow-images-'))
  t.after(()=>rm(output, {recursive:true,force:true}))
  const files = await writeDowImageSizes(fileURLToPath(new URL('../../',import.meta.url)), output)
  assert.equal(new Set(files).size,31)
  for (const file of files) {
    const {width,height,format} = await sharp(file).metadata()
    const ext = format === 'jpeg' ? 'jpg' : 'png'
    assert.ok(file.endsWith('-'+width+'x'+height+'.'+ext))
  }
})
const template = read('src/research/dow-history/article.html')
const { years, points } = historyData(csv)
const daily = new Map(points.map(([time, value]) => [new Date(time * 86400000).toISOString().slice(0, 10), value]))

test('the public article contains the charts, reading tables and tools before hydration', async () => {
  const {renderStudy}=await import('../../src/research/dow-history/edition.mjs')
  const {markup}=renderStudy(renderHistory(template,csv))
  // The replay icon is decorative. The brand name is already in adjacent text.
  const replayLogo = /<img\b[^>]*src="\/favicon\.svg"[^>]*>TradingNInvestment/.exec(markup)?.[0]
  assert.ok(replayLogo, 'Expected a branded replay header')
  assert.match(replayLogo, /alt=""/)
  assert.match(replayLogo, /aria-hidden="true"/)
  const chart=markup.indexOf('id="interactive-dow"')
  const tools=markup.indexOf('id="dow-tools"')
  const comparison=markup.indexOf('id="best-days"')
  assert.ok(chart>=0 && chart<tools && tools<comparison)
  const banner=markup.slice(tools,comparison)
  for (const path of ['prediction-lab','live/news','request-access?plan=prediction-lab-trial']) {
    assert.ok(banner.includes('href="https://app.tradingninvestment.com/'+path+'"'))
  }
  assert.equal(markup.match(/class="static-era"/g).length,7)
  assert.equal(markup.match(/<tr data-year=/g).length,years.length)
  assert.ok(markup.includes('id="dow-event-dates"') && markup.includes('id="dow-market-records"'))
  for (const [,id] of dowArchiveLinks) assert.ok(markup.includes('id="'+id+'"'))
  const sitemap=read('public/100-years-dow-jones-industrial-average-djia-events-history-chart/dow-images.xml')
  const paths=[...sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(m=>new URL(m[1]).pathname)
  assert.equal(new Set(paths).size,paths.length)
  for (const path of paths) {
    assert.ok(markup.includes(path)||markup.includes('./charts/'+path.split('/').at(-1)),path)
  }
})

test('the 1919 baseline and corrected year ends carry through to the next year', () => {
  assert.equal(daily.keys().next().value, '1919-12-31')
  for (const [year, level, ret] of [[1920,71.95,'-32.90'], [1921,81.1,'12.72'], [1933,99.90,'66.69'], [1987,1938.83,'2.26']]) {
    const row = years.find(y => y.year === year)
    assert.equal(row.close, level)
    assert.equal(row.pct.toFixed(2), ret)
  }
  for (const [i, row] of years.entries()) {
    assert.equal(row.close, daily.get(row.date))
    assert.equal(row.previous, i ? years[i-1].close : daily.get('1919-12-31'))
  }
})

test('the server table covers the selectable years and every landmark has a close', () => {
  const html = renderHistory(template, csv)
  assert.doesNotMatch(html, /{{(year|stamp|series|rows|blackMonday|pandemicRecovery)}}/)
  assert.equal(html.match(/<tr data-year="/g).length, years.length)
  const events = JSON.parse(html.match(/id="landmarks">([\s\S]*?)<\/script>/)[1])
  assert.ok(events.length >= 32)
  for (const {date} of events) assert.ok(daily.has(date), date)
})

test('changing the starting high distinguishes the November drawdown from December', () => {
  const record = daily.get('2026-08-05')
  const low = daily.get('2026-11-20')
  const close = daily.get('2026-12-11')
  const change = (end, start) => (100 * (end / start - 1)).toFixed(2)
  const period = Array.from(daily).filter(([date]) => date <= '2026-12-11')
  assert.equal(record, Math.max(...period.map(row => row[1])))
  assert.equal(low, Math.min(...period.filter(([date]) => date >= '2026-08-05').map(row => row[1])))
  assert.equal(change(low, record), '-11.41')
  assert.equal(change(low, daily.get('2026-11-04')), '-9.76')
  assert.equal(change(close, record), '-9.85')
  assert.equal(change(close, daily.get('2026-12-02')), '-4.42')
  assert.equal((close - 0.9 * record).toFixed(2), '79.67')
})

test('the December 15 close sets a lower correction low and leaves the YTD return negative', () => {
  const date = '2026-12-15'
  const close = daily.get(date)
  const pct = base => (100 * (close / daily.get(base) - 1)).toFixed(2)
  assert.equal(close, 47713.51)
  assert.equal(Array.from(daily).findLast(([d, price]) => d < date && price < close)[0], '2026-04-07')
  assert.equal((close - daily.get('2026-12-14')).toFixed(2), '-786.04')
  assert.equal((close - daily.get('2026-11-20')).toFixed(2), '-433.82')
  assert.equal(pct('2026-08-05'), '-12.21')
  assert.equal(pct('2026-11-04'), '-10.58')
  assert.equal(pct('2026-12-02'), '-6.91')
  assert.equal(pct('2025-12-31'), '-0.73')
  const events = JSON.parse(template.match(/id="landmarks">([\s\S]*?)<\/script>/)[1])
  assert.ok(events.some(event => event.date === date && event.description.includes('47,713.51')))
})

test('YTD ends at the last scheduled close, including a Friday before a weekend year end', () => {
  const partial = 'Date,Close\n1919-12-31,100\n1920-12-30,120'
  assert.equal(historyData(partial).years.at(-1).partial, true)
  const complete = partial + '\n1920-12-31,121\n1921-12-30,81.10'
  assert.ok(historyData(complete).years.every(row => !row.partial))
  assert.throws(() => historyData(partial + '\n1920-12-30,120'), /Invalid Dow session/)
  assert.throws(() => historyData(partial + '\n1922-12-29,88'), /Missing year/)
})

test('shading uses real, ordered trading sessions and the correct size of move', () => {
  const phases = JSON.parse(template.match(/id="phases">([\s\S]*?)<\/script>/)[1])
  let priorEnd = ''
  for (const [start, end, kind, title] of phases) {
    assert.ok(start >= priorEnd && start < end, title)
    assert.ok(daily.has(start) && daily.has(end), title)
    const move = daily.get(end)/daily.get(start) - 1
    const expected = move >= .2 ? 'bull' : move <= -.2 ? 'bear' : move <= -.1 ? 'correction' : 'neutral'
    assert.equal(kind, expected, title)
    priorEnd = end
  }
  assert.ok(phases.some(([start,end,kind]) => start === '1929-09-03' && end === '1932-07-08' && kind === 'bear'))
  const through = '2026-12-15'
  const period = Array.from(daily).filter(([date]) => date >= '2026-08-05' && date <= through)
  assert.equal(daily.get(through), Math.min(...period.map(row => row[1])))
  assert.ok(phases.some(([start,end,kind]) => start === '2026-08-05' && end === through && kind === 'correction'))
})

test('the October plunge and reopening gain use the previous session', () => {
  const dates = Array.from(daily.keys())
  for (const [date,pct] of [['1929-10-24','-2.09'],['1929-10-28','-12.82'],['1933-03-15','15.34']]) {
    const previous = dates[dates.indexOf(date)-1]
    assert.equal((100 * (daily.get(date) / daily.get(previous)-1)).toFixed(2), pct)
  }
})

test('the separate correction comparison and its shortcuts are absent from the article and embed', () => {
  const article = renderHistory(template, csv)
  for (const html of [article, embedHistory(article), read('src/pages/DowHistoricalArticle.tsx')]) {
    assert.doesNotMatch(html, /#pullback|id="(?:pullback|decline|decline-actions|bases)"|Did the Dow enter a correction|Choose a starting high/)
  }
  assert.match(article, /id="late-2026"/)
  assert.match(article, /id="decade"/)
})

test('the opening leads with the chart and keeps all historical periods and story destinations',()=>{
  const html=renderHistory(template,csv)
  assert.ok(html.indexOf('id="plot"')>=0)
  for(const name of ['dow-guide','dow-credit','dow-insight','dow-links'])
    assert.ok(html.indexOf('class="'+name+'"')>html.indexOf('id="plot"'),name)
  const periods=html.match(/<details class="dow-menu period-menu">([\s\S]*?)<\/details>/)[1]
  assert.equal((periods.match(/data-period="/g)||[]).length,9)
  for(const id of ['from','to','current-period'])assert.ok(periods.includes('id="'+id+'"'))
  const guide=html.match(/<div class="dow-guide">([\s\S]*?)<div class="scope">/)[1]
  const anchors=[...guide.matchAll(/href="#(story-\d{4})"/g)].map(m=>m[1])
  assert.equal(new Set(anchors).size,7)
  for(const id of [...anchors,'annual','decade','original-research','method']) {
    assert.ok(guide.includes('href="#'+id+'"'),id)
    assert.ok(html.includes('id="'+id+'"'),id)
  }
  assert.ok(guide.includes('datetime="'+years.at(-1).date+'"'))
  assert.ok(guide.includes('rel="author">Kamal Khondkar'))
  assert.doesNotMatch(embedHistory(html),/dow-guide|dow-credit|dow-insight|dow-links/)
})

test('embedded charts exclude the article, site utilities and tracking', () => {
  const html = embedHistory(renderHistory(template, csv))
  assert.match(html, /<html lang="en" data-chart-only>/)
  assert.match(html, /name="robots" content="noindex"/)
  const frame = html.slice(html.indexOf('<main class="container" id="history">'),html.indexOf('</main>'))
  for (const id of ['chart','sessions','landmarks','phases','annual']) {
    assert.ok(frame.includes('id="' + id + '"'), id)
  }
  assert.doesNotMatch(html, /googletagmanager|tni-email-dialog|site-search|original-research|chart-sharing.js|<img /)
})

test('the Dow card plots every close since 1920 and keeps both TNI marks', () => {
  const svg = dowHistoryCard(csv, template)
  const path = svg.match(/<polyline points="([^"]+)"/)[1].split(' ')
  assert.equal(path.length, points.length - 1) // omit only the 1919 return baseline
  assert.match(svg, /width="1200" height="630"/)
  assert.ok(svg.includes('1920–' + years.at(-1).year))
  assert.equal(svg.match(/aria-label="TNI"/g).length, 2)
  assert.ok(svg.includes('TradingNInvestment.com'))
  assert.doesNotMatch(svg, /NaN|Infinity|<image\b/)
  const chart = path.map(p => p.split(',').map(Number))
  assert.ok(chart.every(([x], i) => !i || x > chart[i-1][0]))
  const levels = points.slice(1).map(p => p[1])
  const floor = Math.max(...chart.map(p => p[1]))
  assert.equal(chart.findIndex(([,y]) => y === floor), levels.indexOf(Math.min(...levels)))
})

test('the Dow card date, price and return follow the same latest session as the article', () => {
  const sample = csv.trim().split(/\r?\n/).filter(line => line === 'Date,Close' || line.slice(0,10) <= '2026-12-15').join('\n')
  const svg = dowHistoryCard(sample, template)
  for (const value of ['Dec 15, 2026', '47,713.51', '−0.73% YTD']) assert.ok(svg.includes(value))
  const next = dowHistoryCard(sample + '\n2026-12-16,48063.29', template)
  for (const value of ['Dec 16, 2026', '48,063.29', '0.00% YTD']) assert.ok(next.includes(value))
})

test('archived WordPress citations return readers to the right Dow research section',()=>{
  const path='/100-years-dow-jones-industrial-average-djia-events-history-chart/'
  assert.equal(dowQueryTarget('/','?p=249'),path)
  assert.equal(dowQueryTarget('/','?p=249&page=3'),path+'#original-page-3')
  assert.equal(dowQueryTarget('/','?attachment_id=692'),path+'#dow-1920')
  assert.equal(dowQueryTarget('/other/','?p=249'),undefined)
  assert.equal(dowQueryTarget('/','?p=2490'),undefined)
  assert.equal(dowRedirect('not-a-chart'),undefined)
  for (const [slug,anchor] of dowArchiveLinks) {
    assert.equal(template.split('id="'+anchor+'"').length,2)
    assert.ok(dowRedirect(slug).includes('url='+path+'#'+anchor+'"'))
  }
  for(const [,link] of template.matchAll(/href="(\/wp-content\/uploads\/[^"]+)"/g))
    assert.ok(readFileSync(new URL('../../public'+link,import.meta.url)).length>100)
  assert.ok(dowRedirect('dow-jones-history-1920-to-1940-r43').includes('url='+path+'#dow-1920"'))
  for (const [,id] of template.matchAll(/data-chart-anchor="([^"]+)"/g)) {
    assert.equal(template.split('id="'+id+'"').length,2)
  }
  const pages={2:2,3:3,4:4}
  for (const [legacy,page] of Object.entries(pages)){
    const redirect=dowRedirect(legacy)
    const target=path+'#original-page-'+page
    assert.ok(redirect.includes('<link rel="canonical" href="https://tradingninvestment.com'+path+'">'))
    assert.ok(redirect.includes('http-equiv="refresh" content="0; url='+target+'"'))
    assert.ok(redirect.includes('<a href="'+target+'">'))
    assert.equal(template.split('id="original-page-'+page+'"').length,2)
  }
  assert.ok(template.split('id="original-page-2"')[1].split('</section>')[0].includes('Dow-Jones-History-1920-to-1940.jpg'))
  assert.equal(template.match(/href="\/spy-return-drawdown-recovery\/"/g)?.length,1)
  assert.ok(!embedHistory(template).includes('spy-return-drawdown-recovery'))
  const annual = read('src/components/research/DowReturnSections.tsx')
  assert.equal(annual.match(/href="\/spy-return-drawdown-recovery\/"/g)?.length, 1)
  assert.ok(annual.includes('href="/sp-500-returns/"'))
  assert.ok(annual.includes('href="'+path+'"'))
})

test('each cited era offers a different follow-up study without changing the original image link',()=>{
  const studies={
    '1920':'/stock-market-crash-of-1929/',
    '1941':'/sp-500-returns/',
    '1961':'/stock-market-historical-returns/',
    '1981':'/stock-market-correction-myth-and-reality/',
  }
  for(const [start,href] of Object.entries(studies)){
    const section=template.split('id="dow-'+start+'"')[1].split('<h2')[0]
    assert.ok(section.includes('data-chart-anchor="dow-'+start+'"'))
    assert.ok(section.includes('href="'+href+'"'))
    assert.ok(!embedHistory(template).includes(href))
  }
})

test('every archived chart has a local source and reserves space before loading',()=>{
  for (const file of [
    '2016/03/Dow-Jones-Industrial-Average-History-Chart-1961-to-1980.jpg',
    '2015/12/Dow-Jones-History-1920-to-1940-r43.jpg',
    '2016/03/Dow-Jones-History-1941-to-1960-...png',
    '2016/03/Dow-Jones-Industrial-Average-History-Chart-1981-to-1990.jpg',
  ]) {
    const path='/wp-content/uploads/'+file
    assert.ok(template.includes('"'+path+'"'), 'Missing original chart URL '+path)
    assert.ok(readFileSync(new URL('../../public'+path,import.meta.url)).length>100)
  }
  const images=Array.from(template.slice(template.indexOf('id="artwork"')).matchAll(/<img\b[^>]*>/g),m=>m[0])
  assert.ok(images.length>=9)
  for(const tag of images){
    assert.match(tag,/width="[1-9]\d*"/)
    assert.match(tag,/height="[1-9]\d*"/)
    const src=tag.match(/src="(\/[^"]+)"/)[1]
    assert.ok(readFileSync(new URL('../../public'+src,import.meta.url)).length>100)
  }
})

test('the decade story uses the daily closing series and preserves all chart sessions',()=>{
  const heading=template.match(/<h2 id="range-heading">([\s\S]*?)<\/h2>/)[1]
  assert.match(heading,/2021–2026.*2022 bear market.*Dow 50,000/)
  const controls=read('public/100-years-dow-jones-industrial-average-djia-events-history-chart/history.js')
  assert.match(controls,/period:'2001-2010'.*Dot-com crash and 2008 stock market crash/)
  const story=template.split('<!-- visual story -->')[1].split('<!-- end visual story -->')[0]
  for (const [,date] of story.matchAll(/data-dow-session="([^"]+)"/g)) assert.ok(daily.has(date),date)
  const baseline=daily.get('2000-12-29')
  const amount=date=>Math.round(10000*daily.get(date)/baseline).toLocaleString('en-US')
  assert.deepEqual(['2002-10-09','2007-10-09','2009-03-09','2010-12-31'].map(amount),['6,754','13,130','6,069','10,732'])
  assert.equal((100*(daily.get('2010-12-31')/baseline-1)).toFixed(2),'7.32')
  const files=decadeImages(points,read('public/favicon.svg'))
  assert.equal(files.size,14)
  for(const name of ['dow-2001-2010.svg','dow-2001-2010-mobile.svg']){
    const svg=files.get(name)
    assert.ok(story.includes('/'+name+'"'))
    for(const s of ['$6,754','$13,130','$6,069','$10,732','TradingNInvestment'])assert.ok(svg.includes(s))
    assert.ok(svg.includes('>tradingninvestment.com</text>'))
  }
  const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
  const firstAbove=n=>[...daily].find(([,v])=>v>n)[0]
  assert.equal(days(firstAbove(12000),firstAbove(13000)),188)
  assert.equal(days(firstAbove(13000),firstAbove(14000)),85)
  const peak='2007-10-09'
  const recovery=[...daily].find(([d,v])=>d>peak&&v>=daily.get(peak))[0]
  assert.equal(recovery,'2013-03-05')
  assert.equal(days(peak,recovery),1974)
  assert.ok(!embedHistory(template).includes('id="story-2001"'))
})

test('the 2001–2010 dividend comparison matches the annual Dow benchmark series',()=>{
  const {years}=JSON.parse(read('src/data/charts/dowReturnAdjustments.json'))
  const study=years.filter(row=>row.year>=2001 && row.year<=2010)
  assert.deepEqual(study.map(row=>row.year),Array.from({length:10},(_,i)=>2001+i))
  const total=study.reduce((balance,row)=>balance*(1+row.totalReturnPct/100),10000)
  const price=10000*daily.get('2010-12-31')/daily.get('2000-12-29')
  const text=template.split('id="dividend-effect"')[1].split('</section>')[0]
  for(const n of [price,total,total-price]) assert.ok(text.includes('$'+Math.round(n).toLocaleString('en-US')))
  for(const n of [price,total]) assert.ok(text.includes('+'+(n/100-100).toFixed(2)+'%'))
  assert.ok(text.includes('/stock-market-historical-returns/#dow-dividend-adjusted-return'))
  assert.ok(template.includes('www.sec.gov/Archives/edgar/data/2150638/000144554626008580/s487.htm'))
})

test('decade links select full calendar decades and the compact timeline keeps four chapter targets',()=>{
  const neighbors=[...template.matchAll(/data-decade="(\d{4})-(\d{4})"/g)]
  assert.deepEqual(neighbors.map(m=>m.slice(1)),[['1991','2000'],['2011','2020']])
  const anchors=[...template.matchAll(/data-chapter="([^"]+)"/g)]
  assert.equal(anchors.length,4)
  for(const [,id] of anchors) assert.equal(template.split('id="'+id+'"').length,2)
  assert.ok(!embedHistory(template).includes('story-strip'))
})

test('1920–1940 starts before the first calendar year and compares two entry dates at one close',()=>{
  const study=template.split('id="story-1920"')[1].split('id="story-1941"')[0]
  const start='1919-12-31', high='1929-09-03', low='1932-07-08', end='1940-12-31'
  const amount=(a,b)=>10000*daily.get(b)/daily.get(a)
  const usd=n=>'$'+Math.round(n).toLocaleString('en-US')
  const pct=(a,b)=>Math.abs(100*(daily.get(b)/daily.get(a)-1)).toFixed(2)+'%'
  for (const [,date] of study.matchAll(/data-dow-session="([^"]+)"/g)) {
    assert.ok(daily.has(date) && date>= '1920-01-01' && date<=end,date)
  }
  assert.equal(daily.get(start),daily.get('1920-01-02'))
  assert.equal([...daily].find(([d,n])=>d>high && n>=daily.get(high))[0],'1954-11-23')
  assert.equal((Date.parse('1954-11-23')-Date.parse(high))/86400000,9212)
  const original=amount(start,end), peakBuyer=amount(high,end)
  for (const n of [original,peakBuyer,original-peakBuyer,amount(start,low),amount(start,high),amount(start,'1930-04-17')]) {
    assert.ok(study.includes(usd(n)),usd(n))
  }
  for(const [a,b] of [[start,end],[high,end],[high,low],['1929-11-13','1930-04-17'],['1930-04-17',low]]) {
    assert.ok(study.includes(pct(a,b)))
  }
  const dates=[...daily.keys()]
  for(const date of ['1929-10-24','1929-10-28','1929-10-29','1929-10-30']){
    const prev=dates[dates.indexOf(date)-1]
    const row=study.split('data-dow-session="'+date+'"')[1].split('</div>')[0]
    assert.ok(row.includes(pct(prev,date)) && row.includes(Math.abs(daily.get(date)-daily.get(prev)).toFixed(2)))
  }
  assert.equal((study.match(/class="story-chapter"/g)||[]).length,4)
  const files=decadeImages(points,read('public/favicon.svg'))
  for(const name of ['dow-1920-1940.svg','dow-1920-1940-mobile.svg']){
    assert.ok(study.includes('/'+name+'"'))
    const svg=files.get(name)
    for(const d of ['1921-08-24',high,low,'1937-03-10',end])assert.ok(svg.includes(usd(amount(start,d))))
    assert.ok(svg.includes('TradingNInvestment') && svg.includes('22.29%'))
    assert.doesNotMatch(svg,/2007 peak|NaN|undefined/)
  }
  assert.ok(!embedHistory(template).includes('id="story-1920"'))
})

test('1941–1960 begins at the previous slide’s close and tracks the 1954 recovery',()=>{
  const study=template.split('id="story-1941"')[1].split('id="story-1961"')[0]
  const start='1940-12-31', end='1960-12-30', high='1929-09-03'
  const firstAfter=(d,n)=>[...daily].find(([date,price])=>date>d&&price>n)[0]
  const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
  const pct=(a,b)=>Math.abs(100*(daily.get(b)/daily.get(a)-1)).toFixed(2)+'%'
  const usd=(d,base=start)=>'$'+Math.round(10000*daily.get(d)/daily.get(base)).toLocaleString('en-US')
  assert.equal(daily.get(start),131.13)
  assert.equal(daily.get(end),615.89)
  assert.equal(years.filter(y=>y.year>1940&&y.year<=1960).length,20)
  for(const [,date] of study.matchAll(/data-dow-session="([^"]+)"/g)){
    assert.ok(date>start&&date<=end&&daily.has(date), date)
  }
  const recovered=firstAfter(high,daily.get(high))
  assert.equal(recovered,'1954-11-23')
  assert.equal(days(high,recovered),9212)
  for(const d of [start,high]) {
    assert.ok(study.includes(usd(recovered,d)))
    assert.ok(study.includes(pct(d,recovered)))
  }
  let prev=recovered
  for(const [level,date] of [[400,'1954-12-29'],[500,'1956-03-12'],[600,'1959-02-20']]){
    assert.equal(firstAfter(high,level),date)
    const milestone=study.split('data-dow-session="'+date+'"')[0].split('class="milestone"').at(-1)
    assert.ok(milestone.includes(days(prev,date).toLocaleString('en-US')+' days'))
    assert.ok(study.includes('Close '+daily.get(date).toFixed(2)))
    prev=date
  }
  const regained=firstAfter('1946-05-29',daily.get('1946-05-29'))
  assert.equal(regained,'1950-04-08')
  assert.equal(days('1946-05-29',regained),1410)
  assert.equal(days('1946-05-29','1949-06-13'),1111)
  assert.equal(days('1949-06-13',regained),299)
  assert.equal(firstAfter('1942-04-28',daily.get(start)),'1943-03-25')
  assert.equal(firstAfter(start,5*daily.get(start)),'1959-07-06')
  for(const [a,b] of [['1942-04-28','1946-05-29'],['1946-05-29','1949-06-13'],['1949-06-13',regained],['1957-10-22','1960-01-05']]){
    assert.ok(study.includes(pct(a,b)),pct(a,b))
  }
  const share=100*(daily.get(end)-daily.get('1950-12-30'))/(daily.get(end)-daily.get(start))
  assert.ok(study.includes(share.toFixed(2)+'%'))
  assert.equal((study.match(/class="story-chapter"/g)||[]).length,4)
  const files=decadeImages(points,read('public/favicon.svg'))
  for(const name of ['dow-1940-1960.svg','dow-1940-1960-mobile.svg']){
    assert.ok(study.includes('/'+name+'"'))
    const svg=files.get(name)
    for(const d of ['1942-04-28','1946-05-29',recovered,'1957-10-22',end]){
      assert.ok(study.includes(usd(d))&&svg.includes(usd(d)),d)
    }
    for(const s of [start,end,'1941–1960',pct(start,end),'TradingNInvestment'])assert.ok(svg.includes(s),s)
    assert.doesNotMatch(svg,/NaN|undefined|2007 peak/)
  }
  assert.ok(!embedHistory(template).includes('id="story-1941"'))
})

const inflationSlide=template.split('id="story-1961"')[1].split('id="story-1981"')[0]

test('1961–1980 matches the daily Dow including the 14-year price change and sessions above 1,000',()=>{
  const start='1960-12-30', checkpoint='1974-12-31', end='1980-12-31'
  const study=inflationSlide
  const balance=date=>10000*daily.get(date)/daily.get(start)
  const currency=(value,digits=0)=>'$'+value.toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits})
  const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
  assert.equal(daily.get(start),615.89)
  assert.equal(daily.get(checkpoint),616.24)
  assert.equal(daily.get(end),963.99)
  assert.equal(years.filter(y=>y.year>1960&&y.year<=1980).length,20)
  assert.equal((study.match(/class="story-chapter"/g)||[]).length,4)
  for(const [,date] of study.matchAll(/data-dow-session="([^"]+)"/g)){
    assert.ok(date>start&&date<=end&&daily.has(date),date)
  }
  for(const [a,b] of [['1961-12-13','1962-06-26'],['1962-06-26','1966-02-09'],['1966-02-09','1970-05-26'],['1970-05-26','1972-11-14'],['1973-01-11','1973-10-19'],['1973-01-11','1974-12-06']]){
    const move=Math.abs(100*(daily.get(b)/daily.get(a)-1)).toFixed(2)+'%'
    assert.ok(study.includes(move),move)
  }
  assert.equal(days('1961-12-13','1962-06-26'),195)
  assert.equal(daily.get('1972-12-21'),1000)
  const above=[...daily].filter(([d,n])=>d<=end&&n>1000)
  assert.equal(above.filter(([d])=>d.startsWith('1972')).length,29)
  assert.equal(above[0][0],'1972-11-14')
  assert.equal(days('1966-02-09',above[0][0]),2470)
  assert.equal(above.find(([d])=>d>checkpoint)[0],'1976-03-11')
  assert.equal(above.at(-1)[0],'1980-11-20')
  const bars=[...study.matchAll(/--count:(\d+)"><b>(\d+)<\/b><i><\/i><span>(\d{4})<\/span>/g)]
  assert.equal(bars.length,9)
  bars.forEach(([,height,label,year],i)=>{
    assert.equal(+year,1972+i)
    assert.equal(+label,above.filter(([d])=>d.startsWith(year)).length)
    assert.equal(height,label)
  })
  const files=decadeImages(points,read('public/favicon.svg'))
  for(const name of ['dow-1960-1980.svg','dow-1960-1980-mobile.svg']){
    assert.ok(study.includes('/'+name+'"'))
    const svg=files.get(name)
    for(const date of ['1962-06-26','1966-02-09','1973-01-11',checkpoint,end]){
      const amount=currency(balance(date),date===checkpoint?2:0)
      assert.ok(study.includes(amount)&&svg.includes(amount),date+' '+amount)
    }
    for(const text of [currency(balance(checkpoint)-10000,2),(balance(end)/100-100).toFixed(2)+'%']){
      assert.ok(study.includes(text)&&svg.includes(text),text)
    }
    for(const text of [start,end,'1961–1980','TradingNInvestment'])assert.ok(svg.includes(text))
    assert.doesNotMatch(svg,/NaN|undefined|1929 high/)
  }
  assert.ok(!embedHistory(template).includes('id="story-1961"'))
})

test('the 1974 and 1980 purchasing power examples use December CPI and the annual dividend series',()=>{
  const rows=JSON.parse(read('src/data/charts/dowReturnAdjustments.json')).years.filter(r=>r.year>=1960&&r.year<=1980)
  assert.equal(rows.length,21)
  const usd=n=>'$'+Math.round(n).toLocaleString('en-US')
  const pct=n=>(n>=10000?'+':'−')+Math.abs(n/100-100).toFixed(2)+'%'
  let total=10000
  for(const [i,r] of rows.entries()){
    if(!i)continue
    total*=r.year<=1971?(r.close+r.cashDividends)/rows[i-1].close:1+r.totalReturnPct/100
    if(![1974,1980].includes(r.year))continue
    const ratio=r.cpi/rows[0].cpi
    const price=10000*daily.get(r.year+'-12-31')/daily.get('1960-12-30')
    for(const n of [total,price,total/ratio])assert.ok(inflationSlide.includes(usd(n)),usd(n))
    if(r.year===1974)assert.ok(inflationSlide.includes(usd(total-price)))
    const balances=r.year===1974?[total,price]:[total/ratio,price/ratio]
    for(const n of balances)assert.ok(inflationSlide.includes('<strong>'+usd(n)+'</strong><b>'+pct(n)+'</b>'),usd(n))
    if(r.year===1980)assert.ok(inflationSlide.includes(((ratio-1)*100).toFixed(2)+'%'))
  }
})

const bullStory=renderHistory(template,csv).split('id="story-1981"')[1].split('id="story-2011"')[0]

test('1981–2000 shows daily balances, 1987 calendar returns and both crash recoveries',()=>{
  const start='1980-12-31',end='2000-12-29',peak='1987-08-25',friday='1987-10-16',crash='1987-10-19'
  const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
  const balance=d=>10000*daily.get(d)/daily.get(start)
  const usd=n=>'$'+Math.round(n).toLocaleString('en-US')
  const move=(a,b)=>Math.abs(100*(daily.get(b)/daily.get(a)-1)).toFixed(2)+'%'
  const period=[...daily].filter(([date])=>date>start&&date<=end)
  assert.equal(period.length,5055)
  assert.equal(period[period.findIndex(([d])=>d===crash)-1][0],friday)
  assert.equal((bullStory.match(/class="story-chapter"/g)||[]).length,4)
  for(const [,date] of bullStory.matchAll(/data-dow-session="([^"]+)"/g)){
    assert.ok(date>start&&date<=end&&daily.has(date),date)
  }
  for(const [a,b] of [['1982-08-12',peak],[friday,crash],[peak,crash],['1986-12-31',peak],['1986-12-31',crash],['1986-12-31','1987-12-31'],[crash,'1987-12-31'],[peak,'1987-12-31'],['1998-07-17','1998-08-31']]){
    assert.ok(bullStory.includes(move(a,b)),move(a,b))
  }
  const closeup=bullStory.split('class="year-focus"')[1].split('</figure>')[0]
  for(const v of ['+43.59%','−8.29%','+2.26%'])assert.ok(closeup.includes(v),v)
  assert.equal(closeup.match(/<path d="M[^"]+" fill="none"/)[0].split('L').length,254)
  assert.doesNotMatch(closeup,/NaN|undefined|{{blackMonday}}/)
  for(const [ref,date] of [[friday,'1989-01-24'],[peak,'1989-08-24']]){
    const first=period.find(([d,n])=>d>crash&&n>=daily.get(ref))[0]
    assert.equal(first,date)
    assert.ok(bullStory.includes(days(crash,first)+' days'))
    assert.ok(bullStory.includes(usd(balance(ref)-balance(crash))))
  }
  assert.ok(bullStory.includes(usd(balance('1998-07-17')-balance('1998-08-31'))))
  const files=decadeImages(points,read('public/favicon.svg'))
  for(const name of ['dow-1980-2000.svg','dow-1980-2000-mobile.svg']){
    const chart=files.get(name)
    assert.ok(bullStory.includes('/'+name+'"'))
    for(const date of ['1982-08-12',peak,crash,'1995-11-21','1998-08-31',end]){
      const n=usd(balance(date))
      assert.ok(bullStory.includes(n)&&chart.includes(n),date+' '+n)
    }
    for(const v of [start,end,'1981–2000','+1,019.10%','Black Monday','TradingNInvestment'])assert.ok(chart.includes(v),v)
    assert.doesNotMatch(chart,/NaN|undefined/)
  }
  for(const chart of [1981,1991])assert.ok(template.includes('href="#dow-'+chart+'">Original'))
  assert.ok(!embedHistory(renderHistory(template,csv)).includes('ytd-1987-title'))
})

test('the Dow milestone times and 1980 purchasing power use first closes and monthly dividend reinvestment',()=>{
  const first=level=>[...daily].find(([,n])=>n>level)[0]
  for(const level of [4000,5000,10000,11000]){
    const date=first(level)
    const days=(Date.parse(date)-Date.parse(first(level-1000)))/86400000
    const milestone=bullStory.split('data-dow-session="'+date+'"')[0].split('class="milestone"').at(-1)
    assert.ok(milestone.includes(days.toLocaleString('en-US')+' days'),date)
    assert.ok(bullStory.includes('Close '+daily.get(date).toLocaleString('en-US',{minimumFractionDigits:2})),date)
  }
  const rows=JSON.parse(read('src/data/charts/dowReturnAdjustments.json')).years.filter(r=>r.year>=1980&&r.year<=2000)
  assert.equal(rows.length,21)
  const total=rows.slice(1).reduce((sum,r)=>sum*(1+r.totalReturnPct/100),10000)
  const price=10000*daily.get('2000-12-29')/daily.get('1980-12-31')
  const usd=n=>'$'+Math.round(n).toLocaleString('en-US')
  assert.ok(bullStory.includes(usd(total)))
  for(const value of [total,price]){
    const real=value*rows[0].cpi/rows.at(-1).cpi
    assert.ok(bullStory.includes('<strong>'+usd(real)+'</strong><b>+'+(real/100-100).toFixed(2)+'%</b>'))
  }
})

const pandemicStory=renderHistory(template,csv).split('id="story-2011"')[1].split('<!-- visual story -->')[0]

test('2011–2020 compares the 2018 and COVID-19 declines from peak to first recovered close',()=>{
  const elapsed=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
  const dates=[...daily.keys()]
  const comparison=pandemicStory.split('class="year-focus"')[1].split('</figure>')[0]
  const lines=[...comparison.matchAll(/<path d="(M[^"]+)" fill="none" stroke=/g)]
  assert.equal(lines.length,2)
  const declines=[
    ['2018-10-03','2018-12-24','2019-07-03',82,191],
    ['2020-02-12','2020-03-23','2020-11-16',40,238]
  ]
  declines.forEach(([peak,low,back,drop,rebound],i)=>{
    const finish=dates.find(d=>d>peak&&daily.get(d)>=daily.get(peak))
    assert.equal(finish,back)
    const sample=dates.slice(dates.indexOf(peak),dates.indexOf(finish)+1)
    assert.equal(daily.get(low),Math.min(...sample.map(d=>daily.get(d))))
    assert.equal(elapsed(peak,low),drop)
    assert.equal(elapsed(low,back),rebound)
    assert.ok(comparison.includes((drop+rebound)+' days'))
    assert.ok(comparison.includes('−'+(100*(1-daily.get(low)/daily.get(peak))).toFixed(2)+'%'))
    assert.equal(lines[i][1].split('L').length,sample.length)
    assert.ok(pandemicStory.includes((100*(daily.get(back)/daily.get(low)-1)).toFixed(2)+'%'))
  })
  assert.equal(dates.indexOf('2020-03-23')-dates.indexOf('2020-02-12'),27)
  assert.equal(dates.indexOf('2020-11-16')-dates.indexOf('2020-03-23'),166)
  assert.ok(pandemicStory.includes((100*(daily.get('2020-02-12')/daily.get('2020-03-23')-1)).toFixed(2)+'%'))
  assert.doesNotMatch(comparison,/NaN|undefined|{{pandemicRecovery}}/)
  assert.ok(!embedHistory(renderHistory(template,csv)).includes('recovery-curve-title'))
})

test('2011–2020 keeps the 2011–2015 archive and matches the 2010 starting price, milestones and real returns',()=>{
  const start='2010-12-31', end='2020-12-31', unit=10000/daily.get(start)
  const usd=n=>'$'+Math.round(n).toLocaleString('en-US')
  const amount=d=>daily.get(d)*unit
  const series=[...daily].filter(([d])=>d>start&&d<=end)
  const first=n=>series.find(([,v])=>v>n)[0]
  assert.equal(series.length,2517)
  assert.equal(daily.get(start),11577.51)
  assert.equal(first(daily.get('2007-10-09')),'2013-03-05')
  assert.equal(first(20000),'2017-01-25')
  assert.equal(first(23000),'2017-10-18')
  assert.equal(first(2*daily.get(start)),first(23000))
  assert.equal((Date.parse(first(23000))-Date.parse(first(20000)))/86400000,266)
  assert.equal(first(30000),'2020-11-24')
  for(const range of ['2011-2015','2011-2020','2016-{{year}}'])assert.ok(template.includes('data-period="'+range+'"'))
  assert.ok(template.includes('href="#dow-2011">Original 2011–2015'))
  assert.equal((pandemicStory.match(/class="story-chapter"/g)||[]).length,4)
  for(const [,date] of pandemicStory.matchAll(/data-dow-session="([^"]+)"/g)){
    assert.ok(date>start&&date<=end&&daily.has(date),date)
  }
  const files=decadeImages(points,read('public/favicon.svg'))
  for(const name of ['dow-2011-2020.svg','dow-2011-2020-mobile.svg']){
    const svg=files.get(name)
    assert.ok(pandemicStory.includes('/'+name+'"'))
    for(const d of ['2011-10-03','2015-05-19','2016-02-11','2020-02-12','2020-03-23',end]){
      const label=usd(amount(d))
      assert.ok(pandemicStory.includes(label)&&svg.includes(label),label+' on '+d)
    }
    for(const label of [start,end,'2011–2020','TradingNInvestment',(amount(end)/100-100).toFixed(2)+'%'])assert.ok(svg.includes(label),label)
    assert.doesNotMatch(svg,/NaN|undefined|2007 peak/)
  }
  const rows=JSON.parse(read('src/data/charts/dowReturnAdjustments.json')).years.filter(r=>r.year>=2010&&r.year<=2020)
  assert.equal(rows.length,11)
  const total=rows.slice(1).reduce((s,r)=>s*(1+r.totalReturnPct/100),10000)
  assert.ok(pandemicStory.includes(usd(total))&&pandemicStory.includes(usd(total-amount(end))))
  for(const n of [total,amount(end)]){
    const real=n*rows[0].cpi/rows.at(-1).cpi
    assert.ok(pandemicStory.includes('<strong>'+usd(real)+'</strong><b>+'+(real/100-100).toFixed(2)+'%</b>'))
  }
})

const currentStory=renderHistory(template,csv).split('id="story-2021"')[1].split('id="story-1920"')[0]
const recentDays=[...daily].filter(([date])=>date>'2020-12-31' && date<='2026-12-24')
test('The century chart opens first and the 2021–2026 story matches its downloadable charts',async()=>{
  assert.deepEqual([...template.matchAll(/data-period="([^"]+)" aria-pressed="true"/g)].map(m=>m[1]),[])
  assert.ok(template.includes('id="current-period">1920–{{year}}'))
  assert.ok(template.includes('id="log" checked'))
  assert.ok(template.includes('<div id="story-2021" class="dow-story">'))
  assert.ok(!embedHistory(template).includes('id="story-2021"'))
  assert.equal((currentStory.match(/class="decline-plot"/g)||[]).length,4)
  assert.ok(!currentStory.includes('{{decline:'))
  assert.equal(recentDays.length,1502)
  const start=daily.get('2020-12-31')
  const end=daily.get('2026-12-24')
  assert.equal((100*(end/start-1)).toFixed(2),'65.13')
  const files=decadeImages(points,read('public/favicon.svg'))
  for(const [name,w,h] of [['dow-2021-2026.svg',1060,688],['dow-2021-2026-mobile.svg',422,612]]){
    const svg=files.get(name)
    const meta=await sharp(Buffer.from(svg)).metadata()
    assert.deepEqual([meta.width,meta.height],[w,h])
    assert.ok(currentStory.includes('/'+name+'"'))
    for(const value of ['TradingNInvestment','2020-12-31','2026-12-24','+65.13%','$16,513','−21.94%','−16.37%','−10.01%','−12.21%'])
      assert.ok(svg.includes(value),value)
    assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
  }
  for (const [,date] of currentStory.matchAll(/data-dow-session="([^"]+)"/g)) {
    assert.ok(daily.has(date),date)
    const balance=Math.round(10000*daily.get(date)/start).toLocaleString('en-US')
    if(currentStory.includes('$'+balance))continue
    assert.ok(['2021-07-23','2024-05-17','2026-02-06'].includes(date),balance)
  }
  for(const [level,date] of [[35000,'2021-07-23'],[40000,'2024-05-17'],[45000,'2024-12-04'],[50000,'2026-02-06']]){
    assert.equal([...daily].find(([,v])=>v>level)[0],date)
  }
})

test('2021–2026 counts each 10% decline once and leaves the December recovery open',()=>{
  let peak=['2020-12-31',daily.get('2020-12-31')],low=peak
  assert.equal(peak[1],Math.max(...[...daily].filter(([d])=>d<=peak[0]).map(([,n])=>n)))
  const declines=[],highs=[0,0,0,0,0,0]
  const closePeriod=(date)=>{
    if(low[1]<=.9*peak[1])declines.push([peak[0],low[0],date,(100*(low[1]/peak[1]-1)).toFixed(2)])
  }
  for(const row of recentDays){
    if(row[1]>=peak[1]){
      closePeriod(row[0])
      if(row[1]>peak[1])highs[+row[0].slice(0,4)-2021]++
      peak=low=row
    }else if(row[1]<low[1])low=row
  }
  closePeriod(null)
  assert.deepEqual(highs,[45,2,7,48,19,24])
  assert.equal(highs.reduce((a,b)=>a+b),145)
  assert.deepEqual(declines,[
    ['2022-01-04','2022-09-30','2023-12-13','-21.94'],
    ['2024-12-04','2025-04-08','2025-08-22','-16.37'],
    ['2026-02-10','2026-03-27','2026-05-21','-10.01'],
    ['2026-08-05','2026-12-15',null,'-12.21']
  ])
  const phases=JSON.parse(template.match(/id="phases">([\s\S]*?)<\/script>/)[1])
  for(const [a,b,end,pct] of declines){
    assert.ok(phases.some(([start,low,kind])=>start===a && low===b && kind===(+pct<=-20?'bear':'correction')))
    const days=(Date.parse(end||'2026-12-24')-Date.parse(a))/86400000
    assert.ok(currentStory.includes(days+' days '))
    assert.ok(currentStory.includes(pct.replace('-','−')+'%'))
    assert.ok(currentStory.includes('data-dow-session="'+b+'"'))
  }
  const now=daily.get('2026-12-24')
  assert.equal((100*(now-low[1])/(peak[1]-low[1])).toFixed(2),'42.58')
  assert.equal((100*(peak[1]/now-1)).toFixed(2),'7.54')
  assert.equal((peak[1]-now).toFixed(2),'3809.97')
})

test('the summary and daily records come from the same sessions as the main chart', async () => {
  const { records } = await import('../../src/research/dow-history/records.mjs')
  const { answer, dates, periods } = records(points)
  assert.ok(answer.includes(years.at(-1).date))
  assert.ok(answer.includes('89.19%') && answer.includes('1954-11-23'))
  for(const text of ['2,997.10','2,962.86','2020-03-16','2025-04-09','1933-03-15','1987-10-19'])assert.ok(dates.includes(text),text)
  for (const [i,period] of periods.entries()){
    assert.ok(period.loss<=-.10+1e-9)
    if(i)assert.ok(periods[i-1].recovered.d<=period.peak.d)
    if(period.recovered)assert.ok(period.recovered.v>=period.peak.v)
  }
  const revised=records([...points,[points.at(-1)[0]+1,90000]])
  assert.ok(revised.dates.includes('90,000.00'))
})
test('daily ranges, annual prices and purchasing power use the correct observation dates', async () => {
  const { annualSeries,milestones,observations } = await import('../../src/research/dow-history/records.mjs')
  const {real,compare}=annualSeries(points,read('src/data/market/sp500/daily.csv'))
  for (const [plot,initial] of [[real,1920],[compare,1957]]){
    assert.deepEqual(plot[0],{year:initial,a:10000,b:10000})
    assert.ok(plot.every(({year,a,b},i)=>year===initial+i&&a>0&&b>0))
    assert.ok(plot.at(-1).year<=years.at(-1).year-Number(years.at(-1).partial))
  }
  assert.ok(Math.abs(real[1].b/real[1].a-19.4/17.3)<1e-9)
  assert.equal(years.find(y=>y.year===1973).high,1051.70)
  assert.ok(years.every(row=>row.low<=row.close && row.close<=row.high))
  const levels=milestones(observations(points).slice(1))
  for(const n of [2000,3000,25000,35000]){
    const mark=levels.find(r=>r.threshold===n)
    assert.equal(mark.first.date,[...daily].find(([,v])=>v>n)[0])
  }
})
test('archived commentary stays in its own snapshot with every original chart available on the main page',async()=>{
  const {guides}=await import('../../src/research/dow-history/records.mjs')
  const archive=read('src/research/dow-history/snapshot-2016.html')
  const pages=guides(points,archive)
  assert.ok(pages.get('original-2016').includes(archive))
  assert.ok(archive.includes('Octobe.r') && !template.includes('Octobe.r'))
  assert.ok(pages.get('methodology').includes('2016') && pages.get('methodology').includes('Yahoo Finance'))
  assert.ok(template.includes('With dividends reinvested') && template.includes('$9,508'))
  for(const [,url] of archive.matchAll(/(?:href|src)="(\/wp-content\/uploads\/[^"]+)"/g)) assert.ok(template.includes(url))
  const card=dowHistoryCard(csv,template,true)
  assert.doesNotMatch(card,/ YTD| FY|Dec \d+, 2026/)
})
