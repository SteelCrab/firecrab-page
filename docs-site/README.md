# Firecrab documentation and blog

Docusaurus serves `/docs` and `/blog` as sibling routes. The static homepage generator owns each locale's root page. See the [combined build instructions](../README.md).

## Development

```sh
npm ci
npm run start -- --no-open
npm run typecheck
npm run build
```

Build all locales together. The default locale uses `docs/` and `blog/`. English translations live in `i18n/en/`. Existing Japanese, Simplified Chinese, Indonesian and Spanish routes use the English content and show a notice. A translated file under the corresponding locale takes precedence.

Keep internal links free of locale prefixes. Docusaurus adds the current language to links such as `/docs` and `/blog/contributing`. The introduction uses `slug: /`. Legacy links ending in `/docs/intro` redirect to that page.

## Shared navigation

The header, footer, fonts and colors use `../site/common.css`. The homepage dictionaries supply labels through `docusaurus.config.ts`. The shared theme preference is stored under `theme`. The header and footer render available languages as normal links. Explicit language choices persist when the user returns to the homepage.

Keep homepage links as plain anchors. Do not add an index page to a locale root. The combined build rejects a route that would overwrite a homepage.
