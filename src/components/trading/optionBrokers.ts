import type { Brokerage } from './regularBrokers'

export const optionsReviewed = '2026-12-16'
export const maxContracts = 100

// All money used in the calculations is in integer US cents.
// One opening order and one closing order for the same long stock option.
type Schedule = {
  rate: number
  closeRate?: number
  minimum?: number
  openingCap?: number
  plan: string
  note: string
  source: string
  extraSource?: string
}

export type OptionBroker = Brokerage & Schedule

const rates: Record<string, Schedule> = {
  ally: {
    rate: 50, plan: 'Self-Directed Trading',
    note: 'Ally charges a contract fee on both orders. Some index products carry a separate fee.',
    source: 'https://www.ally.com/invest/commissions-and-fees/',
  },
  schwab: {
    rate: 65, plan: 'Online retail',
    note: 'Schwab waives the fee for eligible online buys to close at $0.05 or less. The example here sells to close, so the waiver does not apply.',
    source: 'https://www.schwab.com/legal/schwab-pricing-guide-for-individual-investors',
  },
  etrade: {
    rate: 65, plan: '0–29 qualifying trades per quarter',
    note: 'E*TRADE lists $0.50 per contract for clients with 30 or more qualifying trades per quarter. Its low-price waiver covers closing short positions.',
    source: 'https://us.etrade.com/what-we-offer/pricing-and-rates',
  },
  etoro: {
    rate: 0, plan: 'U.S. options account',
    note: 'The U.S. rate applies to eligible options accounts. Separate account fees and regulatory charges can still apply.',
    source: 'https://www.etoro.com/en-us/trading/fees/',
    extraSource: 'https://www.etoro.com/wp-content/uploads/2021/10/Fees_Schedule.pdf',
  },
  fidelity: {
    rate: 65, plan: 'Online retail',
    note: 'Fidelity waives the contract fee on online buys to close at $0.65 or less. Selling a long option to close uses the regular rate.',
    source: 'https://www.fidelity.com/bin-public/060_www_fidelity_com/documents/Brokerage_Commissions_Fee_Schedule.pdf',
    extraSource: 'https://www.fidelity.com/trading/commissions',
  },
  firstrade: {
    rate: 0, plan: 'Online options orders',
    note: 'Firstrade lists no online commission or per-contract fee. Phone orders have a separate schedule.',
    source: 'https://www.firstrade.com/trading/options',
  },
  ibkr: {
    rate: 65, minimum: 100, plan: 'IBKR Lite',
    note: 'This example uses the fixed Lite rate for the first 1,000 U.S. option contracts per month. The $1 minimum applies to each order separately. IBKR Pro has different tiers.',
    source: 'https://www.interactivebrokers.com/en/pricing/commissions-options.php',
  },
  chase: {
    rate: 65, plan: 'J.P. Morgan Self-Directed Investing',
    note: 'The online rate has a $0 base commission plus a fee per contract. Broker-assisted orders have a separate base charge.',
    source: 'https://www.chase.com/personal/investments/online-investing/pricing',
  },
  lightspeed: {
    rate: 50, minimum: 100, plan: 'Web & Mobile, under 500 contracts per month',
    note: 'The Web & Mobile minimum applies to each order. Accounts under $15,000 can also face a monthly commission minimum. Other platforms have different rules.',
    source: 'https://lightspeed.com/pricing-fees/options',
    extraSource: 'https://lightspeed.com/trading-platforms/web-mobile',
  },
  merrill: {
    rate: 65, plan: 'Merrill Edge Self-Directed',
    note: 'An online options order has no base commission. The contract charge applies on entry and exit. Assisted trades may cost more.',
    source: 'https://www.merrilledge.com/pricing',
  },
  moomoo: {
    rate: 0, plan: 'U.S. resident',
    note: 'The U.S. schedule lists no commission, contract fee or platform fee for stock and ETF options. Index options have a separate schedule.',
    source: 'https://www.moomoo.com/us/support/topic4_66',
  },
  public: {
    rate: 0, plan: 'Standard stock options',
    note: 'Public charges no commission or contract fee for stock and ETF options. Potential order flow rebates depend on eligibility and volume. We exclude them.',
    source: 'https://public.com/invest/options-trading',
    extraSource: 'https://help.public.com/en/articles/8609726-what-are-options-order-flow-rebates',
  },
  robinhood: {
    rate: 0, plan: 'Nonprofessional retail',
    note: 'Stock and ETF options carry no retail contract fee. Professional customers and index options have different pricing.',
    source: 'https://robinhood.com/options/',
    extraSource: 'https://robinhood.com/us/en/support/articles/trading-fees-on-robinhood/',
  },
  sofi: {
    rate: 0, plan: 'SoFi Self-Directed Invest',
    note: 'SoFi lists commission-free online options trades. The fee schedule also lists regulatory charges for purchases and sales.',
    source: 'https://www.sofi.com/wealth/assets/documents/sofi-invest-fee-schedule.pdf',
    extraSource: 'https://investors.sofi.com/news/news-details/2025/SoFi-Launches-Options-Level-1-to-Help-Members-Pursue-Risk-Adjusted-Strategies/default.aspx',
  },
  tastytrade: {
    rate: 100, closeRate: 0, openingCap: 1000, plan: 'Stock and ETF options',
    note: 'Opening commissions stop at $10 per leg. A single-leg order reaches the cap at 10 contracts. The closing commission is $0. Clearing and other fees still apply.',
    source: 'https://tastytrade.com/pricing/',
  },
  tradestation: {
    rate: 80, plan: 'U.S. single-leg, 0–500 contracts per month',
    note: 'This is the first monthly volume tier for single-leg orders. Multi-leg orders, higher volume and direct routing have different rates.',
    source: 'https://www.tradestation.com/trading-products/options/',
    extraSource: 'https://www.tradestation.com/pricing/',
  },
  tradier: {
    rate: 35, plan: 'Tradier Lite',
    note: 'Lite has no monthly subscription fee. Pro and Pro Plus charge a subscription and use different equity option rates.',
    source: 'https://tradier.com/pricing',
  },
  vanguard: {
    rate: 100, plan: 'Under $1 million in qualifying assets',
    note: 'The standard rate applies to each contract. Some clients with higher qualifying balances receive a limited number of commission-free trades.',
    source: 'https://investor.vanguard.com/client-benefits/investment-fees',
  },
  webull: {
    rate: 0, plan: 'Self-directed U.S. retail',
    note: 'Webull has separate charges for certain index options and orders of 500 contracts or more. Both fall outside this example.',
    source: 'https://www.webull.com/pricing?tab=options',
    extraSource: 'https://www.webull.com/stock-trading',
  },
  wellstrade: {
    rate: 65, plan: 'WellsTrade online',
    note: 'WellsTrade lists $0 plus a per-contract charge online. Exercise and assignment have separate fees, which do not apply to a sale to close.',
    source: 'https://www.wellsfargo.com/investing/wellstrade-online-brokerage/pricing/',
  },
}

