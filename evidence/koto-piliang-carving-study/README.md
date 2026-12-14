# Carving review evidence for the PDIKM building

Screenshots were captured on December 5, 2026, in Chromium 159 using the SwiftShader WebGL renderer. All scene images came from the local Three.js application. The comparison image places a photograph crop beside a render crop.

| File | Review focus |
|---|---|
| [Porch comparison](porch-comparison.jpg) | Red wood boundary at the top, diagonals, horizontal bands, and the row of cells below. Rhmtdns's photograph is on the left; the render on the right uses HD mode at 17:00. [Original photograph](https://commons.wikimedia.org/wiki/File:PDIKM_saat_dipotret_digitalisasi.jpg) · [Comparison license, CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). |
| [Porch, front view](porch-front.png) and [angled view](porch-oblique.png) | Cells follow the wood as the camera moves. Two consecutive renders from a fixed camera produced identical pixels. |
| [Photo mode](porch-photo-texture.png) | Rectified porch crop compared with HD mode from the same camera position. |
| [Evening](porch-evening.png) and [night](porch-night.png) | Light position and color at simulated times 17:00 and 23:00. |
| [End view](end-wall.png) | Three rows of cells on the singkok and two windows showing the interior. |
| [Facade](facade.png) and [full house](full-building.png) | Sill and lower-panel transitions toward the anjuang in the 4+3 variant. |

To inspect the application, run `npm run dev`, open `/?view=ukiran`, then change the time in **Cahaya & skala** (Indonesian UI label). The **Tekstur HD (AI) / foto** button switches the source on the same wood surface. On both ends, an exterior ray passed through the opening and stopped at the sill, center rail, and board above the window during the recorded check. Carving depth, the singkok motif name, and the third outer opening on the front facade still need field verification.

## Local distribution verification record

The source archive `rumah-gadang-koto-piliang-source.zip` was extracted into an empty directory on December 5, 2026. On that copy, `npm ci`, the production build, and all 16 `npm run sim:walk` scenarios succeeded. Vite reported a JavaScript bundle of about 693 kB before compression and 182 kB after gzip.

On that production build, nine environment checks covered texture-source switching, the 24-hour cycle, sun and moon position, visitor scale, seven interior lights, door paths, mobile controls, and reduced-motion preferences. See the [lighting and controls report](environment-results.json) and [mobile controls capture](mobile-controls.png).

The interaction regression run recorded 24 passing scenarios on Chromium 159.0.8154.6, including doors, raycasting, one-finger orbit, and two-finger zoom and pan. See the [browser regression report](browser-results.json). These are historical results for the captured revision and do not validate later source changes.
