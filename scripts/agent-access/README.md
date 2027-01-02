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

Use the [article publication checklist](../../.github/pull_request_template.md) for every new or revised article. Record the canonical URL and reviewer. Complete checks 01–06 during the build and 07–10 during human review. Leave 11–12 open until the release is live. Record Google indexing status and the date of the check separately. A generated API document or a successful MCP read alone cannot certify an article for release.

### Compulsory publication review

The December 30, 2026 release is the transition point. The fixed inventory in `publication-baseline.json` records the 85 catalog URLs already in this release, six standalone dashboards and existing support pages. Existing automated checks still apply. Scheduled price and holdings refreshes for these pages can continue. Never extend this inventory or `existing-research.json` to admit a new article or dashboard.

Every new article and dashboard must be registered in Research and publish a canonical HTML study, even if the interactive tool is a separate component. Use `data-tni-research="data"` for a dashboard, declare its calculators and include the evidence and downloads below. Put `data-tni-revision="YYYY-MM-DD"` on the main element for an editorial revision to an existing page. Keep this attribute on future revisions and update the value. An existing standalone dashboard undergoing editorial revision must join the registry. Do not use an observation date as its revision. The gate scans finished HTML, including standalone files outside the sitemap.

A successful build requires all ten pre-merge decisions. The publisher controls the production build environment. Set `TNI_PUBLISHER_REVIEWS` there to a JSON object keyed by the complete canonical URL. Do not put this value in a public file, client setting, project environment file, package script or contributor-controlled workflow. Only trusted publishers should have write access to the deployment environment. A name typed into a review sheet has no authority to approve production.

1. Build the draft. A blocked review prints the canonical address and release ID. Inspect the locally generated page and run the checklist. Do not publish files from a failed build.
2. The publisher records the reviewer, publisher, review date, exact release ID, passed item numbers and individual exceptions. Use two-digit item numbers. Each item 01–10 must occur exactly once. Add a nonempty reason to each exception. For a normal approval, list all ten items in `passed` and use an empty `waived` object. Here is an illustrative exception.

```json
{
  "https://tradingninvestment.com/example-study/": {
    "publisher": "Publisher name",
    "reviewer": "Reviewer name",
    "date": "2026-12-30",
    "release": "replace with the release ID printed by the build",
    "passed": ["01","02","03","04","05","06","07","08","10"],
    "waived": {"09": "Tablet back navigation review deferred until the test device is available."}
  }
}
```

3. Rebuild with the publisher's decision. Keep prior approvals in the map while their pages are served. The decision covers one URL and the reviewed HTML, metadata and linked data files. Substantive changes that alter the release ID need renewed approval. Never fabricate an approval or copy a waiver across releases. The production host must run the full `npm run build` lifecycle including postbuild and publish only a successful build.
4. A publisher may waive individual editorial requirements. Item 03 permits incomplete evidence markup and 08 permits missing custom examples. These exceptions leave `evidence_checked` false. A waiver cannot suppress broken data, incorrect published calculator examples, failed tests, privacy checks, invalid canonical URLs or catalog/API/MCP errors.
5. Keep checks 11 and 12 open until the site is live. The IndexNow workflow verifies live Research, changed articles and dashboards, API records and downloads first. A mismatch stops notification. Verify public retrieval independently and record Google indexing status separately.

### One publisher decision

When a review is missing or stale, the build checks the draft with no inherited exceptions. It tests the catalog, API and MCP in a temporary directory. A successful preview prints one line per pending article in this format.

`TNI review ready | https://tradingninvestment.com/example-study/ | <64-character release ID>`

The build still stops. A preview does not approve a release. If technical checks fail, fix the reported problems first. The full checklist and the publisher's authority to record individual exceptions still apply.

1. Open a trusted local copy of [publisher.html](publisher.html) from disk. It works offline. Paste the exact line for one article from the latest build and check the URL and release ID. Inspect the research and complete the human review, including the source, calculator, device and privacy checks in the [publication checklist](../../.github/pull_request_template.md).
2. In the service's Render Environment settings, keep a private backup of the current `TNI_PUBLISHER_REVIEWS` value. Paste that existing JSON into the local form. Never share the value in chat, commits or logs. The form is for an existing review map. For initial setup, use the record format above.
3. Enter your name as publisher. The reviewer defaults to you and the date defaults to today in UTC. Change them if needed. Add individual exceptions only with explicit check numbers and reasons. One **Approve and copy** action confirms every remaining check for this specific URL and release. It produces the existing JSON format, preserving other URLs.
4. Replace only the review variable's value in Render. For several releases, use the last copied value as input for the next article so the decisions accumulate. Select **Save, rebuild, and deploy** once. The server independently validates every record and reruns the checks. Clear the clipboard after use.

### Private review sheet

