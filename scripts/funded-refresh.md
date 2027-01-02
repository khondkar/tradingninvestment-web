# Funded account evidence

Use Node 24 from the site root. The local Codex schedule runs `work/funded-navigation/refresh-scanner.mjs` in the review project every six hours. It calls `node scripts/funded-automation.mjs --mode=due --preview` with the path to the review project. Use `--dry-run` to stage, validate and render without replacing any data or preview. Use `--report-only` on the local launcher to regenerate the status file from the last runs. The device and Codex need to be available. Any network permission request must be approved for online checks.

## Refresh periods

| Scope | Runs | Operations |
| --- | --- | --- |
| deals | Every six hours | Scan PropScorer and official campaign pages. Recheck all deadlines, preserve dates per offer and queue additions and ambiguous promotions. |
| daily | First successful run each UTC day | Refresh validated Payout Junction tables, closed months and three account directories. Check the cited pricing and trading rule pages for changes. |
| weekly | First run of each UTC week | Compare firm and plan IDs to the last weekly baseline and import authorized review observations. |

Use `--mode=all` to force every source or `--mode=deals`, `--mode=daily` or `--mode=weekly` for an individual check. The local schedule checks the review copy only. An editor must approve and publish revised evidence separately. The production website does not update from a local refresh by itself.

## Reading the results

- **Verified** means a firm announcement matched the exact terms when checked. It does not guarantee eligibility or a checkout price.
- **Previously verified** means the latest attempt could not confirm a previously published offer or the confirmation is at least seven days old. The feed keeps `lastConfirmedAt` separate from `lastAttemptAt` and `checkIssue`. A later exact match clears the failed attempt. The existing `dealStatus=recheck` link opens this group.
- **Not verified** means there is no firm confirmation on file. **Expired** takes precedence after an inclusive UTC deadline or a cancellation.
- Only verified promotions may provide an example discount or a copy button. The ordinary account cost calculator always excludes promotions.
- Read each catalog quote together with its `checks`. For the same tier, display the dated TNI observation of firm terms first. Directory-only disagreements show the differing fields separately. Never combine an entry quote with a different source’s activation fee. Disputed catalog costs are excluded from totals.

## Verification and recovery

The scanner and its linked feeds rebuild in staging. Source edits made during the refresh stop the update. The local runner tests the full funded account suite and replaces the HTML last. The five latest sets of previous files are kept under `.funded-refresh/backup-*`. The human-readable report is `Refresh-Status.md` beside the scanner. Inspect `.funded-refresh/latest.json`, `daily.json` and `weekly.json` for unreachable pages, changed official terms, newer price conflicts, directory additions and missing review data. The directory price never incorporates a coupon. An unchanged or reachable page alone cannot advance a verification date. Changes to hand-reviewed plan terms require checking the exact product and tier. Directory-only programs can appear in the catalog without a TNI guide.

PropFirmMint, PropFirmVS and Prop Firm Center supply the bulk plan records. The import retains dated firm evidence, compares matching tiers and rejects stale files, large coverage drops and duplicate identifiers. Changes in source priority can replace plan IDs without adding new firms. Monthly payout data is appended only for consecutive completed months whose listings match the source and whose totals reconcile. Individual transactions are outside this feed.

## Sources

- [Payout Junction monthly releases](https://payoutjunction.com/statistics/archive) supply the aggregate chart under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The index can disagree with the linked files. Use the index to find a new release, then use only that file’s history, distribution and leaders. Review any changes to older months when moving to a new release. The previous release remains in version control. The chart credits the specific release and reports TNI calculations.

- [Payout Junction](https://payoutjunction.com/alltime) supplies all-time, 30-day and 7-day tables. The updater checks dates, profile links, names, currency units, counts and nested periods before replacing both files. Investigate an unmatched or renamed profile before editing the curated product mapping. An untracked plan has unknown payout history. Wallet activity cannot establish a customer payout rate.
- [Trustpilot Data Solutions](https://developers.trustpilot.com/data-solutions-api/) requires an authorized `TRUSTPILOT_API_KEY`. The updater checks matching active domains and uses TrustScore and total review count. Previously withheld or closed profiles require editorial review before reopening.
- Supply a permitted JSON export through the `FUNDED_REVIEW_FEED_URL` HTTPS secret, or point `FUNDED_REVIEW_FILE` to a local file. Use the exact provider key, ID and URL in `src/components/trading/funded-reviews.json`. An export may contain observations for `match` (Prop Firm Match), `myfxbook` or `trustpilot`. Only include observations confirmed on the specified day. Omitted profiles keep their original source and date. An unavailable provider never becomes a score of zero.

For a one-time approved export, place `review-observations.json` in the scanner worktree's ignored `.funded-refresh` folder. The next scheduled run checks the file even between weekly imports and archives it only after validation. A configured partner feed takes precedence over the inbox. The following example uses an illustrative profile.

```json
[
  {"provider":"myfxbook","id":"example","url":"https://www.myfxbook.com/reviews/prop-trading-firms/example/123","snapshot":"2026-12-30","score":4.2,"count":8}
]
```

Use `"status":"withheld"` or `"status":"closed"` in place of score and count to remove a rating. Unknown profile URLs, future dates, outdated observations or a large unexplained drop in reviews reject the export. Without access to a provider, the scanner shows its last dated snapshot.

## Rating checks

Weight each published source by the smaller of 1 and its review count divided by 10. Divide the weighted sum by the total weight. Round once to two decimal places. A listing with one source retains its source score. Flag samples below 20. Review counts can overlap across services. Never combine ratings with payout volumes or represent third-party ratings as first-party reviews.

Run `node --test scripts/tests/funded-*.test.mjs` before review. The lower-level `refresh-funded-data.mjs` script handles only payouts and reviews. Use the full runner for catalog and deal checks.
