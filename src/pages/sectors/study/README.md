# ETF article template

Use the SPY article as the design reference. XLV is the first sector ETF using this layout. The shared sector components preserve the Prediction Lab, News Agent and trial banner immediately below the navigation on every tab.

## Adding a sector ETF

1. Prepare the fund's sector data, publication entry, original recovery graphic and simulation using the existing sector pipeline. Use the full article headline for `publication.title` and append ` | TNI` for `publication.seoTitle`. The social headline can tell a different story.
2. Register the lowercase ticker in `funds.json` with the profile's sector and two verified total-return peak dates that subsequently recovered. Add the corresponding daily volume file named `<ticker>-volume.json`. The dates and session count must match the fund history.
3. Run `node scripts/build-index-funds.mjs` to generate the matched SPY series. Check the fund's own sources, dates, holdings, comparison periods, and recovery narrative before release. Never copy another fund's values.
4. Register the investment iframe in `vite.config.ts` and provide its HTML and entry module using the existing XLV example. The sector registry enables the annual price and comparison embeds and the branded PNG downloads.
5. Run `node --test scripts/tests/xlv-study.test.mjs`. Check the built HTML, the full and narrow layouts, all tabs, holdings search, the three trial banner links, and the selected dates and attribution in the PNGs. Review the local preview before publishing.

Use the shared Holdings component for investment exposure, Top 10, Top 25, search and CSV. Keep the sector-specific charts and full stock list in the expandable section below. The template does not switch existing articles to this layout automatically.
