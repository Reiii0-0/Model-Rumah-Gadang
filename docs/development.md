# Development guide

This guide covers the local workflow for the Rumah Gadang PDIKM 3D application. The project uses TypeScript, Three.js, and Vite. Its npm scripts are defined in [`package.json`](../package.json).

## Requirements

- Node.js 22.12 or newer, as specified by `package.json`.
- npm, which is distributed with Node.js.
- Python 3 for the optional reference-fetching and source-packaging scripts.
- A modern browser with WebGL for interactive development. The browser test suite uses Playwright Chromium and software WebGL in headless CI.

## Set up the project

```bash
npm ci
npm run dev
```

Vite serves the application on the local network interface. Open the URL printed by Vite. The `predev` lifecycle hook runs `scripts/sync-references.mjs` before the development server starts. That script copies reference images and documentation into `public/references/`.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run typecheck` | Run TypeScript with the repository's strict, no-emit configuration. |
| `npm run build` | Synchronize reference assets, typecheck, then create the production bundle in `dist/`. |
| `npm run preview` | Serve the existing production bundle locally. Build first. |
| `npm run sim:walk` | Run deterministic headless scenarios for walking, collisions, stairs, doors, and bounds. |
| `npm run test:e2e` | Run the Playwright browser suite against the production preview. Build first and make Chromium available. |
| `npm run capture:docs` | Refresh the README gallery from a running production preview. See the [screenshot guide](screenshots.md). |
| `npm run capture` | Run the browser capture script. See `scripts/capture.mjs` before using it because it writes evidence files. |
| `npm run fetch-refs` | Fetch approved Wikimedia Commons reference photographs and refresh their metadata. This requires network access. |
| `npm run package` | Create a source ZIP without dependency folders, generated builds, or local environment files. |

The `prebuild` and `pretest:e2e` hooks also synchronize reference files. The CI workflow explicitly synchronizes references before typechecking and runs the walk simulation, production build, and browser suite in that order.

## Project layout

- `src/main.ts` creates the scene, renderer, camera controls, interface, and application state.
- `src/model/` builds the house, interior, site layout, materials, ornaments, doors, windows, stairs, and rangkiang.
- `src/scene/` contains daylight and garden behavior.
- `src/walk/` contains first-person movement, collision handling, door interaction, and walking-mode UI.
- `public/` contains static application assets, including textures.
- `references/` records source photographs, attribution, research, generated material provenance, and rejected lookalike references.
- `docs/` contains project and implementation documentation.
- `evidence/` contains captured comparisons and verification artifacts.

## Working with reference assets

The committed assets under `public/` allow the application to run without fetching photographs. Do not replace original reference files when creating crops or derivative textures. Keep provenance, creator credit, license information, access dates, and uncertainty with the corresponding asset documentation. The script `scripts/fetch-references.py` accepts only a limited set of declared license labels and writes `references/metadata.json`; review the source page before relying on that metadata.

The prebuild sync script copies selected reference documents into the built site's public directory. Treat those files as published content. Do not put secrets or private data in them.

## Code and documentation changes

Keep geometry, interior openings, and walking collision bounds aligned when changing the model. Prefer shared layout values over independently duplicated dimensions. Describe which details are supported by site photographs, which are generalized from other Rumah Gadang examples, and which are project interpretations. See the [contribution guide](CONTRIBUTING.md) for review expectations and the [verification guide](verification.md) for checks.
