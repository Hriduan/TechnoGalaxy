# Security boundaries

## What the reader site can do

The Pages artifact is **dist/** only: rendered HTML, CSS/JS, public search metadata, RSS/sitemap and article images. It includes no API keys, draft folders, article-authoring JSON, build scripts or template/config sources. Reader code has no generation, upload, source-fetch or repository-write endpoint. Search and bookmarks are local reader features.

This is an architectural separation, not secrecy for a public repository. People can read publicly committed source on GitHub. Repository owners and authorized maintainers can still edit it. Never commit secrets because a file is outside dist/.

## What the generator can do

The Actions generation step runs inside a container with:

- `/app` (repository, including shared source and existing article bundles) mounted **read-only**;
- a separate `/output` writable bind mount;
- read-only container filesystem, dropped Linux capabilities, no-new-privileges, bounded memory/CPU/process count and a bounded temporary filesystem;
- AI API secrets only, **not** a GitHub write token or persisted checkout credential helper.

The program necessarily reads its own code and configured source material to execute. The guarantee intended here is **no source writes by the generator**, not that executable code can run without reading code. The public reader site does not receive or serve those authoring files.

AI responses are structured data. They cannot choose API origins, output paths or executable files. Slugs are validated. Source text is untrusted data, not instructions. Article text and metadata are escaped during rendering. Images are restricted to their own bundle. Failed text/review/image checks skip the whole publication.

## Trusted promotion and commit

`automation/promote.py` accepts only complete new folders containing `article.json`, four named WebP illustrations and a thumbnail. It rejects symlinks, unexpected paths, executable files, invalid media, oversize files and overwrites. It validates every staged folder before copying any.

`automation/check_changes.py` permits only **added** files under new article/draft bundles for the scheduled commit. Modification/deletion of existing bundles, shared source, workflows or arbitrary payloads fails. The generator never receives the commit credential. The build writes only dist/, not source.

GitHub's repository token is not natively path-scoped. The trusted promotion/commit checks and the read-only generator are enforcement layers; do not describe them as cryptographic path-scoped permissions. Repository administrators can change the workflow. If you need a stronger organizational boundary, keep source and generated content in separately permissioned repositories and review that design before deployment.

## Remaining limits

- No automated or AI review can guarantee factual accuracy or security.
- Linux/container isolation depends on the host/runtime. Dependencies and actions need maintenance.
- GitHub branch protection may block content commits. Do not bypass it; use an approved owner/review workflow.
- The Docker isolation path and live GitHub permissions need testing in the owner's Actions environment. The Agent Computer has no Docker binary; this release tests the pure-Python boundaries and mocked generation locally, not a live container run.
- Browser scripts added later for real ads will have access appropriate to that page. Review providers, consent, content security policy and third-party script risk before adding them.
