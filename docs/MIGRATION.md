# Moving from the first release

Do not blindly upload over an old working tree and leave both source layouts active.

1. Pause automatic generation with repository variable **AUTO_PUBLISH_ENABLED=false**.
2. Back up the repository clone and any local uncommitted work. Integrate remote changes before migration.
3. Extract this release into the clone, preserving hidden files. Inspect **blogposts/** and the new shared **src/** and **automation/** folders.
4. Preserve any additional articles or custom assets created since the first ZIP. Convert an old `content/posts/<slug>.json` to `blogposts/<slug>/article.json`, move its media to that bundle and update the image paths. Expand it to the new word/image contract before building. This archive includes ten launch bundles; it cannot know articles added to your live repository later.
5. Review the known legacy-removal list in **automation/migrate_v1.py**. After a backup and preservation of additional content, run:

```bash
python automation/migrate_v1.py --confirm-backed-up
```

6. Install dependencies and run the release checks. Inspect `git status` and `git diff` carefully. The v3 Git-only updater does not stage deletions. Run `python automation/migrate_v1.py --stage-only`, inspect the staged removal diff and commit those intentional removals separately. The marker does not authorize removing unknown files or unrelated histories.
7. Run `./update "Migrate TechnoGalaxy to article bundles"` (or the PowerShell wrapper). It makes a normal non-force push and stops if remote main has diverged.
8. Keep Pages source set to **GitHub Actions**. The workflow publishes **dist/**, not the repository root. Test the rendered site before re-enabling automatic generation.

Incoming **posts/<slug>/** links are retained as generated, noindex redirects to **blogposts/<slug>/**. Canonicals, RSS, search and sitemap use the new routes. Redirect pages are not duplicate copies of the article text.

**dist/** is included in the ZIP as a local preview/deployable artifact, but ignored by Git. Actions rebuilds it from trusted source and article bundles. No root-level generated page mirror needs to be committed anymore.
