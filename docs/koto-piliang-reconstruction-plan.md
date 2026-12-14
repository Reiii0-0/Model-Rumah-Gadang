# Koto Piliang PDIKM research and implementation plan

**Historical research note, December 5, 2026.** The subject is the main PDIKM museum building in Padang Panjang. This document records the evidence review and proposed work at that time. It is an archival design record, not a specification for the current implementation. Check the current source and the project guides before making changes.

## Evidence review method

This focused review asked three questions: what is the type of the main building, how do its windows and body rise toward the ends, and how are carved patterns arranged on the wooden surfaces? Search terms included `PDIKM Koto Piliang`, `PDIKM anjuang`, `PDIKM jendela`, `PDIKM museum tampak samping`, `ukiran PDIKM motif singkok`, and `Tambo Minangkabau manuscript`. Sources were checked on government and university repositories, Wikimedia Commons, and visitor documentation. Photographs were matched to the building by the central porch, gonjong arrangement, facade, and site. Other Rumah Gadang examples were used to understand typology. Images from different years were compared to avoid inferring changes from a single photograph.

## Findings and design decisions

| Question | Evidence and limits | Model decision recorded at the time |
|---|---|---|
| Architectural tradition | Padang Panjang City identifies the main museum as a **Koto Piliang** Rumah Gadang and notes a Bodi Chaniago building in the same complex. Hulin and C.S. discuss examples with anjuang at both ends and stepped floors. Their 40 cm rise is not a measurement of PDIKM. [City planning document, PDF p. 123](https://jdih.padangpanjang.go.id/public/monografi/COVER%20NA%20-merged.pdf#page=123), [study of room arrangement, Fig. 5](https://e-journal.trisakti.ac.id/index.php/dimensi/article/download/1145/1025#page=6). | Use Koto Piliang as the building identity, with anjuang at both ends. Derive model elevations from PDIKM evidence and label estimates until field measurements are available. |
| Front window arrangement | In Rhmtdns's 2018 photograph, the author read **four openings in the main facade on each side of the porch** and **two higher openings toward each end**. A rangkiang obscures part of one corner. A three-quarter city photograph shows the transition between the body, sill, and lower panels. A 2012 visitor account mentions ten front windows, differing from the twelve openings read in the 2018 image. The counting method or reason for the discrepancy is unknown. [Rhmtdns photograph, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:PDIKM_saat_dipotret_digitalisasi.jpg), [city three-quarter photograph](https://commons.wikimedia.org/wiki/File:Pdikm_padangpanjang_3.jpg), [Katerina's 2012 visit notes](https://www.travelerien.com/2013/01/mereguk-pesona-budaya-di-rumah-gadang.html). | Compare a **4+3** design variant: four central panels with a small rise, followed by three outer panels that rise toward the ends. Determine whether the third outer panel turns onto the side, is hidden in the front view, or is a design choice. Do not label the extra opening as photo-based reconstruction without supporting evidence. |
| End-wall windows | Katerina's 2012 photo collage, lower left, shows two openings on one end wall below the triangular panel. The upper corner shows the meeting of a carved side and a plainer rear side. The number and position of openings at the opposite end are less certain. [PDIKM side and rear visit documentation](https://www.travelerien.com/2013/01/mereguk-pesona-budaya-di-rumah-gadang.html). | Create two real openings on the visible end and use their relative positions from the photograph. Treat a mirrored opposite end as an assumption if required. Use assets with clear licenses or group photographs. |
| Tambo and motif names | *Tambo Minangkabau* discusses origins, custom, and tradition. Manuscript Or. 12.182 also provides context on the Koto Piliang and Bodi Chaniago traditions. Hikmatul Khairat identifies *Sikambang Manih* on **one front panel** of PDIKM. This does not identify the porch singkok or every wall panel. [Indonesian Wikipedia article](https://id.wikipedia.org/wiki/Tambo_Minangkabau), [Or. 12.182 manuscript scan](https://commons.wikimedia.org/wiki/File:Collective_volume_with_texts_in_Malay,_Minangkabau,_Arabic_script_(1-2)_No._61._Oendang_oendang_adat_Lembaga_Or._12.182.pdf), [Ministry study of Tambo](https://repositori.kemendikdasmen.go.id/13488/), [Khairat, Fig. 4, 2024 photograph](https://repository.isi-padangpanjang.ac.id/dokumen/file/38521#page=13). | Use Tambo for cultural context and building photographs for ornament placement. Associate a motif name in the application only with the panel that matches Fig. 4. Use descriptive labels elsewhere until identified. |
| Carving shape and color | Langer's photograph shows the **end** singkok above a windowed end wall. Rhmtdns's photograph and the city's three-quarter view show the **porch** singkok's diagonal field, dividing bands, and vertical cells. Wiemar notes brighter, glossier paint than on older carving examples. The singkok carving depth has not been measured. [Langer photograph, CC BY-SA 3.0](https://commons.wikimedia.org/wiki/File:Minangkabau_Center.JPG), [Rhmtdns photograph, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:PDIKM_saat_dipotret_digitalisasi.jpg), [Wiemar, carving section](https://e-journal.trisakti.ac.id/index.php/pakar/article/download/2720/2348#page=4). | Build wood textures per surface. The visual target was shallow carved grooves. See the [PDIKM carving map](../references/carving-research.md) for sources and confidence in motif names. |

Short Google links could not be opened during the review. The Indonesian Wikipedia page was accessible by title. The available photographs support changes in proportions and side openings. The plan still requires straight-on photographs of both ends and a floor plan or field measurements to confirm the anjuang rise and any obscured openings.

## Code state at the time of planning

The notes below describe the source snapshot reviewed in December 2026 and may not describe the current code:

- `src/model/house.ts` then used the post grid for front and rear window positions. Only the outermost windows had an additional 0.26-unit rise. Sill and frieze bands continued across the facade, and the end wall was a solid block. The proposed change was intended to make the rise read as a stepped body rather than shifted windows.
- `src/model/layout.ts` and `src/model/interior.ts` already had anjuang and one-step access at each end. `src/walk/houseWorld.ts` represented the hall, one step, and one end platform with fixed bounds. The interior bamboo layer had separate openings. Any window-height or position change needed to stay aligned across those systems.
- The working change in `src/model/house.ts` then used the porch singkok face as a texture surface. `src/model/materials.ts` repeated atlas crops and derived height from color brightness, which could make bright flowers appear raised. Some facade ornaments were still separate flat pieces placed over the wall.

## Proposed implementation sequence

### 1. Draw the elevations without texture

1. Mark the porch center, opening axes, window sills, lower beam, end-platform boundary, and roof underside on front and three-quarter photographs. Use board joints and sills to read the steps after accounting for perspective. Keep sill height, floor height, and roof height distinct because they may not rise together.
2. Compare two sketches: one following observed openings, and the 4+3 target with four slightly raised central panels and three higher outer panels. Show front and end views together to test whether the outer group turns onto the side. Fix visible positions and note any assumption required by the 4+3 variant. Record relative heights before choosing meter values.

### 2. Build the body, anjuang, and shared openings

1. Define floor zones and each facade opening's position, size, and orientation in `src/model/layout.ts`, separately from the post grid. In `house.ts`, raise the lower body, sill, and frame in the end zones to match the elevation. Check the roof, lower boards, undercroft, and porch corners.
2. Create real openings in the end wall with `THREE.Shape` and `ExtrudeGeometry`, or build the wall from pieces around each opening. Give the frame and sill depth. Cut the interior bamboo layer at the same positions in `interior.ts`. [Three.js Shape documentation](https://threejs.org/docs/pages/Shape.html).
3. Derive visual floor and step heights from the same zones. Align the stairs, rails, and head clearance in `houseWorld.ts`. If the elevation difference exceeds the step limit, add intermediate steps with usable tread depth. Keep a barrier at windows so walking mode remains inside the platform. The plan used a 1.75 m visitor with 1.64 m eye height.

### 3. Make shallow carving part of the wood material

1. Start with the porch singkok beneath the gonjong. Follow the diagonal upper field, bands, and vertical cells visible in Rhmtdns's photograph, leaving wood margins and keeping UV mapping attached to the geometry. Make a separate end-singkok layout from Langer's photograph because its rows differ. Keep wood grain, color, and borders on the same surface. [Panel map and review criteria](../references/carving-research.md).
2. Separate the sRGB color map from the non-color height map. Keep the base wood surface flat and lower the height only along traced carving paths, so a bright flower is not automatically raised. Use one shallow `bumpMap` on `MeshStandardMaterial` and review it under opposing light directions. This preserves the wood silhouette and removes the appearance of attached panels. If a panel does not match the photograph, correct that panel's layout and mask. [Three.js MeshStandardMaterial documentation](https://threejs.org/docs/pages/MeshStandardMaterial.html).
3. Test photo and HD variants with the same UV layout. Connect the existing source selection to the singkok material so the Photo/HD controls behave consistently. Record the source photograph, board section, and adaptation status for each new asset.

### 4. Review the local implementation

- Compare front, three-quarter, and end renders with similar photographic angles. From the front, the four panels near the porch should read as a lower group, with the transition to the end group visible in the body. End-wall openings should have depth and align with the interior wall cutouts.
- Check near and far singkok surfaces at 10:00, 16:00, and night. Carving should read as recessed as the light direction changes. Bands and motifs should stay in place as the camera moves. Check for intersecting or flickering decorative geometry.
- Walk from the yard to the porch, open the door, enter the hall, go up and down each anjuang, and approach the side windows. Check eye height, head clearance, and barriers on desktop and touch controls. During implementation, run `npm run build`, `npm run sim:walk`, and `npm run test:e2e` for regressions.

## Suggested four-person work split

| Member | Work | Reviewable output |
|---|---|---|
| 1 | Photographs, Tambo, and carving references | Annotated elevations, 4+3 confidence notes, asset list and attribution |
| 2 | Exterior geometry | Stepped body, front and end openings, roof and undercroft joins |
| 3 | Texture and materials | Photo/HD comparison, shallow-carving renders under three lighting conditions |
| 4 | Interior, walking mode, and verification | Anjuang stairs, step heights, aligned windows, desktop and touch evidence |

Suggested merge order: photograph annotations, plain geometry, parallel material and interior work once opening dimensions are fixed, then visual and navigation review.

## Local variant recorded on December 5, 2026

At the group's request, the model used a 4+3 elevation study. The third outer opening and relative rise were identified as assumptions in the window description. Two openings in each end wall passed through both the exterior and bamboo layers. The facade boards carried color texture and carved grooves on the surface. The **Carving** camera preset faced the porch singkok. See the [captured renders](../evidence/koto-piliang-carving-study/) and [material notes](../references/generated/README.md). These details describe that recorded variant and may have changed since.
