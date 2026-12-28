# Stock Market Today data contract

The market reader builds seven static HTML documents with tables, plus plain JSON. The documents do not require a client session or a browser. They describe the saved release. A browser can subsequently retrieve newer quotes.

## Read a market document

1. Fetch `/stock-market-today/market-index.json`. Check `version` and select a page by `id`. The order can change.
2. Follow its `data` URL. Each page also advertises its data file via an alternate JSON link in the HTML head. Each document points back to its canonical `url` and the `index`.
3. Validate the JSON against `/stock-market-today/market-schema-v1.json` (JSON Schema 2020-12). The index and the seven response types share a schema. Prefer the definition for the requested ID when validating an individual response. Additional properties can appear in version 1. A breaking field or unit change needs a new version.
4. Cite the page URL and timestamp of the relevant series. Check the session, coverage and comparison basis before combining observations. The index timestamp is the page's primary observation. Series can have separate timestamps even within one document. A trading date without a time denotes a session. A null value indicates an unavailable observation. A null quote time can accompany a dated close.

| Page ID | Read | Important distinction |
| --- | --- | --- |
| market-sentiment | outlook, surveyValidation, study, breadth | The survey estimate uses percentage points. The market direction study counts overlapping windows. Intraday breadth is separately dated. |
| overview | advancing, declining, unchanged, topGainers, topDecliners, premarket | Use quoted as the denominator. The previous close is the baseline. |
| heatmap | stocks, sinceUpdate, premarketSinceUpdate, stockReturnPeriods | Use changePercent in the requested object. Each comparison has its own baseline and observation times. When available is false, report the reason. |
| sector-health | periods | Equally weighted sector summaries have their own observations and stock counts. |
| stock-market-breadth-today | sessions, averages, newClosingExtremesVsPrior252Sessions, sectorEtfPriceReturnsPercent | Use the latest completed trading date and each metric's eligible denominator. |
| earnings-calendar | asOf, scheduleThrough, reports | Forecast EPS and reported EPS are separate. Check report timing. |
| leveraged-etf | latestSession, funds | Inspect the individual fund's session and archived flag. |

## Local release test

After generating the static market pages and leveraged ETF scanner, run `node scripts/market-reader/agent-data.mjs` in the project root. The normal postbuild runs it automatically. Serve the completed dist directory at a local HTTP root. With Python 3.11+, lxml and jsonschema installed, run `python scripts/tests/check_market_documents.py http://127.0.0.1:8000` against that server. The test resolves canonical paths on the specified origin. It checks raw HTTP responses, discovery, document types, schemas, timestamps, counts and recalculated movements without executing client code.

## Future API and MCP integration

Use an allowlisted ID from the catalog to choose a read-only document. Return the requested fields together with the URL, source, date, units, coverage and comparison basis. Filter by ticker or period before returning a long set. Preserve unavailable results, avoid defaulting to another session, and reject unknown IDs. An adapter can reuse this schema and validation suite without scraping rendered charts. The static files do not implement API authentication, a streaming service or an MCP transport. Keep model training, intermediate features and parameters outside this public directory.
