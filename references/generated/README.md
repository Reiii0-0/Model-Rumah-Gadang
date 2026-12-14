# AI-assisted panel reconstruction atlas

Created December 1, 2026, with image generation at the user's request for sharper textures. The selected master file, `pdikm-panels-hd-ai-original.png`, is **1254 × 1254 pixels**. This is the actual output size, not 2K or 4K. The application version at `public/textures/pdikm-panels-hd-ai.webp` has the same dimensions, uses WebP quality 94, and is approximately 846 KiB.

## Visual sources

- Detlef Langer, [Minangkabau Center.JPG](https://commons.wikimedia.org/wiki/File:Minangkabau_Center.JPG), CC BY-SA 3.0.
- Padang Panjang City Government, [Rumitnya Ukiran Minang.jpg](https://commons.wikimedia.org/wiki/File:Rumitnya_Ukiran_Minang.jpg), PD-IDGov.

The atlas is a **digital, AI-assisted interpretation** of panels visible in those photographs. It is not field photography, a scholarly restoration, or an expert validation of the motifs. Details were redrawn and may differ from the original carving. No unverified traditional motif name or cultural meaning is assigned. The adaptation is shared under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) with the source credits above; this does not imply endorsement by the photographers or PDIKM administrators.

## Generation brief

The atlas uses neutral orthographic panels with maroon/red, cream vines, yellow/green accents, and dark wood frames. The left half has four vertical panels and the right half has four horizontal panels. It contains no text, people, animals, extra symbols, or motif-name claims. It refers to the same two PDIKM photographs and adds no perspective or additional building.

## Wood material maps, December 5, 2026

The selected master PNG is reused. Its SHA-256 is `b2f767c29e9dcce3f6627b2c888910208416416c9ffb25c286b693a0a6983ebe`. The initial WebP archive is also retained. The application currently loads processed assets from `public/textures/ukiran/`.

| Surface | Color and height resolution | Layout basis |
|---|---:|---|
| Porch singkok | 1280 × 1536 | Center axis and diagonal above, dividing band, one row of vertical cells, then a base band. [Rhmtdns photograph](https://commons.wikimedia.org/wiki/File:PDIKM_saat_dipotret_digitalisasi.jpg). |
| End singkok | 2048 × 1344 | Three rows of cells with horizontal bands and a diagonal upper field. [Detlef Langer photograph](https://commons.wikimedia.org/wiki/File:Minangkabau_Center.JPG). |
| Door and undercroft arches | 896 × 560 | Narrow band at the top; vines continue to both sides of each arch. |
| Vertical boards | 192 × 1024 | Two long vertical strips from the city photograph. |
| Window heads | 320 × 592 | Two short panels above the opening, rectified together. |
| Trim | 768 × 58 | Narrow band at the sill joint. |
| Sill | 768 × 270 | Separate horizontal panel. [City detail photograph](https://commons.wikimedia.org/wiki/File:Rumitnya_Ukiran_Minang.jpg). |

On the porch singkok, **Photo** maps rectified wood from Rhmtdns's original photograph. The left and right crop boundaries were measured per row to keep the roof and sky outside the texture. **HD** retains that crop's colors and red crest, then blends atlas vine detail into the lower cells and diagonal field. The body uses separate crops from the city photograph in both modes; HD increases local contrast. The AI atlas is used on the singkok. Both modes share the same surface layout. Processed image dimensions describe the digital composition, not the amount of detail in the carving. Field inspection is still needed to confirm the motifs at the crest and the depth of the carving. See the [panel source map and identification limits](../../docs/carving-research.md).

The generator blends pigment with wood color and grain. Local color variation determines the carving path after filtering. In the height map, the flat surface is 205/255 and carved lines descend to about 60. The height PNG uses linear data. Three.js reads the color WebP as sRGB and calculates groove shading from the light direction. The derived material maps in `ukiran/` are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The master and photograph credits above still apply.

To rebuild the material-map pairs, run `python scripts/bake-carvings.py` from the project root with Pillow and NumPy installed. Ready-to-use assets are included with the application.

To package the atlas without changing its dimensions:

```bash
ffmpeg -hide_banner -loglevel error -i references/generated/pdikm-panels-hd-ai-original.png -c:v libwebp -quality 94 public/textures/pdikm-panels-hd-ai.webp
```
