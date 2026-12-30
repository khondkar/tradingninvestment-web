# Research calculator access

Run the regular site build with Node 24 and the project's build dependencies. Then run `npm run calculators:verify` against that build. Use `npm run calculators:serve` to open the local preview at http://127.0.0.1:43971/. Set CALCULATOR_PORT to use another port.

## Static site

The annual page generator writes completed calendar years from the research datasets. The postbuild step writes plain HTML guides and a discovery link outside the React app on each covered article.

- /data/calculators/ lists available series and years.
- /data/calculators/index.json describes measures and links to series data.
- /data/calculators/annual.csv combines annual percentage returns for offline use. Blank cells indicate unavailable measures.
- /data/calculators/articles.json maps the research directory to growth guides. A null entry only means this annual calculation has no guide for that page.
- /data/calculators/spy/periods.csv contains inclusive first and last years. Multiply a single dollar deposit by the chosen factor and round the result once. For example, 2016 through 2025 at $10,000 with dividends reinvested gives $39,465.78.78.

Partial years, undated quotes, cash flows and investor taxes are outside the annual calculation. Each source has its own observation period. Full-year data is independent of quote freshness.

## Partial-year verification

For each series with a supported quote window, follow the optional `ytd.url` in the catalog. The file identifies the prior year-end close, the matched closing date, the source, and the price return. Use adjusted closes when supplied to reproduce the total return. The optional inflation-adjusted reading carries a separate observation date. The SPY and QQQ annual CSVs retain the original first two columns and append the period and cutoff.

The article quote workflow updates the eligible standalone annual tables from the same batch. Independently maintained studies use their verified session. A mismatch in the rendered quote, inputs, or calculated return fails the build. Check both the article quote run and the relevant study run before retrying. Do not advance the date without new data.

## Local, read-only calculations

The static site does not run a server. The separate loopback preview exposes the discovery document at /v1 and an OpenAPI description at /v1/openapi.json. Each GET request returns JSON by default. Add &format=html for a plain HTML result.

- /v1/growth?id=spy&compare=qqq&start=2016&end=2025&amount=10000&measure=total
- /v1/purchase?buy=2008-09-15&amount=10000
- /v1/portfolio?tickers=SPY,QQQ&weights=60,40&from=2016-01-04&to=2025-12-31&amount=10000&deposit=250&every=3&benchmark=SPY
- /v1/simulation?sample=full&amount=10000&years=10&block=6&seed=43210

Check the dates and assumptions on each result. The SPY purchase series, portfolio archive and simulation sample may end on different dates. Simulations are hypothetical. Do not use a quote timestamp to date another dataset. Invalid inputs and dates outside the available data return HTTP 400.

Only the HTML and data files in dist are intended for the static deployment. This preview has no public hosting, access controls or rate limiting. It does not install a connector in any assistant.
