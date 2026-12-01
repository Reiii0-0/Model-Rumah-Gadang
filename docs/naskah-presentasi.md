# Teks presentasi lisan: penjelasan keseluruhan repo Rumah Gadang 3D Interaktif

Naskah ini menjelaskan keseluruhan repo sebagai progress empat anggota, bukan urutan salindia. Perkiraan durasi 12–15 menit bila disertai demo singkat. Isi nama dan NRP berdasarkan anggota yang benar-benar bertanggung jawab pada bagian tersebut.

## Pembagian progress empat orang

| Pembicara | Progress yang dijelaskan | Status yang terlihat di repo | Bagian repo utama |
|---|---|---|---|
| Orang 1 — [Nama, NRP] | Fondasi aplikasi, struktur repo, UI awal, dan alur Three.js sampai scene tampil | Kerangka web, renderer WebGL, scene, kamera, dan UI utama sudah tersedia | `index.html`, `src/main.ts`, `src/style.css`, `package.json`, konfigurasi akar |
| Orang 2 — [Nama, NRP] | Model prosedural Rumah Gadang, interior museum, material, dan susunan komponen | Delapan grup semantik, eksterior, interior, tekstur prosedural, dan material sudah dibangun | `src/model/` |
| Orang 3 — [Nama, NRP] | Kontrol, fitur interaktif, bahasa, pencahayaan, pintu, dan mode jalan orang pertama | Orbit, pemilihan bagian, ID/MIN, siang-malam, pintu, cutaway, dan eksplorasi orang pertama sudah tersedia | `src/main.ts`, `src/doors.ts`, `src/walk/` |
| Orang 4 — [Nama, NRP] | Foto dan atribusi, bukti visual, pengujian, packaging, CI, dan Firebase | Bukti uji dan pipeline ada; persetujuan dosen, foto kelompok bila diwajibkan, serta video demo masih perlu dilengkapi | `references/`, `evidence/`, `scripts/`, `.github/`, konfigurasi Firebase |

Pembagian ini membagi materi progress untuk presentasi. Repo tidak mencatat kontribusi per anggota, jadi jangan menyatakan seseorang menulis modul tertentu sebelum kelompok menyepakati bahwa itu sesuai pekerjaan aslinya.

Saat presentasi, tampilkan repo dan aplikasi langsung sebagai alat bantu: orang pertama membuka struktur serta halaman aplikasi, orang kedua memperlihatkan file model dan memutar model, orang ketiga mendemonstrasikan kontrol dan mode jalan, lalu orang keempat membuka sumber foto, bukti uji, dan konfigurasi deploy. Tidak perlu menyusun materi ini menjadi salindia.

## Naskah lisan

### Progress Orang 1 — Fondasi repo dan aplikasi

Halo, saya [Nama Orang 1]. Saya akan membuka penjelasan dengan tujuan dan fondasi proyek. Fokus kami adalah bangunan utama Pusat Dokumentasi dan Informasi Kebudayaan Minangkabau atau PDIKM di Padang Panjang. Ini adalah rekonstruksi tiga dimensi yang dibangun dengan kode dan ditampilkan di browser. Kami tidak mengimpor model rumah jadi dari Blender dan tidak melakukan pemindaian 3D.

Repositori ini bukan hanya berisi model. Di dalamnya ada aplikasi antarmuka, geometri dan material, kontrol kamera, mode berjalan di museum, foto rujukan beserta atribusinya, skrip untuk menjalankan dan menguji aplikasi, bukti visual, serta konfigurasi untuk membangun dan menerbitkan situs. Saya akan menjelaskan bagaimana bagian-bagian itu saling terhubung.

### Dari akar repo ke aplikasi yang tampil

Berkas README adalah petunjuk utama proyek: di sana tercatat perangkat yang dibutuhkan, cara instalasi, perintah menjalankan, kontrol pengguna, sumber foto, asumsi model, dan keterbatasan. package.json mencatat dependensi serta perintah proyek. Three.js menangani scene dan rendering 3D, TypeScript membantu menjaga tipe data kode, dan Vite menyediakan server pengembangan serta proses build. package-lock.json mengunci versi paket agar instalasi lebih konsisten di komputer anggota kelompok.

Konfigurasi TypeScript berada di tsconfig.json dan menggunakan pemeriksaan tipe yang ketat. src/vite-env.d.ts menambahkan deklarasi lingkungan Vite agar TypeScript mengenali antarmuka khusus pengembangan dan pengujian. .editorconfig menyamakan aturan format dasar, .gitattributes mengatur perlakuan Git terhadap berkas, dan .gitignore mengecualikan dependensi, build, cache, rahasia lokal, serta salinan foto hasil sinkronisasi. Ikon tab situs berada di public/favicon.svg.

