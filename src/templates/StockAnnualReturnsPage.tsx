import { annualThrough } from '../research/annual-returns/calculations'
import { useMemo, type ReactNode } from 'react'
import type { StockStudy } from '../research/annual-returns/stockDataRegistry'
import { GoldmanSachsReturnsStudy, StockIntro, StockReturnSections } from '../components/research/StockReturnSections'
import AmdAnnualComparison, { AmdCompanyResearch, AmdFourWayChart } from "../components/research/AmdAnnualComparison"
import BerkshireCashBuybacks from "../components/research/BerkshireCashBuybacks"
import brkbMarketEvents from "../data/charts/brkbMarketEvents.json"
import BerkshireMarketDrawdowns from "../components/research/BerkshireMarketDrawdowns"
import brkbDrawdowns from "../data/charts/brkbVsSp500Drawdowns.json"
import StockTotalReturnComparison from '../components/research/StockTotalReturnComparison'
import sp500AnnualReturns from "../data/charts/sp500AnnualReturns.json"
import nkeDrawdowns from "../data/charts/nkeVsSp500Drawdowns.json"
import jpmDrawdowns from "../data/charts/jpmVsSp500Drawdowns.json"

import type {
  AnnualReturnsAssetConfig,
} from "../research/annual-returns/types"

import type {
  AnnualReturnsPageData,
} from "../research/annual-returns/pageShared"

import GenericAnnualReturnsPage from "./GenericAnnualReturnsPage"
import AnnualReturnsFAQ from "../components/research/AnnualReturnsFAQ"
import DividendCompoundingExplorer, {
  type ReturnMethodRow,
} from "../components/charts/DividendCompoundingExplorer"
import LeveragedEtfDrawdownComparison, {
  type LeveragedEtfDrawdownDataset,
} from "../components/research/LeveragedEtfDrawdownComparison"
import CompanyContext from '../components/research/CompanyContext'


// ============================================================================
// TNI STOCK ANNUAL RETURNS — SHARED STOCK ADAPTER
//
// Purpose:
// - Render any stock through TNI's shared annual-return research engine.
// - Automatically compare every stock with the S&P 500.
// - Keep stock pages configuration-driven rather than page-specific.
// ============================================================================

export type StockAnnualReturnsPageProps = {
  study?: StockStudy
  config: AnnualReturnsAssetConfig
  dataset: AnnualReturnsPageData
  returnMethodsData?: ReturnMethodRow[]
  drawdownData?: LeveragedEtfDrawdownDataset
}


const benchmarkDataset =
  sp500AnnualReturns as AnnualReturnsPageData


