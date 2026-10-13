# Automated publishing: implementation and limits

## Runtime and credentials

GitHub Actions runs `tools/publish.py` at three UTC times, or when manually requested with `generate=true`. The browser never calls the AI APIs. `OPENAI_API_KEY` is read from environment secrets during that step. The optional `OPENAI_IMAGE_API_KEY` can separate image billing. Endpoints are fixed to OpenAI's HTTPS API; fetched source material cannot choose an endpoint or receive an API key.

`TEXT_MODEL`, `REVIEW_MODEL` and `IMAGE_MODEL` repository variables override configured model IDs. Verify current model access and request compatibility in your account. The included Image API default follows the current published image guide; access may vary. Text calls use Chat Completions with `response_format: json_object`; incompatible models fail closed instead of publishing invalid output.

## Research, not fabricated trends

The allowlisted feeds include Ars Technica, The Verge, Google Research, GitHub, Cloudflare and Mozilla. Feed URLs, robots rules, article access and RSS dates are checked at runtime. Unreachable or blocked sources are skipped. Publisher-to-domain mappings prevent a feed link from being credited to the wrong configured publisher.

Candidates are recent (72 hours by default), unseen source URLs with overlapping words across publishers' feed headlines. This is an observed **feed-derived topic signal**, not Google Trends, real-time search volume or proof that a topic is globally viral. No fake hot-search counts are generated.

The model must extract at least five claims. **Each claim** needs exact short quotes from at least two differently named publishers on distinct publisher domains. The code verifies quote presence in the fetched text; a separate reviewer evaluates meaning, relevance and the entire final article. Sources may still be wrong or echo the same announcement. These checks reduce risk and do not certify truth.

## Publication gates

- Permitted source domains and public DNS addresses; HTTPS only; bounded response sizes and timeouts; limited redirects; robots checks.
- Fresh RSS dates, no rumor/unconfirmed-leak headline candidates, and no already-used source URLs.
- Exact quote presence and corroboration for every extracted claim.
- Known claim IDs covering headline, body, takeaways and FAQ answers; duplicate/near-duplicate title rejection; conservative copy/hype/keyword-density gates.
- A separate reviewer call must explicitly approve all evidence, headline, originality and same-story checks with no issues. Uncertain output is skipped.
- AI illustration must generate and decode successfully. Illustrative labeling is fixed, not optional model copy.
- Final article schema, image, source IDs, timestamps, SEO content and static build must validate.
- Source commit must succeed before Pages deployment. Protected-branch/authentication failures stop the workflow; the code does not bypass them.

Only article paraphrases, public source links, fetch metadata and text hashes are persisted. Raw scraped article archives and supporting quotes are not committed as a public source-text dump.

## Cadence and reliability

Three schedules are publishing **attempts**, not a promise of three acceptable articles or exact execution times. The daily limit is enforced in the configured local timezone. Existing workflow run IDs are checked so a successfully published run cannot publish again on rerun. One run makes at most three text API calls and one image call; the code deliberately does not blindly retry paid calls.

GitHub may delay/drop scheduled jobs. Schedule behavior, public-repository inactivity rules, branch/environment approvals, repository permissions, source availability and API outages affect operation. Regularly inspect Actions summaries and actual published stories. Do not assume an empty day is a reason to lower evidence requirements.

## Costs and operational controls

Calls and generated images incur provider fees; amounts vary by model, tokens, quality and current prices. Limits on posts/day do not create a dollar-spending cap, and skipped runs can still incur text charges. Configure provider budgets/alerts, monitor usage and start with manual runs. Set `AUTO_PUBLISH_ENABLED=false` to pause API generation immediately for future workflow runs.

Default quality is `medium` and image size is `1536x1024`. WebP images and thumbnails are generated for the site. Changing model options may require adapting the API request. Avoid posting very large files or an indefinite content archive without reviewing GitHub repository/Pages limits.

## Human-review mode

Set `automation.mode` to `review`. A successful pipeline saves a structured draft in `content/drafts/` and its artwork in `assets/media/`; it does not add the article to `content/posts/`, the public search index, sitemap or RSS. The draft is still in the repository—**a public repository is not private editorial storage**.

Read the entire draft and original source documents. Check timestamps, names, context, sources' original independence and vendor attributions. To approve locally after actual review:

```bash
python tools/approve.py draft-slug --reviewed-by "Your editorial name" --confirm-reviewed
python tools/build.py
python tools/check_build.py
./update "Publish reviewed perspective"
```

The command marks the owner review and updates publication timestamps; it does not itself establish truth or deploy. If a source is stale, edit/re-research the draft rather than approving it blindly. Delete rejected drafts and unused images as appropriate.

## References

- Image generation: https://developers.openai.com/api/docs/guides/image-generation
- GitHub workflow schedules: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- GitHub secrets: https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions
- Google helpful content guidance: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
