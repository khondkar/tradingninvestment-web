import fs from "node:fs"
import sharp from "sharp"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { buildResearchPrerender } from "./build-research-prerender.mjs"

const scriptDir =
  path.dirname(
    fileURLToPath(import.meta.url),
  )

const rootDir =
  path.resolve(
    scriptDir,
    "..",
  )

const distDir =
  path.join(
    rootDir,
    "dist",
  )

const prerenderDir =
  path.join(
    rootDir,
    ".tni-average-return-prerender",
  )

const templatePath =
  path.join(
    distDir,
    "index.html",
  )

const siteOrigin =
  "https://tradingninvestment.com"

const canonicalPath =
  "/average-stock-market-return/"

const canonicalUrl =
  siteOrigin + canonicalPath

const settings = JSON.parse(fs.readFileSync(path.join(rootDir, "src/research/publication-settings.json"), "utf8"))
const { image: socialImage, socialImageAlt: imageAlt } = settings[canonicalPath]
const imageUrl = siteOrigin + socialImage

const datasetPath =
  path.join(
    rootDir,
    "src",
    "data",
    "sp500-historical-return-methods.json",
  )

const researchDataset =
  JSON.parse(
    fs.readFileSync(
      datasetPath,
      "utf8",
    ),
  )

const datasetStartYear =
  researchDataset.start_year

const datasetEndYear =
  researchDataset.end_year

const datasetCoverage =
  `${datasetStartYear}–${datasetEndYear}${
    researchDataset.current_year_is_ytd
      ? " YTD"
      : ""
  }`


function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")
}


function replaceRequired(
  source,
  pattern,
  replacement,
  label,
) {
  if (!pattern.test(source)) {
    throw new Error(
      `Unable to replace ${label}.`,
    )
  }

  return source.replace(
    pattern,
    () => replacement,
  )
}


if (!fs.existsSync(templatePath)) {
  throw new Error(
    "dist/index.html does not exist. Run vite build first.",
  )
}


const prerenderModule = await buildResearchPrerender(rootDir, prerenderDir)


if (
  typeof prerenderModule
    .renderAverageStockMarketReturnPage
  !== "function"
) {
  throw new Error(
    "Average stock market return prerender function was not exported.",
  )
}


const { reportMetadata, returnQuestions, rollingCsv, rollingFile, annualFile } = prerenderModule
const { title, description } = reportMetadata
const ogTitle = title
const lastObservation = researchDataset.data.at(-1)
const csvPath = path.join(distDir, rollingFile.slice(1))
fs.mkdirSync(path.dirname(csvPath), { recursive: true })
fs.writeFileSync(csvPath, rollingCsv(), "utf8")
const chartSvg = Buffer.from(prerenderModule.defaultRollingGraphic())
await sharp(chartSvg, { density: 144 }).png().toFile(path.join(distDir, "data/us-stock-market-rolling-returns.png"))

const staticContent =
  prerenderModule
    .renderAverageStockMarketReturnPage()


if (
  !staticContent.includes(
    "Average Stock Market Return",
  )
) {
  throw new Error(
    "Average stock market return SSR output failed validation.",
  )
}


let html =
  fs.readFileSync(
    templatePath,
    "utf8",
  )


html = replaceRequired(
  html,
  /<title>[\s\S]*?<\/title>/,
  `<title>${escapeHtml(title)}</title>`,
  "title",
)


html = replaceRequired(
  html,
  /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
  `<meta name="description" content="${escapeHtml(description)}" />`,
  "meta description",
)


html = replaceRequired(
  html,
  /<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/,
  `<meta property="og:type" content="article" />`,
  "og:type",
)

html = replaceRequired(
  html,
  /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
  `<meta property="og:title" content="${escapeHtml(ogTitle)}" />`,
  "og:title",
)


html = replaceRequired(
  html,
  /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
  `<meta property="og:description" content="${escapeHtml(description)}" />`,
  "og:description",
)


html = replaceRequired(
  html,
  /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
  `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
  "og:url",
)


html = replaceRequired(
  html,
  /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
  `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
  "og:image",
)


html = replaceRequired(
  html,
  /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/,
  `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />`,
  "og:image:alt",
)


html = replaceRequired(
  html,
  /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
  `<meta name="twitter:title" content="${escapeHtml(ogTitle)}" />`,
  "twitter:title",
)


html = replaceRequired(
  html,
  /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
  `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
  "twitter:description",
)


html = replaceRequired(
  html,
  /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/,
  `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
  "twitter:image",
)


