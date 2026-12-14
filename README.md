# Rumah Gadang PDIKM 3D

An interactive, browser-based reconstruction of the Rumah Gadang at the Minangkabau Documentation and Cultural Information Center (PDIKM) in Padang Panjang, West Sumatra. The project uses Three.js, TypeScript, and Vite to present the building as a navigable 3D model with architectural notes in Indonesian and Baso Minang.

[Open the live application](https://rumah-gadang-pdikm.web.app)

![Desktop view of the Rumah Gadang PDIKM model](./docs/screenshots/desktop.jpg)

| Interior view | Night lighting | Mobile layout |
|---|---|---|
| ![Interior view](./docs/screenshots/interior.jpg) | ![Night view](./docs/screenshots/night.jpg) | ![Mobile layout](./docs/screenshots/mobile.jpg) |

[Screenshot gallery and capture instructions](./docs/screenshots.md)

## Project scope

The model is an educational visualization based on photographs, project research, and design assumptions. Its dimensions are approximate and have not been verified by a measured site survey. Some interior and rear elevations are procedural reconstructions. Digital carving textures include AI-assisted interpretations and are not certified cultural reproductions. See [model assumptions and evidence](./docs/architecture.md#design-constraints) and [image attributions](./references/sources.md).

## Explore the model

- Browse nine architectural groups and 16 interpretive collection models across six display cases.
- Inspect the roof, body, pillars, stairs, doors and porch, windows, ornaments, interior, and rangkiang groups.
- Switch between orbit viewing and a desktop first-person walkthrough.
- Use camera presets for perspective, front, side, rear, entrance, carvings, interior, and the undercroft below the raised floor.
- Open the roof cutaway to view the interior. Adjust the simulated time, indoor and outdoor lights, exposure, and texture comparison.
- Read component descriptions in Indonesian or Baso Minang.

See the [user guide](./docs/user-guide.md) for controls and navigation details.

## Run locally

Clone the repository and enter the project directory. Requirements: Node.js `>=22.12.0` and npm.

```bash
git clone https://github.com/Reiii0-0/Model-Rumah-Gadang.git
cd Model-Rumah-Gadang
npm ci
npm run dev
```

Vite prints the local development URL after the server starts. The `predev` script synchronizes reference files into the generated `public/references/` directory. Those generated copies are not tracked in Git.

## Build and checks

```bash
npm run typecheck
npm run build
npm run sim:walk
```

For browser end-to-end checks, install Playwright Chromium once on the machine, build the latest code, then run the suite:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

The browser suite exercises the production build and writes test results and screenshots under `evidence/`. See the [verification guide](./docs/verification.md) for prerequisites, commands, and interpretation of recorded evidence.

## Documentation

| Guide | Contents |
|---|---|
| [Documentation index](./docs/README.md) | Map of project, user, contributor, research, and evidence documents |
| [User guide](./docs/user-guide.md) | Viewing modes, camera presets, controls, and keyboard shortcuts |
| [Architecture](./docs/architecture.md) | Runtime structure, rendering, model groups, and reconstruction limits |
| [Development](./docs/development.md) | Toolchain, local workflow, scripts, and source layout |
| [Screenshot gallery](./docs/screenshots.md) | Current production build views and capture instructions |
| [Verification](./docs/verification.md) | Automated checks and stored evidence |
| [Deployment](./docs/deployment.md) | Firebase Hosting configuration and release procedure |
| [Contributing](./docs/CONTRIBUTING.md) | Change scope, review expectations, and contribution workflow |
| [Sources and attributions](./references/sources.md) | Photo credits, licenses, and reference provenance |

Presentation materials are in [`docs/presentation-outline.md`](./docs/presentation-outline.md) and [`docs/presentation-script.md`](./docs/presentation-script.md). Research notes, reconstruction plans, generated texture provenance, and visual checks are linked from the documentation index.

## Repository map

```text
src/                 Three.js scene, procedural model, UI, and walkthrough
public/textures/     Textures used by the application
scripts/             Build support, reference syncing, checks, and packaging
docs/                User, architecture, maintenance, research, and presentation docs
references/          Source photos, metadata, attribution, and research notes
evidence/            Screenshots and recorded verification artifacts
```

## Project status and reuse

The Firebase Hosting project is configured in `.firebaserc`. Deployment details are documented in the [deployment guide](./docs/deployment.md). The repository does not currently include a software license; confirm reuse terms with the project maintainers before redistributing its code or assets. Image and texture terms are documented separately in [`references/sources.md`](./references/sources.md) and [`references/generated/README.md`](./references/generated/README.md).