After a successful build, run `node scripts/agent-access/publication-review.mjs ../TNI-review.html nvda-returns` to create a local, printable checklist for each article. Use a fresh output filename for each build. The final article ID is optional and sets the initial selection. The sheet uses the same 12 items as the pull request template. It shows declared dates, tables and links without presuming human approval. Counts of marked sources can be lower than the number of links in the text.

Review decisions are stored in the current browser when local storage is available. Changing the article HTML, API document or template starts a new review. Print the completed record before moving files or changing browsers. Keep it outside the public site. The sheet never sends notifications.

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

Keep editorial dates separate from observation dates. Nulls and empty collections mean the information was unavailable or unmarked. Older pages can have sparse records. The `evidence_checked` flag indicates the page passed the new evidence and calculation checks. It does not certify external data accuracy. Use each dataset's own date when citing a number. A client can open a validated example URL or read a download. The article API and local MCP server read the validated catalog. The static feed does not execute arbitrary calculations or grant access to private data.

## Reading every article through the API and MCP

The regular build generates a read-only HTTP API as static files and tests a separate MCP server against the same release. Each research article and the Research index advertise an alternate JSON representation in the HTML head. Both AI discovery files link to the directory and OpenAPI description.

- Fetch `/api/v1/articles.json` to list the articles. Use the returned ID and `api_url`. Match the full canonical URL when more than one study covers the same symbol.
- Fetch `/api/v1/articles/{id}.json` for the article. For example, `/api/v1/articles/spy-return-drawdown-recovery.json` contains the SPY study.
- Import `/api/v1/openapi.json` for the two GET operations. These are static paths. Filter the directory in the client, or search using MCP.
- The existing `/data/research/index.json` remains the authoritative metadata catalog. Article records in the API must match it exactly.

### What the numbers mean

Each document includes the catalog record in `article`, ordered text in `blocks`, display strings in `tables`, and explicitly marked findings, methods and limitations in `evidence`. Tables preserve the order of the HTML cells. Headings can occupy several rows. Use linked machine-readable data for arithmetic. The API uses the public initial HTML, including expandable disclosures. Browser-only scenarios and content inside hidden tabs are outside this text export.

Use `annual.rows` for completed years. Price, total and real are returns in percent. The fields `partial_year.as_of` and `partial_year.real_total.as_of` can refer to different days. Null, omitted and empty fields mean the corresponding data is unavailable. Never turn missing returns into zero. Use the canonical article URL when citing the study and give the date for the specific series.

SPY and XLC have additional structured reports in `reference`. These keep holdings dates, primary source links, definitions and unscaled weights separate. The API compares reported annual returns with the calculator data to the published precision and checks SPY’s reinvestment example and XLC’s issuer weights. A completed nominal year awaiting December inflation goes in `reference.pending_cpi`. January can have a nominal return before any new CPI observation. For a YTD return reported without both adjusted endpoints, only the reported value is available.

A successful delivery test confirms coverage and agreement between files. Only `article.evidence_checked` indicates whether the page has passed the stricter evidence checks. Neither flag independently verifies external sources. Never invent missing source links, publication dates or observations to complete a record.

### Connecting a local MCP client

Build the site, then configure a client that supports stdio using Python 3.10 or newer. Use an absolute script path. On Windows, the command may be an absolute path to python.exe.

```json
{
  "mcpServers": {
    "tni-research": {
      "command": "python3",
      "args": ["-B", "/absolute/path/to/scripts/agent-access/research_mcp.py"]
    }
  }
}
```

The server reads `dist/api/v1` once when it starts. An optional argument after the script chooses another built API directory. Restart the server after rebuilding. To launch manually, run `npm run --silent research:mcp`. Use a direct Python command when the MCP client launches the process. The adapter communicates over standard input and output. Publishing the static site alone does not host an MCP service or grant any third party access.

| Tool | Inputs | Result |
| --- | --- | --- |
| search_articles | Optional query, symbol, offset and limit | Matched records, stable IDs and canonical article URLs |
| get_article | ID or canonical URL in id, optional offset and limit | Metadata, evidence, text blocks, table numbers and return availability |
| get_table | id, zero-based table number, optional offset and limit | Caption and rows from the visible table |
| get_returns | id | Completed annual observations, partial-year data and pending CPI periods |

Use `next_offset` until it is null. The page size defaults to 10 and cannot exceed 50. Clients can also list and read each JSON document as an MCP resource. Only URIs from the local catalog are accepted. The adapter does not fetch URLs or access unpublished research. It supports the 2026-07-28 discovery flow and the 2025-11-25, 2025-06-18, 2025-03-26 and 2024-11-05 initialization flows.

### Release verification

Run `npm run test:agent-access`, the XLC and SPY publication tests, and the full build. The final step reads back every API document and submits MCP searches, article retrievals, table requests, returns requests and resource reads against the audited catalog. A mismatch fails publication. Check the deployed directory, API schema, a nested study and the latest release from outside the hosting environment after deployment.
