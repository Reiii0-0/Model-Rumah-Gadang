"""Bake the PDIKM timber panels in model coordinates. Requires Pillow and NumPy."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/textures/ukiran"
OUTPUT.mkdir(parents=True, exist_ok=True)
RESAMPLE = Image.Resampling.LANCZOS


def panel_samples(mode):
    if mode == "hd":
        master = Image.open(ROOT / "references/generated/pdikm-panels-hd-ai-original.png").convert("RGB")
        return master.crop((650, 35, 1215, 273)), master.crop((178, 34, 289, 1216))
    photo = Image.open(ROOT / "references/photos/pdikm-carving.jpg").convert("RGB")
    # Pillow QUAD takes upper left, lower left, lower right, upper right.
    def rectify(size, corners):
        return photo.transform(size, Image.Transform.QUAD, corners, Image.Resampling.BICUBIC)
    return (rectify((565, 238), (590,579,590,666,850,647,850,562)),
            rectify((111, 1182), (659,118,659,330,707,320,707,111)))


def save_surface(name, image, mode):
    # Chisel both sides of pigment boundaries. A solid yellow leaf and a solid
    # red ground stay at exactly the same height. No lighting is baked into depth.
    smooth = np.asarray(image.filter(ImageFilter.GaussianBlur(1.1)), dtype=np.float32)
    dy, dx = np.gradient(smooth, axis=(0, 1))
    gradient = np.sqrt((dx * dx + dy * dy).mean(axis=2))
    strength = Image.fromarray((255 * np.clip((gradient - 3) / 28, 0, 1)).astype("uint8"))
    cut = np.asarray(strength.filter(ImageFilter.GaussianBlur(.85))) / 255
    height = Image.fromarray((205 - 145 * cut).astype("uint8"))
    # The substrate runs through the paint; the shallow cut has exposed dark edges.
    y, x = np.ogrid[:image.height, :image.width]
    grain = np.sin(x * .73 + .8 * np.sin(y * .011)) + 1.6 * np.sin(.18 * x + 1.4 * np.sin(y * .005))
    rgb = np.asarray(image) * (.98 + grain[..., None] * .015 - .10 * cut[..., None])
    prefix = OUTPUT / f"{mode}-{name}"
    Image.fromarray(np.clip(rgb, 0, 255).astype("uint8")).save(str(prefix) + ".webp", quality=92, method=6)
    height.save(str(prefix) + "-cut.png", optimize=True)


def porch_photograph(size):
    """Rectify just the visible wood, excluding sky, verges and the doorway."""
    w, h = size
    original = Image.open(ROOT / "references/photos/pdikm-rhmtdns-depan.jpg")
    photo = np.asarray(original.crop((1690,985,2250,1605)).convert("RGB"), dtype=np.float32)
    y = np.linspace(4.05, 0, h)[:, None]
    x = np.linspace(-1.65, 1.65, w)[None, :]

    # Half-width of the actual cubic outer edge in house.ts, sampled by height.
    t = np.linspace(0,1,1024)
    a = 1-t
    curve_y = 3*a*a*t*.65 + 3*a*t*t*1.7 + t**3*4.05
    curve_x = a**3*1.65 + 3*a*a*t*.65 + 3*a*t*t*.28
    half = np.interp(y,curve_y,curve_x)
    sy = np.interp(y,[0,.34,.39,.89,1.08,2.01,4.05],[548,520,507,459,427,272,4])
    # Measured x limits in the original crop at each horizontal register.
    scan_y = [4,100,200,268,312,355,395,429,460,489,512,523,548]
    left = np.interp(sy,scan_y,[270,261,250,253,245,227,213,192,170,150,127,135,152])
    right = np.interp(sy,scan_y,[292,299,305,310,320,337,357,375,396,414,436,429,409])
    sx = left + (right-left) * (.5+.5*np.clip(x/np.maximum(.001,half),-1,1))
    ix, iy = sx.astype(int), sy.astype(int)
    fx, fy = (sx-ix)[...,None], (sy-iy)[...,None]
    sample = ((1-fy)*((1-fx)*photo[iy,ix]+fx*photo[iy,ix+1])
              + fy*((1-fx)*photo[iy+1,ix]+fx*photo[iy+1,ix+1]))
    # Open the shadows of the reference gently; true albedo was not measured.
    return np.clip(17+1.11*sample,0,248), y, np.abs(x)<=half


def paint_gable(name, mode, horizontal, vertical):
    porch = name == "serambi"
    width, height = (1280, 1536) if porch else (2048, 1344)
    size_x, size_y = (3.3, 4.05) if porch else (8.0, 5.2)
    # Work upwards from the foot of each actual Three.js cap.
    def pixel(x, y):
        return (round((x / size_x + .5) * width), round((1 - y / size_y) * height))
    board = Image.new("RGB", (width, height), "#553427")
    pen = ImageDraw.Draw(board)
    def stroke(a, b, color, metres):
        pen.line([pixel(*a), pixel(*b)], fill=color, width=max(1, round(metres * width / size_x)))
    def paste(sample, x, y, w, h, mirror=False):
        a, b = pixel(x,y+h), pixel(x+w,y)
        tile = sample.resize((max(1,b[0]-a[0]),max(1,b[1]-a[1])), RESAMPLE)
        board.paste(ImageOps.mirror(tile) if mirror else tile, a)

    # Lower registers in the frontal and end photographs. Units are estimates.
    rows = [(.38,.89,.235)] if porch else [(.28,.88,.32),(1.16,1.69,.305),(1.94,2.43,.285)]
    half = size_x / 2
    for row, (bottom, top, pitch) in enumerate(rows):
        for i in range(-int(half/pitch)-1,int(half/pitch)+2):
            x = (i - .5) * pitch
            stroke((x,bottom),(x,top),"#2c211d",.021)
            # One upright element with a whole leaf/flower unit per cell.
            start = [160,520,800][(abs(i)+row)%3]
            sample = vertical.crop((0,start,vertical.width,start+235))
            paste(sample,x+.025,bottom+.035,pitch-.05,top-bottom-.07,i%2==1)
            for d in [.012,pitch-.012]:
                stroke((x+d,bottom+.018),(x+d,top-.018),"#b18b60",.006)
    bands = [(.10,.32),(.92,1.08)] if porch else [(.035,.22),(.92,1.12),(1.73,1.90),(2.48,2.67)]
    for low, high in bands:
        pitch = (high-low) * horizontal.width / horizontal.height
        for i in range(-int(half/pitch)-1,int(half/pitch)+1):
            paste(horizontal,i*pitch,low,pitch,high-low,i%2==1)
        for y in [low-.019,high+.019]:
            stroke((-half,y),(half,y),"#291d19",.032)
            stroke((-half,y+.009),(half,y+.009),"#caab79",.009)

    # Converging rails and branching, upright ornament above the final band.
    # Raster clipped by the actual gable silhouette at render time.
    baseline = bands[-1][1]+.067
    apex = 2.01 if porch else 4.91
    outer = .89 if porch else 2.1
    for side in [-1,1]:
        triangle = [pixel(0,baseline),pixel(0,apex),pixel(side*outer,baseline)]
        mask = Image.new("L",board.size)
        ImageDraw.Draw(mask).polygon(triangle,fill=255)
        step = .16 if porch else .25
        lightwork = board.copy()
        repeat_h = step * vertical.height / vertical.width
        for i in range(int(outer / step)+1):
            origin = i*step if side>0 else -(i+1)*step
            for j in range(int((apex-baseline)/repeat_h)+1):
                paste(vertical,origin,baseline+j*repeat_h,step,repeat_h,side<0)
        board.paste(lightwork,mask=ImageOps.invert(mask))
        for fraction in [1,.55]:
            a=(side*outer*fraction,baseline)
            b=(0,baseline+(apex-baseline)*fraction)
            stroke(a,b,"#37251d",.047)
            stroke(a,b,"#b08960",.012)
    stroke((0,baseline),(0,apex),"#422b21",.035)
    if porch:
        # Weathered oxide finish near the narrow tip in the Rhmtdns photograph.
        pen.rectangle([pixel(-half,size_y),pixel(half,apex+.02)],fill="#78402e")
    # Subdued paint lets the timber remain legible at oblique angles.
    board = Image.blend(Image.new("RGB",board.size,"#65422d"),board,.83)
    if porch:
        observed, y, visible = porch_photograph(board.size)
        # The extended oxide cap and register boundaries follow the photograph.
        # Keep the selected AI floral drawing legible in the lower cells.
        share = np.interp(y,[0,.36,.42,.89,1.15,1.89,2.04,4.05],
                          [.48,.48,.30,.30,.58,.64,.97,.97])
        if mode == "foto":
            share = np.ones_like(y)
        share = (visible*share)[...,None]
        board = Image.fromarray((np.asarray(board)*(1-share)+observed*share).astype("uint8"))
    save_surface(name,board,mode)


def paint_arcade(mode, horizontal):
    # Same field continues round both shoulders of the arch. Its cut silhouette
    # belongs to the extruded timber; only the upper rail needs its own register.
    board = Image.new("RGB", (896, 560), "#694633")
    for row in range(3):
        for col in range(3):
            tile = horizontal.resize((300, 157), RESAMPLE)
            if (col+row)%2:
                tile = ImageOps.mirror(tile)
            board.paste(tile, (col*300, 100+row*157))
    for col in range(5):
        tile = horizontal.resize((180, 72), RESAMPLE)
        board.paste(ImageOps.mirror(tile) if col%2 else tile, (col*180, 10))
    pen = ImageDraw.Draw(board)
    for y in (6,86,96):
        pen.line((0,y,895,y), fill="#ccb58c", width=3)
    save_surface("kolong", Image.blend(Image.new("RGB", board.size, "#825d45"), board, .72), mode)


for mode in ("hd", "foto"):
    horizontal, vertical = panel_samples(mode)
    for name, tile in [("ambang",horizontal),("papan",vertical)]:
        color = Image.blend(Image.new("RGB",tile.size,"#61412d"),tile,.75)
        save_surface(name,color,mode)
    paint_arcade(mode, horizontal)
    for name in ("serambi","ujung"):
        paint_gable(name,mode,horizontal,vertical)
