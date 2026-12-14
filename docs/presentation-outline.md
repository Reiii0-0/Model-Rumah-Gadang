# Presentation deck outline

This outline supports a final Computer Graphics presentation about the interactive Rumah Gadang PDIKM reconstruction. Replace the placeholders only with confirmed group information. Verify course requirements and the latest evidence before presenting claims about approvals or test status.

## Presentation and demonstration details

- **Live application:** <https://rumah-gadang-pdikm.web.app>
- **Presentation video:** `[ADD GROUP VIDEO LINK]`
- **Video duration:** `[ADD DURATION]`
- **Recording date:** `[ADD DATE]`
- **Presenters and contributions:**
  1. `[Name, student ID, confirmed contribution]`
  2. `[Name, student ID, confirmed contribution]`
  3. `[Name, student ID, confirmed contribution]`
  4. `[Name, student ID, confirmed contribution]`

## Slide outline

### 1. Project and study object

- **Title:** Interactive 3D Study of the Rumah Gadang at PDIKM, Padang Panjang
- **Location:** Minangkabau Documentation and Cultural Information Center (PDIKM), Padang Panjang, West Sumatra, Indonesia
- **Technology:** Three.js, TypeScript, and Vite; use the pinned versions in `package.json` if exact version numbers are required.
- **Speaker note:** Introduce the project as a procedural, photo-informed browser reconstruction. It is not a 3D scan or measured survey.

### 2. Photographic references and evidence boundaries

- The repository records photographs of the same PDIKM building, with attribution, licensing details, and source links in [`references/sources.md`](../references/sources.md).
- The reference set includes front and three-quarter exterior views, carved details, entrance details, and an interior photograph.
- Explain that side/rear orthogonal views, complete interior coverage, and measured dimensions are not available in the documented sources.
- The model and interface identify where geometry or detail is an assumption. Do not describe these assumptions as measured facts.

### 3. Semantic model structure

- The main model is organized into nine selectable groups: roof, body, pillars, stairs, doors, windows, ornaments, interior, and rangkiang.
- Shared dimensions and placements are centralized in `src/model/layout.ts`.
- The sidebar separates architecture from museum collection descriptions. Collection entries are educational modeled categories, not a verified inventory of physical PDIKM artifacts.

### 4. Procedural geometry

- `src/model/house.ts` assembles the building from reusable Three.js geometry and layout data.
- Parametric roof surfaces represent the stacked roof forms and gonjong silhouette; curves and extruded shapes create selected edges and architectural details.
- `src/model/interior.ts` builds the room, raised anjuang platforms, furnishings, and fixtures. The ceiling is a separate group for the cutaway view.
- `src/model/merge-static.ts` batches compatible static meshes while keeping semantic model groups and moving parts available for interaction.

### 5. Surface materials and lighting

- `src/model/materials.ts` supplies procedural surface materials for wood, roof, and woven elements.
- The carving setting compares a photo-texture option with an AI-assisted HD interpretation. The generated interpretation is labeled and is not presented as expert-verified motif research.
- The scene combines ambient, directional, sun, moon, interior, garden, and path lighting. The time-of-day control is a stylized visual cycle, not an astronomical ephemeris.
- The settings menu also includes an exposure control.

### 6. Orbit interaction and component study

- OrbitControls provide camera rotation, zoom, and pan through mouse and touch gestures.
- Presets cover perspective, front, side, back, entrance, carving, interior, and under-house views.
- Users can select model parts in the viewport or component list. The detail card pairs descriptions with evidence notes.
- Demonstrate the entrance doors, window shutters, roof cutaway, camera tour, and Indonesian/Baso Minang interface.

### 7. First-person Walk mode

- Walk mode uses a first-person camera to explore the approach, entrance, room, anjuang, and under-house area.
- Controls: `W`, `A`, `S`, `D` to move; hold `Shift` to run; drag the pointer to look; click or press `E` near a door to interact; `J` or `Esc` returns to Orbit mode.
- Walk mode reuses shared building dimensions and furniture bounds, with simplified box collision and discrete floor levels.
- State the limitations: no full physics simulation or jumping, approximate colliders, and no Walk mode on touch-only devices.

### 8. Interface and visitor flow

- Demonstrate the responsive component sidebar, Architecture/Museum tabs, view presets, time slider and presets, lamp controls, settings, help, and reference dialogs.
- Show how the selected item updates the detail card and how the source note distinguishes references from assumptions.
- Explain that touch interaction supports Orbit mode, while Walk mode requires keyboard and mouse input.

### 9. Reconstruction assumptions and limitations

- The model's coordinates are approximate visual dimensions, not a field survey.
- Missing side and rear references require inferred geometry. Some interior object placement also extends beyond the available photographs.
- The HD carving texture is an AI-assisted interpretation. Its pattern names and cultural accuracy have not been verified by a cultural specialist.
- The walk controller approximates collisions with axis-aligned boxes; it is designed for this exploration scene, not architectural measurement or simulation.

### 10. Verification, live demo, and conclusion

- `evidence/` contains screenshots and machine-readable records from earlier checks. Cite the recorded date and result file if discussing them; do not imply those checks were run again for this presentation.
- For the live demonstration, show Orbit controls, a component description, interior or cutaway view, door/window interaction, lighting controls, and the Walk route if using a keyboard-enabled desktop.
- The repository documents local commands such as `npm run dev`, `npm run build`, `npm run sim:walk`, and `npm run test:e2e`.
- Close by summarizing the relationship between procedural modeling, interactive exploration, and documented photographic evidence.
