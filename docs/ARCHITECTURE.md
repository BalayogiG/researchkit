# Architecture

## Delivery

Next.js statically exports the App Router using Webpack. The root and each category and utility have direct routes. FastAPI serves out/ after its API routes. One origin simplifies offline use and deployment. There is no production Node process, database, account state or telemetry. The read-only image runs as a non-root user and uses temporary space for Matplotlib.

registry.ts provides route, name, description, keywords, category, icon, formats, offline support and processing location. app/[slug]/page.tsx generates the paths. ui/Shell.tsx renders the directory, navigation, search and preferences. The editor bundle is loaded separately from the directory. Tailwind, local Inter, Lucide, a customized shadcn-style Radix Button and CSS variables supply layout and theme.

ui/base.tsx defines the editor, field, file and result contracts. ui/Work.tsx maps tool IDs to implementations and handles draft restore, reset, async status, validation errors, clipboard and download dispatch. Each tools/ module provides example state, instructions, an input component and a result function. Local validators throw clear errors. Data is a flexible draft dictionary so extensions need runtime validation even where TypeScript checks the interface. DOI and citation tools share a processor. The statistical utilities share a server adapter.

## Data lifecycle

- Draft updates replace a single per-tool IndexedDB value. Concurrent tabs use last write wins. No server sync or version history is provided. Volatile tools keep document pixels only in the current tab.
- scripts/prepare.mjs copies the matching PDF.js worker and packs bundled CSL XML. scripts/cache.mjs indexes the production output, with encoded paths for route chunks. The service worker precaches the app, replaces old ResearchKit caches and supplies a directory fallback. It ignores POSTs and third-party hosts. First use and upgrades require network access.
- Browser file inputs apply extension and aggregate size checks. XLSX handling checks archive declarations, then parses the first sheet. Tables escape HTML and LaTeX and guard CSV formula prefixes. Inspect external files and avoid compiling untrusted LaTeX with shell escape. File checks cannot guarantee safety against malformed documents or decompression bombs.
- Identifier requests go from the browser directly to Crossref, Open Library and OpenAlex. These services see the identifier and network information. Web addresses are never fetched by the Python server. No credentials are required.
- Plot requests and statistical data travel only to this installation on explicit actions. The Python process uses pandas, NumPy, SciPy and Matplotlib in memory. The server serializes Matplotlib access and closes figures in a finally block. Reproduction scripts contain the data, so handle them as sensitively as the source.

## Operations

Serve from the origin root. Use a dedicated HTTPS origin for public deployments. Put a reverse proxy in front of the loopback port to enforce body limits, per-client rate limits, timeouts, request concurrency and TLS. Avoid logging bodies or query strings. Keep sw.js and HTML revalidating on deploy. Serve hashed JS, fonts and CSS with long-lived caching. Build and publish the entire output atomically.

The in-process throttle is shared within a worker and resets on restart. This suits a local installation or small lab. For a shared public deployment, load test representative data, allocate memory for rasterization, limit concurrent requests upstream, keep document parsers current and complete accessibility and privacy reviews. Disable or restrict the interactive API explorer if third-party documentation assets are inappropriate. No institutional data protection or double-blind certification is implied.

## Publishing to GitHub Pages

GitHub Pages serves the root of the gh-pages branch. The source lives on main. Publishing is manual. Build from main with Node 24+, Python 3 and curl. The Pages target sets the /researchkit prefix, downloads the pinned Pyodide runtime and runs the numerical Python modules in a Web Worker. Browser requests for scientific calculations stay on the device. GitHub Pages and local installations use separate browser storage.

```sh
npm ci
npm test
npm run pages
git worktree add .pages-site/release gh-pages
```

Use the worktree command only for the initial setup. For subsequent releases reuse the clean worktree. Check its status and pull the latest gh-pages branch before copying the contents of out/ into it, including .nojekyll and _next. Review the changes, remove obsolete generated assets from that worktree and commit only the static output. Push gh-pages and check the public site.

```sh
git -C .pages-site/release push origin gh-pages
node scripts/test-pages.mjs https://balayogig.github.io/researchkit/
```

The browser test requires Playwright Chromium. Run npm run build again before serving the root site with FastAPI.
