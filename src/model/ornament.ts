import { BufferGeometry, CanvasTexture, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';

export const ornamentSourceStatus = { loaded: false, error: '', hdLoaded: false, hdError: '', hdEnabled: true };
type TextureSlot = {canvas: HTMLCanvasElement; map: CanvasTexture; kind: PanelKind; photo?: ImageData};
const slots: TextureSlot[] = [];
let atlas: HTMLImageElement | undefined;
function paintSlot(slot: TextureSlot) {
  const ctx=slot.canvas.getContext('2d')!;
  if(ornamentSourceStatus.hdEnabled && ornamentSourceStatus.hdLoaded && atlas) {
    const w=atlas.naturalWidth,h=atlas.naturalHeight;
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    // Interior of a single panel: exclude photographed frames and neighbouring cells.
    const r=slot.kind==='vertical'?[w*178/1254,h*34/1254,w*111/1254,h*1182/1254]:[w*650/1254,h*35/1254,w*565/1254,h*238/1254];
    ctx.drawImage(atlas,r[0],r[1],r[2],r[3],0,0,slot.canvas.width,slot.canvas.height);
  } else if(slot.photo) ctx.putImageData(slot.photo,0,0);
  slot.map.needsUpdate=true;
}
export function setHDTexture(enabled: boolean) {
  ornamentSourceStatus.hdEnabled=enabled;slots.forEach(paintSlot);
}
function loadAtlas() {
  if(atlas || typeof Image==='undefined')return;
  atlas=new Image();
  atlas.onload=()=>{ornamentSourceStatus.hdLoaded=true;slots.forEach(paintSlot);};
  atlas.onerror=()=>{ornamentSourceStatus.hdError='HD atlas unavailable; reference photo retained';};
  atlas.src=`${import.meta.env.BASE_URL}textures/pdikm-panels-hd-ai.webp`;
}
export type PanelKind = 'horizontal' | 'vertical';
/** Rectified, complete framed panels from Pemkot Padang Panjang's PDIKM photo.
 * Coordinates refer to the unchanged 1024×682 original. No invented motif names.
 */
export function observedOrnamentTexture(kind: PanelKind = 'horizontal'): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = kind === 'horizontal' ? 1024 : 256;
  canvas.height = kind === 'horizontal' ? 512 : 1536;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#392d28'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  map.anisotropy = 16;
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.generateMipmaps=true;
  map.name = `PDIKM-photo-${kind}-panel-PD-IDGov`;
  if (typeof Image === 'undefined') return map;
  const slot:TextureSlot={canvas,map,kind};slots.push(slot);loadAtlas();
  const photo = new Image();
  photo.onload = () => {
    const source = document.createElement('canvas');
    source.width = photo.naturalWidth; source.height = photo.naturalHeight;
    const sc = source.getContext('2d')!; sc.drawImage(photo, 0, 0);
    const pixels = sc.getImageData(0, 0, source.width, source.height);
    const output = ctx.createImageData(canvas.width, canvas.height);
    const corners = kind === 'horizontal'
      ? [[590,579],[850,562],[850,647],[590,666]]
      : [[659,118],[707,111],[707,320],[659,330]];
    for (let y=0; y<canvas.height; y++) for (let x=0; x<canvas.width; x++) {
      const u=x/(canvas.width-1), v=y/(canvas.height-1);
      const sx=(1-v)*((1-u)*corners[0][0]+u*corners[1][0])+v*((1-u)*corners[3][0]+u*corners[2][0]);
      const sy=(1-v)*((1-u)*corners[0][1]+u*corners[1][1])+v*((1-u)*corners[3][1]+u*corners[2][1]);
      const ix=Math.floor(sx), iy=Math.floor(sy), fx=sx-ix, fy=sy-iy;
      for(let c=0;c<4;c++) {
        const p=(xx:number, yy:number)=>pixels.data[(yy*source.width+xx)*4+c];
        output.data[(y*canvas.width+x)*4+c]=(1-fy)*((1-fx)*p(ix,iy)+fx*p(ix+1,iy))+fy*((1-fx)*p(ix,iy+1)+fx*p(ix+1,iy+1));
      }
    }
    slot.photo=output;paintSlot(slot);
    map.userData.loaded = true;
    if(kind === 'horizontal') ornamentSourceStatus.loaded = true;
  };
  photo.onerror = () => { ornamentSourceStatus.error = 'Reference photograph could not be loaded'; };
  photo.src = `${import.meta.env.BASE_URL}references/photos/pdikm-carving.jpg`;
  return map;
}

/** Fixed world-unit motif scale. UVs are baked once, never camera dependent.
 * Crop within the panel; never squeeze a tall strip into a short window header.
 */
export function panelFaceUV(g: BufferGeometry, width: number, height: number, vertical: boolean): BufferGeometry {
  const panelWidth=vertical?.55:1.0;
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
