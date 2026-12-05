import { BufferGeometry, Texture, MeshStandardMaterial, SRGBColorSpace } from 'three';

type Field = 'ambang' | 'papan' | 'kolong' | 'serambi' | 'ujung';
type Mode = 'hd' | 'foto';
type Maps = { color: HTMLImageElement; cut: HTMLImageElement };
const fields = new Map<Field, { material: MeshStandardMaterial; maps: Partial<Record<Mode, Maps>> }>();
export const ornamentSourceStatus = { loaded: false, error: '', hdLoaded: false, hdError: '', hdEnabled: true };

function readImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(url));
    image.src = url;
  });
}

function applySources() {
  const mode = ornamentSourceStatus.hdEnabled ? 'hd' : 'foto';
  for (const { material, maps } of fields.values()) {
    const pair = maps[mode] ?? maps[mode === 'hd' ? 'foto' : 'hd'];
    if (!pair || material.map!.image === pair.color) continue;
    // Keep texture identity: selected/highlighted meshes share these same maps.
    material.map!.image = pair.color;
    material.bumpMap!.image = pair.cut;
    material.map!.needsUpdate = material.bumpMap!.needsUpdate = true;
  }
}

export function setHDTexture(enabled: boolean) {
  ornamentSourceStatus.hdEnabled = enabled;
  applySources();
}

export function carvedSurface(field: Field): MeshStandardMaterial {
  const cached = fields.get(field);
  if (cached) return cached.material;
  const map = new Texture();
  map.colorSpace = SRGBColorSpace;
  const bumpMap = new Texture(); // linear data, dark grooves below a flat field
  map.anisotropy = bumpMap.anisotropy = 8;
  const material = new MeshStandardMaterial({ map, bumpMap, bumpScale: .004, roughness: .79 });
  material.name = 'Ukiran ' + field;
  const maps: Partial<Record<Mode, Maps>> = {};
  fields.set(field, { material, maps });
  if (typeof Image === 'undefined') return material;
  for (const mode of ['hd', 'foto'] as const) {
    const base = import.meta.env.BASE_URL + 'textures/ukiran/' + mode + '-' + field;
    Promise.all([readImage(base + '.webp'), readImage(base + '-cut.png')])
      .then(([color, cut]) => {
        maps[mode] = {color, cut};
        applySources();
        const complete = [...fields.values()].every(entry => entry.maps[mode]);
        if (mode === 'hd') ornamentSourceStatus.hdLoaded = complete;
        else ornamentSourceStatus.loaded = complete;
      }).catch((error: Error) => {
        if (mode === 'hd') ornamentSourceStatus.hdError = error.message;
        else ornamentSourceStatus.error = error.message;
      });
  }
  return material;
}

/** Fixed world-unit motif scale. UVs are baked once, never camera dependent.
 * Crop within the panel; never squeeze a tall strip into a short window header.
 */
export function panelFaceUV(g: BufferGeometry, width: number, height: number, vertical: boolean): BufferGeometry {
  const panelWidth=width;
  const panelHeight=vertical?panelWidth*1182/111:panelWidth*238/565;
  const fit=Math.max(1,width/panelWidth,height/panelHeight);
  const uSpan=width/panelWidth/fit,vSpan=height/panelHeight/fit;
  const uv=g.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+(uv.getX(i)-.5)*uSpan,.5+(uv.getY(i)-.5)*vSpan);
  return g;
}

/** Extrusion caps use planar XY mapping; side faces are a separate plain timber material.
 * ExtrudeGeometry's side UVs project a different axis and must not be treated as XY.
 */
export function panelCapUV(g: BufferGeometry): void {
  g.computeBoundingBox();
  const b=g.boundingBox!, p=g.getAttribute('position'), uv=g.getAttribute('uv');
  for(let i=0;i<p.count;i++) uv.setXY(i,(p.getX(i)-b.min.x)/(b.max.x-b.min.x),(p.getY(i)-b.min.y)/(b.max.y-b.min.y));
}
