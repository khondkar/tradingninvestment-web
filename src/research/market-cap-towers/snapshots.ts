// Ranks and nominal market caps transcribed from TNI’s end-of-chapter tower frames.
// Keep the displayed precision and the film’s ordering when rounded values tie.
export interface Snapshot {
  year: number
  title: string
  copy: string
  companies: [string, string][]
}

export const baseline: Snapshot = {
  year: 1929, title: 'The 1929 starting line',
  copy: 'Railroads occupied the last two places, both at roughly $850 million. The biggest business traded on Wall Street was the telephone network. At $2.94 billion, AT&T was worth more than U.S. Steel and DuPont put together.',
  companies: [
    ['AT&T', '$2.94B'], ['General Motors', '$1.76B'], ['General Electric', '$1.76B'],
    ['Standard Oil of New Jersey', '$1.68B'], ['U.S. Steel', '$1.41B'], ['DuPont', '$1.21B'],
    ['Consolidated Gas of New York', '$1.15B'], ['Philadelphia Company', '$1.07B'],
    ['New York Central Railroad', '$850M'], ['Pennsylvania Railroad', '$850M'],
  ],
}

export const snapshots: Snapshot[] = [
  {
    year: 1939, title: 'The railroads fell out. The phone company held on.',
    copy: 'Ten years after the 1929 crash, AT&T and General Motors still held the first two places. Both railroads had left the top ten. The new names included two businesses a shopper would recognize immediately: Sears at $480 million and Coca-Cola at $470 million. Tenth place now cost barely half what it had in 1929.',
    companies: [
      ['AT&T', '$3.19B'], ['General Motors', '$2.34B'], ['DuPont', '$2.01B'],
      ['Standard Oil of New Jersey', '$1.16B'], ['General Electric', '$1.16B'],
      ['Union Carbide & Carbon', '$810M'], ['U.S. Steel', '$570M'], ['The Texas Company', '$480M'],
      ['Sears, Roebuck', '$480M'], ['Coca-Cola', '$470M'],
    ],
  },
  {
    year: 1949, title: 'Four oil companies made the top ten',
    copy: 'Money invested in American oil was spread across several giants. Standard Oil of New Jersey ranked fourth, while Standard Oil of California, the Texas Company and Gulf Oil filled the last three places. The top three looked remarkably familiar after a decade that included a world war: AT&T, General Motors and DuPont finished in the same order as in 1939.',
    companies: [
      ['AT&T', '$3.69B'], ['General Motors', '$3.15B'], ['DuPont', '$2.76B'],
      ['Standard Oil of New Jersey', '$2.02B'], ['Union Carbide & Carbon', '$1.29B'],
      ['General Electric', '$1.21B'], ['Sears, Roebuck', '$1.04B'],
      ['Standard Oil of California', '$890M'], ['The Texas Company', '$830M'], ['Gulf Oil', '$730M'],
    ],
  },
  {
    year: 1959, title: 'IBM arrived halfway up the skyline',
    copy: 'AT&T reached $17.12 billion, followed by General Motors at $15.35 billion. The more revealing number sat halfway down the list. IBM, already worth $8.01 billion, ranked sixth, above U.S. Steel. A buyer looking only at the two leaders would have missed the company that would pass both of them in the next snapshot.',
    companies: [
      ['AT&T', '$17.12B'], ['General Motors', '$15.35B'], ['DuPont', '$12.09B'],
      ['Standard Oil of New Jersey', '$10.69B'], ['General Electric', '$8.71B'], ['IBM', '$8.01B'],
      ['U.S. Steel', '$5.32B'], ['Texaco', '$5.18B'], ['Union Carbide', '$4.42B'], ['Eastman Kodak', '$4.13B'],
    ],
  },
  {
    year: 1969, title: 'IBM passed AT&T by nearly $15 billion',
    copy: 'The mainframe maker climbed from sixth to first in ten years. Its $41.45 billion valuation put it $14.74 billion ahead of AT&T. IBM had company among the makers of office and imaging technology: Eastman Kodak reached fourth and Xerox eighth. Sears still held sixth place, ahead of both General Electric and Gulf Oil.',
    companies: [
      ['IBM', '$41.45B'], ['AT&T', '$26.71B'], ['General Motors', '$19.75B'],
      ['Eastman Kodak', '$13.31B'], ['Standard Oil of New Jersey', '$13.28B'],
      ['Sears, Roebuck', '$10.48B'], ['Texaco', '$8.34B'], ['Xerox', '$8.20B'],
      ['General Electric', '$7.04B'], ['Gulf Oil', '$6.43B'],
    ],
  },
  {
    year: 1979, title: 'Oil took six places. IBM kept first.',
    copy: 'The first two towers almost touched. IBM stood at $37.57 billion and AT&T at $36.56 billion, a gap of just $1.01 billion. Below them, six of the eight remaining companies were oil businesses. Exxon was the largest at $24.19 billion. General Motors and General Electric were the only other names to break up that oil-heavy field.',
    companies: [
      ['IBM', '$37.57B'], ['AT&T', '$36.56B'], ['Exxon', '$24.19B'], ['General Motors', '$14.62B'],
      ['Standard Oil of Indiana', '$11.77B'], ['Mobil', '$11.67B'], ['General Electric', '$11.53B'],
      ['Standard Oil of California', '$9.64B'], ['Atlantic Richfield (ARCO)', '$9.26B'], ['Shell Oil', '$8.38B'],
    ],
  },
  {
    year: 1989, title: 'Exxon took the lead, with GE close behind',
    copy: 'Exxon’s $62.58 billion market cap had taken it past both IBM and AT&T. General Electric, seventh in 1979, was now second at $58.20 billion. Farther down the list, Merck and Bristol-Myers Squibb gave pharmaceuticals two places in the top ten. Even BellSouth, the smallest tower, was worth more than Exxon had been ten years earlier.',
    companies: [
      ['Exxon', '$62.58B'], ['General Electric', '$58.20B'], ['IBM', '$54.48B'], ['AT&T', '$48.94B'],
      ['Philip Morris', '$38.62B'], ['Merck', '$30.64B'], ['Bristol-Myers Squibb', '$29.20B'],
      ['DuPont', '$28.77B'], ['Amoco', '$28.05B'], ['BellSouth', '$27.87B'],
    ],
  },
  {
    year: 1999, title: 'Even tenth place was bigger than the old number one',
    copy: 'America Online ranked tenth at $169.6 billion, more than twice Exxon’s first-place value in 1989. Microsoft led at $604.1 billion. The internet boom also lifted the businesses that supplied its hardware: Cisco ranked third, Intel sixth and Lucent seventh. Yet General Electric still outranked every company except Microsoft.',
    companies: [
      ['Microsoft', '$604.1B'], ['General Electric', '$507.7B'], ['Cisco Systems', '$366.5B'],
      ['Walmart', '$307.8B'], ['ExxonMobil', '$278.2B'], ['Intel', '$275B'],
      ['Lucent Technologies', '$235B'], ['IBM', '$194.4B'], ['Citigroup', '$187.7B'], ['America Online (AOL)', '$169.6B'],
    ],
  },
  {
    year: 2009, title: 'ExxonMobil returned to first. Apple reached fourth.',
    copy: 'After the dot-com bust and the financial crisis, the largest U.S. company was worth $322.7 billion. That would have put ExxonMobil fourth in the 1999 ranking. Apple was now worth $191 billion, just behind Walmart and already ahead of IBM. Johnson & Johnson and Procter & Gamble sat side by side, only $500 million apart.',
    companies: [
      ['ExxonMobil', '$322.7B'], ['Microsoft', '$268.6B'], ['Walmart', '$203.7B'], ['Apple', '$191.0B'],
      ['Johnson & Johnson', '$177.7B'], ['Procter & Gamble', '$177.2B'], ['IBM', '$171.9B'],
      ['JPMorgan Chase', '$171.1B'], ['AT&T', '$165.4B'], ['General Electric', '$161.1B'],
    ],
  },
  {
    year: 2019, title: 'Apple and Microsoft crossed the trillion-dollar line',
    copy: 'Only two companies cleared $1 trillion at year-end: Apple at $1.30 trillion and Microsoft at $1.20 trillion. Alphabet and Amazon followed, separated by about $7 billion. Walmart, third in 2009, had slipped to tenth even as its value grew from $203.7 billion to $337 billion. A business could grow and still lose seven places.',
    companies: [
      ['Apple', '$1.30T'], ['Microsoft', '$1.20T'], ['Alphabet', '$923B'], ['Amazon', '$916B'],
      ['Facebook', '$585B'], ['Berkshire Hathaway', '$554B'], ['JPMorgan Chase', '$437B'],
      ['Johnson & Johnson', '$384B'], ['Visa', '$370B'], ['Walmart', '$337B'],
    ],
  },
  {
    year: 2026, title: 'Apple led at $5 trillion. Broadcom set the floor.',
    copy: 'On December 4, Broadcom ranked tenth at $1.51 trillion, enough to beat every company in the 2019 snapshot. Apple led at $5.03 trillion. The closest contest near the top was between Nvidia and Microsoft, separated by roughly $10 billion on the rounded figures. SpaceX and Anthropic both sat between Amazon and Tesla.',
    companies: [
      ['Apple', '$5.03T'], ['Alphabet', '$3.51T'], ['Nvidia', '$3.35T'], ['Microsoft', '$3.34T'],
      ['Amazon', '$2.75T'], ['SpaceX', '$1.79T'], ['Anthropic', '$1.68T'], ['Tesla', '$1.62T'],
      ['Meta Platforms', '$1.60T'], ['Broadcom', '$1.51T'],
    ],
  },
]
