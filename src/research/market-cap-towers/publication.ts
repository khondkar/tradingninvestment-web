import settings from '../publication-settings.json'

const slug = 'top-10-us-companies-by-market-cap-by-decade'
const cover = settings['/top-10-us-companies-by-market-cap-by-decade/']

export const marketCapPublication = {
  slug,
  path: '/' + slug + '/',
  title: 'Top 10 U.S. Companies by Market Cap, Decade by Decade (1929–2026)',
  description: 'Explore U.S. market cap rankings from 1929 to 2026. Compare five-year stock returns, maximum drawdowns and recovery dates before and after each ranking.',
  image: cover.image,
  imageAlt: cover.socialImageAlt,
  socialImage: cover.socialImage,
  socialImageAlt: cover.socialImageAlt,
  publishedAt: '2026-12-08',
  modifiedAt: '2026-12-21',
}

export const marketCapCard = {
  label: 'Market history · 1929–2026',
  title: 'Top 10 U.S. Companies by Market Cap',
  description: 'Compare five-year returns, drawdowns and recovery times before and after each ranking.',
  action: 'Explore 11 rankings',
}

const videoId = 'HnUx7eBHfFs'
export const marketCapVideoUrl = 'https://youtu.be/' + videoId
export const marketCapEmbedUrl = 'https://www.youtube-nocookie.com/embed/' + videoId