Saat pengguna membuka aplikasi, index.html menyediakan kerangka halaman: navigasi, panel komponen, area kanvas 3D, kontrol kamera, tombol fitur, dialog panduan, dan galeri foto rujukan. Berkas ini juga memuat deskripsi dan label aksesibilitas dasar. Tampilan dan tata letaknya diatur oleh src/style.css. CSS menyusun warna Marawa, ornamen antarmuka, panel, tombol, dialog, dan aturan responsif agar layar desktop maupun ponsel tetap dapat digunakan.

Titik masuk program ada di src/main.ts. Pertama, program membuat WebGLRenderer. Bila WebGL tidak tersedia, halaman menampilkan pesan yang menjelaskan bahwa akselerasi grafis browser perlu diaktifkan. Renderer kemudian disetel untuk antialias, ruang warna sRGB, tone mapping ACES, bayangan, dan batas pixel ratio supaya gambar tetap tajam tanpa terlalu membebani perangkat beresolusi tinggi.

Setelah itu main.ts membuat scene, kamera perspektif, dan OrbitControls. Scene berisi model rumah, permukaan tanah, pelataran, jalan setapak, tanaman halaman, serta lampu. Semak halaman memakai InstancedMesh, yaitu satu geometri yang digambar berulang pada banyak posisi, sehingga tidak perlu membuat objek gambar terpisah untuk setiap semak. Fungsi frame memperbarui animasi dan merender scene terus-menerus. Saat ukuran jendela berubah, fungsi resize memperbarui ukuran renderer dan aspek kamera.

Untuk menjalankan versi pengembangan, anggota kelompok memasang paket dengan npm install lalu menjalankan npm run dev. Perintah ini menyalakan server lokal Vite. Nanti bagian akhir akan menjelaskan proses build, pengujian, dan deploy.

Selanjutnya [Nama Orang 2] menjelaskan progress pemodelan Rumah Gadang dan interior museum.

### Progress Orang 2 — Pemodelan 3D dan interior

Saya [Nama Orang 2]. Progress yang saya jelaskan adalah bagaimana bentuk Rumah Gadang dan isi museum disusun dalam kode. Pusat ukuran dan posisi model berada di src/model/layout.ts. Berkas ini menyimpan grid tiang, ukuran lantai, dinding, serambi, pintu, tangga, anjuang, dan elemen halaman. Satu unit dunia 3D dianggap kira-kira satu meter untuk memudahkan penataan, tetapi nilainya adalah perkiraan visual dari foto, bukan hasil pengukuran lapangan. Memusatkan ukuran di satu berkas membantu menjaga geometri rumah dan batas gerak pemain agar memakai koordinat yang sama.

Fungsi buildHouse di src/model/house.ts membangun objek utama. Fungsinya menghasilkan satu grup akar dan delapan grup komponen yang diberi identitas: atap, badan, tiang, tangga, pintu dan serambi, jendela, ornamen, serta interior. Pemisahan grup ini membuat komponen dapat dipilih, disorot, disembunyikan, atau dijelaskan secara terpisah oleh antarmuka.

Banyak elemen dibangun dari bentuk dasar seperti balok, tabung, bidang, dan kurva. Geometri balok dengan ukuran yang sama dipakai kembali melalui cache agar tidak membuat salinan bentuk yang tidak perlu. Tiang disusun dari sebelas posisi memanjang dan tiga baris, dengan dua posisi di jalur masuk dikosongkan sehingga tersisa 31 tiang; perubahan ini adaptasi navigasi, bukan denah terukur. Jendela, kusen, dinding, tangga, dan kisi kolong dibuat dari mesh yang ditata menggunakan ukuran dari layout.ts.

Bagian atap adalah bentuk prosedural yang lebih khusus. Tiga cangkang atap pelana saling bertumpuk untuk menghasilkan enam ujung gonjong utama. Permukaannya dibuat dengan BufferGeometry: program menghitung titik-titik menurut parameter panjang dan lebar, menyambungkan titik itu menjadi segitiga, lalu menghitung normal agar permukaan menerima cahaya dengan benar. Setiap sisi atap dibagi menjadi 96 segmen memanjang dan 24 segmen melintang. Rumus kurva menaikkan ujung atap sehingga membentuk siluet gonjong. Atap kecil serambi menambahkan puncak ketujuh. Lis, lengkungan, dan ornamen tertentu mengikuti kurva atau dibuat dari Shape yang diekstrusi menjadi bentuk tiga dimensi.

