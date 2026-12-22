import {test} from 'node:test'
import assert from 'node:assert/strict'
import {applyArticleImage} from '../publication-html.mjs'

const item = {path:'/study/',description:'Historical returns < 0% & controls'}
const image = 'https://tradingninvestment.com/images/chart.png'
const html = '<html><head><title>Study</title><link rel="canonical" href="https://tradingninvestment.com/study/"></head>' +
  '<body><h1>WMT &amp; XRT<span>Two years</span></h1><p>By <a href="/about/#research" rel="author">Test Author</a></p></body></html>'
const apply = page=>applyArticleImage(page,image,'Chart',{},item)
const objects = page=>[...page.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1]))

test('a published page without article metadata uses the existing headline and byline exactly once',()=>{
  const result=apply(apply(html))
  const [article]=objects(result)
  assert.equal(objects(result).length,1)
  assert.equal(article.headline,'WMT & XRT Two years')
  assert.equal(article.author.name,'Test Author')
  assert.equal(article.author.url,'https://tradingninvestment.com/about/#research')
  assert.equal(article.description,item.description)
  assert.equal(article.image,image)
  assert.equal(result.split('<body>')[1],html.split('<body>')[1])
  assert.equal(article.datePublished,undefined)
})
test('preserves existing Article or BlogPosting data in a graph and does not create a duplicate',()=>{
  const page=html.replace('</head>','<script type="application/ld+json">{"@graph":[{"@type":"BlogPosting","headline":"Existing headline"},{"@type":"Dataset"}]}</script></head>')
  const schemas=objects(apply(page))
  assert.equal(schemas.length,1)
  assert.equal(schemas[0]['@graph'][0].headline,'Existing headline')
  assert.equal(schemas[0]['@graph'][0].image,image)
  assert.deepEqual(schemas[0]['@graph'][1],{'@type':'Dataset'})
})
test('does not invent an author or use a different page’s canonical URL',()=>{
  assert.throws(()=>apply(html.replace('rel="author"','')),/author/)
  assert.throws(()=>apply(html.replace('/study/','/other/')),/canonical/)
})
