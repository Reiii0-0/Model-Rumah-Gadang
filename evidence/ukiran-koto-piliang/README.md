# Pemeriksaan ukiran pada gedung PDIKM

Tangkapan diambil pada 5 Desember 2026 di Chromium 159 dengan perender WebGL SwiftShader. Semua gambar adegan berasal dari aplikasi Three.js lokal. Gambar perbandingan menyandingkan satu potongan foto dan satu potongan render.

| Berkas | Yang diperiksa |
|---|---|
| [Perbandingan serambi](perbandingan-serambi.jpg) | Batas kayu merah di puncak, diagonal, pita horizontal dan deret petak di bawahnya. Foto kiri karya Rhmtdns, render kanan dalam mode HD pukul 17.00. [Foto asli](https://commons.wikimedia.org/wiki/File:PDIKM_saat_dipotret_digitalisasi.jpg) · [Lisensi perbandingan, CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). |
| [Serambi dari depan](serambi-depan.png) dan [miring](serambi-miring.png) | Petak mengikuti kayu saat kamera berpindah. Pemeriksaan kamera diam menghasilkan piksel yang sama pada dua render berturut-turut. |
| [Mode foto](serambi-foto.png) | Cuplikan serambi yang diluruskan dibandingkan dengan mode HD dari posisi kamera yang sama. |
| [Sore](serambi-sore.png) dan [malam](serambi-malam.png) | Posisi dan warna cahaya pada jam simulasi 17.00 dan 23.00. |
| [Ujung](ujung.png) | Tiga deret petak di singkok serta dua jendela yang memperlihatkan ruang dalam. |
| [Fasad](fasad.png) dan [seluruh rumah](keseluruhan.png) | Peralihan ambang dan panel bawah menuju anjuang pada varian 4+3. |

Untuk mengamati sendiri, jalankan `npm run dev`, buka `/?view=ukiran`, lalu atur jam di **Cahaya & skala**. Tombol **Tekstur HD (AI) / foto** mengganti sumber pada kayu yang sama. Pada kedua sisi ujung, pengujian sinar dari luar melewati bukaan, dan berhenti pada ambang, palang tengah serta papan di atas jendela. Kedalaman pahat, nama motif singkok dan bukaan terluar ketiga di fasad depan masih memerlukan verifikasi lapangan.


## Verifikasi distribusi lokal

Arsip sumber `rumah-gadang-koto-piliang-source.zip` diekstrak ke direktori kosong pada 5 Desember 2026. Instalasi `npm ci`, build produksi, dan seluruh 16 skenario `npm run sim:walk` berhasil pada salinan tersebut. Vite melaporkan ukuran bundle JavaScript sekitar 693 kB sebelum kompresi dan 182 kB sesudah gzip.

Pada build produksi, sembilan pemeriksaan lingkungan mencakup perpindahan sumber tekstur, kontrol siklus 24 jam, posisi matahari dan bulan, skala pengunjung, tujuh lampu interior, jalur pintu, kontrol ponsel serta preferensi pengurangan gerak. [Laporan uji cahaya dan kontrol](environment-results.json) · [Tampilan ponsel](kontrol-ponsel.png).

Regresi interaksi menghasilkan 24 skenario lulus pada Chromium 159.0.8154.6, termasuk pintu, raycasting, orbit satu jari serta zoom dan pan dua jari. [Laporan regresi browser](browser-results.json).
