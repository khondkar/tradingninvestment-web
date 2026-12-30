# Publishing TNI research

Build each new or updated research article for people and for agents that read the initial HTML without running JavaScript.

- Give the article one stable canonical address, a descriptive search title, a useful description, and one visible H1. Retain established URLs for revisions.
- Put the main findings, scope, author, sources, method, limitations, units and observation dates in the article HTML. Distinguish the editorial revision date from each data cutoff. Identify partial periods and simulated results.
- Pair interactive charts with accessible summaries and semantic data tables. Use captions, row and column headers, and native disclosures to keep long tables compact. Give important sections stable anchors and link to them with real hyperlinks.
- Generate the page, chart data, structured metadata and public downloads from shared inputs. When applicable, provide CSV or JSON with named fields and dates, link the files from the page, and include them in research discovery. Keep private models and credentials out of public outputs.
- Check the generated page with JavaScript disabled and test the interactive version on desktop and mobile. Verify that examples, deep links, downloads and metadata agree with the published data.

## Release requirement for every new research article

- Follow [the agent access publication guide](scripts/agent-access/README.md). Mark the visible findings, methodology, limitations, sources and individual observation dates in the initial HTML. Declare all calculators, or explicitly declare none.
- Supply a linked, reproducible example for each calculator. Verify its math independently, restore the example from the URL in a fresh browser and check the static fallback. Keep proprietary model parameters out of public files.
- Run the full build before release. Its final agent access check must pass. Fix a failure at its source. Never add a new page to the pre-rollout inventory to bypass a check.
- Require a direct link from the Research index, a second path through the relevant category and a working title and ticker search when a ticker applies. Check the final HTML and test navigation with JavaScript on and off.
- Require a visible author byline linked to the same profile as the Article JSON-LD. Record publication and modification dates separately from each observation date.
- Treat the public, versioned research catalog at `/data/research/index.json` as the shared input for future API, MCP and recommendation clients. Require public topic metadata, valid related URLs and verified data links. Keep private research, user profiles and model inputs out of this catalog.
- Use the [release checklist](scripts/agent-access/README.md#release-checklist) before merging. After deployment, verify live page and index consistency before reporting success. Track external search indexing separately.
