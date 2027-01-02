import { stockComparisonPlugin } from './scripts/stock-comparison.mjs'
import { studyQuote } from './scripts/calculators/study-closes.mjs'
import { nasdaqData } from './scripts/nasdaq-history.ts'
import { dowHistory } from './scripts/dow-history.ts'
import { marketComparison } from './scripts/market-comparison.ts'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  server: {
    // Serve the two public TNI feeds to local previews on the same origin.
    proxy: {
      '^/market/today$': { target: 'https://quant-ai-agent.onrender.com', changeOrigin: true },
      '^/news/live[?]': { target: 'https://quant-ai-agent.onrender.com', changeOrigin: true },
    },
  },
  plugins: [
    react(),
    {
      name: 'match-article-study-closes',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('.json') || !id.includes('/src/data/article-prices/')) return
        const archive = JSON.parse(code)
        const quote = studyQuote(archive)
        if (quote !== archive) return { code: JSON.stringify(quote), map: null }
      },
    },
    dowHistory(),
    marketComparison(),
    nasdaqData(),
    stockComparisonPlugin(),
    {
      name: 'serve-etf-comparison-in-dev',
      configureServer(server) {
        server.middlewares.use((request, _response, next) => {
          const url = new URL(request.url || '/', 'http://localhost')
          if (['/qqq-qld-tqqq-comparison', '/qqq-qld-tqqq-comparison/'].includes(url.pathname)) {
            request.url = '/qqq-qld-tqqq-comparison/index.html' + url.search
          }
          next()
        })
      },
    },
  ],
  build: {
    manifest: true,
    rolldownOptions: { input: {
      index: 'index.html',
      chartEmbed: 'src/chart-embed.tsx',
      sentimentSharing: 'src/chart-sharing/sentiment.ts',
      xlcInvestment: 'embed/xlc-stock-price-return-holdings-and-backtests/investment/index.html',
      xluInvestment: 'embed/xlu-stock-price-return-holdings-and-backtests/investment/index.html',
      xlvInvestment: 'embed/xlv-stock-price-return-holdings-and-backtests/investment/index.html',
      xliInvestment: 'embed/xli-stock-price-return-holdings-and-backtests/investment/index.html',
      qqqInvestment: 'embed/qqq-returns/investment/index.html',
      spyInvestment: 'embed/spy-return-drawdown-recovery/investment/index.html',
      pgInvestment: 'embed/pg-stock-price-returns-risk-backtests/investment/index.html',
      axpInvestment: 'embed/axp-stock-price-returns-risk-backtests/investment/index.html',
      mmmInvestment: 'embed/mmm-stock-price-returns-risk-backtests/investment/index.html',
      siteSearch: 'src/site-search-entry.tsx',
      returnsEmbed: 'average-stock-market-return/embed/chart.html',
      gsAnnualEmbed: 'embed/gs-stock-returns/index.html',
      gsGrowthEmbed: 'embed/gs-stock-returns/10000-growth/index.html',
      soxlAnnualEmbed: 'embed/soxl-etf/index.html',
      soxlGrowthEmbed: 'embed/soxl-etf/10000-growth/index.html',
      sqqqAnnualEmbed: 'embed/sqqq-etf/index.html',
      sqqqGrowthEmbed: 'embed/sqqq-etf/10000-growth/index.html',
      qqqmAnnualEmbed: 'embed/qqqm-stock/index.html',
      qqqmGrowthEmbed: 'embed/qqqm-stock/10000-growth/index.html',
    } },
  },
})
