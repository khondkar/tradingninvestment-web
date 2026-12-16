// U.S. self-directed taxable accounts. All amounts in USD.
// Links lead to the brokers' own disclosures, not referral destinations.
export const reviewed = '2026-12-16'
export type Brokerage = {
  id: string
  name: string
  mark: string
  color: string
  website: string
}
export type Broker = Brokerage & {
  stock: number | null
  etf: number | null
  etfScope?: string
  recurring: 'Stocks & ETFs' | 'ETFs only' | 'Vanguard ETFs' | 'Mutual funds only' | 'Dividends' | 'Check terms'
  transfer: number
  conditions: string
  orders: string
  schedule: string
  sources: { pricing: string, fractions: string, recurring: string, transfer?: string }
}

export const brokers: Broker[] = [
  {
    id: 'schwab', name: 'Charles Schwab', mark: 'CS', color: '#006e9e',
    website: 'https://www.schwab.com/',
    stock: 1, etf: 1, recurring: 'Mutual funds only', transfer: 50,
    conditions: 'Schwab charges $50 for a full outgoing transfer. A partial transfer is free.',
    orders: 'Dollar orders start at $1 for eligible U.S.-listed stocks and ETFs. Check the symbol before placing an order.',
    schedule: 'Schwab’s Automatic Investment Plan covers eligible mutual funds. Its fractional stock and ETF orders are separate.',
    sources: {
      pricing: 'https://www.schwab.com/legal/schwab-pricing-guide-for-individual-investors',
      fractions: 'https://www.schwab.com/fractional-shares',
      recurring: 'https://www.schwab.com/content/how-to-automatically-invest-mutual-funds',
    },
  },
  {
    id: 'etrade', name: 'E*TRADE', mark: 'E*', color: '#542b99',
    website: 'https://us.etrade.com/home',
    stock: 5, etf: 5, recurring: 'ETFs only', transfer: 75,
    conditions: 'E*TRADE lists a $75 fee for a full outgoing account transfer.',
    orders: 'Direct fractional orders require at least $5. Eligible securities can be ordered to three decimal places.',
    schedule: 'Automatic Investing starts at $25 per recurring investment in eligible ETFs. The $5 direct order minimum does not apply to that plan.',
    sources: {
      pricing: 'https://us.etrade.com/what-we-offer/pricing-and-rates',
      fractions: 'https://us.etrade.com/what-we-offer/investment-choices/fractional-shares',
      recurring: 'https://us.etrade.com/what-we-offer/investment-choices/etfs',
    },
  },
  {
    id: 'etoro', name: 'eToro', mark: 'eT', color: '#227443',
    website: 'https://www.etoro.com/en-us/',
    stock: 10, etf: 10, recurring: 'Check terms', transfer: 75,
    conditions: 'eToro USA Securities lists a $75 fee for an outgoing ACATS transfer.',
    orders: 'The U.S. minimum trade size is $10 for both stocks and ETFs. These terms apply to the U.S. securities account.',
    schedule: 'eToro describes recurring investments across several markets. We could not confirm U.S. availability for stock and ETF orders. Check your account before relying on this feature.',
    sources: {
      pricing: 'https://www.etoro.com/en-us/customer-service/disclosures/inapp/',
      fractions: 'https://help.etoro.com/en-us/s/article/what-is-the-minimum-trade-size-US',
      recurring: 'https://www.etoro.com/investing/recurring-investment/',
      transfer: 'https://www.etoro.com/wp-content/uploads/2021/10/Fees_Schedule.pdf#page=3',
    },
  },
  {
    id: 'fidelity', name: 'Fidelity', mark: 'F', color: '#236641',
    website: 'https://www.fidelity.com/',
    stock: 1, etf: 1, recurring: 'Stocks & ETFs', transfer: 0,
    conditions: 'Fidelity lists a $0 transfer-of-assets fee. Fractional positions cannot transfer in kind.',
    orders: 'Eligible exchange-listed securities can be purchased in dollars. The smallest fractional quantity is 0.001 share and the order must be worth at least $1.',
    schedule: 'Set up recurring purchases of eligible stocks or ETFs. Fidelity places these purchases as market orders on the scheduled investment day.',
    sources: {
      pricing: 'https://www.fidelity.com/trading/commissions',
      fractions: 'https://www.fidelity.com/trading/fractional-shares',
      recurring: 'https://www.fidelity.com/trading/recurring-investment',
    },
  },
  {
    id: 'firstrade', name: 'Firstrade', mark: 'FT', color: '#144d93',
    website: 'https://www.firstrade.com/',
    stock: 5, etf: 5, recurring: 'Dividends', transfer: 75,
    conditions: 'Firstrade charges $75 for a full outgoing ACAT transfer and $55 for a partial transfer.',
    orders: 'Eligible stocks and ETFs support fractional trades starting at $5. You can enter a dollar amount or a share quantity.',
    schedule: 'Firstrade can reinvest eligible dividends. We could not verify scheduled purchases of stocks or ETFs with new cash, so the recurring ETF filter excludes Firstrade.',
    sources: {
      pricing: 'https://www.firstrade.com/accounts/brokerage',
      fractions: 'https://www.firstrade.com/trading/fractional-shares',
      recurring: 'https://www.firstrade.com/trading/dividend-reinvestment',
      transfer: 'https://www.firstrade.com/trading/pricing/special-services',
    },
  },
  {
    id: 'ibkr', name: 'Interactive Brokers', mark: 'IB', color: '#bf333d',
    website: 'https://www.interactivebrokers.com/en/home.php',
    stock: 1, etf: 1, recurring: 'Stocks & ETFs', transfer: 0,
    conditions: 'Interactive Brokers charges no fee for outgoing ACATS transfers. Other transfer methods can carry fees.',
    orders: 'This comparison uses IBKR Lite for eligible U.S. residents. Fractional trading permissions and security eligibility apply. Certain orders and trading sessions have separate commission rules.',
    schedule: 'Recurring investments are available for eligible stocks and ETFs that support fractional trading. Check the applicable commission for the scheduled order.',
    sources: {
      pricing: 'https://www.interactivebrokers.com/support/faq/content/much-charge-us-stocks-28238472',
      transfer: 'https://www.interactivebrokers.com/support/faq/content/charge-fee-acats-transfers-32666409',
      fractions: 'https://www.interactivebrokers.com/en/trading/fractional-trading.php',
      recurring: 'https://www.interactivebrokers.com/support/faq/content/overview-recurring-investment-feature-1112361625',
    },
  },
  {
    id: 'chase', name: 'J.P. Morgan', mark: 'JP', color: '#424752',
    website: 'https://www.chase.com/personal/investments/online-investing',
    stock: 5, etf: 5, recurring: 'Stocks & ETFs', transfer: 75,
    conditions: 'J.P. Morgan charges $75 when all assets leave a self-directed brokerage account through a transfer.',
    orders: 'J.P. Morgan Self-Directed Investing accepts eligible fractional stock and ETF market orders from $5 during regular market hours.',
    schedule: 'Schedule recurring purchases of eligible stocks, ETFs or mutual funds. Investment minimums and eligible account types vary.',
    sources: {
      pricing: 'https://www.chase.com/personal/investments/online-investing/pricing',
      fractions: 'https://www.chase.com/personal/investments/online-investing/fractional-shares',
      recurring: 'https://www.chase.com/personal/investments/faqs/self-directed-investing',
    },
  },
  {
    id: 'public', name: 'Public', mark: 'P', color: '#263c9c',
    website: 'https://public.com/',
    stock: 5, etf: null, recurring: 'Stocks & ETFs', transfer: 100,
    conditions: 'Public charges $100 for an outgoing account transfer. It liquidates fractional stock positions during the transfer.',
    orders: 'Public lists a $5 minimum for fractional stock purchases. We could not verify a separate minimum for fractional ETF orders. Check the order ticket for the selected ETF.',
    schedule: 'Investment Plans automate eligible stock and ETF purchases. A plan can carry transaction fees even when standard online trades have no commission.',
    sources: {
      pricing: 'https://public.com/invest/etfs',
      fractions: 'https://help.public.com/en/articles/1694953-what-is-the-minimum-amount-to-invest-in-stock',
      recurring: 'https://help.public.com/en/articles/7260782-what-are-the-fees-for-investment-plans',
      transfer: 'https://help.public.com/en/articles/5802766-transferring-your-brokerage-account-out-of-public',
    },
  },
  {
    id: 'robinhood', name: 'Robinhood', mark: 'RH', color: '#2a592d',
    website: 'https://robinhood.com/us/en/',
    stock: 1, etf: 1, recurring: 'Stocks & ETFs', transfer: 100,
    conditions: 'Robinhood charges $100 for either a full or partial outgoing ACATS transfer.',
    orders: 'Fractional orders start at $1 for eligible securities. Eligibility depends on the security’s listing, price and market capitalization.',
    schedule: 'Recurring purchases are available for eligible stocks and ETFs. Security availability can change.',
    sources: {
      pricing: 'https://robinhood.com/us/en/support/articles/trading-fees-on-robinhood/',
      transfer: 'https://robinhood.com/us/en/support/articles/transfer-stocks-out-of-your-robinhood-account/',
      fractions: 'https://robinhood.com/us/en/support/articles/fractional-shares/',
      recurring: 'https://robinhood.com/us/en/support/articles/recurring-investments/',
    },
  },
  {
    id: 'sofi', name: 'SoFi Invest', mark: 'So', color: '#046989',
    website: 'https://www.sofi.com/invest/active/',
    stock: 5, etf: 5, recurring: 'Stocks & ETFs', transfer: 100,
    conditions: 'SoFi’s standard fee schedule lists $100 for an outgoing ACAT transfer.',
    orders: 'Fractional orders start at $5. Look for a dollar purchase option on the order ticket to confirm that a stock or ETF qualifies.',
    schedule: 'Recurring investments are available for selected stocks and ETFs that qualify for fractional trading.',
    sources: {
      pricing: 'https://www.sofi.com/wealth/assets/documents/sofi-invest-fee-schedule.pdf',
      fractions: 'https://support.sofi.com/hc/en-us/articles/360039713732-Can-I-buy-Fractional-Shares-aka-Stock-Bits-from-any-company',
      recurring: 'https://support.sofi.com/hc/en-us/articles/360049860571-What-is-a-Recurring-Investment',
      transfer: 'https://www.sofi.com/wealth/assets/documents/sofi-invest-fee-schedule.pdf#page=2',
    },
  },
  {
    id: 'vanguard', name: 'Vanguard', mark: 'V', color: '#8b1738',
    website: 'https://investor.vanguard.com/',
    stock: null, etf: 1, etfScope: 'Vanguard only', recurring: 'Vanguard ETFs', transfer: 100,
    conditions: 'Vanguard may charge $100 to close an account and transfer all assets to another firm. Exemptions include clients with at least $5 million in qualifying assets and certain advisory clients.',
    orders: 'Vanguard ETFs can be purchased in dollars from $1. Individual stocks and other issuers’ ETFs require a whole share.',
    schedule: 'The recurring ETF plan covers eligible Vanguard ETFs. Check the fee schedule for the separate annual account service fee and e-delivery waiver.',
    sources: {
      pricing: 'https://investor.vanguard.com/client-benefits/investment-fees',
      fractions: 'https://investor.vanguard.com/investor-resources-education/article/what-is-dollar-based-investing',
      recurring: 'https://investor.vanguard.com/content/dam/retail/us/en/pdfs/dollar-based-trading-and-recurring-transactions-terms.pdf#page=4',
    },
  },
  {
    id: 'webull', name: 'Webull', mark: 'W', color: '#2553cd',
    website: 'https://www.webull.com/',
    stock: 1, etf: 1, recurring: 'Stocks & ETFs', transfer: 75,
    conditions: 'Webull charges $75 per outgoing stock transfer, including partial transfers.',
    orders: 'Selected stocks and ETFs support fractional purchases of at least $1 for quantities greater than 0.00001 share.',
    schedule: 'Recurring investments support selected stocks and ETFs. A fixed-dollar plan starts at $1 per setting.',
    sources: {
      pricing: 'https://www.webull.com/pricing',
      transfer: 'https://www.webull.com/help/faq/10958-Initiating-your-transfer',
      fractions: 'https://www.webull.com/help/faq/10959-What-are-fractional-shares-and-how-can-I-trade-them-on-Webull',
      recurring: 'https://www.webull.com/help/faq/10759-Recurring-Investment-on-Stock-ETF',
    },
  },
]

