# Rumah Gadang 3D Interaktif — PDIKM Padang Panjang

Aplikasi web 3D interaktif berbasis **Three.js + TypeScript + Vite** untuk merekonstruksi bangunan utama **Rumah Gadang PDIKM** di Padang Panjang, Sumatera Barat. Aplikasi menyediakan tur kamera, mode jalan museum, interior, kontrol cahaya 24 jam, serta antarmuka Bahasa Indonesia dan Baso Minang.

> **Live Demo (Firebase Hosting):** <https://rumah-gadang-pdikm.web.app>

![Pratinjau Antarmuka Desktop Bahasa Indonesia](./evidence/final/desktop.png)

<details>
<summary>Pratinjau Mode Baso Minang, Ruang Dalam (Interior), dan Mode Malam</summary>

| Mode Baso Minang (`MIN`) | Ruang Dalam (`Interior`) |
|---|---|
| ![Mode Baso Minang](./evidence/final/minang-ui.png) | ![Interior PDIKM](./evidence/final/interior.png) |

| Mode Potong Atap (`Cutaway`) | Mode Malam (`Night Lighting`) |
|---|---|
| ![Cutaway Roof](./evidence/final/cutaway.png) | ![Mode Malam](./evidence/final/night.png) |

</details>

## Tautan presentasi dan demonstrasi kelompok

Tempelkan tautan video kelompok pada kolom di bawah ini sebelum pengumpulan:

- **Aplikasi langsung (Firebase Hosting):** <https://rumah-gadang-pdikm.web.app>
- **Tautan video presentasi & demo:** `[TEMPEL_TAUTAN_VIDEO_KELOMPOK_DI_SINI]`
- **Draf salindia presentasi:** [`docs/presentasi.md`](./docs/presentasi.md)
- **Naskah lisan penjelasan repo, dibagi menjadi progress empat orang:** [`docs/naskah-presentasi.md`](./docs/naskah-presentasi.md)

## Struktur direktori proyek

```text
.
├── .github/workflows/ci.yml      # Pipeline GitHub Actions (typecheck, simulasi walk, build, Playwright E2E)
├── docs/
│   ├── presentasi.md             # Draf presentasi & slot tautan video kelompok
│   └── naskah-presentasi.md      # Naskah lisan untuk menjelaskan keseluruhan repo
├── evidence/
│   ├── final/                    # Tangkapan layar verifikasi lintas sudut & ukuran layar
│   └── test-results.json         # Laporan hasil uji terotomasi Playwright (24/24 pass)
├── public/
│   ├── favicon.svg               # Ikon tab aplikasi
│   └── textures/                 # Atlas tekstur WebP untuk model
├── references/
│   ├── photos/                   # Foto referensi asli bangunan PDIKM yang sama
│   ├── generated/                # Master tekstur rekonstruksi AI dan provenansinya
│   ├── metadata.json             # Metadata terstruktur & hash SHA-256 foto referensi
│   └── sources.md                # Sumber asli, fotografer, lisensi, tanggal akses, dan asumsi
├── scripts/
│   ├── lib/find-chromium.mjs     # Resolver portabel Chromium lintas OS & CI
│   ├── capture.mjs               # Skrip tangkapan layar multi-sudut
│   ├── fetch-references.py       # Pengunduh ulang foto referensi & pembuat metadata SHA-256
│   ├── package-source.py         # Pengemas ZIP sumber tanpa node_modules & artefak build
│   ├── sync-references.mjs       # Penyinkron references/ ke public/references/ saat dev/build
│   ├── test-browser.mjs          # Suite regresi WebGL & responsivitas Playwright
│   ├── test-environment.mjs      # Pemeriksaan cahaya, skala, kontrol, dan mode jalan
│   └── check-ornament.mjs        # Pemeriksaan pola dari beragam sudut pandang
│   └── walk-sim.mjs              # Simulasi headless gerak & tabrakan mode jalan (20 skenario)
├── src/
│   ├── model/
│   │   ├── ornament.ts           # Pemuatan peta warna dan alur pahat serta pemetaan UV tetap
│   │   ├── house.ts              # Geometri prosedural eksterior (gonjong, badan, tonggak, ukiran)
│   │   ├── interior.ts           # Geometri interior ruang pamer, prasasti, etalase, dan plafon
│   │   ├── layout.ts             # Ukuran bersama (kolong, lantai, dinding, tangga, serambi, anjuang) untuk model & mode jalan
│   │   ├── materials.ts          # Tekstur kanvas prosedural, bumpMap, dan MeshStandardMaterial
│   │   ├── merge-static.ts       # Penggabungan geometri statis per material untuk optimasi draw calls
│   │   └── parts.ts              # Kamus dwibahasa ID/MIN serta metadata 8 komponen arsitektur
│   ├── walk/                     # Mode jalan orang pertama (lihat bagian "Mode jalan")
│   │   ├── walkMode.ts           # Penghubung ke main.ts: masuk/keluar, kamera, klik, HUD
│   │   ├── houseWorld.ts         # Collider AABB & tinggi pijakan Rumah Gadang dari layout.ts
│   │   ├── controller.ts         # Posisi, yaw/pitch, gerak WASD, tinggi mata
│   │   ├── collision.ts          # Silinder pemain vs AABB, sweep per sumbu (sliding)
│   │   ├── doorColliders.ts      # Collider statis pintu tertutup / daun terbuka
│   │   ├── input.ts              # Keyboard + tahan-seret + pembeda klik/seret
│   │   ├── picker.ts             # Raycast kursor ke pintu atau komponen, dengan oklusi
│   │   ├── overlay.ts            # Wireframe collider untuk debug
│   │   └── types.ts              # Kontrak WalkWorld, Collidable, Interactable
│   ├── scene/                    # Langit matahari/bulan dan figur skala manusia
│   ├── doors.ts                  # Status & animasi pintu bersama (tombol, D, klik di mode jalan)
│   ├── main.ts                   # Scene Three.js, pencahayaan, raycasting, animasi, dan UI
│   ├── style.css                 # Sistem desain Marawa & Songket responsif
│   └── vite-env.d.ts             # Deklarasi tipe Vite
├── .editorconfig
├── .firebaserc                   # Target proyek Firebase Hosting (rumah-gadang-pdikm)
├── .gitattributes
├── .gitignore
├── firebase.json                 # Konfigurasi hosting & header keamanan CSP
├── index.html                    # Dokumen HTML utama
├── package.json
├── package-lock.json
└── tsconfig.json
```