html = replaceRequired(
  html,
  /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
  `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  "canonical",
)


const structuredData =
  {
    "@context":
      "https://schema.org",

    "@graph": [
      {
        "@type":
          "Article",

        "@id":
          `${canonicalUrl}#article`,

        headline: title,
        inLanguage: "en-US",
        hasPart: { "@id": `${canonicalUrl}#stock-return-questions` },
        articleSection: ["Rolling returns", "Historical losses", "Dividends and compounding", "Inflation", "Methodology and sources"],
        dateModified: reportMetadata.updated,

        description,

        url:
          canonicalUrl,

        mainEntityOfPage: {
          "@type":
            "WebPage",

          "@id":
            canonicalUrl,
        },

        image: [
          imageUrl,
        ],

        author: {
          "@type":
            "Person",

          "@id":
            `${siteOrigin}/about/#kamal-khondkar`,

          name:
            "Kamal Khondkar",

          jobTitle:
            "Quant Researcher",

          url:
            `${siteOrigin}/about/#kamal-khondkar`,
        },

        publisher: {
          "@type":
            "Organization",

          "@id":
            `${siteOrigin}/#organization`,

          name:
            "TradingNInvestment",

          url:
            `${siteOrigin}/`,
        },

        isAccessibleForFree:
          true,

        mainEntity: {
          "@id":
            `${canonicalUrl}#dataset`,
        },

        about: [
          {
            "@type":
              "Thing",

            name:
              "Average stock market return",
          },

          {
            "@type":
              "Thing",

            name:
              "S&P 500 total return",
          },

          {
            "@type":
              "Thing",

            name:
              "Inflation-adjusted stock market return",
          },
        ],
      },

      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#stock-return-questions`,
        inLanguage: "en-US",
        mainEntity: returnQuestions.map(({ question, answer }) => ({
          "@type": "Question", name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },

      {
        "@type":
          "Dataset",

        "@id":
          `${canonicalUrl}#dataset`,

        name:
          "Historical U.S. Stock Market Returns — Price, Total and Real Returns",

        description:
          `Annual U.S. stock market return series covering ${datasetCoverage}, with price, dividend-reinvested and real returns. Rolling annualized returns cover completed 1, 5, 10, 15, 20 and 30-year periods.`,

        url:
          canonicalUrl,

        temporalCoverage: `${datasetStartYear}-01-01/${lastObservation.data_through}`,
        dateModified: lastObservation.data_through,
        distribution: [
          { "@type": "DataDownload", name: "Annual price, total and real returns", encodingFormat: "text/csv", contentUrl: siteOrigin + annualFile },
          { "@type": "DataDownload", name: "Rolling annualized returns for complete years", encodingFormat: "text/csv", contentUrl: siteOrigin + rollingFile },
        ],

        creator: {
          "@type":
            "Organization",

          "@id":
            `${siteOrigin}/#organization`,

          name:
            "TradingNInvestment",

          url:
            `${siteOrigin}/`,
        },

        publisher: {
          "@id":
            `${siteOrigin}/#organization`,
        },

        license:
          `${siteOrigin}/research-license/`,

        measurementTechnique:
          "Price return measures changes in the market index level. Total return includes dividends and assumes reinvestment. Real total return adjusts dividend-reinvested total return for changes in consumer prices.",

        variableMeasured: [
          "Rolling annualized price return",
          "Rolling annualized total return with dividends reinvested",
          "Rolling annualized inflation-adjusted total return",
          "Annual price return",
          "Annual total return with dividends reinvested",
          "Annual inflation-adjusted real total return",
          "Annual inflation rate",
        ],

        keywords: [
          "average stock market return",
          "historical S&P 500 returns",
          "S&P 500 total return",
          "dividends reinvested",
          "inflation adjusted return",
          "real stock market return",
        ],
      },

      {
        "@type":
          "BreadcrumbList",

        "@id":
          `${canonicalUrl}#breadcrumb`,

        itemListElement: [
          {
            "@type":
              "ListItem",

            position:
              1,

            name:
              "Home",

            item:
              `${siteOrigin}/`,
          },

          {
            "@type":
              "ListItem",

            position:
              2,

            name:
              "Research",

            item:
              `${siteOrigin}/research/`,
          },

          {
            "@type":
              "ListItem",

            position:
              3,

            name:
              "Average Stock Market Return",

            item:
              canonicalUrl,
          },
        ],
      },
    ],
  }


const structuredDataScript =
  `<script type="application/ld+json">${JSON.stringify(
    structuredData,
  ).replaceAll("<", "\\u003c")}</script>`


html = replaceRequired(
  html,
  /<\/head>/,
  `  <meta name="robots" content="index,follow,max-image-preview:large" />
  <meta name="author" content="Kamal Khondkar" />
  ${structuredDataScript}\n</head>`,
  "structured data",
)


html = replaceRequired(
  html,
  /<div id="root">[\s\S]*?<\/div>\s*<\/body>/,
  `<div id="root">${staticContent}</div>\n  </body>`,
  "SSR root content",
)


const outputDir =
  path.join(
    distDir,
    "average-stock-market-return",
  )

const outputPath =
  path.join(
    outputDir,
    "index.html",
  )


fs.mkdirSync(
  outputDir,
  {
    recursive: true,
  },
)


fs.writeFileSync(
  outputPath,
  html,
  "utf8",
)


fs.rmSync(
  prerenderDir,
  {
    recursive: true,
    force: true,
  },
)


console.log(
  "TNI static average-return page generated:",
  canonicalPath,
)

console.log(
  "SSR article:",
  "PASS",
)

console.log(
  "OG image:",
  imageUrl,
)
