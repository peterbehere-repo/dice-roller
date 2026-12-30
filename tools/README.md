# tools/

Local helpers for the Dice Roller page. Nothing here ships: GitHub Pages serves
`index.html`, `staging/` and `vendor/` only.

| file | what it does |
|---|---|
| `promote.mjs` | Copies `staging/index.html` to `index.html`, strips the STAGING markers, rewrites `../vendor/` to `./vendor/`, and (with an argument) sets the version in both files. `node tools/promote.mjs 1.2.29` |
| `smoke.mjs` | Headless end-to-end check: loads `staging/index.html?debug=1`, rolls d20 twice, checks values match geometry, penetration, disposal, slider persistence and the zoomed-out fog. `node tools/smoke.mjs` |
| `d20facecheck.mjs` | Verifies the d20 face numbering/orientation convention against the standard net. |
| `fairness.mjs`, `fairness-staging.mjs` | Long-running roll-fairness harness (histogram + chi-square). Logs to `fairness-log.jsonl`. |
| `scratch/` | One-off screenshot and probe scripts, kept out of git (`.gitignore`). |

## Test hooks

The page exposes `window.__dbg()` always (console debugging) and a larger harness
object `window.__test` **only** when the page is opened with `?debug` in the URL:

```js
const p = await page.goto('.../index.html?debug=1');
await page.evaluate(() => window.__test.getGeomCheck());
```

## Browser for the headless scripts

The scripts launch `/usr/bin/chrome-headless-shell` (or set `executablePath`);
puppeteer-core lives in `node_modules/` (git-ignored — `pnpm install`).
A local server is required: `python3 -m http.server 8077` from the repo root.