> Catatan: Direktori `public/references/` disalin otomatis dari `references/` saat `npm run dev`, `npm run build`, atau `npm run test:e2e`, sehingga tidak diduplikasi di dalam repositori Git.

## Lingkungan pengembangan

Pemeriksaan lingkungan pengembangan pada **Linux CachyOS** mencatat versi perangkat lunak berikut:

| Komponen | Versi terpasang | Keterangan |
|---|---|---|
| Sistem operasi | CachyOS Linux (rolling, berbasis Arch Linux) | Kernel `7.2.6-1-cachyos` (`x86_64`) |
| Manajer paket | `pacman 7.1.0` (`libalpm v16.0.1`) | Repositori resmi CachyOS/Arch |
| Node.js | `v22.23.3` | Memenuhi syarat `>=22.12.0` |
| npm | `10.9.9` | Manajemen paket & `package-lock.json` |
| Git | `2.55.0` | Kendali versi |
| Peramban uji | Chromium `153.0.8010.12` (Playwright) | Pengujian headless WebGL |
| FFmpeg | `n9.0.1` | Pengolahan video demonstrasi |

Pada instalasi baru CachyOS/Arch Linux tanpa perkakas dasar, pasang paket resmi berikut (tanpa AUR):

```bash
sudo pacman -Syu --needed nodejs npm git chromium ffmpeg
```

## Cara instalasi dan menjalankan

Masuk ke direktori akar proyek, lalu jalankan perintah berikut:

1. **Pasang dependensi:**
   ```bash
   npm install
   ```
   Memasang `three@0.187.0`, `@types/three@0.187.0`, `typescript@7.0.2`, `vite@8.3.5`, dan `@playwright/test@1.64.1` sesuai `package-lock.json`.

2. **Jalankan server pengembangan lokal:**
   ```bash
   npm run dev
   ```
   Skrip `predev` otomatis menyinkronkan foto referensi ke `public/references/`, lalu Vite menyajikan aplikasi di `http://localhost:5173`.

3. **Pemeriksaan tipe dan *build* produksi:**
   ```bash
   npm run build
   ```
   Menjalankan `tsc --noEmit` dan membungkus berkas siap produksi ke direktori `dist/`.

4. **Jalankan pengujian peramban terotomasi (Playwright E2E):**
   ```bash
   npx playwright install chromium   # hanya perlu sekali pada mesin baru
   npm run build && npm run test:e2e
   ```
   `test:e2e` tidak membangun ulang; ia menguji isi `dist/`, jadi jalankan `npm run build` lebih dulu agar yang diuji adalah kode terbaru. Di mesin yang lambat, render SwiftShader bisa membuat beberapa skenario *timeout*; CI di setiap *pull request* menjadi acuan.
   Menjalankan seluruh skenario pengujian pada *build* produksi, memperbarui tangkapan layar di `evidence/final/`, dan menulis hasil ke `evidence/test-results.json`.

   Simulasi gerak mode jalan berjalan tanpa peramban dan juga dijalankan di CI:
   ```bash
   npm run sim:walk
   ```

5. **Kemas kode sumber ke arsip ZIP (tanpa `node_modules`):**
   ```bash
   npm run package
   ```
   Menghasilkan `rumah-gadang-3d-interaktif-source.zip` untuk keperluan pengumpulan arsip.

6. **Deploy ke Firebase Hosting:**
   ```bash
   npm run deploy
   ```

## Fitur utama

