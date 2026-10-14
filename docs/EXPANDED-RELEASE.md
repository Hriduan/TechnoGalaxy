# Expanded editorial release

This release supersedes the earlier Perspective, Studio and rebuild release descriptions.

## Reader-facing changes

The journal contains 15 unique articles. New source-linked explainers cover Wi-Fi 7, NVMe/M.2 compatibility, OAuth PKCE, AVIF and AI quantization. Each has its own source list, takeaways and FAQs. They are evergreen explainers, not unverified breaking-news reports or product reviews.

Every article has one topic-specific cover and three inline AI-generated editorial illustrations. Thumbnails are derivatives. All previous block-diagram files were removed from the current article bundles and public build. Artwork captions disclose its generated nature and do not represent it as measured evidence. See EDITORIAL-IMAGE-MANIFEST.json for all 60 image paths, descriptions and hashes.

The new vector identity appears in the header/footer and browser icon assets. Header icon or name activation rotates the icon and lightly lifts the name for 460ms before home navigation. On the home page it returns to the top. Reduced-motion preferences bypass animation; modified clicks retain ordinary browser behavior. There is no continuous motion.

## RSS decision

Keep feed.xml as a secondary subscription endpoint. /updates/ is the normal human-readable destination and shows the latest articles with a copyable RSS address. Replacing it with another duplicate article listing would remove a useful subscription option without improving discovery. No backend newsletter or email subscription was invented.

## Preserved boundaries

The original ten article section text, takeaways, sources and FAQs remain unchanged. Their imagery, image metadata and modified dates intentionally changed. Four policy-page source bodies remain unchanged from the previous delivered Perspective release. Historical hash/QA reports describe their named releases, not the expanded bundle.

The root homepage remains index.html. JavaScript builds and reader controls, C++ checks and the separate Python publishing automation remain available. The update script is byte-for-byte identical to the previous release. It force-pushes main and tags and enables plaintext credential storage; review these risks before running bash update. No live repository push, live deployment, real Termux execution or paid-provider publishing test was performed.

Deploy only dist/. Earlier documentation may refer to older launch imagery or article counts. START-HERE.md and this document describe the active release.
