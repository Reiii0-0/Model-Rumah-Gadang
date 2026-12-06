// Simulasi headless walk mode: membangun model asli (buildHouse), dunia jalan
// (buildHouseWalkWorld), PlayerController, DoorState, dan DoorColliders tanpa browser,
// lalu memeriksa posisi akhir pemain terhadap nilai yang diharapkan.
//
//   npm run sim:walk
//
// Modul TypeScript di src/ dimuat lewat Vite (ssrLoadModule), jadi yang diuji adalah kode
// yang sama dengan aplikasi. Input keyboard diganti objek tiruan; waktu maju 60 frame per
// detik. Setiap skenario memakai dunia dan pintu baru. Kode keluar 1 bila ada yang gagal.
import { createServer } from 'vite';

// buildHouse() menggambar tekstur prosedural di <canvas>. Di Node tidak ada DOM, jadi
// dipasang tiruan minimal: setiap panggilan konteks 2D tidak melakukan apa-apa.
// Tekstur tidak dipakai simulasi; geometri dan ukuran perabot tetap asli.
const noop = new Proxy(function () {}, {
  get: (_t, key) => (key === Symbol.toPrimitive ? () => 0 : noop),
  apply: () => noop,
  set: () => true,
});
globalThis.document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }),
};

const FPS = 60;
const TOL = 0.01; // toleransi posisi (m)

const server = await createServer({
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
});

