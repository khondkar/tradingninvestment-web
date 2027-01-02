import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { articleUrl, chartShareUrl } from '../../src/chart-sharing/social.ts'

const market = 'https://tradingninvestment.com/stock-market-today/'
const title = 'S&P 500 · Gainers & losers + sector #1'
const endpoints = {
  LinkedIn: 'https://www.linkedin.com/sharing/share-offsite/',
  X: 'https://x.com/intent/tweet',
  Facebook: 'https://www.facebook.com/sharer/sharer.php',
}
for (const suffix of ['#breadth','?session=premarket#movers','heatmap/?period=weekly&sector=Real+Estate&view=full#heatmap','sector-health/?period=ytd#daily-moves','market-sentiment/#leaders']) {
  test('all three share destinations round-trip '+suffix, () => {
    const url = market + suffix
    for (const [network, base] of Object.entries(endpoints)) {
      const href = new URL(chartShareUrl(network, {title, url}))
      assert.equal(href.origin + href.pathname, base)
      assert.equal(href.hash, '')
      assert.equal(href.searchParams.get(network === 'Facebook' ? 'u' : 'url'), url)
      assert.equal(href.searchParams.get('text'), network === 'X' ? title : null)
    }
  })
}

let server, sharePreview
before(async () => {
  server = await createServer({configFile:false, logLevel:'error',
    server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  ;({sharePreview} = await server.ssrLoadModule('/src/chart-sharing/mount.ts'))
})
after(async () => { await server?.close() })

test('article links keep the section and exclude private fields and preview paths',()=>{
  const url='https://tradingninvestment.com/qqq-returns/'
  const initial={location:globalThis.location,document:globalThis.document}
  try {
    globalThis.document={querySelector:()=>({href:url})}
    for (const input of ['file:///local/preview.html','about:srcdoc',url+'?amount=12345#other']) {
      globalThis.location=new URL(input)
      assert.equal(articleUrl('qqq-compare').href,url+'#qqq-compare')
    }
    globalThis.document={querySelector:()=>({href:'https://unrelated.example/file.html'})}
    globalThis.location=new URL('file:///local/preview.html')
    assert.equal(articleUrl().href,'https://tradingninvestment.com/')
  } finally {
    for (const [key,value] of Object.entries(initial)) {
      if(value===undefined)delete globalThis[key]
      else globalThis[key]=value
    }
  }
})

test('XLU rolling returns share the full chart and keep toolbar icons out of the plot', async () => {
  const { candidates } = await server.ssrLoadModule('/src/chart-sharing/targets.ts')
  const { RollingLead } = await server.ssrLoadModule('/src/pages/sectors/study/Utilities.jsx')
  const { default: css } = await server.ssrLoadModule('/src/pages/sectors/study/Utilities.css?raw')
  const periods = [[2000, 2, 1.8], [2001, 1.9, 2]]
  const markup = renderToStaticMarkup(createElement(RollingLead, {periods, years:10, wins:1}))
  const card = markup.match(/^<div class="([^"]+)"/)[1]
  assert.ok(candidates.split(',').includes('.'+card), 'mount the toolbar after the card')
  assert.match(markup, /class="xu-linechart"[^>]*><svg /)
  assert.match(css, /\.xu-linechart\s*>\s*svg\s*\{/)
  assert.doesNotMatch(css, /\.xu-linechart\s+svg\s*\{/)
})

function checkChartControls(html) {
  assert.doesNotMatch(html,/LinkedIn|Facebook|Post to X|tni-chart-social/)
  const labels=[...html.matchAll(/<button [^>]*aria-label="([^"]+)"/g)].map(m=>m[1].split(' ')[0])
  assert.deepEqual(labels,['Download','Share','Embed'])
}

test('price, annual and snapshot charts render one set of controls without exporting on load',async()=>{
  const {default:ChartActions}=await server.ssrLoadModule('/src/chart-sharing/ChartActions.tsx')
  const {default:ChartEmbedAction}=await server.ssrLoadModule('/src/components/research/ChartEmbedAction.tsx')
  const source=()=>assert.fail('premature export')
  checkChartControls(renderToStaticMarkup(createElement(ChartActions,{source,title,download:true,embed:true})))
  for(const chart of ['price','annual']) {
    checkChartControls(renderToStaticMarkup(createElement(ChartEmbedAction,{asset:'XLV',chart,png:{}})))
  }
  const slot=renderToStaticMarkup(createElement(ChartEmbedAction,{asset:'QQQ',chart:'price'}))
  assert.match(slot,/data-chart-tools-slot/)
  assert.equal(slot.match(/<button /g).length,1)
})

test('stock and fund risk reports retain the interactive embed and CSV without two toolbars',async()=>{
  const {default:ChartEmbedAction}=await server.ssrLoadModule('/src/components/research/ChartEmbedAction.tsx')
  const {default:Downloads}=await server.ssrLoadModule('/src/components/research/SoxlDownloads.tsx')
  for(const asset of ['MMM','XLV','QQQ']){
    const report=createElement(Downloads,{filename:asset+'-drawdown',report:()=>assert.fail('premature export')})
    const html=renderToStaticMarkup(createElement(ChartEmbedAction,{asset,chart:'drawdown'},report))
    assert.match(html,/data-native-png/)
    assert.match(html,/Download CSV/)
    assert.match(html,/aria-expanded="false"/)
    checkChartControls(html)
    checkChartControls(renderToStaticMarkup(createElement(ChartEmbedAction,{asset,chart:'recovery'},report)))
  }
})

test('investment calculator uses the active return type and retains the iframe download',async()=>{
  const {default:Calculator}=await server.ssrLoadModule('/src/pages/sectors/InvestmentShare.jsx')
  const props={symbol:'QQQ',slug:'qqq-returns',amount:17000,start:2017,end:2025,basis:2}
  for (const interactive of [true,false]) {
    const html=renderToStaticMarkup(createElement(Calculator,{...props,interactive}))
    checkChartControls(html)
    assert.match(html,/#qqq-inflation-adjusted-return/)
    assert.doesNotMatch(html,/17000/)
  }
  const iframe=renderToStaticMarkup(createElement(Calculator,{...props,embedded:true}))
  assert.match(iframe,/Download PNG/)
  assert.doesNotMatch(iframe,/aria-label="(Share|Embed)/)
})

class Element extends EventTarget {
  constructor(tag) { super(); this.tag = tag }
  children = []
  append(...els) { this.children.push(...els) }
  prepend(el) { this.children.unshift(el) }
  setAttribute(key, value) { this[key] = value }
  showModal() { this.open = true }
  remove() { this.open = false }
  focus() { this.focused = true }
}

for (const withImage of [true, false]) {
  test('chart popup retains all networks ' + (withImage ? 'with PNG and native sharing' : 'after export failure'), () => {
    const body = new Element('body')
    const createElement = name => new Element(name)
    const globals = {
      document: {body, createElement, createElementNS: (_,name) => createElement(name)},
      navigator: {canShare:()=>true, clipboard:{write(){}}},
      ClipboardItem: class {},
    }
    const prior = Object.keys(globals).map(key => [key,Object.getOwnPropertyDescriptor(globalThis,key)])
    try {
      for (const [key,value] of Object.entries(globals)) Object.defineProperty(globalThis,key,{value,configurable:true})
      const url = 'https://tradingninvestment.com/qqq-returns/#holdings'
      sharePreview({title,url},withImage ? new File(['png'],'chart.png',{type:'image/png'}) : undefined)
      const [dialog] = body.children
      assert.equal(dialog.open,true)
      const social = dialog.children.find(el=>el.className==='tni-chart-social')
      assert.deepEqual(social.children.map(el=>el.textContent), Object.keys(endpoints))
      for (const link of social.children) {
        assert.equal(link.tag,'a')
        assert.equal(link.href,chartShareUrl(link.textContent,{title,url}))
        assert.equal(link.target,'_blank')
        assert.equal(link.rel,'noopener noreferrer')
      }
      const controls = dialog.children.flatMap(el => el.children).filter(el=>el.tag==='button')
      assert.deepEqual(controls.map(el=>el.textContent),withImage
        ? ['Share image','Copy image','Download PNG','Copy link'] : ['Copy link'])
      assert.equal(dialog.children.find(el=>el.tag==='input').value,url)
      dialog.dispatchEvent(new Event('close'))
      assert.equal(dialog.open,false)
    } finally {
      for (const [key,descriptor] of prior) {
        if (descriptor) Object.defineProperty(globalThis,key,descriptor)
        else delete globalThis[key]
      }
    }
  })
}

for (const mode of ['desktop', 'phone', 'denied', 'cancelled', 'no image']) {
  test('Stock Market Today sends the selected chart to X without an article preview · '+mode, async()=>{
    const body=new Element('body')
    const file=mode==='no image'?undefined:new File(['selected premarket view'],'breadth.png',{type:'image/png'})
    const native=[],copies=[]
    const globals={
      document:{body,createElement:name=>new Element(name),createElementNS:(_,name)=>new Element(name)},
      window:{matchMedia:()=>({matches:['phone','cancelled'].includes(mode)})},
      navigator:{
        canShare:()=>true,
        share:async data=>{
          native.push(data)
          if(mode==='cancelled')throw new DOMException('Cancel','AbortError')
        },
        clipboard:{write:async items=>{
          if(mode==='denied')throw new Error('denied')
          copies.push(items[0].data['image/png'])
        }},
      },
      ClipboardItem:class {constructor(data){this.data=data}},
    }
    const prior=Object.keys(globals).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)])
    try {
      for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true})
      const url=market+'?session=premarket#breadth'
      sharePreview({title,url},file)
      const [dialog]=body.children
      const social=dialog.children.find(el=>el.className==='tni-chart-social')
      const [linkedin,x,facebook]=social.children
      assert.equal(linkedin.href,chartShareUrl('LinkedIn',{title,url}))
      assert.equal(facebook.href,chartShareUrl('Facebook',{title,url}))
      assert.equal(x.tag,'button')
      assert.equal(x.disabled,!file)
      const steps=dialog.children.find(el=>el.className==='tni-x-steps')
      assert.equal(steps.hidden,true)
      assert.equal(copies.length+native.length,0)
      x.dispatchEvent(new Event('click'))
      await new Promise(resolve=>setImmediate(resolve))
      const [note,open]=steps.children
      const composer=new URL(open.href)
      assert.equal(composer.origin+composer.pathname,endpoints.X)
      assert.deepEqual([...composer.searchParams],[['text',title]])
      assert.equal(steps.hidden,!['desktop','denied'].includes(mode))
      assert.equal(copies.length,mode==='desktop'?1:0)
      assert.equal(native.length,['phone','cancelled'].includes(mode)?1:0)
      if(mode==='desktop'){
        assert.equal(copies[0],file)
        assert.match(note.textContent,/Ctrl\+V/)
      }
      if(mode==='denied')assert.match(note.textContent,/Download the PNG/)
      if(native.length){
        assert.deepEqual(Object.keys(native[0]),['files'])
        assert.equal(native[0].files[0],file)
      }
      dialog.dispatchEvent(new Event('close'))
    } finally {
      for(const [key,descriptor] of prior){
        if(descriptor)Object.defineProperty(globalThis,key,descriptor)
        else delete globalThis[key]
      }
    }
  })
}

test('historical cards add Share only if a study does not already supply it',async()=>{
  const {WriterButtons}=await server.ssrLoadModule('/src/research/market-returns/WriterTools.tsx')
  const own=renderToStaticMarkup(createElement(WriterButtons,{includeShare:true}))
  assert.match(own,/>PNG<.*>Share<.*>Embed</)
  const existing=renderToStaticMarkup(createElement(WriterButtons,{scope:'.ya-figure'}))
  assert.doesNotMatch(existing,/>Share</)
  assert.match(existing,/>Customize &amp; embed</)
})

test('the three combined heatmaps keep social options inside Share',async()=>{
  const {default:Panel} = await server.ssrLoadModule('/src/components/market/MarketSnapshotSharing.tsx')
  const html = renderToStaticMarkup(createElement(Panel,{stocks:[{}],sector:'all',shareUrl:market+'heatmap/'}))
  assert.doesNotMatch(html,/LinkedIn|Facebook|Post to X|tni-chart-social/)
  for(const text of ['>Share<','aria-haspopup="dialog"','Download PNG ↓','>Embed<']) {
    assert.equal(html.split(text).length-1,3,text)
  }
})
