# SEO / useful pages, not keyword stuffing

## Set your real public URL
GitHub Actions obtains the Pages base URL automatically. For branch-root/other hosting, set `site.config.json` → `siteUrl` to the actual HTTPS public URL including any project path, then run `node tools/build-catalog.js` and commit/upload the generated root mirror. Do not use a fictional canonical domain. Without a known URL the build leaves canonical URLs and sitemap entries unset instead of publishing incorrect destinations.

The output has 44 sitemap routes: five main pages, seven genre pages, and 32 game briefing/arena pages. Legacy resolver pages are `noindex,follow`; clean game routes are the intended indexable pages. Every game has distinct title/description, readable guide text, related links and artwork. Structured data contains no fabricated ratings or global play counts.

## After publication
- Verify the public URL, canonical tags, robots.txt and sitemap.xml.
- Verify ownership in Google Search Console, submit the sitemap and inspect several clean game pages.
- Watch indexing, queries, click-through and performance before adjusting copy.
- Add genuinely useful guides and original games; pursue relevant links rather than hidden keyword blocks.
- Keep artwork small, descriptive image alternatives and mobile controls accessible.

Terms in the site describe its actual games and genres. No search-volume research was used to claim keywords are trending. Organic visits/rankings and indexing timing are not guaranteed. The pinned Fruit Slice Rush badge is editorial promotion, not measured audience statistics.
