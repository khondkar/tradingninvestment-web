## Article publication checklist

Use one copy per new or revised research article. See the [release guide](../scripts/agent-access/README.md#release-checklist). Record supporting links or results alongside each check.

**Article or canonical URL**

**Reviewer**

**Revision and data cutoffs**

**Release ID and publisher decision**

List any publisher-approved exception by item number and reason. Apply this checklist to dashboards too. Only the [publisher-controlled release record](../scripts/agent-access/README.md#compulsory-publication-review) can authorize an exception.

### Build checks before merge

- [ ] **01 Research listing** — The exact title ranks first in TNI search. Ticker search finds it when relevant. Both Research and category links work with JavaScript off.
- [ ] **02 Page and byline** — Verify one indexable canonical URL, one visible H1, a unique title and description, and a byline linked to the author profile in Article JSON-LD.
- [ ] **03 Initial HTML** — Show findings, units, sources, method and limitations. Distinguish publication, revision and observation dates. Include a captioned table and a download for data studies.
- [ ] **04 Crawler access** — Allow the article, guides and downloads. Include the canonical URL in `sitemap.xml`, `llms.txt` and `llms-full.txt`. Link the catalog from Research and both AI files.
- [ ] **05 API and MCP catalog** — Verify one v1 record in `/data/research/index.json`. Match type, categories, topics and data links with the article, API and MCP output. Reject broken, duplicate and self-referencing recommendations.
- [ ] **06 Tests and build** — Run `npm run test:agent-access`, the relevant regression tests and `npm run build` with scheduled data refreshes. Fix every failure before merging.

### Human review before merge

- [ ] **07 Data accuracy** — Recalculate key results from primary sources. Check cutoffs, distributions, missing values and date boundaries. Label simulations and partial periods.
- [ ] **08 Calculators** — Declare every calculator or explicitly declare none. Open each example in a fresh browser. Verify inputs and math against the JSON and static result.
- [ ] **09 Reader experience** — Test desktop and mobile with JavaScript on and off. Follow Research, category, author and section links. Try search, deep links and back navigation.
- [ ] **10 Charts and privacy** — Match charts to tables and data files. Test PNG, CSV and embeds where offered. Exclude model parameters, credentials, private user data and unpublished work.

### Live verification after deployment

- [ ] **11 Public access** — Open the canonical page and downloads from outside the hosting network. Check the initial HTML, dates and links against this release.
- [ ] **12 IndexNow** — Before notification, confirm the live sitemap, Research listing, catalog and article all match. Pause notification and recheck if anything is stale or missing.

**Google indexing status and date**

Track Google indexing separately. A passing build and an IndexNow submission do not confirm Google indexing.
