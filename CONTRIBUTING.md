# Developing ResearchKit

## Native installation

Use Node 24 or 26, npm and Python 3.12. The examples assume a POSIX shell.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci
npm run build
.venv/bin/uvicorn server:app --port 8000 --no-access-log
```

The production server serves the compiled Next.js site and the API on the same origin. For hot reload run the Python command with --reload and run `npm run dev` separately. Use port 3000 in development. The Next development server forwards API requests to 127.0.0.1:8000. Service workers only register in production.

## Verification

```sh
npm test
LIVE=1 node --import tsx tests/core.test.ts
.venv/bin/python -m pytest -q
npm run build
npx playwright install chromium --only-shell
npx playwright test
docker compose config -q
```

LIVE contacts Crossref and OpenAlex with a public example DOI. Normal tests skip that lookup. Playwright starts a temporary server on port 8187, exercises mobile and desktop views, checks default downloads, offline state, dark mode, DOCX and CSV, and runs selected axe checks. Automated scans do not certify WCAG conformance. Review keyboard, zoom, screen readers, touch and platform installation manually before a public launch.

## Add a utility

1. Choose one task and a unique lowercase URL segment. Avoid existing category IDs, api and static paths.
2. Add a tool record in registry.ts. Include a Lucide icon, meaningful search terms and supported formats. Set the processing label accurately. For scientific tools, support both FastAPI and the Pages worker in scripts/science.js.
3. Create tools/yourid.tsx satisfying Spec in ui/base.tsx. Define a small example and short instructions. Render labelled fields in Input. Send changes through the update callback. Validate before calculation and return a text result plus optional visual preview, format map or async download. Use volatile for sensitive files. Handle failed imports without overwriting a valid draft.
4. Import the spec in ui/Work.tsx and add it to the ID map. The shell and generated routes follow the registry. Use the shared Button, fields, theme tokens and responsive split pane.
5. Keep local work local. If a server calculation is needed, register it before the static mount in server.py. Set input limits, validate values, document assumptions and return reproducible code when applicable. Never evaluate uploaded code.
6. Add the guide entry, sample data if helpful, reference-value and invalid-input tests. Extend tests/browser.spec.ts for explicit actions. Its registry loop checks all routes at both widths.
7. Run the verification commands above. Check offline behaviour and keyboard use. Format edited sources with Prettier and Ruff. Commit dependency locks with changes. Regenerate bundled assets using node scripts/prepare.mjs.
