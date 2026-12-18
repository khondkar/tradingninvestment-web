import { kamalResearchAuthor } from '../author'
import type { AnnualReturnsAssetConfig } from './types'

const title = 'SQQQ ETF Returns, Holdings and Risk vs. QQQ, TQQQ, PSQ & QID'
const description = 'SQQQ returned +82.40% in 2022 and −73.61% in 2023 with distributions reinvested. Trace $10,000 through both years and compare five Nasdaq-100 funds.'

export const sqqqAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol:'SQQQ', shortName:'SQQQ', name:'ProShares UltraPro Short QQQ', slug:'sqqq-etf',
  author:kamalResearchAuthor, categories:['etf','leveraged-etf'], newsSymbols:['SQQQ','QQQ','TQQQ'],
  intelligenceEyebrow:'INVERSE ETF RESEARCH', startYear:2011,
  canonicalPath:'/sqqq-etf/', embedPath:'/embed/sqqq-etf/', csvPath:'/data/sqqq-annual-returns.csv',
  returnType:'SQQQ price return', sourceLabel:'Yahoo Finance — ProShares UltraPro Short QQQ (SQQQ)',
  leveragedEtf:{
    issuer:'ProShares', leverageLabel:'−3× inverse', benchmarkName:'Nasdaq-100', benchmarkTicker:'^NDX',
    inceptionDate:'2010-02-09', officialUrl:'https://www.proshares.com/our-etfs/leveraged-and-inverse/sqqq',
    dailyObjective:'SQQQ targets −3 times the daily return of the Nasdaq-100 before fees and expenses.',
    structureSummary:'Daily rebalancing, compounding, expenses and trading conditions affect returns over longer periods.',
    showRolling10Year:true,
  },
  chart:{id:'sqqq-annual-returns',title:'SQQQ annual price returns',height:540,
    rangeSubtitleSuffix:'Price returns since the first full calendar year.', metricLabel:'Annual price return',
    positiveLabel:'Positive year',negativeLabel:'Negative year'},
  seo:{title,description,h1:'SQQQ ETF Holdings, Returns and Risk',
    socialTitle:'SQQQ rose 82% in 2022. What was left a year later?',
    socialDescription:description, socialImage:'/images/social/sqqq-total-return-2022-2023.png'},
}
