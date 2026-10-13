# TechnoGalaxy rebuilt website

The homepage is `index.html` in this main folder. This release replaces the reader UI and static build, not the original articles or images.

## Push the supplied website

Extract this ZIP into a fresh folder, enter this `TechnoGalaxy` directory and run:

```bash
bash update
```

The updater is unchanged from the requested GameVerse-matched script. It force-pushes `main` and tags and configures plaintext credential storage. Review that behavior before using it against a repository with remote changes. Git authentication and author identity are still required.

## Preview on your phone

Do not preview inside the ZIP viewer. In Termux, enter this project folder and run:

```bash
pkg install nodejs
npm run serve
```

Then open `http://127.0.0.1:8080/` in the browser on the same phone. The ready-built website is included, so no build is needed for this preview. Stop the preview with Ctrl+C.

## Edit and rebuild

```bash
npm run build
npm run check
```

The active renderer and interactive UI use JavaScript. C++17 tools provide an independent validator and an alternative local server. The isolated Python AI publisher is retained separately to preserve the existing scheduled publishing feature.

Read [the rebuild guide](docs/REBUILD.md) for C++ commands, GitHub Pages deployment, source structure and the verification boundary. [Content preservation](docs/CONTENT-PRESERVATION.json) records exact hashes; [QA results](docs/REBUILD-QA.json) records local test results. Older README/build instructions are retained as legacy documentation; follow this guide for the rebuilt release.
