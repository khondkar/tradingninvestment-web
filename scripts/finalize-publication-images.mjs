import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import sharp from 'sharp'
import { applyArticleImage, applySocialImage } from './publication-html.mjs'
import { localImage } from './publication-assets.mjs'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Set these after prerendering. The homepage HTML is also the template for other routes.
const landingCards = [
  {
    route: '/',
    image: '/images/social/tni-home-market-history.png',
    alt: 'TradingNInvestment. S&P 500 history from 1997 to 2025, highlighting the market lows in 2002, 2009 and 2020.',
  },
  {
    route: '/research/',
    image: '/images/social/tni-research-overview.png',
    alt: 'TradingNInvestment research. A historical NVDA score from Prediction Lab, News Agent impact ratings and a 10-year ETF backtest starting with $12,000.',
  },
]
for (const { route, image, alt } of landingCards) {
  const file = path.join(root, 'dist', route, 'index.html')
  const metadata = await sharp(localImage(path.join(root, 'dist'), image)).metadata()
  if (metadata.format !== 'png' || metadata.width !== 1200 || metadata.height !== 630) {
    throw new Error(`Expected a 1200 × 630 PNG for ${route}: ${image}`)
  }
  const html = fs.readFileSync(file, 'utf8')
  fs.writeFileSync(file, applySocialImage(html, 'https://tradingninvestment.com' + image, alt, metadata))
}

const vite = await createServer({root,server:{middlewareMode:true},appType:'custom',logLevel:'error'})
try {
  const {researchItems} = await vite.ssrLoadModule('/src/research/discovery.ts')
  const {publicationSettings,publicationImages,getPublicationImageAlt} = await vite.ssrLoadModule('/src/research/publication.ts')
  const home = fs.readFileSync(path.join(root,'dist/index.html'),'utf8')
  for (const [url,options] of Object.entries(publicationSettings)) {
    if (!['none','regular','featured'].includes(options.homepagePlacement || 'none')) throw new Error(`Invalid homepage placement: ${url}`)
  }
  const featuredPaths = JSON.parse(fs.readFileSync(
    path.join(root, 'src/components/home/featuredArticles.json'), 'utf8'
  )).map(article => article.path)
  const expectedHomePaths = new Set([
    ...researchItems.filter(item =>
      item.homepagePlacement === 'featured' && featuredPaths.includes(item.path)
    ).map(item => item.path),
    ...researchItems.filter(item =>
      item.homepagePlacement === 'regular' ||
      (item.homepagePlacement === 'featured' && !featuredPaths.includes(item.path))
    ).slice(0, 8).map(item => item.path),
  ])
  if (!home.includes('Explore all research') || !home.includes('href="/research/"')) {
    throw new Error('Homepage research directory link is absent.')
  }
  for (const item of researchItems) {
    const image = publicationImages[item.path]
    if (!image || image !== item.image) throw new Error(`Missing or stale generated image: ${item.path}. Run the full build.`)
    const socialImage = publicationSettings[item.path]?.socialImage || image
    for (const asset of new Set([image, socialImage])) {
      const builtImage = localImage(path.join(root,'dist'),asset)
      if (!builtImage || !fs.existsSync(builtImage)) throw new Error(`Missing deployed publication asset: ${asset}`)
    }
    const target = path.join(root,'dist',item.path.slice(1),'index.html')
    if (!fs.existsSync(target)) throw new Error(`Missing published article: ${item.path}`)
    const metadata = await sharp(localImage(path.join(root, 'dist'), socialImage)).metadata()
    const html = applyArticleImage(fs.readFileSync(target,'utf8'), `https://tradingninvestment.com${socialImage}`,
      getPublicationImageAlt(item.path, socialImage), metadata, item)
    fs.writeFileSync(target,html)
    if (item.homepagePlacement === 'none' && home.includes(`href="${item.path}"`)) throw new Error(`Research-only article unexpectedly linked on homepage: ${item.path}`)
    if (expectedHomePaths.has(item.path) && !home.includes(`href="${item.path}"`)) throw new Error(`Required homepage article is absent: ${item.path}`)
  }
  console.log(`TNI publication checks passed: ${researchItems.length} articles have verified research-card and social images; homepage choices respected.`)
} finally { await vite.close() }
