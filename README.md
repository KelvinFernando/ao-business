# AO Business on Solid 2

This sibling preserves the original application routes, design tokens, fixtures, identity simulator and prototype controls. It runs on Solid 2.0.6 with Vite, UI SDK for Solid and the Rive canvas runtime. The renderer loads later application sections on demand. The badge loads its own runtime and local WASM assets.

## Run locally

Use Node 26 and npm. Run `npm ci`, then `npm run dev`. The entry route is `/#/02-0-start?v=default`. Add `clean=1` to the hash query to hide the presenter controls.

## Checks

- `npm run build` checks TypeScript and builds the production site.
- `npm test` runs the Solid DOM suites with Vitest.
- `npm run lint` checks the source.
- For browser checks, set `CHROME_PATH` to a Chromium executable or install the matching Playwright Chromium with `npx playwright-core install chromium --only-shell`. Build first.
- `npm run validate` exercises the prototype in Chromium and writes route screenshots to `validation/`.
- `npm run parity` compares the URL, heading and main text for each registry entry against the original build under `$BASELINE/dist`. The shared routing rules can redirect locked or retired entries.
- `npm run benchmark` compares the clean start screen at 1440 × 1000 in alternating fresh contexts, ten samples per build. It blocks external requests for reproducibility. The report in `validation/benchmark.json` counts gzipped JavaScript referenced by the entry HTML and records first contentful paint in milliseconds. It excludes the optional presenter badge.
- `npm run compare` measures the mean absolute RGB difference on ten screens at 1440 × 1000 and 390 × 844. It uses reduced motion and blocks remote assets for both builds.

## Historical comparison

The original version remains in Git at `171f27d`. For a separate baseline, export that revision with `git archive 171f27d | tar -x -C "$BASELINE_DIR"` into an empty directory. Set `BASELINE` to that directory before running comparison scripts. Run `npm ci` and `npm run build` there before comparing.
