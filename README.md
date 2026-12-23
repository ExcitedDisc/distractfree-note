# Distractfree Note

A free, distraction-free note editor that runs in the browser: Markdown as you type, syntax-highlighted code blocks, maths, exam-practice tools and offline support. Notes are stored only in the user's browser.

Live at **https://notes.prolytex.com** · editor at **/app/**

## Stack

Astro (static output). No server or database: `npm run build` produces plain files in `dist/` that any static host can serve.

## Scripts

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
npm test          # Playwright tests against dist/, so build first
```

Requires Node 20+.

## Structure

```
src/pages/index.astro          landing page (SEO, FAQ, structured data)
src/pages/app/index.astro      the editor (noindex)
src/pages/guides/              guide articles
src/pages/{online-markdown-editor,offline-notepad,notes-for-programmers,compare}.astro   topic pages
src/pages/privacy.astro        privacy page
src/pages/404.astro            not-found page
src/layouts/Site.astro         layout for content pages (header, breadcrumbs, footer)
src/components/Seo.astro       title, description, canonical, Open Graph, Twitter, JSON-LD
src/scripts/main.js            editor logic
src/scripts/ui/                notes list, module library and settings dialog
src/scripts/hero.js, hero.wgsl WebGPU background of the index page, with a CSS fallback
src/scripts/modules/           optional features, loaded only when switched on under Modules
src/styles/tokens.css          themes, type and radii shared by the editor and the site
src/styles/style.css           editor styles
src/styles/site.css, home.css  content page and index page styles
src/consts.js                  site name, URL, guide and topic lists, page dates, JSON-LD helpers
public/                        robots.txt, llms.txt, _headers, manifest, service worker, icons, OG image
```

## Modules

`MODS` in `src/scripts/modules/registry.js` lists the optional features. Each is a file in `src/scripts/modules/` loaded with `import()`; `eager` ones load at start, the rest on first use. Gate any UI for a module with `data-mod="name"` or `on('name')`. The page tells the service worker which modules are off, and it drops files only they use from the offline cache (it finds a module by its `mod-NAME` build file, so keep file and module names the same).

Set `off:true` on heavy modules (over about 100 KB) so they start off. `wb-mods` stores only the user's own choices; `offer('name')` suggests a module when a note needs one that is off.

`PRESETS` in the same file lists the modules each preset turns on; `KEEP` lists those a preset never changes. The index page reads module names and icons from this file as text, so keep one module per line.

Other registry fields:

- `cmds`, `slash`: commands and `/` menu items shown before the module loads, as `[title, hint, exportedFunction]`
- `fence`: code block languages the module draws a preview for, with `preview(text, shadowRoot)`. Previews are never saved, so notes stay plain Markdown
- `code`: `[label, function, languages]` adds a button to code blocks
- `vendor`: a folder in `dist/vendor/` to drop from the offline cache with the module

Modules get `api` in `init(api)`. `api.hook('load' | 'save' | 'refresh' | 'mods', fn)` reacts to the editor.

`vendor.mjs` copies files that libraries fetch by name (PDF.js, Tesseract, ONNX Runtime) to `dist/vendor/` at build, so those modules don't work in `npm run dev`; use `npm run build && npm run preview`. Keep every file under 25 MiB for Cloudflare Pages: `astro.config.mjs` points ONNX Runtime at its smaller build for this reason.

Code run from notes (`src/scripts/sandbox.js`) runs in a worker inside a sandboxed iframe with no network and no access to notes.

`sync.js` never overwrites a file or note it hasn't seen: writes are conditional on the version it last read, and a note changed on both sides is kept twice.

Storage (`src/scripts/store.js`): the note index and settings are in `localStorage` (`wb-*`). Note text (`wb-d-ID`) and versions (`wb-h-ID`) are in IndexedDB (`dfn-notes`, store `kv`) and mirrored in memory so `get`/`set` stay synchronous. Each save also goes to a `wb-j-*` key until IndexedDB confirms it, so closing the page can't lose it. Notes from before the move are copied and checked, and the old copies are kept for 30 days. Module data goes in `store.misc`, large files in `store.files` (OPFS). Images are in IndexedDB (`dfn-images`).

Encrypted notes hold `enc1:` + ciphertext (PBKDF2-SHA-256, AES-256-GCM, `src/scripts/crypt.js`); titles, folders and images are not encrypted.

Module screens use `api.view(title, render)`; commands for modules that aren't loaded yet go in `cmds` in the registry. Notes in the trash (`wb-trash`) keep their `wb-d-ID` and `wb-h-ID` keys until they are purged.

## SEO

- Static HTML for every content page; the landing page ships no JavaScript apart from the theme and returning-user redirect
- `@astrojs/sitemap` generates `sitemap-index.xml` (the editor and 404 are excluded) with `lastmod` from `modified` in `src/consts.js`; bump it when a page's content changes; `robots.txt` points to it. Add new pages to `public/llms.txt` too
- Canonical URLs with trailing slashes, Open Graph and Twitter cards with a 1200×630 image
- JSON-LD: `WebSite`, `WebApplication`, `FAQPage`, `TechArticle`, `BreadcrumbList`, `CollectionPage`
- `/app/` is `noindex, follow` so search engines rank the content pages, not the empty editor
- Visitors who already have notes are sent from `/` to `/app/`; use `/?home` to see the landing page

To change the domain, edit `site` in `astro.config.mjs`, `SITE_URL` in `src/consts.js`, and the URLs in `public/robots.txt` and `public/llms.txt`.

## Analytics (Amplitude, EU)

`src/scripts/analytics.js` loads `@amplitude/unified` after the first interaction or 4 s, so it never slows the first paint. It is built so that no note content leaves the browser:

- Never sent: note text, titles, folder names, headings, search or find terms, download file names, IP addresses
- On `/app/`: the page title is replaced with "Editor", click tracking is limited to the app's own controls with element text stripped, and form, file-download and frustration capture are off
- Session Replay masks all text on `/app/` and blocks the editor, sidebar and dialogs
- Disabled entirely by Global Privacy Control, Do Not Track, or the switch under Settings > Privacy and on `/privacy/`
- Session Replay has its own switch; when it is off, the recorder is never downloaded
- One custom event: `Opened Editor`, on editor load

Keep the Session Replay privacy settings in the Amplitude dashboard at least as strict as these: remote settings can override them.

## Deploying

Upload `dist/` to any static host (Cloudflare Pages, Netlify, Vercel, GitHub Pages, S3). Build command `npm run build`, output directory `dist`. `public/_headers` sets long-term caching for hashed assets on Cloudflare Pages and Netlify.

## Licence

MIT
