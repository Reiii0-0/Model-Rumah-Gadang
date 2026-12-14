# Source audit: scale, interior, and PDIKM panels

**Accessed December 1, 2026.** The subject is the main PDIKM building in Padang Panjang, not Istana Pagaruyung, TMII, or the Baanjuang Museum in Bukittinggi. The notes below describe the research and model state at that date. Numerical model values are estimates and may have changed in later revisions.

## Dimensions: known and unknown

Searches used terms for PDIKM building dimensions, length, width, meters, and floor area. **No verifiable measured plan giving the main building's length × width × height was found.**

- [Silaing Bawah Rest Area Study, Padang Panjang City Government, 2019](https://www.padangpanjang.go.id/public/publikasi/6316d307b1c8f_Laporan%20Akhir%20Kajian%20Rest%20Area_compressed.pdf), PDF pages 89 and 99, documents the building and the area of the **subareas**. The 10,000 m² and 5,700 m² figures describe the front and rear site areas, not the house.
- [ACE proceedings, waste-generation table for the PDIKM site](https://repository.uniba.ac.id/432/1/PROSIDING_ACE6_2019_2.pdf), printed page 1042, lists a PDIKM building at 150 m² in the context of a waste study. It provides no measured plan explaining the area boundaries. This figure is not enough to derive length, width, or height.
- [Wiemar, 2018, PDIKM material study](https://e-journal.trisakti.ac.id/index.php/pakar/article/download/2720/2348) documents 2017 fieldwork and photographs of the facade, carvings, stairs, and foundations. It is not a measured drawing.

**Model decision recorded December 6, 2026:** The group's plan set the body length and depth to 56 × 12.7 m, without determining elevations. A ridge-span-to-height ratio of about 1.9:1 was estimated from reference photographs; a 56 m outer span therefore yielded an estimated 29.5 m peak height. The horizontal blockout measured 22.4 × 5.08 m using X/Z scale factors of 2.5. The Y axis used a factor of about 2.29 so the silhouette followed the photographs. The visitor figure remained 1.75 m tall with a 1.64 m eye height. The 12.85 m value in an early diagram was the blockout peak height, not a measured world height. All vertical architectural components—including the platform floor, undercroft, windows, doors, and stairs—followed the same Y factor so the model remained a uniform transformation rather than merely stretching the posts. This put the floor about 5.57 m above ground and the door leaf about 6.14 m above ground. These are outputs of a scaled reconstruction that still needs comparison with real measurements. The reviewed public sources did not provide a measured plan of the main building. All these heights are visual estimates, not a PDIKM survey. [Group floor-plan sketch](../docs/koto-piliang-reconstruction-plan.md).

Visitor scale was specified separately: body height 1.75 m, eye height 1.64 m (assuming an 11 cm difference from head to eyes), and collision radius 0.30 m. One world unit represented one model meter. The earlier interface included a 175 cm scale figure that could be shown in the Light & Scale panel. Field of view is not a substitute for changing geometry scale. The scale figure was removed in a later revision; this paragraph records the earlier note.

## Interior evidence and application

1. [Inside the PDIKM, SpartacksCompatriot, CC BY-SA 3.0](https://commons.wikimedia.org/wiki/File:Inside_the_PDIKM.JPG) is the primary visual source, at 5184 × 3456 pixels, and is included in the project. It shows mats, woven sloped walls and ceiling, dark wooden posts, framed photographs in varied sizes, a reception desk, display cases, a glass-ball chandelier, and tube lights on a beam. Changes recorded in this note followed those visible objects: fixed light sources for the tube fixtures and chandelier, curved lamp arms, tiered frames, restored dark wood on the post bands, and a display case moved away from the center axis.
2. [Firly Almeida's 2018 field documentation, UNJ repository, appendix printed p. 187 / PDF p. 85](https://repository.unj.ac.id/75713/20/LAMPIRAN.pdf#page=85) contains photographs of the PDIKM collection. It was used as an additional research source and was not bundled as a texture because reproduction permission was unclear.
3. [Pete R., visit photographs of the Museum Bustanil Arifin PDIKM, section 8](https://www.bucketlistly.blog/posts/bukittinggi-best-things-to-do#8-learn-more-about-the-minangkabau-at-museum-bustanil-arifin-pdikm) is an additional visitor source. The photographs were not downloaded or added to the application; copyright remains with the photographer.
4. [PDIKM photo catalog](https://sites.google.com/view/koleksifotopdikm/beranda) provides collection context. Historical Rumah Gadang photographs in the catalog are **not automatically photographs of the PDIKM building interior** and were not used to infer the museum plan.

The photographs represent different years, so the current arrangement has not been confirmed. Framed images in the application are labeled as PDIKM reference photographs, not as a complete reproduction of the museum's collection. Interior corners outside the available views, the full number and positions of light fixtures, and display-case contents remain simplified.

## Texture correction after a screenshot issue

Original source: [Rumitnya Ukiran Minang, Padang Panjang City Government, PD-IDGov](https://commons.wikimedia.org/wiki/File:Rumitnya_Ukiran_Minang.jpg), 1024 × 682.

The older mapping repeated a small crop across each surface and treated extrusion-side UVs like front-face UVs. This made the pattern too dense and stretched it across the arch sides.

The replacement uses complete, non-repeating panels, sRGB color, and bilinear interpolation. Coordinates run clockwise from the top left:

- Horizontal panel: (590,579), (850,562), (850,647), (590,666).
- Vertical panel: (659,118), (707,111), (707,320), (659,330).

Extrusion faces are projected by XY position. Extruded sides use plain wood material. The panel above a window is divided into three vertical strips. This improves panel direction and readability, but is **not a reconstruction of every original carving variety**, especially on the gables and arches. Source resolution also limits close-up detail.

## Lighting

The recorded interior used three point lights in the chandelier and four spotlights in tube fixtures; light did not follow the camera. The four tube lights each used a 512² shadow map computed once because the fixtures and floor were stationary. The floor blocked their light from reaching the undercroft. The sun used a 2048² shadow map updated each frame. The chandelier had no shadows and a limited 4.6 m range to prevent it shining through the floor into the undercroft. A small ambient fill approximated indirect bounce and was not the main interior light. Lamp switches made it possible to demonstrate that the fixtures illuminated the room.

The demonstration rotated the sun over four minutes and showed the moon at night. It was not an astronomical simulation of Padang Panjang or a measured lux model. The cycle started from a button, could be paused, and stopped when reduced motion was enabled. Day and night presets were available.

## Closing the porch sides

Two side walls were added from the entrance corridor floor to the upper beam, with carved panels on the outside and woven bamboo on the inside. Collision bounds covered both layers. Porch-side details were reconstructed rather than measured, and the undercroft remained a solid navigation approximation.
