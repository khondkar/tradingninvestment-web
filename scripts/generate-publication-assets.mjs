import { holdingStudies } from './market-holding-studies.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import sharp from 'sharp'
import {spyHoldingsCard} from './spy-holdings-card.mjs'
import { generatePublicationAssets, localImage } from './publication-assets.mjs'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const vite = await createServer({root,server:{middlewareMode:true},appType:'custom',logLevel:'error'})
try {
  const { researchItems } = await vite.ssrLoadModule('/src/research/discovery.ts')
  const { publicationSettings: settings } = await vite.ssrLoadModule('/src/research/publication.ts')
  // Build from the same data as the interactive charts before the image audit.
  // Vite copies each dated image once for research cards and social previews.
  async function renderCard(route, svg) {
    const file = localImage(path.join(root, 'public'), settings[route]?.image)
    if (!file) throw new Error('Missing chart image for ' + route)
    await sharp(Buffer.from(svg)).png().toFile(file)
  }
  const { rollingSocial } = await vite.ssrLoadModule('/src/research/market-returns/rollingSocial.ts')
  await renderCard('/average-stock-market-return/', rollingSocial())
  await renderCard('/spy-return-drawdown-recovery/', spyHoldingsCard())

  // Keep the established Dow image byte-for-byte at its historical URL.
  const dowImage = localImage(path.join(root,'public'), settings['/100-years-dow-jones-industrial-average-djia-events-history-chart/'].image)
  fs.copyFileSync(path.join(root,'src/research/dow-history/dow-jones-full-history.png'), dowImage)

  const { nasdaqDistributionCard } = await vite.ssrLoadModule('/scripts/nasdaq-distribution-card.ts')
  const nasdaq = JSON.parse(fs.readFileSync(path.join(root, 'src/data/charts/nasdaqAnnualReturns.json'), 'utf8'))
  await renderCard('/nasdaq-historical-annual-returns/', nasdaqDistributionCard(nasdaq.data, nasdaq.summary.end_year))

  const { nvdaCard } = await vite.ssrLoadModule('/scripts/nvda-card.ts')
  await renderCard('/nvda-returns/', nvdaCard())
  const { industryCard } = await vite.ssrLoadModule('/scripts/industry-card.ts')
  for (const key of ['cvx','unh','dis','ko','hd','v','avgo','csco','mu','meta']){
    const {default:research}=await vite.ssrLoadModule('/src/research/'+key+'Study.ts')
    await renderCard('/'+key+'-stock-price-returns-risk-backtests/',industryCard(research))
  }
  const { baCard } = await vite.ssrLoadModule('/scripts/ba-card.ts')
  await renderCard('/ba-stock-price-returns-risk-backtests/', baCard())
  const { wmtCard } = await vite.ssrLoadModule('/scripts/wmt-card.ts')
  await renderCard('/wmt-stock-price-returns-risk-backtests/', wmtCard())

  const { catCard } = await vite.ssrLoadModule('/scripts/cat-card.ts')
  await renderCard('/cat-stock-price-returns-risk-backtests/', catCard())

  const { sqqqCard } = await vite.ssrLoadModule('/scripts/sqqq-card.ts')
  await renderCard('/sqqq-etf/', sqqqCard(fs.readFileSync(path.join(root,'src/data/market/sqqq/daily.csv'),'utf8')))

  const { qqqmRecoveryCard } = await vite.ssrLoadModule('/scripts/qqqm-recovery-card.ts')
  const qqqm = fs.readFileSync(path.join(root, 'src/data/market/qqqm/daily.csv'), 'utf8')
  await renderCard('/qqqm-stock/', qqqmRecoveryCard(qqqm))

  const {mapping,actions} = await generatePublicationAssets(root,researchItems,settings)
  const target = path.join(root,'src/research/generated/publication-images.json')
  fs.mkdirSync(path.dirname(target),{recursive:true})
  // Keep the complete research catalog out of the holdings bundle. Discovery
  // already applies the annual registry schedule and article visibility rules.
  const published = researchItems.filter(item => item.symbol &&
    (!item.publishedAt || Date.parse(item.publishedAt) <= Date.now()))
  const stocks = published
    .filter(item => item.categories.includes('stock'))
    .sort((a, b) => Number(b.kind === 'annual') - Number(a.kind === 'annual'))
    .map(({symbol, path, title}) => ({symbol, path, title}))
  const sectorFunds = published
    .filter(item => item.categories.includes('etf') && item.symbol.startsWith('XL'))
    .map(({symbol, path, title}) => ({symbol, path, title}))
  fs.writeFileSync(path.join(path.dirname(target), 'holding-studies.json'), JSON.stringify({stocks, sectorFunds}, null, 2) + '\n')
  const { peers } = await vite.ssrLoadModule('/src/research/annual-returns/qqqmStudy.ts')
  fs.writeFileSync(path.join(path.dirname(target), 'market-studies.json'), JSON.stringify(holdingStudies(researchItems, peers), null, 2) + '\n')
  // The homepage needs only these links. Keep the full catalog in search and article chunks.
  const featuredPaths = new Set(JSON.parse(fs.readFileSync(
    path.join(root, 'src/components/home/featuredArticles.json'), 'utf8'
  )).map(item => item.path))
  const reading = researchItems
    .filter(item => (item.homepagePlacement === 'featured' || item.homepagePlacement === 'regular') &&
      !featuredPaths.has(item.path))
    .slice(0, 8)
    .map(({path, title}) => ({path, title}))
  fs.writeFileSync(path.join(path.dirname(target), 'home-reading.json'), JSON.stringify(reading, null, 2) + '\n')
  const content = JSON.stringify(mapping,null,2)+'\n'
  if (!fs.existsSync(target) || fs.readFileSync(target,'utf8') !== content) fs.writeFileSync(target,content)
  for(const action of actions) console.log(`OG: ${action.action} | ${action.path} | ${action.image}`)
  console.log(`TNI article image coverage: ${actions.length}/${researchItems.length}`)
} finally { await vite.close() }