Ada parameter phase untuk membedakan tahap tangkapan model. Tipe datanya menyebut blockout, form, lookdev, dan interaction. Namun, pada implementasi saat ini cabang geometri utama hanya membedakan blockout dari nilai lainnya: detail permukaan dimatikan pada blockout dan aktif untuk fase lain. Jadi empat nama tersebut belum berarti ada empat model lengkap yang berbeda.

Interior berada di src/model/interior.ts. Bagian ini membangun lantai beralas tikar rotan, anjuang yang lebih tinggi, pagar, plafon miring anyaman bambu, rangka atap dalam, lampu gantung, meja penerima tamu, prasasti, etalase kaca, bingkai arsip, dan meja baca. Grup plafon disimpan terpisah agar fitur potong atap dapat membuka pandangan ke dalam. Saat interior dibuat, program juga menghitung kotak batas furnitur. Ukuran ini disimpan sebelum penggabungan mesh karena mode jalan memerlukannya untuk mencegah pemain melewati meja atau etalase.

Berkas src/model/materials.ts membuat tekstur prosedural untuk sirap, kayu, anyaman bambu, tikar, papan nama, dan prasasti. Untuk panel ukiran, aplikasi memakai atlas interpretasi AI yang dibuat berdasarkan foto PDIKM; tombol Tekstur HD (AI) / foto menggantinya dengan foto detail asli sebagai pembanding. Panel tetap berbingkai, crop-nya terkunci pada model dan ketepatan motif belum disahkan ahli budaya. MeshStandardMaterial membuat permukaan merespons lampu.

Untuk mengurangi beban gambar, src/model/merge-static.ts menggabungkan geometri yang statis dan memakai material sama. Penggabungan dilakukan di dalam grup semantik, jadi atap tetap dapat dipilih terpisah dari badan atau tiang. Bagian yang perlu bergerak, seperti dua daun pintu, tetap memakai grup engsel masing-masing dan tidak dilebur dengan objek statis.

Dengan cara itu, progress model mencakup bentuk luar yang bisa diamati dari berbagai sudut, bagian ruang museum yang dapat dilihat dari dalam, serta komponen yang tetap dapat dipilih satu per satu. Berikutnya [Nama Orang 3] menjelaskan progress kontrol dan interaksi pengunjung.

### Progress Orang 3 — Interaktivitas dan mode museum

Saya [Nama Orang 3]. Progress yang saya jelaskan adalah cara pengunjung berinteraksi dengan model dan menjelajahi ruang museum. src/model/parts.ts adalah kamus data komponen. Di sana terdapat nama, penjelasan fungsi arsitektur, catatan bukti foto atau asumsi, dan padanan antarmuka Bahasa Indonesia serta Baso Minang. main.ts memakai data yang sama untuk menyusun daftar komponen dan kartu penjelasan, sehingga antarmuka tidak perlu menyalin deskripsi setiap komponen ke banyak tempat.

OrbitControls menyediakan putaran kamera, zoom, dan pan dengan mouse atau gestur sentuh. Tombol preset memindahkan kamera ke sudut tiga perempat, depan, samping, belakang, atau ruang dalam. Tombol reset mengembalikan posisi awal. Ada juga tombol zoom, tur kamera otomatis, siang dan malam, pengaturan exposure, buka-tutup pintu, serta fitur potong atap dan plafon untuk melihat interior.

Pemilihan model memakai Raycaster. Ketika kanvas diklik, program mengirim sinar dari posisi kursor ke scene untuk mencari objek yang terkena. Mesh yang terkena dapat berada jauh di dalam hierarki, maka program mencari grup induk yang memiliki identitas komponen. Setelah ditemukan, material bagian itu diberi sorotan dan panel menampilkan keterangannya. Pengguna juga dapat memilih komponen dari daftar tanpa mengklik model.

src/doors.ts menjadi sumber status dan animasi pintu yang dipakai antarmuka dan mode jalan bersama. Dua daun pintu berputar pada pivot engselnya menuju sudut buka atau tutup secara bertahap. Modul src/scene/daylight.ts mengatur waktu 24 jam dan posisi benda langit bergaya, yang dapat dijalankan, dijeda, atau digeser manual. HemisphereLight dan AmbientLight mengisi cahaya umum; DirectionalLight membentuk sinar dan bayangan luar. Di dalam bangunan ada tujuh PointLight tetap di chandelier dan armatur plafon, dengan kontrol nyala/mati. Acuan manusia 175 cm dapat ditampilkan untuk membaca skala. Exposure mengatur hasil tone mapping.