1. **Model 3D prosedural 8 komponen semantik ([`src/model/`](./src/model/)):**
   - `roof` (**ATOK · Atap & Gonjong**): Tiga pasang atap pelana melengkung enam gonjong utama, gonjong ketujuh serambi, lis perak, dan mahkota puncak.
   - `body` (**BADAN · Badan & Anjuang**): Lantai panggung berundak, dinding papan merah tua miring keluar, teluk ujung (*anjuang*) lebih tinggi di kiri-kanan, dan bidang *gable*.
   - `pillars` (**TONGGAK · Tiang & Kolong**): 48 tiang badan (40 di aula dan empat tambahan per sayap), batu sandi, balok induk dan balok silang, kolong terbuka setinggi 2,0 m, dan skirt ukir melengkung antartiang. Lihat [Kolong terangkat](#kolong-terangkat).
   - `stairs` (**JANJANG · Tangga Masuk**): Tangga batu bersumbu tengah dengan pipi tangga merah bata dan pegangan kayu.
   - `doors` (**SURAMBI · Pintu & Serambi**): Serambi berukir di bawah papan nama PDIKM dan dua daun pintu berengsel yang dapat berputar membuka dan menutup.
   - `windows` (**JANDELA · Jendela Fasad**): 37 kusen kayu dengan 74 daun berengsel yang membuka ke dalam. Klik daun atau kusen untuk satu jendela. Tombol di bilah kontrol mengatur seluruh jendela.
   - `ornaments` (**UKIRAN · Ukiran Minang**): Panel berbingkai dengan skala dan crop tetap, papan nama PDIKM, serta pembanding foto ukiran. Panel badan mengikuti empat bidang foto Pemkot. Sulur singkok HD merupakan interpretasi digital.
   - `interior` (**PUSTAKA · Ruang Dalam PDIKM**): Lantai tikar rotan, panggung *anjuang*, plafon miring anyaman bambu (`ceilingGroup` yang dapat dibuka via mode potong atap), tiga lampu gantung bercabang enam, panel informasi rekonstruksi, meja tamu mahoni, enam etalase kaca, bingkai foto referensi, dan meja baca perpustakaan.

2. **Pencahayaan, bayangan, dan material PBR ([`src/main.ts`](./src/main.ts), [`src/model/materials.ts`](./src/model/materials.ts)):**
   - Cahaya lingkungan, matahari terarah, bayangan, dan pengendalian eksposur `ACESFilmicToneMapping`.
   - Panel **Cahaya & skala** memiliki slider 24 jam dan siklus demonstrasi matahari–bulan yang terlihat. Matahari terbit di belakang rumah (−z) pukul 06.00, melintas pada busur yang condong 20° dari zenit, dan terbenam di depan rumah pukul 18.00, dengan laju tetap 15° per jam. Bulan purnama berada di seberang matahari. Cakram matahari dan bulan digambar pada bola langit yang mengikuti kamera, sehingga ukurannya tetap dan tidak hilang saat kamera diperbesar atau diperkecil. Ini model sederhana, bukan simulasi astronomis.
   - Tujuh lampu interior tetap di chandelier dan armatur plafon, dengan tombol nyala/mati.
   - Kolong tidak diberi lampu. Bidang gelap lembut di bawah rumah menjadi *ambient occlusion* palsu, karena cahaya langit menerangi tanah kolong sama terangnya dengan halaman.

3. **Antarmuka khas Minangkabau & Mode Dwibahasa `ID` / `MIN` ([`src/style.css`](./src/style.css), [`src/model/parts.ts`](./src/model/parts.ts)):**
   - Palet antarmuka bernuansa Marawa dan garis dekoratif untuk membingkai informasi. Pola tekstur pada model diberi label sebagai interpretasi AI, bukan motif tradisional terverifikasi.
   - Tombol alih bahasa `ID / MIN` atau pintasan keyboard **`L`** menerjemahkan seluruh antarmuka, kontrol, panduan, sumber foto, serta kedelapan komponen arsitektur ke dalam **Baso Minang** asli.
   - Mendukung kontrol kamera mouse dan gestur sentuh satu/dua jari (*pinch* & *pan*), dengan tata letak responsif. Pemeriksaan layar dilakukan pada desktop, tablet, dan ponsel emulasi Chromium.

4. **Skala dan tur museum:** Acuan figur manusia 175 cm dengan tinggi mata 164 cm dapat ditampilkan dari panel **Cahaya & skala**. Preset **Dalam** memulai pandangan di lorong tengah setinggi mata dan mengarah sepanjang sumbu panjang aula agar deret tiang tidak memenuhi pandangan pintu masuk. Dimensi bangunan masih perkiraan berbasis foto.

5. **Mode jalan orang pertama ([`src/walk/`](./src/walk/)):** Pengunjung naik tangga, membuka pintu serambi, melewati lantai penghubung, berkeliling aula, naik ke *anjuang*, dan berjalan di kolong di bawah rumah, dengan tabrakan terhadap dinding, tiang, pagar, dan perabot. Lihat bagian [Mode jalan](#mode-jalan-orang-pertama).

## Daftar kontrol pengguna

| Aksi | Mouse / Layar sentuh | Tombol UI | Pintasan papan ketik |
|---|---|---|---|
| Putar kamera $360^\circ$ (*orbit*) | Geser klik kiri / 1 jari | Sudut `¾`, `Depan`, `Samping`, `Belakang`, `Dalam`, `Kolong` | `I` (ruang dalam) |
| Perbesar / perkecil (*zoom*) | *Scroll wheel* / cubit 2 jari | Tombol `+` dan `−` | - |
| Geser kamera (*pan*) | Geser klik kanan / 2 jari | - | - |
| Reset kamera | - | Tombol `Reset` | `R` |
| Pilih & sorot komponen | Klik / ketuk bagian model 3D | Kartu `ATOK` s.d. `PUSTAKA` | `Esc` (lepas sorotan) |
| Alih bahasa `ID` ↔ `MIN` | - | Tombol `ID / MIN Baso Minang` | `L` |
| Buka / tutup pintu | - | `Buka pintu` / `Tutup pintu` | `D` |
| Buka / tutup atap (*cutaway*) | - | `Buka atap` / `Tutup atap` | `C` |
| Ganti mode siang / malam | - | `Siang` / `Malam` | `N` |
| Mulai / hentikan tur kamera | Sentuh kanvas untuk berhenti | `Tur kamera` / `Hentikan tur` | `T` |
| Atur kecerahan (*exposure*) | Geser *slider* `Eksposur` | `0.50` – `1.80` | Panah kiri/kanan saat fokus |
| Atur waktu 24 jam | Geser `Waktu (00–24 jam)` di **Cahaya & skala** | Slider waktu | Panah, Home, End |
| Jalankan/jeda siklus langit | - | `Siklus matahari–bulan` | Enter/Space saat fokus |
| Nyalakan/matikan lampu museum | - | `Lampu ruangan` | Enter/Space saat fokus |
| Bandingkan tekstur panel | - | `Tekstur HD (AI) / foto` | Enter/Space saat fokus |
| Tampilkan acuan skala 175 cm | - | `Acuan manusia 175 cm` | Enter/Space saat fokus |
| Buka panduan & sumber foto | - | `Panduan` dan `Sumber Foto` | `Esc` (tutup dialog) |
| Masuk / keluar mode jalan | - | `Jalan` / `Selesai jalan`, atau tombol sudut pandang | `J` masuk, `Esc` atau `J` keluar |

Di dalam mode jalan:

| Aksi | Kontrol |
|---|---|
| Jalan / lari | `W` `A` `S` `D`, tahan `Shift` untuk lari |
| Melihat sekeliling | Tahan tombol kiri lalu seret (gaya "tarik dunia": seret ke kiri, pandangan berputar ke kanan) |
| Buka / tutup pintu serambi | Klik daun pintu dari jarak ≤ 2,5 m, tekan `E` di dekat pintu, atau tombol `Buka pintu` |
| Pilih komponen | Klik bagian rumah (kartu detail tetap tampil) |
| Wireframe collider & info debug | `` ` `` (di bawah `Esc`) |
| Tetap aktif | `L` (bahasa) dan `N` (siang/malam); pintasan huruf lain dimatikan agar tidak bentrok dengan `WASD` |

## Mode jalan (orang pertama)

Mode jalan dimulai di jalan setapak menghadap tangga. Bila dibuka dari sudut pandang `Dalam`, pengunjung mulai di titik kamera ruang dalam dengan arah pandang yang sama. Tombol `Jalan` disembunyikan pada perangkat sentuh (`pointer: coarse`), karena gerak memerlukan papan ketik.

### Susunan modul

- `walk/walkMode.ts` adalah satu-satunya penghubung ke `main.ts` (`enter`, `exit`, `update`, `isIndoors`). Selama aktif, `OrbitControls` dimatikan dan `controls.update()` tidak dipanggil, karena fungsi itu tetap menggerakkan kamera walau kontrol nonaktif.
- `walk/controller.ts` dan `walk/collision.ts` hanya mengenal kontrak `WalkWorld` di `walk/types.ts`, sehingga logika gerak bisa diuji tanpa peramban.
- `walk/houseWorld.ts` menyusun dunia jalan dari `model/layout.ts`, berkas ukuran yang sama dengan yang dipakai `house.ts` dan `interior.ts` untuk menggambar. Kotak perabot (prasasti, meja tamu, meja baca, enam etalase) diukur di `buildInterior()` sebelum geometri digabung per material.
- `doors.ts` menyimpan status pintu yang dipakai bersama tombol toolbar, pintasan `D` di mode orbit, dan klik di mode jalan.

### Keputusan desain

- **Tanpa *pointer lock*.** Kursor tetap terlihat agar komponen dan pintu bisa diklik. Klik dan seret dibedakan dengan ambang 4 piksel.
- **Tanpa *physics engine* dan tanpa gravitasi.** Pemain adalah silinder (jari-jari 0,3 m, tinggi 1,75 m) melawan kotak sejajar sumbu (AABB). Gerak diproses per sumbu agar pemain menyusur dinding. Tinggi mata (1,64 m) mengejar `getGroundHeight(x, z, kaki)` dengan peluruhan eksponensial, sehingga hasilnya sama di 30 maupun 144 FPS.
- **Langkah waktu dibatasi 50 ms** di mode jalan (orbit tetap 0,5 s), sehingga lari 5,4 m/s paling jauh 0,27 m per frame dan tidak bisa menembus dinding. Akibatnya, pada perangkat yang sangat lambat gerak ikut melambat.
- **Pijakan sadar level.** Tinggi kaki disimpan sebagai status pemain. `getGroundHeight(x, z, kaki)` memilih permukaan tertinggi yang puncaknya paling tinggi `STEP_HEIGHT` (0,35 m) di atas kaki, sehingga di bawah rumah kaki tetap di tanah dan lantai di atasnya tidak bisa dicapai dari kolong.
- **Tangga = 12 anak tangga diskret** (rise 0,2 m). Tiap anak tangga adalah permukaan pijakan sekaligus blok padat yang menutup ruang di bawah tangga; tinggi mata dihaluskan sehingga tetap terasa landai.
- **Jalur masuk rata.** Pita ambang berhenti di tepi bukaan; lantai serambi 2,435 m dan aula 2,46 m tersambung dengan selisih 2,5 cm.
- **Lantai = slab, kolong terbuka.** Lantai rumah dan serambi adalah slab dari dasar balok sampai puncak lantai. Dari kolong, dasarnya (2,0 m) berada di atas kepala, jadi tidak menghalangi; dari lantai, puncaknya sama dengan kaki sehingga diabaikan. Tiang kolong, penyangga serambi, dan ujung skirt di tiang menjadi collider tersendiri.
- **Naik ke *anjuang* hanya lewat celah pagar** di tengah, melalui undakan perantara (2,46 → 2,69 → 2,97 m).
- **Pintu = kotak statis.** Satu kotak menutup lubang pintu saat tertutup, dua kotak menempati posisi daun saat terbuka penuh. Menutup pintu ditolak bila pengunjung berdiri di ambang.
- **Pagar tak terlihat** di sisi serambi yang terbuka, agar pengunjung tidak jatuh 2,4 m.

### Keterbatasan

1. Collider berupa AABB. Prasasti yang diputar memakai kotak yang sedikit lebih besar, dan pegangan tangga yang miring didekati satu kotak tegak setinggi maksimum.
2. Daun pintu yang sedang berayun tidak punya collider, dan pintu tidak mendorong pemain.
3. Permukaan pijakan berupa persegi panjang datar. Tidak ada lompat; turun dari tepi permukaan berarti tinggi mata langsung mengejar permukaan di bawahnya.
4. Pintu terletak di antara dua garis tiang sehingga jalur masuk tetap terbuka. Ini adaptasi navigasi yang belum dibuktikan denah asli, bukan simulasi struktur bangunan.
5. Meja tamu digeser ke kanan agar koridor masuk lapang; posisi perabot tetap merupakan perkiraan visual, bukan hasil survei.
6. Semua collider (termasuk tiang kolong dan anak tangga) diperiksa linear tiap frame. Cukup untuk ukuran ini; model yang jauh lebih rinci memerlukan grid spasial atau BVH.
7. Tanpa *pointer lock*, satu seretan dibatasi lebar layar. Mode jalan tidak tersedia di layar sentuh.

## Kolong terangkat

Rumah dinaikkan agar pengunjung setinggi 175 cm bisa berjalan di bawahnya. Semua ukuran diturunkan dari [`src/model/layout.ts`](./src/model/layout.ts):

| Ukuran | Nilai | Catatan |
|---|---|---|
| `KOLONG_CLEAR` | 2,0 m | Dasar balok dari tanah. **Asumsi desain, bukan survei.** |
| `BEAM_DEPTH` | 0,15 m | Tinggi balok induk di bawah lantai. **Asumsi desain.** |
| `SLAB_THICKNESS` | 0,15 m | Tebal lantai di atas balok induk |
| Lantai aula / serambi | 2,3 m dari tanah | Serambi rata dengan lantai aula; ambang merah 0,25 m |
| Lantai anjuang | +0,5 m | Tiga undakan dari aula |
| Tangga | 14 anak tangga × ±0,164 m, injakan 0,3 m | Jumlahnya dihitung dari tinggi serambi; dua rise tetap di bawah batas langkah mode jalan 0,35 m |
| Skirt ukir | ujung 1,85 m dari tanah | Lengkung mengikuti tepi depan, belakang, bahu dan ujung |

Semua ukuran rumah dalam meter dan diukur dari muka pelataran batu kolong (`GROUND_Y`); tidak ada lagi pengali skala atau pengangkatan lantai. Mengubah grid tiang, tebal lantai, atau tinggi serambi di `layout.ts` ikut menggeser balok, skirt, tangga, lampu, dan collider.

Halaman, taman, dan rangkiang juga dalam meter. Posisinya dipindahkan dari satuan site lama dengan `remapSite`. Fungsi ini memetakan secara piecewise-linear di antara garis jalan dan rumah, sehingga tiap tanaman tetap di petaknya. Ukuran benda ditulis langsung dalam meter:

| Bagian | Ukuran |
|---|---|
| Site | 66 × 66 m (x ±33, z −20 … 46) |
| Plaza bintang delapan | 19,5 × 12 m (z 12 → 24), ubin ±1 m |
| Jalan utama | lebar 4 m, z 24 → 39 |
| Jalan melintang, samping, belakang | lebar 2,5 m. Tepi belakang jalan melintang segaris dengan sisi plaza yang menyentuh apron tangga (z = 12). Jalan samping di x = ±27 (6 m di luar sayap), dari tepi jalan belakang sampai z = 39. Perkerasan hanya bersinggungan di tepinya, tidak saling menimpa |
| Pelataran batu kolong / apron tangga | tapak rumah + 1 m / lebar 4,5 m dari pelataran kolong ke plaza |
| Tiang lampu taman | 4 m; lengan menghadap jalan terdekat |
| Rangkiang | `RANGKIANG_SCALE` 1,6: puncak ±7,6 m, kolong ±1,7 m; di depan jalan melintang (z = 17,1) |
| Tanaman di dalam lingkar jalan | diperbesar 5% (`INNER_PLANT_SCALE`) |
| Pohon | hias 3,7–5,8 m, cemara 9,7–11,6 m, latar 13–15 m (`PLANT_SIZE`) |

Jalankan `node scripts/check-site.mjs` untuk memeriksa sambungan tangga–apron–plaza–jalan utama, jalan samping, rangkiang, dan posisi tanaman, bollard, serta tiang lampu terhadap jalan, rumah, dan rangkiang.

## Sumber foto referensi

Foto referensi disimpan di [`references/photos/`](./references/photos/) dengan metadata SHA-256 di [`references/metadata.json`](./references/metadata.json), metadata foto tambahan di [`references/hd-photo-metadata.json`](./references/hd-photo-metadata.json), serta dokumentasi atribusi di [`references/sources.md`](./references/sources.md). Foto-foto tersebut menampilkan satu bangunan nyata yang sama (**Rumah Gadang PDIKM Padang Panjang**, diakses 3 November 2026):

1. **`pdikm-official.jpg`** — Tampak depan utama ([Kemdikbud RI](https://commons.wikimedia.org/wiki/File:Rumah_Gadang_Minangkabau_PDIKM,_Padang_Panjang.jpg), Domain Publik `PD-IDGov`)
2. **`pdikm-center.jpg`** — Sudut dekat atap, fasad, dan kolong ([Detlef Langer](https://commons.wikimedia.org/wiki/File:Minangkabau_Center.JPG), `CC BY-SA 3.0`)
3. **`pdikm-view-2.jpg`** — Sudut tiga perempat halaman depan ([Pemkot Padang Panjang](https://commons.wikimedia.org/wiki/File:Pdikm_padangpanjang_2.jpg), `PD-IDGov`)
4. **`pdikm-view-3.jpg`** — Serambi depan, tangga, dan sayap kanan ([Pemkot Padang Panjang](https://commons.wikimedia.org/wiki/File:Pdikm_padangpanjang_3.jpg), `PD-IDGov`)
5. **`pdikm-carving.jpg`** — Detail ukiran dinding dan kolong ([Pemkot Padang Panjang](https://commons.wikimedia.org/wiki/File:Rumitnya_Ukiran_Minang.jpg), `PD-IDGov`)
6. **`pdikm-interior.jpg`** — Ruang pamer dalam PDIKM ([`SpartacksCompatriot`](https://commons.wikimedia.org/wiki/File:Inside_the_PDIKM.JPG), `CC BY-SA 3.0`)
7. **`pdikm-hd-adhmi.jpg`** — Tampak depan dari gerbang ([Adhmi](https://commons.wikimedia.org/wiki/File:PDIKM_Padang_Panjang.jpg), `CC BY-SA 4.0`); digunakan untuk proporsi, bukan detail ukiran.

8. **`pdikm-rhmtdns-depan.jpg`** — Tampak depan, 26 Juni 2018, ditambahkan pada 5 Desember 2026. [Rhmtdns, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:PDIKM_saat_dipotret_digitalisasi.jpg).

## Asumsi model dan keterbatasan

1. **Fasad dan sisi ujung.** Pada tiap sayap depan, empat bidang naik sekitar 8 cm dari tengah. Tiga bidang terluar naik sekitar 40, 66 dan 92 cm. Ini varian 4+3 yang diminta untuk proyek. Foto depan menunjukkan empat bukaan tengah dan dua bukaan luar yang terbaca. Jendela luar ketiga dan tinggi ambang merupakan asumsi desain. Dua jendela pada salah satu dinding ujung terlihat di dokumentasi kunjungan. Pencerminan dua bukaan pada ujung seberang serta susunan belakang masih berupa pendekatan. [Rencana dan rujukan Koto Piliang](./docs/rencana-koto-piliang.md).
2. **Proporsi berbasis pengamatan visual foto:** Ukuran model memakai skala pendekatan ($1\text{ unit} \approx 1\text{ meter}$) dari foto referensi, bukan gambar ukur lapangan.
3. **Tekstur dan ornamen:** Pola awal adalah atlas interpretasi AI dari foto PDIKM, dengan provenansi di `references/generated/README.md`; foto ukiran asli tersedia sebagai pembanding. Proporsi motif dipertahankan dalam panel berbingkai, tetapi ketepatan ukiran belum diverifikasi ahli budaya. Anyaman dan tikar masih prosedural. Isi bingkai adalah foto referensi; papan informasi bukan salinan prasasti asli.
4. **Tata letak sudut interior & halaman luar:** Elemen tengah ruang dalam mengikuti `pdikm-interior.jpg`, sedangkan penataan ke sudut *anjuang* di luar cakupan kamera merupakan rekonstruksi simetris; dua bangunan *rangkiang* terpisah di halaman luar tidak dimodelkan.
5. **Mekanisme engsel pintu:** Sumbu engsel tepi dan sudut buka $\approx 86{,}4^\circ$ dirancang sebagai simulasi interaktif.

## Tekstur, skala, dan status verifikasi

- Atlas awal adalah **interpretasi digital berbantuan AI berukuran 1254 × 1254 px**, dibuat dari foto ukiran PDIKM. Foto asli tetap dapat dipilih sebagai pembanding. Rincian dan batas penggunaan ada di [`references/generated/README.md`](./references/generated/README.md).
- Pilih **Ukiran** pada kontrol kamera, atau buka `/?view=ukiran`, untuk memeriksa singkok di atas serambi. Dalam **Cahaya & skala**, tombol **Tekstur HD (AI) / foto** mengganti warna dan alur bersama. Geser jam untuk memeriksa respons kayu. Bidang serambi memiliki satu deret petak dan bidang ujung memiliki tiga. Muka papan dan kayu tepinya membagi geometri yang sama. Peta alur mengikuti batas motif dengan kedalaman visual perkiraan. [Peta riset](./references/riset-motif-pdikm.md) · [Generator dan atribusi](./references/generated/README.md) · [Hasil render lokal](./evidence/ukiran-koto-piliang/).
- Model dibangun langsung dalam meter: kisi tiang 3 m, badan 42 × 9 m (aula 27 m dan dua sayap anjuang 7,5 m), dinding 3,3 m, dan puncak atap 14 m (panjang rumah dibagi `ROOF_RATIO` 3). Figur pengunjung tetap 1,75 m dengan mata 1,64 m. Dimensi tersebut adalah rancangan kelompok berbasis proporsi foto, bukan hasil survei PDIKM. [Catatan riset ukuran dan interior](./references/research-scale-interior.md).
- Slider 24 jam mengendalikan lintasan matahari dan bulan bergaya. Tujuh armatur interior berada tetap di bangunan. Tata ruang sebagian interior dan sisi belakang/samping masih rekonstruksi berdasarkan foto.

### Pemeriksaan yang tercatat

| Pemeriksaan | Hasil |
|---|---|
| Build produksi (`npm run build`) | Lulus; Vite memberi peringatan bundle JavaScript di atas 500 kB |
| Simulasi gerak (`npm run sim:walk`) | 20 skenario lulus |
| Regresi browser (`npm run test:e2e`) | 25 skenario lulus; Chromium dengan SwiftShader |
| Cahaya, skala, kontrol, dan mode jalan (`node scripts/test-environment.mjs`) | 9 pemeriksaan lulus |
| Tekstur dari sudut dan ukuran layar (`node scripts/check-ornament.mjs`) | Depan, samping, belakang, perspektif, dekat/miring, 768/390 px; tanpa error browser |

Laporan dan tangkapan layar ada di [`evidence/`](./evidence/). SwiftShader menguji perilaku dan gambar, bukan kinerja GPU perangkat nyata. Safari/WebKit dan ponsel fisik belum diuji.

## Daftar periksa kelompok (minggu 10 dan minggu 16)

### Minggu 10

1. Minta persetujuan dosen untuk objek Rumah Gadang PDIKM.
2. Tambahkan foto yang diambil kelompok sendiri jika diwajibkan dan catat tautan, fotografer, lisensi, tanggal, serta sudut pengambilan di [`references/sources.md`](./references/sources.md).
3. Isi nama dan NRP anggota kelompok di [`docs/presentasi.md`](./docs/presentasi.md).

### Minggu 16

1. Rekam presentasi kelompok dan demo orbit, mode jalan, pintu, lampu, siklus waktu, serta pembanding tekstur.
2. Tempel tautan video di README dan dokumen presentasi.
3. Jalankan `npm run package` untuk membuat ZIP sumber terbaru tanpa `node_modules`.

### Denah dan detail badan rumah

[Denah model PDIKM](docs/denah-model.svg) memperlihatkan tangga, serambi, perabot aula, bukaan ujung serta kedua anjuang. Empat bidang ukiran badan mengambil sampel tersendiri dari foto Pemkot. Lihat [audit dan rujukan](references/riset-motif-pdikm.md) serta [tampak dekat](evidence/audit-badan/dekat-hd.png).

Jalankan `node scripts/check-floor-plan.mjs` untuk menggambar ulang denah dan memeriksa batas panel, bukaan ujung dan pertemuan fasad dengan lantai anjuang. Jalankan `npm run sim:walk` untuk memeriksa jalur bawah kolong dan akses pengunjung hingga lantai pamer. Ukuran pada denah adalah ukuran rekonstruksi.

Denah yang tersedia mencakup lantai pamer utama. Posisi ruang pamer bawah yang disebut dalam dokumentasi pengunjung masih memerlukan konfirmasi pengelola.


### Kalibrasi denah dan atap, 6 Desember 2026

Sketsa kelompok memberi 37 jendela dengan pembagian 8 pada badan depan, 9 pada badan belakang, 12 di sisi panjang kedua sayap, dan 8 pada bahu serta muka ujung. Tinggi dan lebar setiap bukaan sama, 1,25 × 0,54 m. Empat petak utama dan tiga petak sayap membentuk tujuh bukaan per sisi serambi. Di belakang, satu bukaan tambahan menempati sumbu tengah. Tiga posisi tiang di tiap tepi sayap berakhir makin tinggi menuju ujung. Panjang petaknya 1,6 + 1,6 + 0,8 m, dengan setengah petak terakhir menjorok melewati tiang terakhir. Dua penopang serambi dihitung terpisah dari 48 tiang badan.

Denah kelompok memberi ukuran badan utama 56 × 12,7 m. Nilai itu menetapkan panjang dan kedalaman, bukan elevasi. Untuk menghindari siluet mendatar, tinggi seluruh bangunan mengikuti rasio bentang gonjong/tinggi sekitar 1,9:1 yang dibaca dari foto referensi. Dengan bentang 56 m, puncak model diperkirakan 29,5 m; sumbu Y memakai faktor sekitar 2,29. Ini estimasi visual, bukan hasil survei. Tinggi 12,85 m pada diagram elevasi awal berasal dari blockout dan tidak dipakai sebagai ukuran dunia. Modul tiang horizontal menjadi 4 m; figur pengunjung tetap 1,75 m dengan mata 1,64 m. Ukuran detail seperti lantai, tangga, dan pintu ikut skala vertikal model, sehingga perlu ditinjau ulang jika kelompok memperoleh ukuran lapangan.

### Skala meter, Desember 2026

Kalibrasi 6 Desember di atas diganti oleh model meter. Seluruh rumah kini memakai ukuran meter langsung tanpa pengali sumbu. Badan 42 × 9 m disusun dari kisi 3 m: sembilan ruang aula dan dua setengah ruang tiap sayap. Lantai berada 2,3 m di atas tanah, dengan kolong bebas 2 m di bawah balok. Dinding setinggi 3,3 m, dan plafon miring naik 1,2 m ke bubungan. Ketiga atap mengikuti `ROOF_RATIO` 3, sehingga puncak berada 14 m di atas platform. Serambi berukuran 3 × 3 m dan tidak berdinding samping. Pintu serambi membuka ke dalam. Tangga setinggi 2,3 m. Jumlah dan pembagian 37 jendela tetap sama; ukuran jendela 0,8 × 1,4 m. Lampu ruangan menempel di balok tarik dan bubungan, dengan ujung bawah minimal 2,1 m di atas lantai. Perabot museum lama dipetakan ke ukuran aula baru tanpa diubah bentuknya.

Astuti mendeskripsikan anjuang bertangga dan arah buka jendela dalam laporan kunjungan PDIKM. Foto udara dan tampak serong dari kelompok menjadi rujukan bentuk pertemuan sayap dengan aula. Jumlah jendela, grid tiang, selisih elevasi, dan sudut ayun 78° mengikuti rancangan kelompok. [Astuti, *Culture and History in West Sumatera*, hlm. 52–56](https://repo.unespadang.ac.id/id/eprint/162/3/contents.pdf#page=59).

Jalankan `node scripts/check-floor-plan.mjs`, `npm run sim:walk`, `npm run build`, lalu `node scripts/check-windows.mjs`. Pemeriksaan terakhir memakai Chromium, tombol keyboard, sentuhan emulasi, dan tiga ukuran layar (1366, 768, 390 piksel). Hasil gambar berada di [evidence/anjuang](./evidence/anjuang/). Daun dari seluruh jendela memakai satu instanced mesh. Kusen dan ambang tetap menahan pengunjung dalam mode jalan saat jendela terbuka.
