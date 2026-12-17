import { qqqAnnualReturnsConfig } from './qqq'
import type { AnnualReturnsAssetConfig } from './types'

const title = 'QQQM ETF Holdings, Returns and Risk vs. QQQ, IQQQ, VUG & SCHG'
const description = 'QQQM lost 33.03% in 2022 and gained 53.88% in 2023. When did it recover? Compare holdings, fees, trading volume and total returns with QQQ, IQQQ, VUG and SCHG.'

export const qqqmAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  ...qqqAnnualReturnsConfig,
  symbol:'QQQM', shortName:'QQQM', name:'Invesco NASDAQ 100 ETF', slug:'qqqm-stock',
  startYear:2021, newsSymbols:['QQQM','QQQ'], canonicalPath:'/qqqm-stock/',
  embedPath:'/embed/qqqm-stock/', csvPath:'/data/qqqm-annual-returns.csv',
  returnType:'QQQM price return', sourceLabel:'Yahoo Finance — Invesco NASDAQ 100 ETF (QQQM)',
  chart:{...qqqAnnualReturnsConfig.chart, id:'qqqm-annual-returns', title:'QQQM annual price returns',
    rangeSubtitleSuffix:'Annual price returns since the first full calendar year.'},
  seo:{title, description, h1:'Invesco NASDAQ 100 ETF (QQQM) Holdings, Returns and Risk',
    socialTitle:title, socialDescription:description, socialImage:'/images/social/research/qqqm-stock-tni-og.png'},
}