let failed = 0;
try {
  const load = (p) => server.ssrLoadModule(p);
  const { PerspectiveCamera } = await import('three');
  const { buildHouse } = await load('/src/model/house.ts');
  const { buildHouseWalkWorld } = await load('/src/walk/houseWorld.ts');
  const { DoorColliders } = await load('/src/walk/doorColliders.ts');
  const { PlayerController } = await load('/src/walk/controller.ts');
  const { DoorState } = await load('/src/doors.ts');
  const L = await load('/src/model/layout.ts');
  const SCALE_XZ = L.MODEL_SCALE_XZ;
  const SCALE_Y = L.MODEL_SCALE_Y;

  const { furniture } = buildHouse('interaction');

  /** Input tiruan: arah gerak dan Shift diatur langsung oleh skenario. */
  const input = { moveAxis: { x: 0, z: 0 }, running: false };

  /** Dunia + pintu baru, pemain di (x, z) menghadap -Z (ke dalam rumah). feet: petunjuk level (0 = kolong). */
  function setup(x, z, { doorOpen = false, feet } = {}) {
    const door = new DoorState();
    let actualPlayer;
    const colliders = new DoorColliders(door, (box) => actualPlayer.overlaps(box));
    const world = buildHouseWalkWorld({ furniture, extra: colliders.all });
    actualPlayer = new PlayerController(new PerspectiveCamera(), input, world, { x:x*SCALE_XZ, z:z*SCALE_XZ, yaw: 0, feet:feet===undefined?undefined:feet*SCALE_Y });
    const player = {get x(){return actualPlayer.x/SCALE_XZ;},get z(){return actualPlayer.z/SCALE_XZ;},get feet(){return actualPlayer.feet/SCALE_Y;},overlaps:(box)=>actualPlayer.overlaps(box)};
    door.closeBlocker = () => (colliders.doorwayOccupied() ? 'ambang ditempati' : null);
    const tick = () => {
      actualPlayer.update(1 / FPS);
      door.update(1 / FPS);
      colliders.update();
    };
    const wait = (seconds) => {
      for (let i = 0; i < Math.round(seconds * SCALE_XZ * FPS); i++) tick();
    };
    /** Jalan dengan sumbu (ax, az) selama `seconds`; mencatat kaki tertinggi yang dilewati. */
    const run = (ax, az, seconds) => {
      input.moveAxis = { x: ax, z: az };
      let maxFeet = -Infinity;
      for (let i = 0; i < Math.round(seconds * SCALE_XZ * FPS); i++) {
        tick();
        maxFeet = Math.max(maxFeet, actualPlayer.feet/SCALE_Y);
      }
      input.moveAxis = { x: 0, z: 0 };
      return { maxFeet };
    };
    if (doorOpen) {
      door.toggle();
      wait(1.5);
    }
    const localWorld={...world,getGroundHeight:(x,z,feet)=>world.getGroundHeight(x*SCALE_XZ,z*SCALE_XZ,feet===undefined?undefined:feet*SCALE_Y)/SCALE_Y,isIndoors:(x,z,feet)=>world.isIndoors(x*SCALE_XZ,z*SCALE_XZ,feet*SCALE_Y)};
    return { player, door, colliders, world:localWorld, run, wait };
  }

  const near = (label, actual, expected, tol = TOL) => ({
    label,
    ok: Math.abs(actual - expected) <= tol,
    got: actual.toFixed(3),
    want: `${expected}`,
  });
  const is = (label, ok, got, want) => ({ label, ok, got: String(got), want });

  const R = 0.3/SCALE_XZ; // Physical player radius, expressed in layout units for these checks.

  // Arah: (0, 1) = W (maju ke -Z), (0, -1) = S, (1, 0) = D (kanan = +X), (-1, 0) = A.
  const scenarios = [
    {
      name: 'Dari setapak naik tangga, tertahan pintu tertutup',
      run() {
        const { player, colliders, run } = setup(0, 14);
        run(0, 1, 6);
        const doorFront = colliders.closed.box.max.z/SCALE_XZ;
        return [
          near('z (berhenti di depan daun pintu)', player.z, doorFront + R),
          near('kaki di atas lantai serambi', player.feet, L.PORCH_TOP + L.FLOOR_LIFT),
          near('x (tidak tergeser)', player.x, 0),
        ];
      },
    },
    {
      name: 'Jalur lurus pintu ke aula bebas tiang dan meja',
      run() {
        const { player, world, run } = setup(0, 14, { doorOpen: true });
        const { maxFeet } = run(0, 1, 5);
        return [near('sampai aula tanpa berbelok', player.z, -1),
          near('x tetap di sumbu pintu', player.x, 0),
          near('lantai tanpa lonjakan ambang', maxFeet, L.HALL_FLOOR_TOP + L.FLOOR_LIFT),
          is('di dalam', world.isIndoors(player.x, player.z, player.feet), world.isIndoors(player.x, player.z, player.feet), 'true')];
      },
    },
    {
      name: 'Lantai penghubung serambi ke aula kontinu pada seluruh lebar pintu',
      run() {
        const { world } = setup(0, 6);
        let largest = 0;
        for (const x of [-0.5,0,0.5]) {
          let prev=world.getGroundHeight(x,5.4+L.ENTRY_SHIFT);
          for(let z=5.39+L.ENTRY_SHIFT; z>=3.4+L.ENTRY_SHIFT; z-=0.01) {
            const h=world.getGroundHeight(x,z); largest=Math.max(largest,Math.abs(h-prev)); prev=h;
          }
        }
        return [is('perubahan tinggi <= 3 cm',largest<=0.03,largest,'<= 0.03')];
      },
    },
    {
      name: 'Keluar rumah: lewat celah tiang, turun tangga kembali ke setapak',
      run() {
        const { player, world, run } = setup(0.3, 3.0+L.ENTRY_SHIFT, { doorOpen: true });
        run(0, -1, 0.5); // ke serambi
        run(-1, 0, 0.1); // kembali ke sumbu, di antara daun pintu
        run(0, -1, 4);
        return [
          near('x', player.x, 0),
          near('z (1.5 m + 3 m/s x 4 s)', player.z, 16.5+L.ENTRY_SHIFT),
          near('kaki di setapak', player.feet, L.topOf(L.SITE.path.center[1], L.SITE.path.size[1])),
          is('di luar rumah', !world.isIndoors(player.x, player.z, player.feet), !world.isIndoors(player.x, player.z, player.feet), 'true'),
        ];
      },
    },
    {
      name: `${L.STAIRS.steps} anak tangga sampai serambi yang terangkat`,
      run() {
        const { player, wait } = setup(0, 14);
        // Jalan per frame sampai tertahan pintu tertutup, catat tiap level kaki yang dipijak.
        const levels = new Set();
        input.moveAxis = { x: 0, z: 1 };
        for (let i = 0; i < 6 * FPS; i++) {
          wait(1 / FPS);
          if (player.feet > 0.15 && player.feet < 2.42) levels.add(player.feet.toFixed(3));
        }
        input.moveAxis = { x: 0, z: 0 };
        return [
          is(`anak tangga yang dipijak (${L.STAIRS.steps-1} level terukur)`, levels.size === L.STAIRS.steps-1, levels.size, String(L.STAIRS.steps-1)),
          near('kaki di serambi', player.feet, L.PORCH_TOP + L.FLOOR_LIFT),
        ];
      },
    },
    {
      name: 'Kolong bisa dimasuki: dari halaman depan menembus sampai belakang',
      run() {
        // x = 5: tengah bentang antara tiang x=4 dan x=6, di bawah skirt yang tinggi.
        const { player, world, run } = setup(5, 8);
        const a = run(0, 1, 2.5); // z 8 -> 0.5, di bawah aula
        const under = { feet: player.feet, indoors: world.isIndoors(player.x, player.z, player.feet), z: player.z };
        const b = run(0, 1, 2.5); // z 0.5 -> -7, keluar di belakang
        const maxFeet = Math.max(a.maxFeet, b.maxFeet);
        return [
          near('z di bawah aula', under.z, 0.5),
          is('di kolong bukan "di dalam"', !under.indoors, under.indoors, 'false'),
          near('z keluar di belakang (5 s x 3 m/s)', player.z, -7),
          is('kaki tetap di tanah (tidak naik ke lantai)', maxFeet < 0.1, maxFeet.toFixed(3), '< 0.1'),
          near('lantai aula tetap ada di atas', world.getGroundHeight(5, 0), L.HALL_FLOOR_TOP + L.FLOOR_LIFT),
          near('dari kolong lantai tak terjangkau', world.getGroundHeight(5, 0, 0.07), 0.07),
        ];
      },
    },
    {
      name: 'Tiang kolong menahan pemain',
      run() {
        const { player, run } = setup(4,L.COLUMN_Z[2]+.68, { feet: 0 });
        run(0, 1, 2);
        return [near('z (tertahan tiang dalam)', player.z, L.COLUMN_Z[2]+L.COLUMN.size/2+R,.035), near('kaki di tanah', player.feet, 0.07)];
      },
    },
    {
      name: 'Ujung skirt di tiang menahan, bentang di antaranya bebas',
      run() {
        const { player, run } = setup(4, 8);
        run(0, 1, 3);
        const stoppedAtSupport=player.z>=L.SKIRT.rowZ && player.z<=L.SKIRT.rowZ+.4;
        return [is('z (tertahan ujung skirt di depan tiang 4)',stoppedAtSupport,player.z.toFixed(3),`${L.SKIRT.rowZ}–${L.SKIRT.rowZ+.4}`)];
      },
    },
    {
      name: 'Bawah serambi terbuka sampai blok tangga',
      run() {
        const { player, run } = setup(0, L.STAIRS.topZ - 3, { feet: 0 });
        run(0, -1, 3); // mundur ke +Z, ke bawah serambi
        const topStepBack = L.stepCenterZ(L.STAIRS.steps - 1) - L.STAIRS.depth / 2;
        return [near('z (tertahan anak tangga teratas)', player.z, topStepBack - R), near('kaki di tanah', player.feet, L.topOf(L.SITE.platform.center[1], L.SITE.platform.size[1]))];
      },
    },
    {
      name: 'Dinding samping serambi menahan pemain',
      run() {
        const { player, run } = setup(0.5, L.PORCH.landing.center[2]);
        run(1, 0, 2);
        return [
          near('x (tertahan pagar sisi)', player.x, L.PORCH.sideWall.innerX - R),
          near('kaki tetap di serambi', player.feet, L.PORCH_TOP + L.FLOOR_LIFT),
        ];
      },
    },
    {
      name: 'Pipi tangga menahan ke samping',
      run() {
        const { player, run } = setup(0, (L.STAIRS.topZ + L.STAIRS.firstZ) / 2);
        run(1, 0, 2);
        const cheekInner = L.STAIRS.cheek.x - L.STAIRS.cheek.width / 2;
        return [near('x (tertahan pipi tangga)', player.x, cheekInner - R)];
      },
    },
    {
      name: 'Naik ke anjuang lewat celah pagar, sampai dinding ujung',
      run() {
        const { player, run } = setup(6.6, 0);
        const { maxFeet } = run(1, 0, 4);
        return [
          near('x (tertahan lapisan dinding ujung)', player.x, L.INNER_LINING.endX - 0.015 - R),
          near('kaki di lantai anjuang', player.feet, L.ANJUANG_FLOOR_TOP + L.FLOOR_LIFT),
          is('melewati undakan tengah', maxFeet >= L.ANJUANG_STEP_TOP + L.FLOOR_LIFT, maxFeet.toFixed(3), `>= ${L.ANJUANG_STEP_TOP + L.FLOOR_LIFT}`),
        ];
      },
    },
    {
      name: 'Pagar anjuang menahan dari aula',
      run() {
        const { player, run } = setup(6.5,.60);
        run(1, 0, 2);
        const riserMin = L.ANJUANG.riser.x - L.ANJUANG.riser.width / 2;
        return [near('x (tertahan riser/pagar)', player.x, riserMin - R), near('kaki tetap di aula', player.feet, L.HALL_FLOOR_TOP + L.FLOOR_LIFT)];
      },
    },
    {
      name: 'Pagar anjuang menahan dari atas anjuang',
      run() {
        const { player, run } = setup(8.05,.49);
        run(-1, 0, 2);
        const riserMax = L.ANJUANG.riser.x + L.ANJUANG.riser.width / 2;
        return [near('x (tertahan pagar)', player.x, riserMax + R,.025), near('kaki tetap di anjuang', player.feet, L.ANJUANG_FLOOR_TOP + L.FLOOR_LIFT)];
      },
    },
    {
      name: 'Etalase belakang menghalangi (kotak dari furniture bounds)',
      run() {
        const { player, run } = setup(3.2,-.75);
        run(0, 1, 2);
        const vitrine = furniture.find((f) => f.name === 'vitrine-rear-right-1');
        return [near('z (berhenti di muka etalase)', player.z, vitrine.box.max.z + R)];
      },
    },
    {
      name: 'Batas dunia',
      run() {
        const { player, run } = setup(0, 20);
        run(-1, 0, 12);
        return [near('x (tertahan batas kiri)', player.x, -25 + R)];
      },
    },
    {
      name: 'Daun pintu terbuka menghalangi di anak tangga teratas',
      run() {
        const probe = new DoorColliders(new DoorState(),()=>false);
        const { player, colliders, run } = setup(-0.8, probe.openLeft.box.max.z/SCALE_XZ + R + 0.5, { doorOpen: true });
        run(0, 1, 2);
        return [
          is('collider daun kiri aktif', colliders.openLeft.enabled, colliders.openLeft.enabled, 'true'),
          is('collider tertutup mati', !colliders.closed.enabled, colliders.closed.enabled, 'false'),
          near('z (tertahan daun kiri, berayun ke +Z)', player.z, colliders.openLeft.box.max.z/SCALE_XZ + R),
        ];
      },
    },
    {
      name: 'Menutup pintu ditolak saat pemain di ambang',
      run() {
        const { player, door, colliders, wait } = setup(0, L.DOOR.hingeZ, { doorOpen: true });
        const reason = door.toggle();
        wait(1);
        return [
          is('alasan penolakan', reason !== null, reason, 'teks'),
          is('pintu tetap terbuka', door.open, door.open, 'true'),
          is('collider tertutup tetap mati', !colliders.closed.enabled, colliders.closed.enabled, 'false'),
          near('pemain tidak bergeser', player.z, L.DOOR.hingeZ),
        ];
      },
    },
    {
      name: 'Membuka pintu saat pemain di jalur daun: collider menunggu pemain menyingkir',
      run() {
        const { player, door, colliders, run, wait } = setup(-0.8, L.DOOR.hingeZ+.54);
        door.toggle();
        wait(1.5);
        const whileStanding = colliders.openLeft.enabled;
        run(1, 0, 1); // geser ke kanan, keluar dari jalur daun kiri
        return [
          is('daun belum padat selama ditempati', !whileStanding, whileStanding, 'false'),
          is('daun padat setelah pemain pergi', colliders.openLeft.enabled, colliders.openLeft.enabled, 'true'),
          is('pemain di luar kotak daun kiri (x, tertahan daun kanan)', !player.overlaps(colliders.openLeft.box), player.x.toFixed(3), 'di luar'),
        ];
      },
    },
    {
      name: 'Menutup pintu menghidupkan collider tertutup seketika',
      run() {
        const { door, colliders, wait } = setup(0, 14, { doorOpen: true });
        const reason = door.toggle();
        wait(1 / FPS);
        return [
          is('penutupan diterima', reason === null, reason, 'null'),
          is('collider tertutup langsung aktif', colliders.closed.enabled, colliders.closed.enabled, 'true'),
          is('collider daun langsung mati', !colliders.openLeft.enabled && !colliders.openRight.enabled, `${colliders.openLeft.enabled}/${colliders.openRight.enabled}`, 'false/false'),
        ];
      },
    },
  ];

  for (const s of scenarios) {
    let checks;
    try {
      checks = s.run();
    } catch (e) {
      checks = [{ label: 'exception', ok: false, got: e.message, want: 'tanpa error' }];
    }
    const ok = checks.every((c) => c.ok);
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${s.name}`);
    for (const c of checks) {
      console.log(`      ${c.ok ? 'ok ' : 'XX '} ${c.label}: ${c.got} (harap ${c.want})`);
    }
  }
  console.log(`\n${scenarios.length - failed}/${scenarios.length} skenario lolos`);
} finally {
  await server.close();
}
process.exit(failed ? 1 : 0);
