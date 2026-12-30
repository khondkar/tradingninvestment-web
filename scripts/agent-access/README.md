# Publishing agent-readable research

The last step of `npm run build` runs `npm run check:agent-access` on the assembled site. The command fails the release when any check fails. For a focused test, run `npm run test:agent-access`. Both use the Python standard library already used in postbuild.

## Each new article

Register the canonical route in research discovery. Use the article generator's shared data for the initial HTML, the download and the browser. Mark the existing content with the attributes below. Do not create a hidden copy for crawlers.

This example uses illustrative data. A real publication should link the actual source and use its own dates and inputs.

```html
<article data-tni-research="data" data-tni-calculators="fees">
  <h1>How much did the annual fee cost?</h1>
  <p data-tni-finding>The fee cost $20 on a constant $10,000 balance.</p>
  <a data-tni-source href="https://example.org/prospectus">Fund prospectus</a>
  <time data-tni-cutoff datetime="2025-12-31">December 31, 2025</time>
  <p data-tni-method>Multiply the balance by the annual expense ratio of 0.2%.</p>
  <p data-tni-limitations>This illustration assumes an unchanged balance.</p>
  <table id="fees">
    <caption>Annual expense in USD</caption>
    <tr><th scope="col">Year</th><th scope="col">Fee</th></tr>
    <tr><th scope="row">2025</th><td>20</td></tr>
  </table>
  <a data-tni-example="fees" href="?amount=10000&amp;rate=0.002#fees">Try this example</a>
  <output data-tni-result="fees">$20.00</output>
  <a href="/data/fees.json">Download the data</a>
</article>
```

Each custom calculator needs a linked JSON example. The input values are the exact strings from the query. Include units in the formatted result. Generate the example by calling the actual calculator and add an independent test of the math.

```json
{
  "as_of": "2025-12-31",
  "rows": [{"year": 2025, "fee_usd": 20}],
  "examples": {"fees": {"inputs": {"amount": "10000", "rate": "0.002"}, "result": "$20.00"}}
}
```

- Use `data-tni-calculators="none"` for a study without a calculator. Use `data-tni-research="commentary"` for qualitative articles without a data table or calculator. Commentary still needs a source, cutoff, finding, method and limitation.
- For a generated annual guide, use `growth`. Its example, growth index and downloads are checked automatically. Additional calculator names are space separated, for example `growth fees simulation`. Each custom name needs one example and one visible result. The target section must exist in the initial HTML and the browser must restore the URL inputs.
- Mark each distinct observation date with a time element. Use YYYY-MM-DD in datetime and ISO or an English date inside the element. Keep the revision date separate. If datasets have different observation dates, label them individually. Publish a separate example file for each cutoff when needed.
- Keep numerical findings readable with JavaScript disabled. Use public aggregate inputs and results only. Private model parameters, credentials and unpublished research must stay outside dist.

## Coverage and limits

The inventory combines the public research registry with built pages carrying article metadata. All covered pages get canonical, title, description, H1, discovery, crawler rule and local CSV/JSON checks. The existing author and privacy checks remain in the build.

`existing-research.json` records the pre-rollout routes. It also identifies existing annual guides that must stay available. Do not add new routes to this file. Migrate an existing article by adding the declarations and removing its baseline entry once the new checks pass. The Market Sentiment page has its own discovery route outside the research registry.

The gate compares stored values, labels and dates. It cannot judge whether a source is correct or whether every interactive control has been declared. Before release, compare results to the source, test direct scenario links in a fresh browser, check desktop and mobile, and inspect the JavaScript-disabled version. After deployment verify public retrieval separately. Static build checks cannot detect CDN rules, indexing decisions or an agent's tool permissions.

## Release checklist

### Required build checks

1. Register the article in the public Research library. Its exact title must return the canonical page first. A ticker search must include the page when applicable. Readers must be able to follow both a direct link in Research and a separate path through a category with JavaScript disabled.
2. Verify one canonical URL, one visible H1, a unique title and description, indexable metadata and a visible author name linked to the profile in Article JSON-LD. Check standalone Article objects and those nested in a graph.
3. For every new study, supply publication and modification dates, dated observations, visible findings, primary sources, method and limitations. Declare the calculators. Data studies must include a captioned table and working data download. Match the example inputs and result to the linked data.
4. Check crawler access to the article, index files, downloads and guides. Check the canonical URL in sitemap.xml, llms.txt and llms-full.txt. Both discovery files and the Research HTML must link to the public catalog.
5. Verify a unique catalog record with a type, categories, topics and public related articles. Reject self-links, duplicates and unknown targets. Require the final catalog to agree with the assembled page and validated files.
6. Run `npm run test:agent-access`, relevant regression tests and the full `npm run build` against the target revision with its scheduled data refreshes. Stop on any failure.

### Human review

- Check sources and date boundaries. Recompute important figures independently, including adjusted returns after distributions. Check missing data and edge cases.
- Test desktop and mobile, with and without JavaScript. Follow the Research link, category path, ticker search, back navigation and deep links. Check the chart, PNG, CSV and embed when offered. Confirm the author profile and inspect for private material.

### After deployment

The existing IndexNow job waits for the release sitemap. It verifies the live Research page, catalog membership and changed research HTML before notifying IndexNow. A stale page or a missing record stops notification. Recheck after the deployment or cache catches up. Test the public article URL and downloads from outside the hosting environment. Record search engine indexing separately from these checks.

### Public research catalog, version 1

Read `/data/research/index.json` as JSON. Require `schema_version: 1` and use the canonical HTTPS `url` as the stable article identifier. The `articles` array contains title, description, author, kind, symbol when available, categories, topics, related canonical URLs, dates, sources, downloads, example links and annual growth or YTD data links when available. Use these public fields to retrieve, filter and recommend articles. Related articles are navigation suggestions. They do not express user preferences.

Keep editorial dates separate from observation dates. Nulls and empty collections mean the information was unavailable or unmarked. Older pages can have sparse records. The `evidence_checked` flag indicates the page passed the new evidence and calculation checks. It does not certify external data accuracy. Use each dataset's own date when citing a number. A client can open a validated example URL or read a download. A future API or MCP server can serve this catalog without scraping the site. The static feed does not execute arbitrary calculations or grant access to private data.
