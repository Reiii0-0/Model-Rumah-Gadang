# Oral presentation script

This script presents the repository as four project progress reports. Replace the speaker placeholders with the people who will actually present each section. Confirm speaker assignments and contributions with the group. Allow an estimated 12–15 minutes, including the live demonstration.

## Speaker roles

| Speaker | Topic | Main repository areas |
| --- | --- | --- |
| Speaker 1 — [Name, student ID] | Application foundation and repository structure | `index.html`, `src/main.ts`, `src/style.css`, `package.json` |
| Speaker 2 — [Name, student ID] | Procedural model, interior, and materials | `src/model/`, `src/scene/` |
| Speaker 3 — [Name, student ID] | Interaction, lighting, and first-person exploration | `src/main.ts`, `src/doors.ts`, `src/walk/` |
| Speaker 4 — [Name, student ID] | References, evidence, workflow, and distribution | `references/`, `evidence/`, `scripts/`, `.github/`, Firebase configuration |

## Script

### Speaker 1 — Application foundation

Hello, I am [Speaker 1]. This project is a browser-based, interactive 3D study of the main Rumah Gadang building at the Minangkabau Documentation and Cultural Information Center, or PDIKM, in Padang Panjang. The model is built procedurally with Three.js and TypeScript. It is not an imported Blender model or a 3D scan.

The repository includes the web interface, model geometry and materials, interaction systems, reference photographs and attribution, support scripts, recorded evidence, and hosting configuration. `package.json` defines the project commands and dependencies. Vite serves the development application and creates the production build, while TypeScript checks the source types.

The page begins at `index.html`. It contains the interface structure: the model viewport, component sidebar, view and mode controls, lighting panels, settings, and help and reference dialogs. `src/style.css` styles the interface and adapts it to narrower screens. `src/main.ts` is the application entry point. It creates the renderer, camera, scene, and OrbitControls, builds the model and surrounding site, binds the controls, and updates the scene in the render loop.

To run a local development server, install the dependencies with `npm install` and start Vite with `npm run dev`. I will now hand over to [Speaker 2], who will explain how the model is assembled.

### Speaker 2 — Procedural model and interior

I am [Speaker 2]. The building is assembled from code rather than a single imported mesh. `src/model/layout.ts` centralizes dimensions and positions for the floors, walls, roof sections, stairs, window bays, site paths, and planting. The values are expressed in approximate world metres, but they are visual reconstruction assumptions rather than measurements from a building survey.

`src/model/house.ts` builds nine semantic groups: roof, body, pillars, stairs, doors, windows, ornaments, interior, and rangkiang. Keeping those groups separate allows the interface to highlight and frame a part. The geometry combines reusable boxes, extruded shapes, tubes, and parametric roof surfaces. The repeated roof forms create the main gonjong silhouette and the porch peak.

The interior is built in `src/model/interior.ts`. It includes modeled floor and ceiling surfaces, raised anjuang platforms, furnishings, lighting fixtures, framed reference photos, and simplified museum collection objects. The ceiling has its own group so the roof-cutaway control can reveal the interior. Furniture bounds are also retained for use by the first-person collision system.

`src/model/materials.ts` creates procedural wood, roof, woven, and other surface materials. `src/model/ornament.ts` switches between a photo-texture option and an AI-assisted HD interpretation. The interface labels the AI-assisted surface and makes a photo comparison available. It does not claim expert verification of the decorative motifs. Static meshes that share compatible material and vertex layouts are combined by `src/model/merge-static.ts`; semantic groups and moving parts remain separate.

The model is intended to communicate form and provide an interactive study. It is not a precise measured reconstruction. [Speaker 3] will now demonstrate how a visitor can explore it.

### Speaker 3 — Interaction and exploration

I am [Speaker 3]. The application has Orbit and Walk modes. Orbit mode supports camera rotation, zoom, and pan with mouse or touch. Preset views include front, side, back, entrance, carving, interior, and the open space below the house. Users can also select parts directly in the viewport or choose them from the component list. The detail card presents a description and a note about photographic evidence or assumptions.

The component list has Architecture and Museum Collection tabs. The museum entries are educational descriptions attached to modeled collection categories. They are not records of verified objects in the PDIKM collection.

The toolbar controls the entrance doors, window shutters, and roof cutaway. The time panel provides a slider, time presets, and an accelerated sun-and-moon cycle. This is a stylized visual cycle rather than a geographic astronomy calculation. The lamps panel controls indoor and outdoor light groups. The settings menu includes exposure and the carving-texture comparison. Interface descriptions are available in Indonesian and Baso Minang.

Walk mode offers a keyboard-controlled, first-person route around the site and through the entrance. `src/walk/walkMode.ts` connects it to the main application. The controller reads WASD and Shift input, while a pointer drag changes the view and a click can select a component or interact with a nearby door. `src/walk/houseWorld.ts` uses the shared layout dimensions and furniture bounds to construct floors and colliders. `src/walk/collision.ts` resolves movement against simplified axis-aligned boxes.

Walk mode is a lightweight spatial exploration feature, not a full physics simulation. It has no gravity or jumping and is not available on touch-only devices. Collider shapes approximate some irregular geometry, and moving door leaves do not push the player. The application makes these boundaries clear so the experience is not mistaken for a validated architectural model.

Useful keyboard shortcuts include `R` to reset the camera, `D` for the doors, `C` for the roof cutaway, `I` for the interior view, `J` to enter Walk mode, `N` for the noon/night lighting preset, `T` for the camera tour, and `L` to switch language. In Walk mode use `W`, `A`, `S`, `D` to move, hold `Shift` to run, and press `E` near a door. [Speaker 4] will conclude with the reference and verification records.

### Speaker 4 — References, evidence, and distribution

I am [Speaker 4]. The repository documents source photographs and their attributions in `references/sources.md`. The photographs show the front and three-quarter exterior, carved details, entrance, and an interior view. They do not provide measured dimensions or complete orthogonal views of every side. Some proportions, unseen surfaces, and furniture placement are therefore assumptions. The source notes distinguish those assumptions from visible photographic evidence.

The `references/` directory also contains research notes, metadata, and provenance for the generated texture. `evidence/` contains screenshots and machine-readable results from earlier browser and environment checks. These files are records of runs already made; their presence does not mean the checks were rerun for this presentation. The scripts in `scripts/` include the development reference sync, browser checks, walk simulation, screenshot capture, and source packaging utilities.

For local development, `npm run dev` starts the server. `npm run build` runs the TypeScript check and produces the production site in `dist/`. `npm run sim:walk` runs the walk simulation, and `npm run test:e2e` runs the browser suite against the production build. The corresponding setup and verification instructions are documented elsewhere in the repository. `firebase.json` and `.firebaserc` configure Firebase Hosting, and `.github/workflows/ci.yml` defines the automated workflow.

In summary, `src/main.ts` connects the interface, scene, model, camera, lighting, and interaction systems. The model uses shared layout data so the rendered building and first-person environment stay aligned. Reference records, assumptions, scripts, and evidence help others inspect how the reconstruction was made and how the project can be run.

Before a final academic submission, the group should confirm the chosen object with its instructor if required, add any group photography required by the course, confirm speaker names and contributions, review photo attribution, and fill in the presentation and recording details. Thank you.
