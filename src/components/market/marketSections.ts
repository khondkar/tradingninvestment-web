export const marketOverview = '/stock-market-today/'

// The order in the menu is independent of the landing page.
export const marketSections = [
  [marketOverview+'market-sentiment/', 'Market Sentiment', 'pulse', {hint:'TNI vs. AAII & CNN', compact:'Sentiment', shortHint:'TNI · AAII · CNN'}],
  [marketOverview, 'Overview', 'grid', {hint:'Top movers'}],
  [marketOverview+'heatmap/', 'Heatmap & Scanner', 'tiles', {hint:'Stocks by sector', compact:'Heatmap'}],
  [marketOverview+'sector-health/', 'Sector Health', 'stock', {hint:'Rotation over time', compact:'Sectors', shortHint:'Day to YTD'}],
  ['/stock-market-breadth-today/', 'Market Breadth', 'breadth', {hint:'Advances & declines', compact:'Breadth', shortHint:'Up vs. down'}],
  [marketOverview+'earnings-calendar/', 'Earnings Calendar', 'calendar', {hint:'Who reports next', compact:'Earnings'}],
  ['/research/scanners/leveraged-etf/', 'ETF Scanner', 'stack', {hint:'Long & inverse'}],
] as const
