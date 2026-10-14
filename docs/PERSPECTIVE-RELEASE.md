# Perspective release

## Reader experience

A new editorial layout replaces the old top bar and crowded side rail with a focused typographic introduction, a split image-and-story feature and a three-story editor's selection. Warm light surfaces and deep green dark surfaces use distinct accessible text palettes. Article cards, topic tiles, navigation, reading controls and footer are consistent across the site. Styling remains embedded and reader scripts remain content-versioned.

The footer now emphasizes stories, topics, latest updates, the local reading list, editorial information and appearance. No visitor action edits or deletes a published story. No reset dialog mentions removing journals. Bookmark status explicitly describes local-device behavior.

## RSS fix

All normal follow/update navigation opens `/updates/`, not the raw XML file. That HTML page explains RSS, exposes a copyable feed address and lists the latest stories. `/feed.xml` remains a real RSS feed and references `/feed.xsl` for a readable presentation in browsers supporting XSLT. This was tested in local Chromium. Future browsers may remove XSLT, so the publication does not depend on it for its normal visitor route. Node and C++ preview servers send an appropriate XSL stylesheet MIME type.

## Repository and source controls

Repository links, “Open project,” GitHub correction issues, local reset buttons and placeholder-ad controls have been removed from the public output. The build validator rejects the configured owner-repository URL and these old controls in public text assets. Legitimate article source links remain. Neither the site nor the ZIP changes remote repository visibility.

`dist/` is the only deployment artifact. It excludes source JSON, templates, configuration, Python publishing tools, C++ source, updater and credentials. The local preview serves only public files and rejects POST requests. Static hosting configuration must also publish only this directory. Do not upload the entire source ZIP to a general-purpose web directory.

A public repository is still public; link removal is not access control. Absolute source privacy requires a private repository and compatible publishing setup. The GitHub Pages host name itself cannot be hidden by CSS or removed from RSS links while keeping that same hosting address.

## Contact and policy changes

The contact page now offers a local correction checklist and clearly states that there is no configured submission channel. It does not invent an email address or backend. Publish an editorial address and update the page when ready. Privacy text is updated to reflect the new local reader controls and no active ads. About and editorial standards are retained. All ten article bodies, original images, source lists, FAQs and captions are preserved.

## Validation boundary

164 local browser checks cover 35 HTML files in both themes at mobile and desktop widths, plus additional 320, 360, 768 and 1024px checks. JavaScript and C++ validators check 1,374 local links. Browser checks include theme persistence, search and keyboard closing, mobile navigation, local bookmarks, RSS copying, XML transformation, a no-JavaScript reading mode, blocked-storage fallback and direct-file search.

97 original article/content asset files match the preserved baseline hashes. The 98th baseline file (`src/pages.json`) intentionally changes contact and privacy content. The updater remains byte-for-byte unchanged. No live GitHub push, repository-visibility change, real Termux execution or provider-authenticated AI publication was performed.
