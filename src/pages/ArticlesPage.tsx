import { publishedAnnualReturnsResearchRegistry } from '../research/annual-returns/registry'
import { monthlyReturnsRegistry } from '../research/monthly-returns/registry'
import { drawdownsResearchRegistry } from '../research/drawdowns/registry'
import { marketCapCard, marketCapPublication } from '../research/market-cap-towers/publication'

const publishedResearchRegistry = [
  ...publishedAnnualReturnsResearchRegistry.map((entry) => ({
    ...entry,
    researchType: 'annual' as const,
  })),
  ...monthlyReturnsRegistry.map((entry) => ({
    ...entry,
    researchType: 'monthly' as const,
  })),
  ...drawdownsResearchRegistry.map((entry) => ({
    ...entry,
    researchType: 'drawdowns' as const,
  })),
]

export default function ArticlesPage() {
  return (
    <main className="inner-page">

      {/* ==================================================================
          TNI ARTICLES — PAGE INTRO
          ================================================================== */}

      <section className="inner-intro">
        <span className="eyebrow">
          TRADINGNINVESTMENT RESEARCH
        </span>

        <h1>
          Market research,
          <br />
          <span>clearly explained.</span>
        </h1>

        <p>
          Independent market research, historical analysis, and data-driven
          investment insights designed to make complex market information
          easier to understand.
        </p>
      </section>


      {/* ==================================================================
          TNI ARTICLES — PUBLISHED RESEARCH
          Only real published research appears here.
          ================================================================== */}

      <section className="article-library">
        <article className="library-card tni-real-article-card">
          <a className="tni-real-article-image-link" href={marketCapPublication.path} aria-label={marketCapPublication.title}>
            <img className="tni-real-article-image" src={marketCapPublication.image} alt={marketCapPublication.imageAlt} width="1200" height="630" />
          </a>
          <div className="library-content">
            <span className="content-tag">{marketCapCard.label}</span>
            <h2><a href={marketCapPublication.path}>{marketCapCard.title}</a></h2>
            <p>{marketCapCard.description}</p>
          </div>
        </article>
        {publishedResearchRegistry.map((entry) => {
          const { config, previewImage } = entry

          return (
            <article
              className="library-card tni-real-article-card"
              key={config.slug}
            >
              <a
                className={
                  previewImage
                    ? "tni-real-article-image-link"
                    : "tni-real-article-image-link tni-research-placeholder"
                }
                href={config.canonicalPath}
                aria-label={"View " + config.name + " returns research"}
              >
                {previewImage ? (
                  <img
                    className="tni-real-article-image"
                    src={previewImage}
                    alt={config.name + " historical returns research"}
                    loading="lazy"
                  />
                ) : (
                  <>
                    <strong>{config.symbol}</strong>
                    <span>
                          {entry.researchType === 'monthly'
                            ? 'MONTHLY RETURNS'
                            : entry.researchType === 'drawdowns'
                              ? 'DRAWDOWNS & CORRECTIONS'
                              : 'ANNUAL RETURNS'}
                        </span>
                  </>
                )}
              </a>

              <div className="library-content">
                <span className="content-tag">
                  {config.categories.includes("index")
                    ? "MARKET HISTORY"
                    : "STOCK HISTORY"}
                </span>

                <h2>{config.seo.socialTitle}</h2>

                <p>{config.seo.socialDescription}</p>

                <div>
                  <small>
                    {entry.researchType === 'monthly'
                          ? 'Historical Monthly Returns and Market Performance'
                          : entry.researchType === 'drawdowns'
                            ? 'Historical Corrections, Bear Markets and Recoveries'
                            : 'Historical Annual Returns and Market Performance'}
                  </small>

                  <a
                    className="tni-article-read-link"
                    href={config.canonicalPath}
                  >
                    View Full Research →
                  </a>
                </div>
              </div>
            </article>
          )
        })}
      </section>

    </main>
  )
}
