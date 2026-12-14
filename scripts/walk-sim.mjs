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

  const { furniture } = buildHouse('interaction');

  /** Input tiruan: arah gerak dan Shift diatur langsung oleh skenario. */
  const input = { moveAxis: { x: 0, z: 0 }, running: false };

  /** Dunia + pintu baru, pemain di (x, z) meter menghadap -Z (ke dalam rumah). feet: petunjuk level (L.GROUND_Y = kolong). */
  function setup(x, z, { doorOpen = false, feet } = {}) {
    const door = new DoorState();
    let player;
    const colliders = new DoorColliders(door, (box) => player.overlaps(box));
    const world = buildHouseWalkWorld({ furniture, extra: colliders.all });
    player = new PlayerController(new PerspectiveCamera(), input, world, { x, z, yaw: 0, feet });
    door.closeBlocker = () => (colliders.doorwayOccupied() ? 'ambang ditempati' : null);
    const tick = () => {
      player.update(1 / FPS);
      door.update(1 / FPS);
      colliders.update();
    };
    const wait = (seconds) => {
      for (let i = 0; i < Math.round(seconds * FPS); i++) tick();
    };
    /** Jalan dengan sumbu (ax, az) selama `seconds`; mencatat kaki tertinggi yang dilewati. */
    const run = (ax, az, seconds) => {
      input.moveAxis = { x: ax, z: az };
      let maxFeet = -Infinity;
      for (let i = 0; i < Math.round(seconds * FPS); i++) {
        tick();
        maxFeet = Math.max(maxFeet, player.feet);
      }
      input.moveAxis = { x: 0, z: 0 };
      return { maxFeet };
    };
    if (doorOpen) {
      door.toggle();
      wait(1.5);
    }
    return { player, door, colliders, world, run, wait };
  }

  const near = (label, actual, expected, tol = TOL) => ({
    label,
    ok: Math.abs(actual - expected) <= tol,
    got: actual.toFixed(3),
    want: `${+expected.toFixed(4)}`,
  });
  const is = (label, ok, got, want) => ({ label, ok, got: String(got), want });

  const R = 0.3; // jari-jari pemain (m)
  const G = L.GROUND_Y;
  const pathTop = L.PATH_TOP;

  // Arah: (0, 1) = W (maju ke -Z), (0, -1) = S, (1, 0) = D (kanan = +X), (-1, 0) = A.
  const scenarios = [
    {
      name: 'Dari halaman naik tangga, tertahan pintu tertutup',
      run() {
        const { player, colliders, run } = setup(0, 13);
        run(0, 1, 6);
        return [
          near('z (berhenti di depan daun pintu)', player.z, colliders.closed.box.max.z + R),
          near('kaki di atas lantai serambi', player.feet, L.PORCH_TOP),
          near('x (tidak tergeser)', player.x, 0),
        ];
      },
    },
    {
      name: 'Berlari (Shift) naik dan turun tangga tanpa tersangkut',
      run() {
        const { player, colliders, run } = setup(0, 13);
        input.running = true;
        try {
          run(0, 1, 4);
          const up = { z: player.z, feet: player.feet };
          run(0, -1, 4);
          return [
            near('naik: berhenti di depan daun pintu', up.z, colliders.closed.box.max.z + R),
            near('naik: kaki di lantai serambi', up.feet, L.PORCH_TOP),
            is('turun: kembali melewati kaki tangga', player.z > L.STAIRS.firstZ + L.STAIRS.depth / 2, player.z.toFixed(3), `> ${(L.STAIRS.firstZ + L.STAIRS.depth / 2).toFixed(3)}`),
            is('dua rise di bawah batas langkah', 2 * L.STAIRS.rise < 0.35, (2 * L.STAIRS.rise).toFixed(3), '< 0.35'),
          ];
        } finally {
          input.running = false;
        }
      },
    },
    {
      name: 'Jalur lurus pintu ke aula bebas tiang dan meja',
      run() {
        const { player, world, run } = setup(0, 13, { doorOpen: true });
        const { maxFeet } = run(0, 1, 5);
        return [near('sampai aula tanpa berbelok (13 m - 15 m)', player.z, -2),
          near('x tetap di sumbu pintu', player.x, 0),
          near('melangkahi ambang setinggi THRESHOLD', maxFeet, L.THRESHOLD_TOP),
          near('kaki di lantai aula', player.feet, L.FLOOR_TOP),
          is('di dalam', world.isIndoors(player.x, player.z, player.feet), world.isIndoors(player.x, player.z, player.feet), 'true')];
      },
    },
    {
      name: 'Serambi, ambang, dan aula tersambung tanpa celah pada seluruh lebar pintu',
      run() {
        const { world } = setup(0, 6);
        const allowed = [L.PORCH_TOP, L.THRESHOLD_TOP, L.FLOOR_TOP];
        let bad = 0;
        for (const x of [-0.5, 0, 0.5]) {
          for (let z = L.PORCH.zMax - 0.05; z >= L.WALL.z - 1; z -= 0.005) {
            const h = world.getGroundHeight(x, z, L.FLOOR_TOP);
            if (!allowed.some((a) => Math.abs(a - h) < 1e-9)) bad++;
          }
        }
        return [is('hanya lantai, ambang, atau serambi', bad === 0, bad, '0')];
      },
    },
    {
      name: 'Keluar rumah: lewat pintu, turun tangga, melintasi plaza ke jalan utama',
      run() {
        const { player, world, run } = setup(0, 2, { doorOpen: true });
        run(0, -1, 4);
        const plazaFeet = player.feet;
        run(0, -1, 4);
        return [
          near('x', player.x, 0),
          near('kaki di plaza setelah 4 s (z = 14)', plazaFeet, L.pavingNamed('star-plaza').top),
          near('z (2 m + 3 m/s x 8 s)', player.z, 26),
          near('kaki di jalan utama', player.feet, pathTop),
          is('di luar rumah', !world.isIndoors(player.x, player.z, player.feet), !world.isIndoors(player.x, player.z, player.feet), 'true'),
        ];
      },
    },
    {
      name: `${L.STAIRS.steps} anak tangga sampai serambi`,
      run() {
        const { player, wait } = setup(0, 13);
        const levels = new Set();
        input.moveAxis = { x: 0, z: 1 };
        for (let i = 0; i < 6 * FPS; i++) {
          wait(1 / FPS);
          if (player.feet > G + 0.05 && player.feet < L.PORCH_TOP - 0.05) levels.add(player.feet.toFixed(3));
        }
        input.moveAxis = { x: 0, z: 0 };
        return [
          is(`anak tangga di bawah serambi (${L.STAIRS.steps - 1} level)`, levels.size === L.STAIRS.steps - 1, levels.size, String(L.STAIRS.steps - 1)),
          is('tinggi anak tangga ≤ 0,17 m', L.STAIRS.rise <= 0.17 && L.STAIRS.rise > 0.15, L.STAIRS.rise.toFixed(3), '0.15–0.17'),
          near('kaki di serambi', player.feet, L.PORCH_TOP),
        ];
      },
    },
    {
      name: 'Kolong bisa dimasuki: dari halaman depan menembus sampai belakang',
      run() {
        // x = 3: tengah bentang antara tiang x = 1,5 dan x = 4,5.
        const { player, world, run } = setup(3, 9, { feet: G });
        const a = run(0, 1, 2.5);
        const under = { feet: player.feet, indoors: world.isIndoors(player.x, player.z, player.feet), z: player.z };
        const b = run(0, 1, 2.5);
        const maxFeet = Math.max(a.maxFeet, b.maxFeet);
        return [
          near('z di bawah aula', under.z, 1.5),
          is('di kolong bukan "di dalam"', !under.indoors, under.indoors, 'false'),
          near('z keluar di belakang (5 s x 3 m/s)', player.z, -6),
          is('kaki tetap di tanah (tidak naik ke lantai)', maxFeet < G + 0.01, maxFeet.toFixed(3), `< ${G + 0.01}`),
          is('kepala di bawah balok', G + 1.75 < L.BEAM_BOTTOM, (G + 1.75).toFixed(2), `< ${L.BEAM_BOTTOM.toFixed(2)}`),
          near('lantai aula tetap ada di atas', world.getGroundHeight(3, 0), L.FLOOR_TOP),
          near('dari kolong lantai tak terjangkau', world.getGroundHeight(3, 0, G), G),
        ];
      },
    },
    {
      name: 'Tiang kolong menahan pemain',
      run() {
        const { player, run } = setup(4.5, 1.5 + 0.68, { feet: G });
        run(0, 1, 2);
        return [near('z (tertahan tiang dalam)', player.z, 1.5 + L.COLUMN.size / 2 + R, 0.035), near('kaki di tanah', player.feet, G)];
      },
    },
    {
      name: 'Ujung skirt di tiang menahan, bentang di antaranya bebas',
      run() {
        const { player, run } = setup(4.5, 8, { feet: G });
        run(0, 1, 3);
        const stopped = player.z >= L.WALL.z && player.z <= L.WALL.z + 0.8;
        return [is('z (tertahan ujung skirt di depan tiang 4,5)', stopped, player.z.toFixed(3), `${L.WALL.z}–${L.WALL.z + 0.8}`)];
      },
    },
    {
      name: 'Bawah serambi terbuka sampai blok tangga',
      run() {
        const { player, run } = setup(0, 5.5, { feet: G });
        run(0, -1, 3); // mundur ke +Z, ke bawah serambi
        const topStepBack = L.stepCenterZ(L.STAIRS.steps - 1) - L.STAIRS.depth / 2;
        return [near('z (tertahan anak tangga teratas)', player.z, topStepBack - R), near('kaki di tanah', player.feet, G)];
      },
    },
    {
      name: 'Pagar sisi serambi menahan pemain (serambi tanpa dinding samping)',
      run() {
        const { player, run } = setup(0.5, (L.PORCH.zMin + L.PORCH.zMax) / 2);
        run(1, 0, 2);
        return [
          near('x (tertahan pagar sisi)', player.x, L.PORCH.rail.x - L.PORCH.rail.width / 2 - R),
          near('kaki tetap di serambi', player.feet, L.PORCH_TOP),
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
        const { player, run } = setup(11.5, 0);
        const { maxFeet } = run(1, 0, 4);
        const lastStep = L.anjuangStepTop(L.ANJUANG.steps.count - 1);
        return [
          near('x (tertahan lapisan dinding ujung)', player.x, L.INNER_LINING.faceEndX - R),
          near('kaki di lantai anjuang', player.feet, L.ANJUANG_FLOOR_TOP),
          is('melewati undakan', maxFeet >= lastStep, maxFeet.toFixed(3), `>= ${lastStep.toFixed(3)}`),
        ];
      },
    },
    {
      name: 'Riser anjuang menahan dari aula di luar celah',
      run() {
        const { player, run } = setup(12, 1.0);
        run(1, 0, 2);
        return [near('x (tertahan riser)', player.x, L.ANJUANG_EDGE_X - R), near('kaki tetap di aula', player.feet, L.FLOOR_TOP)];
      },
    },
    {
      name: 'Pagar anjuang menahan dari atas anjuang',
      run() {
        const { player, run } = setup(14.5, 1.0);
        run(-1, 0, 2);
        return [near('x (tertahan pagar)', player.x, L.ANJUANG.rail.x + 0.05 + R), near('kaki tetap di anjuang', player.feet, L.ANJUANG_FLOOR_TOP)];
      },
    },
    {
      name: 'Etalase belakang menghalangi (kotak dari furniture bounds)',
      run() {
        const vitrine = furniture.find((f) => f.name === 'vitrine-rear-right-1');
        const x = (vitrine.box.min.x + vitrine.box.max.x) / 2;
        const { player, run } = setup(x, -1);
        run(0, 1, 2);
        return [near('z (berhenti di muka etalase)', player.z, vitrine.box.max.z + R)];
      },
    },
    {
      name: 'Batas dunia',
      run() {
        const { player, run } = setup(0, 40);
        run(-1, 0, 22);
        return [near('x (tertahan batas kiri site 66 x 66 m)', player.x, -L.SITE.bounds.halfX + R)];
      },
    },
    {
      name: 'Daun pintu terbuka (ke dalam) menghalangi di aula',
      run() {
        const probe = new DoorColliders(new DoorState(), () => false);
        const leaf = probe.openLeft.box;
        const { player, colliders, run } = setup((leaf.min.x + leaf.max.x) / 2, leaf.min.z - R - 0.5, { doorOpen: true });
        run(0, -1, 1);
        return [
          is('collider daun kiri aktif', colliders.openLeft.enabled, colliders.openLeft.enabled, 'true'),
          is('collider tertutup mati', !colliders.closed.enabled, colliders.closed.enabled, 'false'),
          near('z (tertahan daun kiri, berayun ke -Z)', player.z, colliders.openLeft.box.min.z - R),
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
        const { player, door, colliders, run, wait } = setup(-0.6, L.DOOR.hingeZ - 0.5);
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
        const { door, colliders, wait } = setup(0, 13, { doorOpen: true });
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