export function optionsFor(directory: Brokerage[]): OptionBroker[] {
  return directory.filter(b => Object.hasOwn(rates, b.id)).map(b => ({
    ...b,
    ...rates[b.id],
    // The regular directory uses a stock-specific landing page for this firm.
    website: b.id === 'moomoo' ? 'https://www.moomoo.com/us/support/topic4_66' : b.website,
  }))
}

export function commission(b: Schedule, qty: number) {
  if (!Number.isInteger(qty) || qty < 1 || qty > maxContracts) return null
  const minimum = b.minimum ?? 0
  const open = Math.min(b.openingCap ?? Infinity, Math.max(minimum, b.rate * qty))
  const close = Math.max(minimum, (b.closeRate ?? b.rate) * qty)
  return { open, close, total: open + close }
}

export function feeModel(b: Schedule) {
  if (b.openingCap) return 'Opening cap'
  if (b.minimum) return 'Order minimum'
  return b.rate ? 'Per contract' : '$0 commission'
}

export function matchOptions(brokers: OptionBroker[], search: string, filter: string, sort: string, qty: number) {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const query = normalize(search)
  const results = brokers.filter(b => (!filter || feeModel(b) === filter) &&
    [b.name, b.id, b.plan].some(label => normalize(label).includes(query)))
  if (sort !== 'name') {
    const direction = sort === 'low' ? 1 : -1
    results.sort((a, b) => direction * ((commission(a, qty)?.total ?? 0) - (commission(b, qty)?.total ?? 0)))
  }
  return results
}
