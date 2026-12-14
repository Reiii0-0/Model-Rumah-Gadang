# Architecture

This document maps the browser application from its HTML entry point to the 3D scene and its interaction systems. Source paths are relative to the repository root.

## Runtime structure

```mermaid
flowchart TD
  A[index.html<br/>accessible UI scaffold] --> B[src/main.ts<br/>scene, renderer, UI and frame loop]
  B --> C[src/model/house.ts<br/>procedural building]
  C --> D[src/model/layout.ts<br/>shared dimensions and site layout]
  C --> E[src/model/interior.ts<br/>interior and collection items]
  C --> F[src/model/materials.ts<br/>procedural materials]
  B --> G[src/scene/daylight.ts<br/>sky and daylight]
  B --> H[src/scene/garden.ts<br/>site and outdoor lighting]
  B --> I[src/doors.ts and src/model/windows.ts<br/>moving openings]
  B --> J[src/walk/walkMode.ts<br/>first-person exploration]
  J --> D
  J --> E
  B --> K[src/model/parts.ts<br/>component and UI copy data]
```

## Application shell and orchestration

`index.html` supplies the semantic page structure: the header, language toggle, component sidebar, viewport, mode switch, view presets, lighting panels, toolbar, settings menu, and help/reference dialogs. `src/style.css` provides the visual system, responsive layout, and touch-aware behavior.

`src/main.ts` is the composition root. It creates the WebGL renderer, camera, scene, and OrbitControls; builds the house and garden; attaches daylight, door, and walk systems; binds interface events; and runs the animation and render loop. It owns UI state such as the active view, selected component, language, cutaway, tour, and lighting presets. It coordinates shared actions so buttons, keyboard shortcuts, and first-person interactions update the same state.

The component catalogue and bilingual interface content live in `src/model/parts.ts`. Each component has a stable identifier and Indonesian/Baso Minang descriptions, categories, and evidence notes. `main.ts` uses those records to construct the two component tabs and update the detail card. Museum collection entries are explanatory modeled categories; they are not an inventory of verified physical artifacts.

## Procedural model

`src/model/layout.ts` is the shared source for building dimensions, wall and window bays, roof profiles, floor levels, stairs, site paths, and planting locations. Coordinates are authored in approximate world metres. They are visual assumptions and must not be read as a measured site survey.

`src/model/house.ts` assembles the primary structure into semantic groups: roof, body, pillars, stairs, doors, windows, ornaments, interior, and rangkiang. These groups allow the application to select, highlight, frame, or hide meaningful parts. `src/model/interior.ts` builds the interior, its furnishings, lighting fixtures, and modeled collection objects. It returns furniture bounds for walk-mode collision construction and keeps the ceiling in a separate group so the roof cutaway can expose the room.

`src/model/materials.ts` creates procedural surface materials. `src/model/ornament.ts` loads the prepared HD and photo texture variants and switches between them while retaining the material objects used by the scene. The HD option is an AI-assisted digital interpretation; the photo option uses reference imagery. Neither the generated interpretation nor its motif names are presented as culturally verified. `src/model/merge-static.ts` batches compatible static meshes by material and vertex layout while preserving semantic groups and moving door pivots. `src/model/tube.ts` supplies shared capped tube geometry.

`src/model/windows.ts` builds the window shutter assemblies. `src/doors.ts` owns door state, easing, and the optional doorway-close guard. These systems are shared by the Orbit toolbar and the Walk interaction layer.

## Scene and navigation systems

`src/scene/garden.ts` builds the surrounding paths, ground, planting, and outdoor lamps. `src/scene/daylight.ts` provides a stylized time-of-day cycle with sun and moon lights, visible sky discs, and ambient changes. The cycle is designed for interactive viewing, not geographical or astronomical accuracy.

Orbit mode uses Three.js `OrbitControls`, plus view presets and raycasting in `main.ts` for component selection. `src/walk/walkMode.ts` connects the first-person controller to the application. It switches camera ownership, handles click interactions and the HUD, and builds the walkable world once for reuse.

The Walk modules divide responsibilities:

- `input.ts` reads WASD movement, running, and pointer click/drag gestures.
- `controller.ts` tracks player position, view direction, and movement.
- `houseWorld.ts` derives floors and colliders from shared layout dimensions and furniture bounds.
- `collision.ts` resolves movement against axis-aligned boxes and floor steps.
- `doorColliders.ts` follows the shared door state and protects occupied thresholds.
- `picker.ts` raycasts to doors and model components.
- `overlay.ts` draws optional collider diagnostics, enabled with `?debug`.
- `types.ts` defines the contracts between the controller and walkable world.

The walk controller is deliberately narrower than a physics engine. It models a first-person camera, box collisions, discrete floor heights, and doorway interactions. It does not model gravity, jumping, or collision response from moving door leaves.

## Build and static assets

Vite is invoked directly by the scripts in `package.json`; TypeScript is configured through `tsconfig.json`. `index.html` loads the TypeScript entry point, and Vite emits the production site to `dist/`. The `predev`, `prebuild`, and `pretest:e2e` hooks run `scripts/sync-references.mjs`, which copies source reference assets into the generated `public/references/` directory. The generated copy is not the canonical reference record; source metadata and attribution remain in `references/`.

Additional repository areas support the runtime:

- `scripts/` contains capture, browser-check, walk-simulation, reference-sync, and packaging utilities.
- `references/` stores photographs, source metadata, research notes, generated texture provenance, and rejected candidates.
- `evidence/` stores screenshots and machine-readable results from previously run checks. These files record earlier runs and do not imply that a check was run for the current change.
- `.github/workflows/ci.yml` defines the automated project workflow.
- `firebase.json` and `.firebaserc` configure Firebase Hosting.

## Data and interaction flow

1. The page shell loads `src/main.ts`.
2. The composition root creates a Three.js scene and builds the model from shared layout constants.
3. The UI and scene reference the same component catalogue and shared door/window state.
4. Orbit input and view actions update the camera or select semantic model groups.
5. Walk mode takes over the camera while active and reuses the model layout and interior furniture bounds for floors and collisions.
6. The frame loop updates the active navigation mode, animations, daylight, and renderer.

## Design constraints

- Geometry and layout are procedural and are not a survey-derived CAD model.
- Missing side/rear imagery and unmeasured details are handled as explicit reconstruction assumptions.
- Collection descriptions are educational captions for modeled representations, not verified object records.
- AI-assisted carving textures are labeled and paired with a photographic comparison option.
- Walk collision uses simplified axis-aligned bounds, so some diagonal or irregular geometry is approximated.
- Rendering depends on WebGL support and available device performance.
