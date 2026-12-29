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