export default function StockAnnualReturnsPage({
  config,
  study,
  dataset,
  returnMethodsData,
  drawdownData,
}: StockAnnualReturnsPageProps) {
  // Keep the component identity stable while a reader changes chart filters.
  const Body = useMemo(() => {
    if (!study || !returnMethodsData) return undefined
    return function Measures({children}: {children?: ReactNode}) {
      return <StockReturnSections config={config} study={study} methods={returnMethodsData}>
        {children}
      </StockReturnSections>
    }
  }, [config, study, returnMethodsData])

  const compact = config.symbol === 'GS' && Boolean(study && returnMethodsData)
  const effectiveDrawdownData =
    drawdownData ??
    (config.symbol === "BRK.B"
      ? (brkbDrawdowns as LeveragedEtfDrawdownDataset)
      : config.symbol === "NKE"
      ? (nkeDrawdowns as LeveragedEtfDrawdownDataset)
      : config.symbol === "JPM"
        ? (jpmDrawdowns as LeveragedEtfDrawdownDataset)
        : undefined)

  return (
    <GenericAnnualReturnsPage
      config={config}
      compact={compact}
      dataset={dataset}
      Body={Body}
      showStatisticsHeading={!study}
      showPeriodReturns={!study}
      returnsArticle={compact && study && returnMethodsData
        ? <GoldmanSachsReturnsStudy study={study} methods={returnMethodsData} />
        : undefined}
      assetAsOfDate={study?.risk.through}
      benchmarkAsOfDate={study && annualThrough(benchmarkDataset)}
      adjustedReturnsThrough={study?.real.at(-1)?.date}
      benchmarkDataset={benchmarkDataset}
      benchmarkName="S&P 500"
      finalSection={config.symbol === "AMD" ? <AmdAnnualComparison /> : config.symbol === "BRK.B" ? <BerkshireCashBuybacks /> : undefined}
      introContent={study ? <StockIntro study={study} config={config} /> : config.symbol === "BRK.B" ? (
        <>
          <p style={{ maxWidth: 900, margin: "18px 0 0", color: "#10233f", fontSize: 18, fontWeight: 700, lineHeight: 1.75 }}>
            Berkshire had a shallower drawdown than the S&amp;P 500 in
            {" "}{brkbMarketEvents.asset_shallower_count} of {brkbMarketEvents.corrections.length}
            {" "}market declines—but a deeper drawdown in {brkbMarketEvents.asset_deeper_count}.
            {brkbMarketEvents.ties > 0 && <> There were {brkbMarketEvents.ties} tied windows.</>}
            {" "}Its defensive reputation doesn&apos;t tell the whole story.
            Compare every qualifying decline, inspect recovery dates, and see which
            periods Berkshire struggled through. Both assets are measured within
            the same S&amp;P 500 peak-to-trough windows.
          </p>
          <aside
            id="brkb-prediction-lab"
            aria-labelledby="brkb-prediction-lab-title"
            style={{
              marginTop: 24,
              padding: "clamp(20px, 4vw, 30px)",
              borderRadius: 16,
              border: "2px solid #08776d",
              background: "#edf8f4",
              color: "#10233f",
            }}
          >
            <p style={{ margin: "0 0 10px", color: "#075e53", fontSize: 13, fontWeight: 850, letterSpacing: "0.05em" }}>
              TNI MINI LAB
            </p>
            <h2
              id="brkb-prediction-lab-title"
              style={{
                margin: "0 0 12px",
                color: "#10233f",
                fontSize: "clamp(23px, 3vw, 30px)",
                fontWeight: 850,
                lineHeight: 1.25,
              }}
            >
              What&apos;s your call on the market?
            </h2>
            <p style={{ margin: "0 0 18px", maxWidth: 760, color: "#17384c", fontSize: 17, fontWeight: 700, lineHeight: 1.65 }}>
              Vote up, flat, or down. Reveal TNI&apos;s outlook, then replay
              recorded market moves in the interactive Mini Lab.
            </p>
            <a
              href="/#prediction-lab"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 50,
                maxWidth: "100%",
                boxSizing: "border-box",
                padding: "14px 20px",
                borderRadius: 10,
                background: "#075e53",
                color: "#ffffff",
                fontSize: 17,
                fontWeight: 850,
                lineHeight: 1.4,
                textAlign: "center",
                textDecoration: "none",
              }}
            >
              Try the Mini Lab →
            </a>
            <p style={{ margin: "12px 0 0", color: "#17384c", fontSize: 14, fontWeight: 750, lineHeight: 1.5 }}>
              Explore SPY, QQQ and IWM. No account needed for the Mini Lab.
            </p>
          </aside>
          <nav aria-label="Berkshire research sections" style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 20 }}>
            <a href="#brkb-market-declines" style={{ color: "#174fa6", fontWeight: 800, fontSize: 16, padding: "10px 0" }}>Compare market declines</a>
            <a href="#brkb-drawdown-recovery" style={{ color: "#174fa6", fontWeight: 800, fontSize: 16, padding: "10px 0" }}>Explore recovery</a>
            <a href="#brkb-return-research" style={{ color: "#174fa6", fontWeight: 800, fontSize: 16, padding: "10px 0" }}>View returns</a>
            <a href="#brkb-cash-buybacks" style={{ color: "#174fa6", fontWeight: 800, fontSize: 16, padding: "10px 0" }}>Cash &amp; buybacks</a>
          </nav>
        </>
      ) : config.symbol === "AMD" ? (
        <>
          <nav aria-label="In this AMD article" style={{display:'flex',flexWrap:'wrap',gap:10,margin:'16px 0'}}>
            {[
              ['amd-drawdowns','Drawdowns & recovery'],
              ['amd-four-way-chart','Four-way return chart'],
              ['company','Business & outlook'],
              ['amd-annual-heading','Year-by-year returns'],
            ].map(([id,label]) => <a key={id} href={'#'+id} style={{background:'#14344c',color:'white',fontWeight:750,padding:'9px 15px',borderRadius:6}}>{label}</a>)}
          </nav>
          <h2 id="amd-drawdowns" style={{scrollMarginTop:100}}>How did AMD’s worst decline compare with the S&amp;P 500?</h2>
          <p>AMD took nearly two decades to regain its June 2000 closing high. Its worst drawdown was 96.59%, compared with 56.78% for the S&amp;P 500 over the same study period. The two losses occurred in different market cycles.</p>
          <p>AMD peaked on June 21, 2000, reached its low on July 27, 2015, and regained the peak on January 2, 2020: 7,134 calendar days from peak to recovery. The S&amp;P 500’s deepest decline began on October 9, 2007. It bottomed on March 9, 2009, and recovered on March 28, 2013, after 1,997 days.</p>
          <p><a href="/#prediction-lab">Prediction Mini Lab</a> · <a href="https://app.tradingninvestment.com/live/news">News Agent</a></p>
        </>
      ) : undefined}
      afterIntroduction={config.symbol === "BRK.B" ? (
        <>
          <div id="brkb-market-declines" style={{ scrollMarginTop: 100 }}>
            <BerkshireMarketDrawdowns />
          </div>
          {effectiveDrawdownData && (
            <div id="brkb-drawdown-recovery" style={{ scrollMarginTop: 100 }}>
              <LeveragedEtfDrawdownComparison dataset={effectiveDrawdownData} />
            </div>
          )}
          <section id="brkb-return-research" aria-labelledby="brkb-return-research-title" style={{ scrollMarginTop: 100, margin: "36px 0 24px", color: "#10233f" }}>
            <h2 id="brkb-return-research-title" style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.3 }}>
              Did downside resilience translate into better long-term returns?
            </h2>
            <p style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.75 }}>
              Drawdowns show the losses along the way. Use the return comparisons,
              growth charts and annual history below to assess Berkshire&apos;s performance
              over your investment horizon.
            </p>
          </section>
        </>
      ) : config.symbol === "AMD" ? (
        <>
          {effectiveDrawdownData && <LeveragedEtfDrawdownComparison dataset={effectiveDrawdownData} />}
          <AmdFourWayChart />
          <AmdCompanyResearch />
        </>
      ) : undefined}
      afterBenchmarkComparison={
        config.symbol !== "NKE" && config.symbol !== "BRK.B" && config.symbol !== "NVDA" && config.symbol !== "AMD" && effectiveDrawdownData ? (
          <LeveragedEtfDrawdownComparison dataset={effectiveDrawdownData} />
        ) : undefined
      }
      beforeAnnualChart={
        config.symbol === "NKE" && effectiveDrawdownData ? (
          <LeveragedEtfDrawdownComparison dataset={effectiveDrawdownData} />
        ) : undefined
      }
      afterArticle={!compact &&
        <AnnualReturnsFAQ
          config={config}
          dataset={dataset}
        />
      }
      beforeGrowthExplorer={
        config.companyContext ? (
          <CompanyContext context={config.companyContext} />
        ) : undefined
      }
      beforeReturnExplorer={
        returnMethodsData?.length ? (
          <>
            <StockTotalReturnComparison
              compact={compact}
              assetTicker={config.symbol}
              assetData={returnMethodsData}
            />
            <DividendCompoundingExplorer
              data={returnMethodsData}
              assetName={config.shortName}
            />

            {/* =============================================================
                TNI $10,000 GROWTH — PUBLISHER EMBED CODE
            ============================================================= */}

            <div
              style={{
                marginTop: "20px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  marginBottom: "7px",
                  color: "#10233f",
                  fontSize: "13px",
                  fontWeight: 800,
                }}
              >
                Publisher Embed Code
              </div>

              <div
                style={{
                  overflowX: "auto",
                  padding: "13px 14px",
                  border:
                    "1px solid #dfe8f3",
                  borderRadius: "9px",
                  background: "#ffffff",
                  color: "#43546a",
                  fontFamily:
                    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  fontSize: "11px",
                  lineHeight: 1.6,
                  whiteSpace: "nowrap",
                }}
              >
                {`<iframe src="https://tradingninvestment.com/embed/${config.slug}/10000-growth/" width="100%" height="620" style="border:0;" loading="lazy" title="Growth of $10,000 Invested in ${config.shortName} — TradingNInvestment Research"></iframe>`}
              </div>
            </div>
          </>
        ) : undefined
      }
    />
  )
}
