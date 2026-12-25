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
  assert.doesNotMatch(html, /{{(year|stamp|series|rows)}}/)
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
  const through = template.match(/id="pullback"[^>]+data-through="([^"]+)"/)[1]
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

test('embedded charts exclude the article, site utilities and tracking', () => {
  const html = embedHistory(renderHistory(template, csv))
  assert.match(html, /<html lang="en" data-chart-only>/)
  assert.match(html, /name="robots" content="noindex"/)
  const frame = html.slice(html.indexOf('<main class="container" id="history">'),html.indexOf('</main>'))
  for (const id of ['chart','decline','sessions','landmarks','phases','annual']) {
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
  assert.equal(template.match(/href="\/spy-return-drawdown-recovery\/#spy-recovery-study"/g)?.length,1)
  assert.ok(!embedHistory(template).includes('spy-return-drawdown-recovery'))
  const annual = read('src/components/research/DowReturnSections.tsx')
  assert.equal(annual.match(/href="\/spy-return-drawdown-recovery\/"/g)?.length, 1)
  assert.ok(annual.includes('href="/sp-500-returns/"'))
  assert.ok(annual.includes('href="'+path+'"'))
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
  const images=Array.from(template.matchAll(/<img\b[^>]*>/g),m=>m[0])
  assert.ok(images.length>=9)
  for(const tag of images){
    assert.match(tag,/width="[1-9]\d*"/)
    assert.match(tag,/height="[1-9]\d*"/)
    const src=tag.match(/src="(\/[^"]+)"/)[1]
    assert.ok(readFileSync(new URL('../../public'+src,import.meta.url)).length>100)
  }
})