Antarmuka responsif ditata di src/style.css. Tombol sentuh dan ukuran panel diatur agar kontrol pengamatan model tetap mudah ditemukan di layar kecil. Namun mode berjalan memakai papan ketik, jadi tidak ditujukan untuk navigasi berjalan di perangkat layar sentuh. Tombol bahasa pada antarmuka mengubah label, panduan, dan keterangan komponen antara Bahasa Indonesia dan Baso Minang.

### Mode berjalan: masuk ke ruang museum

Mode berjalan berada di src/walk/. Kamera bertindak sebagai mata pengunjung, jadi belum ada avatar 3D yang dapat dilihat dari luar. walkMode.ts menjadi penghubung mode ini dengan main.ts: ia menangani masuk dan keluar mode, mengalihkan kamera dari OrbitControls, memperbarui HUD, memproses klik, dan menyalakan penggambaran collider untuk keperluan debug.

input.ts membaca WASD, Shift untuk berlari, serta gerakan tahan dan seret mouse untuk melihat sekitar. Program membedakan klik dari seretan supaya gerakan kamera tidak selalu dianggap sebagai pilihan objek. picker.ts menggunakan raycasting untuk mengenali pintu atau komponen rumah yang diklik. Pemain dapat mengeklik pintu dalam jarak tertentu untuk membukanya.

controller.ts menyimpan posisi dan arah pandang pemain. Ketinggian kamera mengikuti permukaan lantai yang dihitung oleh houseWorld.ts. Dunia gerak dibangun dari ukuran yang sama dengan model serta batas furnitur dari interior. Jadi, dinding, tiang, pagar, pintu, dan perabot punya collider yang sesuai dengan posisi benda visualnya.

collision.ts menggunakan pendekatan sederhana: pemain dianggap sebagai silinder tegak, sedangkan halangan berupa kotak sejajar sumbu, atau AABB. Gerakan diperiksa per sumbu; jika gerak menuju dinding terhalang, komponen yang menembus dikoreksi sementara gerak sejajar dinding tetap dapat diteruskan. Inilah yang memberi efek menyusuri dinding. Tangga dan undakan ditangani dengan fungsi tinggi pijakan, bukan mesin fisika umum. doorColliders.ts menyesuaikan halangan dengan status pintu terbuka atau tertutup. overlay.ts menampilkan wireframe collider saat mode debug diaktifkan.

Pendekatan ini membuat mode jalan ringan dan cukup untuk denah proyek ini, tetapi memiliki batas: tidak ada gravitasi, lompatan, atau simulasi fisika penuh; bentuk tabrakan disederhanakan menjadi kotak; daun pintu saat sedang berayun tidak mendorong pemain; dan kontrol jalan membutuhkan keyboard. Karena itu, fitur ini adalah eksplorasi ruang orang pertama, belum menjadi permainan museum dengan avatar dan kontrol mobile.

Progress interaktif yang dapat didemonstrasikan adalah putaran kamera, pemilihan komponen, perubahan siang dan malam, pintu bergerak, potong atap, lalu berjalan melewati serambi dan ruang pamer. Terakhir, [Nama Orang 4] akan menjelaskan sumber data, bukti hasil, pengujian, dan bagaimana repo disiapkan untuk dibagikan serta dipublikasikan.

### Progress Orang 4 — Referensi, pengujian, dan distribusi

Saya [Nama Orang 4]. Progress yang saya jelaskan adalah bagaimana proyek mencatat bahan rujukan, bukti kerja, pengujian, serta cara membagikan aplikasi. Folder references/photos menyimpan tujuh foto dari satu bangunan, yaitu PDIKM Padang Panjang. references/sources.md mencatat URL asal, fotografer atau lembaga, lisensi, tanggal akses, dan sudut pengambilan; references/metadata.json menyimpan metadata terstruktur dan hash berkas. Foto-foto memperlihatkan fasad, sudut tiga perempat, detail ukiran, serambi, dan interior.

Foto-foto ini merupakan rujukan daring Wikimedia Commons, bukan foto yang diambil kelompok. Persetujuan dosen atas objek masih perlu dikonfirmasi. Repo juga mencatat bahwa foto belum mencakup tampak belakang dan samping tegak lurus, ukuran lapangan, dan semua sudut ruang dalam. Karena itu, sebagian proporsi, fasad belakang dan samping, serta susunan detail yang tidak terlihat merupakan asumsi rekonstruksi. Di antarmuka, batas antara bukti visual dan asumsi dijelaskan agar model tidak diklaim sebagai hasil survei atau dokumentasi lengkap.

