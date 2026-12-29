// Editorial search copy is independent of the short labels shown on directory cards.
// Use the same fields for the static head, social tags and hydrated routes.
type SearchCopy = { title?: string; description: string }

const pages: Record<string, SearchCopy> = {
  '/research/': {
    title: "Stock Market Research, ETF Backtests and Historical Returns | TNI",
    description: "Find original TNI research on stocks, ETFs and indexes. Compare long-term returns, test investing strategies and see how long losses took to recover.",
  },
  '/research/archive/': {
    title: "Search TNI Research | Stocks, ETFs and Market History",
    description: "Search TNI’s archive by ticker, company or topic to find historical returns, ETF backtests, stock market crashes and earnings studies.",
  },
  '/research/etfs/': {
    title: "ETF Research | Fund Returns, Drawdowns and Backtests",
    description: "Browse ETFs by ticker or leverage. Compare QQQ, QLD and TQQQ, explore SPY and IWM returns, and see how funds recovered after steep losses.",
  },
  '/research/etfs/amdl/': {
    title: "AMDL Research | Leveraged AMD ETF",
    description: "Explore AMDL research on leveraged AMD exposure. Review historical returns, the fund’s largest declines and how long it took to recover.",
  },
  '/research/etfs/amdl/topics/returns/': {
    title: "AMDL Historical Returns | TNI Research",
    description: "How steep were AMDL’s losses from its highs? Follow the leveraged AMD fund’s returns through each drawdown and see when it regained lost ground.",
  },
  '/research/etfs/iwm/': {
    title: "IWM Research | iShares Russell 2000 ETF",
    description: "Find IWM research on U.S. small-cap stocks. Review Russell 2000 ETF returns since 2001 and compare performance across different holding periods.",
  },
  '/research/etfs/iwm/topics/returns/': {
    title: "IWM Historical Returns | TNI Research",
    description: "Check IWM returns by year since 2001. Compare the Russell 2000 ETF’s five-year performance with ten- and twenty-year results and its historical average.",
  },
  '/research/etfs/ixic/': {
    title: "Nasdaq Composite (IXIC) | Semiconductor Selloff Research",
    description: "Explore the Nasdaq Composite selloff in 2026. Compare the index’s decline with losses in semiconductor stocks, the SMH fund and leveraged SOXL.",
  },
  '/research/etfs/ixic/topics/history/': {
    title: "Nasdaq Composite History | The 2026 Chip Selloff",
    description: "Revisit the October 2026 Nasdaq decline. See how losses from each index or fund’s own high differed across the Nasdaq Composite, Nasdaq-100, SMH and SOXL.",
  },
  '/research/etfs/leveraged/': {
    title: "Leveraged ETFs | Returns, Drawdowns and Recovery Times",
    description: "Compare the performance of leveraged ETFs such as TQQQ, QLD, SOXL and UPRO. Examine their drawdowns, recovery times and results against benchmarks.",
  },
  '/research/etfs/leveraged/topics/comparisons/': {
    description: "Compare 2× QLD and 3× TQQQ with QQQ. See how leverage affected a lump sum, monthly purchases and strategies that waited for a price signal.",
  },
  '/research/etfs/leveraged/topics/history/': {
    description: "See how SOXL fell during the 2026 semiconductor selloff. Compare the size of its decline with SMH, the chip index and the broader Nasdaq market.",
  },
  '/research/etfs/leveraged/topics/other/': {
    description: "How closely did SNXX follow SNDK over a month? Explore the effect of daily leverage on SanDisk exposure, volatility and peak-to-trough losses.",
  },
  '/research/etfs/leveraged/topics/returns/': {
    description: "Review annual returns for leveraged ETFs including QLD, TQQQ, SOXL and UPRO. Find studies of single-stock funds tied to AMD, NVIDIA and Tesla.",
  },
  '/research/etfs/leveraged/topics/risk/': {
    description: "How long did leveraged Nasdaq ETFs take to recover? Compare QLD and TQQQ with QQQ and examine what happened when investors waited for a dip.",
  },
  '/research/etfs/nvdl/': {
    title: "NVDL Research | Leveraged NVIDIA ETF",
    description: "Explore NVDL, the daily leveraged NVIDIA ETF. Compare fund holdings and historical performance with NVDA shares over different time periods.",
  },
  '/research/etfs/nvdl/topics/returns/': {
    title: "NVDL Historical Returns | TNI Research",
    description: "Review annual NVDL returns from 2023 onward. Compare the fund’s one- and three-year performance with NVIDIA stock and explore the ETF’s holdings.",
  },
  '/research/etfs/qld/': {
    title: "QLD Research | 2× Nasdaq-100 Returns and Drawdowns",
    description: "Review ProShares Ultra QQQ returns, drawdowns and recoveries. Compare 2× QLD with QQQ and TQQQ under monthly investing and dip-buying strategies.",
  },
  '/research/etfs/qld/topics/comparisons/': {
    title: "QLD vs. QQQ and TQQQ | Comparing Investment Strategies",
    description: "Compare 2× QLD with QQQ and 3× TQQQ. See how monthly purchases, a 20% dip rule and a 200-day moving average changed the results over ten years.",
  },
  '/research/etfs/qld/topics/returns/': {
    title: "QLD Historical Returns | TNI Research",
    description: "How long did QLD take to recover from its steepest loss? Follow the 2× Nasdaq-100 ETF from its prior high through the decline and subsequent recovery.",
  },
  '/research/etfs/qld/topics/risk/': {
    title: "QLD Drawdowns and Risk | TNI Research",
    description: "Explore how QLD’s drawdowns and time to recovery compared with QQQ and TQQQ. Check whether waiting for a 20% decline changed the outcome.",
  },
  '/research/etfs/qqq/': {
    title: "QQQ Research | Nasdaq-100 Returns and ETF Comparisons",
    description: "Explore Invesco QQQ returns since 2000. Compare the Nasdaq-100 ETF with QLD and TQQQ and see how different purchase schedules changed the results.",
  },
  '/research/etfs/qqq/topics/comparisons/': {
    title: "QQQ vs. Leveraged Nasdaq ETFs | Strategy Backtests",
    description: "Compare QQQ with QLD and TQQQ using monthly purchases, lump sums and entry rules. See when the starting date changed which fund finished ahead.",
  },
  '/research/etfs/qqq/topics/returns/': {
    title: "QQQ Historical Returns | TNI Research",
    description: "Review QQQ annual returns since 2000. Count winning and losing years and compare the Nasdaq-100 fund’s five-, ten- and twenty-year performance.",
  },
  '/research/etfs/qqq/topics/risk/': {
    title: "QQQ Drawdowns and Risk | TNI Research",
    description: "How much risk did leverage add to QQQ? Compare the depth of drawdowns and time to recovery for QQQ, QLD and TQQQ across the same market periods.",
  },
  '/research/etfs/regular/': {
    title: "SPY, QQQ and IWM | Unleveraged ETF Research",
    description: "Explore SPY, QQQ and IWM research. Review historical returns for the S&P 500, Nasdaq-100 and Russell 2000 ETFs and open the studies for each fund.",
  },
  '/research/etfs/snxx/': {
    title: "SNXX Research | Leveraged SanDisk ETF",
    description: "Compare SNXX with SanDisk stock. Explore monthly performance, weekday returns, volatility and how daily leverage affected the fund’s drawdowns.",
  },
  '/research/etfs/snxx/topics/other/': {
    title: "SNXX Research Studies | TNI Research",
    description: "Explore SNXX and SNDK side by side. Compare weekday gains and losses, monthly returns, cumulative growth and volatility in the interactive charts.",
  },
  '/research/etfs/soxl/': {
    title: "SOXL Research | Leveraged Semiconductor ETF",
    description: "Explore SOXL research on semiconductor rallies and selloffs. Compare the leveraged ETF with SMH and the Nasdaq through drawdowns and recoveries.",
  },
  '/research/etfs/soxl/topics/returns/': {
    title: "SOXL Historical Returns | TNI Research",
    description: "SOXL and SMH reached a low on the same day in 2022. Compare their returns and see why SOXL needed 1,230 days to recover while SMH needed 272.",
  },
  '/research/etfs/spy/': {
    title: "SPY Research | S&P 500 ETF Returns, Drawdowns and Doji Tests",
    description: "Find SPY research on S&P 500 returns, drawdowns and recovery times. Explore a separate study of how SPY traded after Doji candlesticks.",
  },
  '/research/etfs/spy/topics/other/': {
    title: "SPY Doji Research | Candlestick Pattern Studies",
    description: "Did a Doji signal a reversal in SPY? Review TNI’s 26-year test of 676 patterns across 6,726 trading sessions, including market conditions and confirmation.",
  },
  '/research/etfs/spy/topics/returns/': {
    title: "SPY Historical Returns | TNI Research",
    description: "How far did SPY fall from its previous highs? Follow the S&P 500 ETF through major drawdowns and compare recovery times with historical returns.",
  },
  '/research/etfs/topics/comparisons/': {
    description: "Compare buying and holding QQQ, QLD or TQQQ with monthly investing. Explore how the starting date and the rule for investing cash changed the results.",
  },
  '/research/etfs/topics/history/': {
    description: "Revisit the 2026 Nasdaq selloff through SMH and SOXL. See how semiconductor ETF losses compared with the declines in the broader Nasdaq indexes.",
  },
  '/research/etfs/topics/other/': {
    description: "Browse ETF studies on SPY and SNXX. Explore the evidence behind Doji candlesticks on SPY and compare a leveraged SanDisk ETF with its underlying stock.",
  },
  '/research/etfs/topics/returns/': {
    description: "Find historical returns for SPY, IWM, QQQ and leveraged ETFs. Explore yearly performance and see how deep losses became before funds recovered.",
  },
  '/research/etfs/topics/risk/': {
    description: "How did leverage change the downside of owning Nasdaq ETFs? Compare QQQ, QLD and TQQQ through drawdowns, recovery periods and different entry rules.",
  },
  '/research/etfs/tqqq/': {
    title: "TQQQ Research | Returns, Drawdowns and Investing Strategies",
    description: "Compare TQQQ with QQQ and QLD. Explore annual returns, drawdowns and recovery times, then see how monthly investing fared against buying a 20% dip.",
  },
  '/research/etfs/tqqq/topics/comparisons/': {
    title: "TQQQ vs. QLD and QQQ | Monthly Investing and Dip Buying",
    description: "When did TQQQ beat QLD and QQQ? Compare lump sums with monthly investing and see how a 20% dip rule performed in 82 overlapping ten-year periods.",
  },
  '/research/etfs/tqqq/topics/returns/': {
    title: "TQQQ Historical Returns | TNI Research",
    description: "How long did TQQQ take to recover from an 81.66% drawdown? Review yearly and monthly returns alongside the declines experienced by QQQ and QLD.",
  },
  '/research/etfs/tqqq/topics/risk/': {
    title: "TQQQ Drawdowns and Risk | TNI Research",
    description: "Explore TQQQ drawdowns and the wait to recover. See how investment timing and daily leverage affected losses compared with QLD and unleveraged QQQ.",
  },
  '/research/etfs/tsll/': {
    title: "TSLL Research | Leveraged Tesla ETF",
    description: "Find research on TSLL, the daily leveraged Tesla ETF. Compare the fund’s holdings and return history with the performance of Tesla shares.",
  },
  '/research/etfs/tsll/topics/returns/': {
    title: "TSLL Historical Returns | TNI Research",
    description: "Check TSLL returns by year since 2023. Compare the daily leveraged ETF with Tesla stock and see how performance differed over one and three years.",
  },
  '/research/etfs/upro/': {
    title: "UPRO Research | Leveraged S&P 500 ETF",
    description: "Explore UPRO research on leveraged S&P 500 returns. Compare losses and recoveries with SPY and see how the fund performed alongside TQQQ.",
  },
  '/research/etfs/upro/topics/returns/': {
    title: "UPRO Historical Returns | TNI Research",
    description: "UPRO lost 76.82% in its deepest drawdown in TNI’s study. Compare its returns with SPY and TQQQ and see how long it took to recover from the low.",
  },
  '/research/history-and-risk/': {
    title: "Market History and Risk | Crashes, Cycles and Market Leaders",
    description: "Explore U.S. stock market history through index returns, crash comparisons and recovery timelines. See how market leaders changed across decades.",
  },
  '/research/history-and-risk/topics/comparisons/': {
    description: "Which companies led the U.S. stock market in each decade? Compare the top ten by market value and see which leaders kept their place over time.",
  },
  '/research/history-and-risk/topics/history/': {
    description: "Explore market cycles from the 1929 crash to the AI stock selloff. Follow the Dow across a century and compare market leaders and recovery periods.",
  },
  '/research/history-and-risk/topics/risk/': {
    description: "Compare S&P 500 corrections with the 2026 Nasdaq decline. Review what past drawdowns and short-lived rallies reveal about the risk of further losses.",
  },
  '/research/indexes/': {
    title: "S&P 500, Nasdaq and Dow Jones | Index Research",
    description: "Compare the S&P 500, Nasdaq Composite and Dow Jones. Find index returns, market history and studies of companies and sectors covered by TNI.",
  },
  '/research/indexes/dow/': {
    title: "Dow Jones Research | DJIA History, Returns and Companies",
    description: "Explore the Dow Jones Industrial Average across a century of market history. Find annual returns, crash studies and research on individual Dow stocks.",
  },
  '/research/indexes/dow/companies/': {
    description: "Find Dow Jones Industrial Average companies by name or ticker. Open individual research pages to compare annual gains and losses across holding periods.",
  },
  '/research/indexes/dow/sectors/': {
    description: "Which Dow stocks does TNI cover in each sector? Browse research on technology, financials, consumer discretionary and communication services companies.",
  },
  '/research/indexes/dow/sectors/communication-services/': {
    title: "Dow Jones Communication Services Stocks | TNI Research",
    description: "Find communication services companies in TNI’s Dow Jones directory. Open the available company research to examine stock performance over time.",
  },
  '/research/indexes/dow/sectors/consumer-discretionary/': {
    title: "Dow Jones Consumer Discretionary Stocks | TNI Research",
    description: "Browse TNI research on consumer discretionary companies in the Dow. Select a stock to examine annual performance and returns over multiple years.",
  },
  '/research/indexes/dow/sectors/financials/': {
    title: "Dow Jones Financials Stocks | TNI Research",
    description: "Explore TNI’s coverage of Dow Jones financial stocks. Find Goldman Sachs returns, comparisons with the S&P 500 and research on quarterly earnings.",
  },
  '/research/indexes/dow/sectors/industrials/': {
    title: "Dow Jones Industrial Sector Stocks | TNI Research",
    description: "Explore industrial companies in the Dow Jones Industrial Average. See how Caterpillar recovered from the financial crisis and compare CAT returns with DIA.",
  },
  '/research/indexes/dow/sectors/technology/': {
    title: "Dow Jones Information Technology Stocks | TNI Research",
    description: "Explore technology companies covered in the Dow Jones directory. Follow links to individual stock studies and compare gains and losses by year.",
  },
  '/research/indexes/dow/studies/': {
    description: "Browse studies of Dow returns, dividend income and inflation. Follow the index through the 1929 crash and major events on a century-long chart.",
  },
  '/research/indexes/dow/topics/history/': {
    description: "Follow the Dow Jones Industrial Average through 100 years of major events. Explore the 1929 crash and see how it fits into the index’s longer history.",
  },
  '/research/indexes/dow/topics/returns/': {
    description: "Compare Dow Jones price returns with dividend-adjusted and inflation-adjusted results. Explore annual gains, drawdowns and recovery times.",
  },
  '/research/indexes/nasdaq/': {
    title: "Nasdaq Research | Composite Returns and Listed Companies",
    description: "Explore Nasdaq Composite returns, corrections and recoveries. Find separate company studies by ticker or sector for stocks listed on the Nasdaq.",
  },
  '/research/indexes/nasdaq/companies/': {
    description: "Search Nasdaq-listed companies by name or ticker to find stock return histories. Listings are separate from historical Nasdaq Composite membership.",
  },
  '/research/indexes/nasdaq/sectors/': {
    description: "Explore TNI’s coverage of Nasdaq-listed stocks by sector. Find company research in technology, consumer discretionary and communication services.",
  },
  '/research/indexes/nasdaq/sectors/communication-services/': {
    title: "Nasdaq Communication Services Stocks | TNI Research",
    description: "Find Nasdaq-listed communication services stocks covered by TNI. Explore Alphabet’s stock performance and historical returns for GOOGL by year.",
  },
  '/research/indexes/nasdaq/sectors/consumer-discretionary/': {
    title: "Nasdaq Consumer Discretionary Stocks | TNI Research",
    description: "Which Nasdaq-listed consumer discretionary stocks does TNI track? Find company research and review each stock’s historical gains and losses.",
  },
  '/research/indexes/nasdaq/sectors/technology/': {
    title: "Nasdaq Information Technology Stocks | TNI Research",
    description: "Explore Nasdaq-listed technology stocks in TNI’s directory. Find individual return histories for chip, software and hardware companies.",
  },
  '/research/indexes/nasdaq/studies/': {
    description: "Find TNI studies of Nasdaq Composite annual and monthly returns, the 2026 selloff in AI stocks and the market’s recovery from the dot-com crash.",
  },
  '/research/indexes/nasdaq/topics/history/': {
    description: "Follow the Nasdaq through the dot-com crash and the 2026 AI selloff. Explore how semiconductor stocks performed and when recovery attempts lost ground.",
  },
  '/research/indexes/nasdaq/topics/returns/': {
    description: "Find Nasdaq Composite annual returns by year. Compare the gains at year-end with the largest declines and the time it took to reach prior highs.",
  },
  '/research/indexes/nasdaq/topics/risk/': {
    description: "Compare Nasdaq drawdowns with losses in AI chip stocks. Review the 2026 rebound attempts and see how the damage compared with the dot-com bust.",
  },
  '/research/indexes/nasdaq/topics/seasonality/': {
    description: "Explore Nasdaq Composite returns by month since 1972. Check the best and worst calendar months and see how results varied from one year to the next.",
  },
  '/research/indexes/sp-500/': {
    title: "S&P 500 Research | Returns, Sectors and Market History",
    description: "Explore the S&P 500 by index, company or sector. Compare stock performance with the benchmark and find studies of market declines and recoveries.",
  },
  '/research/indexes/sp-500/companies/': {
    description: "Look up an S&P 500 company by ticker or name to find its annual stock returns, market history and related studies in TNI’s research collection.",
  },
  '/research/indexes/sp-500/sectors/': {
    description: "Browse S&P 500 company studies by sector, from financials to technology. Select an industry group to find stock return histories and related research.",
  },
  '/research/indexes/sp-500/sectors/communication-services/': {
    title: "S&P 500 Communication Services Stocks | TNI Research",
    description: "Browse S&P 500 communication services stocks covered by TNI. Find company research and trace how individual stock returns changed from year to year.",
  },
  '/research/indexes/sp-500/sectors/consumer-discretionary/': {
    title: "S&P 500 Consumer Discretionary Stocks | TNI Research",
    description: "Find consumer discretionary stocks in the S&P 500 research directory. Open company studies to compare annual returns and longer holding periods.",
  },
  '/research/indexes/sp-500/sectors/financials/': {
    title: "S&P 500 Financials Stocks | TNI Research",
    description: "Explore S&P 500 financial stocks covered by TNI. Find Berkshire Hathaway and Goldman Sachs research and compare historical returns with the index.",
  },
  '/research/indexes/sp-500/sectors/industrials/': {
    title: "S&P 500 Industrial Sector Stocks | TNI Research",
    description: "Compare Caterpillar with the S&P 500 industrial sector through XLI. Study annual returns, dividend reinvestment and losses during past market declines.",
  },
  '/research/indexes/sp-500/sectors/technology/': {
    title: "S&P 500 Information Technology Stocks | TNI Research",
    description: "Browse research on S&P 500 technology companies. Find hardware, software and chip stocks by name and explore their historical investment returns.",
  },
  '/research/indexes/sp-500/studies/': {
    description: "Review S&P 500 studies on yearly and monthly returns, the frequency of corrections and the historical evidence behind TNI’s market outlook.",
  },
  '/research/indexes/sp-500/topics/history/': {
    description: "Explore long-run S&P 500 returns and the evidence behind TNI’s 2027 outlook. See how the historical average compares with individual market years.",
  },
  '/research/indexes/sp-500/topics/returns/': {
    description: "How did the S&P 500 perform against the Dow and Nasdaq? Compare historical gains with the losses investors faced and the time it took to recover.",
  },
  '/research/indexes/sp-500/topics/risk/': {
    description: "Review past S&P 500 corrections and the risk of a downturn. Explore how the historical record informs TNI’s scenarios for the start of 2027.",
  },
  '/research/indexes/sp-500/topics/seasonality/': {
    description: "Which months have been strongest for the S&P 500? Check monthly returns by year and see how often each calendar month finished with a gain.",
  },
  '/research/jpm-vs-gs-earnings-analysis/': {
    title: "JPMorgan vs. Goldman Sachs Earnings | 46 Reports Compared",
    description: "Compare 46 JPMorgan and Goldman Sachs earnings reports. See how often each bank beat estimates and how shares moved in the first 30 minutes of trading.",
  },
  '/research/market-crashes/': {
    title: "Stock Market Crashes | 1929, the Dot-Com Bust and AI Stocks",
    description: "Explore the 1929 stock market crash, the dot-com bust and the 2026 Nasdaq selloff through historical drawdowns, rebound attempts and recovery times.",
  },
  '/research/market-crashes/topics/history/': {
    description: "Trace the 1929 crash, the dot-com collapse and the 2026 technology selloff. Compare how the declines unfolded and what happened during rebounds.",
  },
  '/research/market-crashes/topics/risk/': {
    description: "Compare the Nasdaq’s decline with losses in AI chip stocks and the dot-com crash. See how measuring from each peak changes the drawdown comparison.",
  },
  '/research/market-history/': {
    title: "U.S. Stock Market History | Returns and Market Cycles",
    description: "Trace U.S. market history through annual returns, monthly patterns, major corrections and the companies that led the stock market in each decade.",
  },
  '/research/market-history/topics/comparisons/': {
    description: "Compare U.S. market leaders by decade and explore AMD’s performance through major downturns. See how rankings and investment outcomes changed over time.",
  },
  '/research/market-history/topics/history/': {
    description: "Trace a century of the Dow, the 1929 crash and shifts in the largest U.S. companies. Explore how later technology selloffs compare with earlier declines.",
  },
  '/research/market-history/topics/returns/': {
    description: "Explore historical returns by year for the Dow, individual stocks and ETFs. Compare the long-term record with the gains and losses in individual years.",
  },
  '/research/market-history/topics/risk/': {
    description: "Explore past S&P 500 corrections and Nasdaq drawdowns. Compare the depth of the AI stock selloff with the dot-com bust and review the recovery paths.",
  },
  '/research/market-history/topics/seasonality/': {
    description: "Compare monthly S&P 500 and Nasdaq returns across years. Use the historical tables to check whether seasonal patterns persisted across both indexes.",
  },
  '/research/market-risk/': {
    title: "Stock Market Risk | Corrections, Drawdowns and Recovery",
    description: "How far did stocks fall and how long did rebounds last? Explore S&P 500 corrections, Nasdaq selloffs and the losses investors faced in chip stocks.",
  },
  '/research/market-risk/topics/history/': {
    description: "How did AI chip stocks fare against the Nasdaq in the 2026 selloff? Compare the size of the declines and rebounds with the dot-com period.",
  },
  '/research/market-risk/topics/risk/': {
    description: "Explore downside risk in the S&P 500, Nasdaq and AI chip stocks. Compare corrections, losses from prior highs and the strength of market rebounds.",
  },
  '/research/stock-forecasts/': {
    title: "AI Stock Forecasts | TNI’s 15-Trading-Day Outlooks",
    description: "Browse TNI stock forecasts over 15 trading days. See how model scores, price trends and company news shape the outlook for each stock.",
  },
  '/research/stocks/': {
    title: "Stock Research by Ticker | Historical Returns and Earnings",
    description: "Find stock research by ticker or company. Explore annual performance, earnings reactions and historical returns for Apple, NVIDIA, Tesla and other stocks.",
  },
  '/research/stocks/aapl/': {
    title: "Apple (AAPL) Stock Research | Returns and Performance",
    description: "Review Apple stock performance since 1981 and explore how AAPL traded around iPhone launches. Compare long-term returns with earnings reactions.",
  },
  '/research/stocks/aapl/topics/comparisons/': {
    title: "Apple Stock and iPhone Launches | Historical Comparisons",
    description: "Did Apple stock rise after new iPhones launched? Compare AAPL price moves around product releases with earnings results in TNI’s historical study.",
  },
  '/research/stocks/aapl/topics/returns/': {
    title: "Apple (AAPL) Historical Returns | TNI Research",
    description: "Find Apple stock returns by year since 1981. Compare AAPL’s five-year performance with shorter and longer periods and count positive and negative years.",
  },
  '/research/stocks/amd/': {
    title: "AMD Stock Research | Returns and NVIDIA Comparisons",
    description: "Explore AMD stock returns, major drawdowns and the wait to recover. Compare the historical record with TNI’s dated outlook for AMD and NVIDIA.",
  },
  '/research/stocks/amd/topics/comparisons/': {
    title: "AMD Comparisons | TNI Research",
    description: "Compare AMD’s stock returns with its deepest losses since 2000. Follow the decline from the high and see how long shareholders waited to break even.",
  },
  '/research/stocks/amd/topics/other/': {
    title: "AMD and NVIDIA | Stock Forecasts and Comparisons",
    description: "Review TNI’s November 2026 comparison of AMD and NVIDIA. See how model signals, price trends and risk shaped the outlook for each chip stock.",
  },
  '/research/stocks/amzn/': {
    title: "Amazon (AMZN) Stock Research | Returns and Performance",
    description: "Trace Amazon stock performance from 1998 onward. Find AMZN return tables and compare individual calendar years with longer investment periods.",
  },
  '/research/stocks/amzn/topics/returns/': {
    title: "Amazon (AMZN) Historical Returns | TNI Research",
    description: "Review Amazon’s annual returns since 1998. See how often AMZN ended a year higher and compare the five-year result with ten- and twenty-year returns.",
  },
  '/research/stocks/ant/': {
    title: "Anthropic IPO | Opening Prices and First-Day Returns",
    description: "Explore the Anthropic IPO through the record of 15 major listings. See how buying at the offer price or the opening trade changed first-day returns.",
  },
  '/research/stocks/ant/topics/history/': {
    title: "Anthropic IPO | Historical First-Day Comparisons",
    description: "Review 15 major IPOs for context on Anthropic’s debut. Compare first-day returns from the offer price and opening trade, including three reversals.",
  },
  '/research/stocks/brk.b/': {
    title: "Berkshire Hathaway (BRK.B) Stock Research | Returns and Performance",
    description: "How did Berkshire Hathaway Class B shares perform against the S&P 500? Find TNI’s BRK.B research and compare the stock with the market over time.",
  },
  '/research/stocks/brk.b/topics/returns/': {
    title: "Berkshire Hathaway (BRK.B) Historical Returns | TNI Research",
    description: "Compare Berkshire Hathaway Class B returns with the S&P 500. Examine how BRK.B performed over the same periods as the broader U.S. stock market.",
  },
  '/research/stocks/crm/': {
    title: "Salesforce (CRM) Stock Research | Returns and Performance",
    description: "Review Salesforce stock research from 2005 onward. See how CRM performed across strong and weak years and compare results over different time spans.",
  },
  '/research/stocks/crm/topics/returns/': {
    title: "Salesforce (CRM) Historical Returns | TNI Research",
    description: "Compare Salesforce returns by year since 2005. See how often CRM gained or lost ground and check the stock’s performance over five and ten years.",
  },
  '/research/stocks/googl/': {
    title: "Alphabet (GOOGL) Stock Research | Returns and Performance",
    description: "Explore Alphabet Class A stock research. Review GOOGL’s annual performance since 2005 and see how gains and losses varied across holding periods.",
  },
  '/research/stocks/googl/topics/returns/': {
    title: "Alphabet (GOOGL) Historical Returns | TNI Research",
    description: "Review annual Alphabet stock returns since 2005. Compare GOOGL’s one-, three- and five-year results with the gains and losses over longer periods.",
  },
  '/research/stocks/gs/': {
    title: "Goldman Sachs (GS) Stock Returns and Earnings Research",
    description: "Explore Goldman Sachs stock performance since 2000 and compare GS with the S&P 500. Review earnings surprises and price reactions alongside JPMorgan.",
  },
  '/research/stocks/gs/topics/other/': {
    title: "Goldman Sachs vs. JPMorgan | Earnings Studies",
    description: "How did Goldman Sachs and JPMorgan shares react to earnings? Compare expectations, reported profits and early trading across 23 reports from each bank.",
  },
  '/research/stocks/gs/topics/returns/': {
    title: "Goldman Sachs (GS) Historical Returns | TNI Research",
    description: "Look up Goldman Sachs returns by year since 2000. Compare GS with the S&P 500 and see what the stock delivered over five, ten and twenty years.",
  },
  '/research/stocks/ibm/': {
    title: "IBM Stock Research | Returns and Performance",
    description: "Find IBM returns dating back to 1963 and TNI’s October 2026 earnings outlook. Explore the stock’s long history alongside its earnings reactions.",
  },
  '/research/stocks/ibm/topics/earnings/': {
    title: "IBM Earnings Research | TNI Research",
    description: "Revisit TNI’s October 22, 2026 IBM earnings outlook. Compare the first 30 minutes of trading with the full-day forecast and past earnings reactions.",
  },
  '/research/stocks/ibm/topics/returns/': {
    title: "IBM Historical Returns | TNI Research",
    description: "Find IBM’s annual stock returns from 1963 onward. Compare five-, ten- and twenty-year performance and see how often the stock ended the year higher.",
  },
  '/research/stocks/jnj/': {
    title: "Johnson & Johnson (JNJ) Stock Research | Returns and Performance",
    description: "Explore Johnson & Johnson stock research since 1971. Review JNJ’s return history across decades, including the years when shareholders lost money.",
  },
  '/research/stocks/jnj/topics/returns/': {
    title: "Johnson & Johnson (JNJ) Historical Returns | TNI Research",
    description: "Check Johnson & Johnson annual returns from 1971 onward. Compare JNJ’s positive and negative years with its five-, ten- and twenty-year performance.",
  },
  '/research/stocks/jpm/': {
    title: "JPMorgan Chase (JPM) Stock Research | Returns and Performance",
    description: "Review JPMorgan Chase stock returns since 1981. Explore the bank’s performance in winning and losing years and compare short and long holding periods.",
  },
  '/research/stocks/jpm/topics/returns/': {
    title: "JPMorgan Chase (JPM) Historical Returns | TNI Research",
    description: "Compare JPMorgan Chase stock returns by year from 1981 onward. Review JPM’s average annual return and the results over five, ten and twenty years.",
  },
  '/research/stocks/ms/': {
    title: "Morgan Stanley (MS) Stock Research | Returns and Performance",
    description: "Explore Morgan Stanley stock research since 1994. Follow annual gains and losses for MS and compare results over one, five, ten and twenty years.",
  },
  '/research/stocks/ms/topics/returns/': {
    title: "Morgan Stanley (MS) Historical Returns | TNI Research",
    description: "Find Morgan Stanley’s yearly returns since 1994. Compare the average result for MS with individual years and check performance over longer periods.",
  },
  '/research/stocks/msft/': {
    title: "Microsoft (MSFT) Stock Research | Returns and Performance",
    description: "Explore Microsoft stock performance since 1987. Review strong and weak calendar years for MSFT and compare the results across holding periods.",
  },
  '/research/stocks/msft/topics/returns/': {
    title: "Microsoft (MSFT) Historical Returns | TNI Research",
    description: "Check Microsoft returns year by year since 1987. Compare MSFT’s five-year performance with one-, three-, ten- and twenty-year results.",
  },
  '/research/stocks/nke/': {
    title: "Nike (NKE) Stock Research | Returns and Performance",
    description: "Browse Nike stock research from 1981 onward. See which years helped or hurt NKE investors and how performance changed over longer holding periods.",
  },
  '/research/stocks/nke/topics/returns/': {
    title: "Nike (NKE) Historical Returns | TNI Research",
    description: "Check Nike’s annual returns since 1981. Compare NKE’s five-year performance with its long-term average and count how many years ended in a loss.",
  },
  '/research/stocks/nvda/': {
    title: "NVIDIA (NVDA) Stock Research | Returns and Performance",
    description: "Find NVIDIA stock research on annual returns, the largest losses and recovery times. See how NVDA performed against the S&P 500 after market declines.",
  },
  '/research/indexes/dow/sectors/consumer-staples/': {
    title: "Dow Jones Consumer Staples Stocks | TNI Research",
    description: "Explore consumer staples in the Dow Jones Industrial Average and compare Walmart returns with the Dow ETF, DIA.",
  },
  '/research/indexes/sp-500/sectors/consumer-staples/': {
    title: "S&P 500 Consumer Staples Stocks | TNI Research",
    description: "See how Walmart compares with SPY and the consumer staples ETF XLP in the S&P 500 research directory.",
  },
  '/research/stocks/csco/': {
    title: 'Cisco (CSCO) Stock Research | TradingNInvestment',
    description: 'Follow $10,000 from Cisco’s dot-com high to the first recovery in price, total return and purchasing power. Compare CSCO with six ETFs and test trading strategies.',
  },
  '/research/stocks/mu/': {
    title: 'Micron Technology (MU) Stock Research | TradingNInvestment',
    description: 'Trace Micron’s one-day recovery from its 2000 peak, compare MU with six ETFs and backtest a portfolio with QQQ and SPY.',
  },
  '/research/stocks/meta/': {
    title: 'Meta Platforms (META) Stock Research | TradingNInvestment',
    description: 'Follow Meta from the Facebook IPO through the 2022 decline and recovery. Check annual returns, ETF exposure and backtests against QQQ and SPY.',
  },
  '/research/stocks/avgo/': {
    title: 'Broadcom (AVGO) Stock Research | TradingNInvestment',
    description: 'Compare Broadcom with SMH after the 2016 merger, see how AVGO recovered from its 2020 drawdown and backtest a portfolio with QQQ and SPY.',
  },
  '/research/stocks/v/': {
    title: 'Visa (V) Stock Research | TradingNInvestment',
    description: 'Follow $10,000 invested at Visa’s first close through the financial crisis and the next decade. Compare Visa with SPY, XLF and four other ETFs.',
  },
  '/research/stocks/hd/': {
    title: 'Home Depot (HD) Stock Research | TradingNInvestment',
    description: 'Track a $10,000 investment in Home Depot through the housing crash. Compare HD stock returns with SPY, XHB and four other ETFs and test trading strategies.',
  },
  '/research/stocks/ko/': {
    title: 'Coca-Cola (KO) Stock Research | TradingNInvestment',
    description: 'How much did dividends add to a $10,000 investment in Coca-Cola? See historical KO returns, compare six ETFs and backtest a portfolio.',
  },
  '/research/stocks/dis/': {
    title: 'Disney (DIS) Stock Research | TradingNInvestment',
    description: 'Follow a $10,000 investment in Disney from its March 2021 high. Compare DIS with six ETFs and test trading strategies with historical prices.',
  },
  '/research/stocks/cvx/': {
    title: 'Chevron (CVX) Stock Research | TradingNInvestment',
    description: 'Explore Chevron stock research, including annual returns, trading simulations and comparisons with six ETFs.',
  },
  '/research/indexes/dow/sectors/energy/': {
    title: 'Dow Jones Energy Stocks | TNI Research',
    description: 'Compare Chevron with the Dow Jones and energy ETFs. See when dividends helped shareholders recover from the 2014 closing high.',
  },
  '/research/indexes/sp-500/sectors/energy/': {
    title: 'S&P 500 Energy Stocks | TNI Research',
    description: 'Compare Chevron with the S&P 500 and energy ETFs. See when dividends helped shareholders recover from the 2014 closing high.',
  },
  '/research/stocks/unh/': {
    title: "UnitedHealth Group (UNH) Stock Research | TradingNInvestment",
    description: "Explore UnitedHealth Group stock research, including annual returns, trading simulations and comparisons with six ETFs.",
  },
  '/research/indexes/dow/sectors/health-care/': {
    title: "Dow Jones Health Care Stocks | TNI Research",
    description: "Browse Dow Jones health care research. Examine UnitedHealth Group returns alongside health care funds and market benchmarks.",
  },
  '/research/indexes/sp-500/sectors/health-care/': {
    title: "S&P 500 Health Care Stocks | TNI Research",
    description: "Browse S&P 500 health care research. Examine UnitedHealth Group returns alongside health care funds and market benchmarks.",
  },
  '/research/stocks/ba/': {
    title: "Boeing (BA) Stock Research | TradingNInvestment",
    description: "Explore Boeing stock performance, the 2020 rebound, backtests and comparisons with the Dow, S&P 500 and aerospace ETFs.",
  },
  '/research/stocks/ba/topics/returns/': {
    title: "Boeing (BA) Historical Returns | TNI Research",
    description: "Compare Boeing price, total and inflation-adjusted returns since 1981. See how far BA fell and how long past recoveries took.",
  },
  '/research/stocks/wmt/': {
    title: "Walmart (WMT) Stock Research | TradingNInvestment",
    description: "Find Walmart stock research, including the 2008 retail comparison, trading simulations and analysis of six ETF benchmarks.",
  },
  '/research/stocks/wmt/topics/returns/': {
    title: "Walmart (WMT) Historical Returns | TNI Research",
    description: "Compare Walmart price, total and inflation-adjusted returns since 1981 and measure the time to recover from each decline.",
  },
  '/research/stocks/cat/': {
    title: "Caterpillar (CAT) Stock Research | TradingNInvestment",
    description: "Explore Caterpillar stock research, including historical returns, ETF holdings, dividend reinvestment and interactive portfolio backtests.",
  },
  '/research/stocks/cat/topics/returns/': {
    title: "Caterpillar (CAT) Historical Returns | TNI Research",
    description: "Review CAT returns by year since 1981 and see how dividends changed the wait to recover from the 2007 peak. Compare Caterpillar with XLI and DIA.",
  },
  '/research/stocks/nvda/topics/history/': {
    title: "NVIDIA and SEC Accounting Cases | Stock Recovery Research",
    description: "What happened to NVIDIA shares after an SEC accounting case? Review the recovery alongside nine other cases, including Enron, in TNI’s historical study.",
  },
  '/research/stocks/nvda/topics/returns/': {
    title: "NVIDIA (NVDA) Historical Returns | TNI Research",
    description: "Compare NVIDIA returns with the S&P 500 from 2000 onward. Trace NVDA’s largest drawdowns and see how long the stock took to regain its prior high.",
  },
  '/research/stocks/tsla/': {
    title: "Tesla (TSLA) Stock Research | Returns and Performance",
    description: "Explore Tesla stock performance since 2011. Compare the biggest gains and losses in TSLA’s annual return history with returns over several years.",
  },
  '/research/stocks/tsla/topics/returns/': {
    title: "Tesla (TSLA) Historical Returns | TNI Research",
    description: "How often did Tesla stock finish the year higher? Check TSLA returns since 2011 and compare the latest one-, three-, five- and ten-year periods.",
  },
  '/research/trading/': {
    title: "Trading Research | Technical Analysis and Market Signals",
    description: "Study Doji candles, Nasdaq rebounds and Apple’s reaction to iPhone launches. Explore how TNI tested trading signals against historical price moves.",
  },
  '/research/trading/candlestick-patterns/': {
    title: "Candlestick Pattern Research | Doji and Reversal Studies",
    description: "What does a Doji tell you about the next move? Explore candlestick research on SPY, including reversal signals, confirmation and the Gravestone Doji.",
  },
  '/research/trading/candlestick-patterns/topics/other/': {
    description: "Compare the shapes of a standard Doji and a Gravestone Doji. See how the open, close and upper shadow affect the interpretation of each candle.",
  },
  '/research/trading/topics/comparisons/': {
    description: "How has Apple stock reacted to new iPhones? Compare historical launches, earnings reports and AAPL price moves in TNI’s event study.",
  },
  '/research/trading/topics/history/': {
    description: "Revisit the December 2026 Nasdaq rebound. Follow the move from the prior low and see why traders questioned whether the rally would hold.",
  },
  '/research/trading/topics/other/': {
    description: "Explore TNI’s trading studies on the Doji and Gravestone Doji. Learn how traders interpret these patterns and test whether a reversal follows.",
  },
  '/research/trading/topics/risk/': {
    description: "Was the Nasdaq bounce strong enough to last? Review the December 2026 selloff and the price levels TNI used to assess the risk of another decline.",
  },
}

export const bankEarningsSearch = pages['/research/jpm-vs-gs-earnings-analysis/']

export function getHubSearch(hub: { path: string; title: string; description: string }) {
  const copy = pages[hub.path]
  return {
    title: copy?.title ?? `${hub.title} | TradingNInvestment`,
    description: copy?.description ?? `${hub.title} at TradingNInvestment. ${hub.description}`,
  }
}
