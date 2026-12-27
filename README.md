# Firecrab Page

Firecrab's main pages, documentation and blog share one static output directory.
The homepage generator runs on Node.js 22. Docusaurus has its own lock file in `docs-site/`.

| Path | Source |
| --- | --- |
| `/`, `/en/` | `site/page.html`, `site/i18n/`, `site/art/` |
| `/docs`, `/blog` | `docs-site/docs/`, `docs-site/blog/` |
| `/en/docs`, `/en/blog` | `docs-site/i18n/en/` |
| `/ja/`, `/zh-Hans/`, `/id/`, `/es/` docs and blog routes | English content with a language notice |

## Local preview

```sh
npm ci
npm run build:preview
npm test
npm run preview
```

Open `http://127.0.0.1:5173/`. The tests need the combined build and headless Chromium. Set `CHROMIUM_PATH` to the executable if Playwright cannot find it. The tests start and stop their own loopback server.

- `npm run build:site` generates just the homepages. This replaces `dist/`.
- `npm run build:docs` installs locked documentation dependencies when absent and builds all six existing locales.
- `node scripts/merge-docs-build.mjs` combines the two builds. It checks for conflicting index pages before copying anything. It combines the sitemaps and allows the Docusaurus theme script by its content hash.
- `npm run dev:docs` starts the Docusaurus development server.

## Main pages

The 18 language tags and labels live in `site/languages.json`. Only languages with a matching JSON file in `site/i18n/` appear in navigation and alternate links. Korean lives at the root. The language selector stores the choice in `firecrab-language`. Only the root negotiates the browser language.

`site/common.css` supplies the color palette, fonts and navigation for both builds. The main page loads one stylesheet and one script, then a second script for the moving pictures. The HTML includes each illustration's final frame. The three app scenes in `site/scenes/` use the same time evaluator in Node and the browser. Their labels live under `scene` in the translations. Update the Korean font subset when adding Hangul.

`site/motion/engine.mjs` plays the moving pictures with the Web Animations API. Each file `site/motion/<name>.mjs` describes the way to the final frame of `site/art/<name>.mjs`. A `site/motion/<name>.css` beside it goes into the one stylesheet: start its selectors with a class or an `id` of its own section. Scenes take their curves from `site/motion/curves.mjs`. The page stays complete without the second script and with reduced motion. Look at a scene without waiting for it:

```sh
npm run build:site
node scripts/motion-shots.mjs 4 --lang ko --theme light --width 1280 --at 0,400,900,end --out sheet.png
node scripts/motion-shots.mjs 4 --film scene.webp
```

The tool needs `uv` to join the frames. `scripts/engine.test.mjs` checks the engine with small test scenes. `scripts/motion.test.mjs` checks every scene of the page: final frame, reduced motion, no script, playing time, edges and script sizes.

Replace the Korean and English posters, WebM and MP4 files together in `public/media/`. Keep the filenames stable. Check the localized descriptions whenever the film changes.

## Release builds

The preview uses the project's release listing until a release manifest is available. A production build requires a release. Publish the release first, then get its JSON from the REST API. `gh release view --json` gives another shape, which the importer refuses.

```sh
gh api repos/SteelCrab/firecrab/releases/tags/v0.5.0 > /tmp/firecrab-release.json
node scripts/release.mjs /tmp/firecrab-release.json
npm run build
npm test
```

The importer checks the archive names for each processor and package format and rejects drafts. It records the tag, asset inventory and selected filenames in `site/release.json`. The build validates every selected file against that inventory without network access. Refresh the manifest if the assets change. Confirm the packaging conventions in `scripts/release.mjs` before release.

## Hosting

Cloudflare Workers serves `dist/` with the `404-page` behavior in `wrangler.jsonc`. The production branch is `main`. Merging into it triggers deployment. The build copies `public/_headers` and `public/_redirects`. Only content-hashed asset directories use immutable caching.