Folder evidence/final berisi tangkapan layar model dari beberapa sudut dan kondisi: depan, samping, belakang, perspektif, interior, potong atap, siang-malam, ukuran layar berbeda, serta mode jalan. evidence/test-results.json menyimpan hasil pemeriksaan browser otomatis terbaru yang tercatat di repo. Laporan pengujian terbaru dapat dilihat di evidence/test-results.json; suite kini mencakup 24 skenario termasuk regresi pintu, koridor, dan POV. Simulasi mode jalan yang terpisah mencakup 16 skenario gerak dan tabrakan. Itu adalah bukti pengujian yang tercatat; bukan berarti pengujian tersebut dijalankan ulang saat penjelasan ini disusun.

### Skrip proyek, pengujian, dan deploy

Folder scripts berisi alat bantu agar proses kerja dapat diulang. sync-references.mjs menyalin foto dan dokumen sumber ke public/references sebelum mode pengembangan, build, atau E2E. Salinan public tersebut adalah aset hasil sinkronisasi dan tidak perlu diduplikasi sebagai sumber utama. fetch-references.py dapat mengambil ulang foto dari Wikimedia Commons, memeriksa bahwa lisensi yang dicatat termasuk kategori penggunaan yang diizinkan oleh skrip, dan memperbarui hash metadata.

test-browser.mjs menjalankan pemeriksaan antarmuka melalui Playwright terhadap hasil build produksi, termasuk render WebGL, komponen, kamera, pintu, bahasa, tampilan, dan mode jalan. walk-sim.mjs memeriksa simulasi gerak secara terpisah tanpa browser. capture.mjs mengambil tangkapan layar dari preset kamera untuk mendokumentasikan model. lib/find-chromium.mjs membantu mencari Chromium pada lingkungan pengembang atau CI. package-source.py mengemas berkas sumber tanpa node_modules, hasil build, cache Firebase, dan salinan foto yang dihasilkan otomatis.

Perintah kerja sehari-hari didefinisikan di package.json. npm install memasang dependensi yang versinya dikunci oleh package-lock.json. npm run dev menyalakan server lokal; tahap predev lebih dulu menyinkronkan referensi. npm run build menjalankan pemeriksaan TypeScript lalu menghasilkan versi produksi ke dist. npm run sim:walk menjalankan simulasi gerak, sedangkan npm run test:e2e menjalankan pengujian browser. npm run package membuat ZIP sumber. npm run deploy membangun situs lalu mengirimnya ke Firebase Hosting.

Konfigurasi Firebase terdapat di firebase.json dan .firebaserc. firebase.json menentukan direktori dist sebagai konten situs serta memasang header keamanan dan kebijakan cache. .firebaserc menunjuk proyek Firebase yang digunakan. Workflow di .github/workflows/ci.yml menjalankan instalasi bersih, typecheck, simulasi jalan, build, dan pengujian Playwright untuk pull request maupun perubahan main. Setelah alur pemeriksaan berhasil, workflow dapat menerbitkan perubahan ke Firebase Hosting jika secret akun layanan Firebase tersedia.

### Penutup dan langkah kelompok

Jadi, alur repo ini dimulai dari index.html dan src/main.ts, yang menyiapkan antarmuka, scene, lampu, kamera, serta model. Model disusun di src/model dari geometri dan material prosedural. Interaksi kamera, pemilihan komponen, bahasa, pencahayaan, serta pintu dipasang lewat main.ts dan modul terkait. Mode eksplorasi dari orang pertama berada terpisah di src/walk, tetapi mengambil ukuran bangunan yang sama agar tabrakan sesuai dengan rumah. Foto rujukan, bukti pengujian, skrip, dan konfigurasi deployment melengkapi proyek agar bisa dijalankan, diperiksa, dan dipublikasikan.

Untuk menjalankannya di komputer kelompok, masuk ke folder proyek, pasang paket dengan npm install, lalu jalankan npm run dev. Untuk membangun versi siap produksi gunakan npm run build. Sebelum pengumpulan akhir, kelompok masih perlu meminta persetujuan dosen terhadap objek, melengkapi foto sendiri bila tugas mewajibkannya, mengisi identitas anggota, meninjau kembali atribusi dan asumsi, merekam video demo, lalu membuat ZIP sumber terbaru. ZIP lokal yang sudah ada sebaiknya dipertahankan sampai kelompok siap membuat arsip pengumpulan baru.

Demikian penjelasan keseluruhan repo Rumah Gadang 3D Interaktif. Terima kasih.