// A website listing does not imply that we have compared the firm's terms.
export const directory: Brokerage[] = [
  ...brokers,
  { id: 'ally', name: 'Ally Invest', mark: 'A', color: '#60256b', website: 'https://www.ally.com/invest/' },
  { id: 'lightspeed', name: 'Lightspeed', mark: 'LS', color: '#25568d', website: 'https://lightspeed.com/' },
  { id: 'merrill', name: 'Merrill Edge', mark: 'ME', color: '#084581', website: 'https://www.merrilledge.com/' },
  { id: 'moomoo', name: 'moomoo', mark: 'M', color: '#934408', website: 'https://www.moomoo.com/us/fractionalshares' },
  { id: 'tastytrade', name: 'tastytrade', mark: 'tt', color: '#a42a37', website: 'https://tastytrade.com/' },
  { id: 'tradestation', name: 'TradeStation', mark: 'TS', color: '#006aa1', website: 'https://www.tradestation.com/' },
  { id: 'tradier', name: 'Tradier', mark: 'T', color: '#286859', website: 'https://tradier.com/' },
  { id: 'wellstrade', name: 'WellsTrade', mark: 'WT', color: '#a52432', website: 'https://www.wellsfargo.com/investing/wellstrade-online-brokerage/' },
].sort((a,b)=>a.name.localeCompare(b.name,'en-US'))

export const filters = [
  { label: '$0 transfer out', match: (b: Broker) => b.transfer === 0 },
  { label: '$1 stock orders', match: (b: Broker) => b.stock === 1 },
  { label: 'Recurring ETFs', match: (b: Broker) => ['Stocks & ETFs', 'ETFs only', 'Vanguard ETFs'].includes(b.recurring) },
]

export function findBrokers(search: string, active: number[], sort: string) {
  const query = search.toLowerCase().replace(/[^a-z0-9]/g, '')
  const results = brokers.filter(b => (b.name + b.id + (b.id === 'ibkr' ? 'Lite' : '')).toLowerCase()
    .replace(/[^a-z0-9]/g, '').includes(query) && active.every(i => filters[i].match(b)))
  if (sort === 'fee') results.sort((a, b) => a.transfer - b.transfer)
  if (sort === 'stock') results.sort((a, b) => (a.stock ?? Infinity) - (b.stock ?? Infinity))
  return results
}

export function feeShare(fee: number, balance: number) {
  if (!Number.isFinite(balance) || balance <= 0) return '—'
  const share = fee / balance * 100
  if (share > 0 && share < 0.01) return '<0.01%'
  return share.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + '%'
}
