import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('public navigation and the About page',async t=>{
  const server=await createServer({
    appType:'custom',logLevel:'error',
    server:{middlewareMode:true,hmr:false,watch:null},
    optimizeDeps:{noDiscovery:true},
  })
  t.after(()=>server.close())
  const {default: Navigation}=await server.ssrLoadModule('/src/components/PublicNavigation.tsx')
  const {default: About}=await server.ssrLoadModule('/src/pages/AboutPage.tsx')
  const {marketCapPublication}=await server.ssrLoadModule('/src/research/market-cap-towers/publication.ts')

  await t.test('primary links and one active destination across sections',()=>{
    for(const [pathname,expected] of [
      ['/about','/about/'],
      ['/research/stocks/pg/','/research/stocks/'],
      ['/stock-market-today/heatmap/','/stock-market-today/heatmap/'],
      ['/trading/brokerage/regular/','/trading/brokerage/'],
      ['/research/scanners/leveraged-etf/','/research/scanners/leveraged-etf/'],
      ['/xlf-stock-price-return-holdings-and-backtests/','/research/etfs/'],
      ['/pg-stock-price-returns-risk-backtests/','/research/stocks/'],
      [marketCapPublication.path,'/research/market-history/'],
    ]){
      const html=renderToStaticMarkup(createElement(Navigation,{pathname}))
      assert.equal(html.match(/aria-current="page"/g)?.length,1,pathname)
      assert.ok(html.includes('aria-current="page" href="'+expected+'"'),pathname)
      assert.ok(html.includes('href="/#start-trial"'))
      assert.ok(html.includes('id="tni-site-query"'))
      for(const href of ['/','/research/','/trading/','/stock-market-today/','/about/']){
        assert.ok(html.includes('href="'+href+'"'),pathname)
      }
    }
  })
  await t.test('market tabs lead with sentiment and highlight the requested page independently of the overview link',()=>{
    const routes=[
      '/stock-market-today/market-sentiment/', '/stock-market-today/',
      '/stock-market-today/heatmap/', '/stock-market-today/sector-health/',
      '/stock-market-breadth-today/', '/stock-market-today/earnings-calendar/', '/research/scanners/leveraged-etf/',
    ]
    for(const pathname of routes){
      const html=renderToStaticMarkup(createElement(Navigation,{pathname}))
      const strip=html.split('class="pub-tab-strip">')[1].split('</div>')[0]
      assert.deepEqual([...strip.matchAll(/href="([^"]+)"/g)].map(match=>match[1]),routes)
      assert.equal(strip.match(/aria-current="page" href="([^"]+)"/)?.[1],pathname)
      assert.equal(strip.match(/class="pub-tab-copy"/g)?.length,routes.length)
      assert.equal(html.match(/href="\/stock-market-today\/">Stock Market Today<\/a>/g)?.length,2)
      const lists=html.split('class="pub-panel">').filter(panel=>panel.startsWith('<a href="'+routes[0]+'"'))
      assert.equal(lists.length,2)
      for(const list of lists){
        assert.deepEqual([...list.matchAll(/href="([^"]+)"/g)].slice(0,routes.length).map(match=>match[1]),routes)
      }
    }
  })
  await t.test('the market-cap study comes second and the separate Dow chart follows the list',()=>{
    const html=renderToStaticMarkup(createElement(About))
    const list=html.match(/<ol class="about-studies">([\s\S]+?)<\/ol>/)[1]
    assert.deepEqual([...list.matchAll(/href="([^"]+)"/g)].map(match=>match[1]),[
      '/average-stock-market-return/',marketCapPublication.path,'/research/doji-candlestick-spy-26-year-study/',
    ])
    assert.ok(html.indexOf('class="about-dow"')>html.indexOf('</ol>'))
    assert.ok(html.includes('id="kamal-khondkar"'))
    assert.ok(html.includes('id="work"'))
    assert.ok(html.includes(marketCapPublication.path+'#year-2026'))
    const years=[...html.matchAll(/<option value="(\d+)"/g)].map(match=>match[1])
    assert.equal(years.length,11)
    for(const year of years)assert.ok(existsSync('public/research-media/market-cap-towers/'+year+'.webp'))
  })
})
