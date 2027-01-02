import spacex from '../pages/spcx/publication.json'
import {sectors,dowCards} from '../pages/sectors/catalog'
import { chartAlt, nasdaqOpenPublication } from './nasdaq-dec7/publication'
import { paydayPublication, paydaySocial } from './tqqq-payday/publication'
import settings from './publication-settings.json'
import generatedImages from './generated/publication-images.json'

export type HomepagePlacement = 'none' | 'regular' | 'featured'
export type PublicationOptions = { homepagePlacement?: HomepagePlacement; image?: string; socialImage?: string; socialImageAlt?: string }
export const publicationSettings = {
  ...Object.fromEntries([...sectors.map(f=>({...f,...f.card})),...dowCards,spacex].map(f=>[f.path,{homepagePlacement:'regular',image:f.image,socialImageAlt:f.imageAlt}])),
  ...Object.fromEntries(sectors.flatMap(f=>f.researchCard && f.card ? [[f.path,{
    homepagePlacement:'regular',image:f.researchCard.image,socialImage:f.card.image,socialImageAlt:f.card.imageAlt
  }]] : [])),
  ...settings,
} as Record<string, PublicationOptions>
export const publicationImages = generatedImages as Record<string, string>
export const getHomepagePlacement = (path: string): HomepagePlacement =>
  publicationSettings[path]?.homepagePlacement || 'none'
export const defaultResearchImage = (slug: string) =>
  `/images/social/research/${encodeURIComponent(slug)}-tni-og.png`
export const getPublicationImage = (path: string, slug: string, source?: string) =>
  publicationImages[path] || publicationSettings[path]?.image || source || defaultResearchImage(slug)

// A study can use different artwork in a listing and in a social preview.
// Match the displayed asset before using a description from another context.
const imageDescriptions: Record<string, string> = {
  ...Object.fromEntries(sectors.flatMap(f=>f.researchCard ? [[f.researchCard.image,f.researchCard.imageAlt]] : [])),
  [nasdaqOpenPublication.image]: chartAlt,
  [paydayPublication.image]: paydaySocial.imageAlt,
  '/images/research/tni-iphone-launch-stock-performance.webp':
    'Apple logo and iPhones beside a rising green candlestick chart.',
  '/images/social/research/doji-candlestick-spy-26-year-study-tni-og.png':
    'SPY rose more often over the next 10 trading days after a Doji than after a non-Doji in all three periods studied.',
  '/images/research/tni-doji-research-cover.png':
    'OMC candlestick chart showing a bullish Doji near support before a price rebound.',
  '/images/social/research/gravestone-doji-candlestick-pattern-tni-og.png':
    'TradingNInvestment research cover for bearish and bullish Gravestone Doji setups.',
}

export function getPublicationImageAlt(path: string, image: string, fallback = ''): string {
  const options = publicationSettings[path]
  if (options?.socialImageAlt && image === (options.socialImage || publicationImages[path])) {
    return options.socialImageAlt
  }
  return imageDescriptions[image] || fallback
}
