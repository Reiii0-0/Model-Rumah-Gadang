# Verification guide

The project has three automated verification layers: TypeScript typechecking, a deterministic walking simulation, and a Playwright browser suite. The GitHub Actions workflow runs all three before a hosting deployment. This page documents how to reproduce those checks; it does not assert that they were run for any particular change.

## Local verification

Install the locked dependencies and run the checks in CI order:

```bash
npm ci
node scripts/sync-references.mjs
npm run typecheck
npm run sim:walk
npm run build
npx playwright install chromium
npm run test:e2e
```

The `build` and `test:e2e` npm lifecycle hooks synchronize reference assets automatically. The explicit sync command mirrors the CI workflow. The browser suite uses the production preview, so build the application before running it.

### What each check covers

- **Typecheck:** `tsc --noEmit` with strict TypeScript options and unused-local/parameter checks.
- **Walking simulation:** `scripts/walk-sim.mjs` exercises the walking and collision model without launching a browser. Its scenarios cover movement, transitions, stair limits, furniture and door colliders, world bounds, and door-state changes.
- **Production build:** typechecks and creates the Vite bundle in `dist/` after reference synchronization.
- **Browser suite:** `scripts/test-browser.mjs` launches Chromium with software WebGL and checks scene initialization, architecture and exhibit selection, bilingual UI, camera controls, doors, lighting, settings, and walking behavior. The script writes screenshots and `results.json` under `test-results/e2e/`. This directory is ignored by Git. The existing `evidence/` files record historical runs.

The suite uses SwiftShader by default, including in CI. For local development on Linux with a working Vulkan driver, use `E2E_WEBGL_BACKEND=vulkan npm run test:e2e` to run the same assertions with the GPU.

The exact scenario set can change with the source. Read the scripts and current CI workflow when interpreting a historical report. In particular, a successful build alone does not establish correct browser rendering or walking behavior.

## CI workflow

`.github/workflows/ci.yml` runs on pushes and pull requests targeting `main`, and on manual dispatch. Its `build-and-test` job uses Node.js 22, runs `npm ci`, syncs references, typechecks, runs the walking simulation, builds, installs Playwright Chromium with system dependencies, and executes the browser suite.

The workflow then has separate hosting jobs. A pull request needs the `deploy-preview` label and the Firebase service-account secret to deploy a preview. A push to `main` or manual dispatch on `main` may deploy the live site. Deployment jobs depend on the verification job.

## Reviewing visual changes

For geometry, materials, or interface changes, compare the relevant view at the same camera position and time-of-day. Use the committed evidence as historical context, not as a substitute for a fresh capture from the current source. Check that textures remain attached to the intended surfaces, openings align across exterior/interior/collision geometry, and the interface remains usable at desktop and narrow viewport sizes.

## Reporting results

Record the commit, command, environment, and outcome. Distinguish checks that ran from checks that were skipped. If a browser test fails, include the failing assertion and the generated screenshot or logs when available. Do not describe an old evidence report as validation of a newer revision.
