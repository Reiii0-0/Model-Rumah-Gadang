# Audit sumber: skala, interior, dan panel PDIKM

Tanggal akses: 1 Desember 2026. Objek tetap gedung utama PDIKM Padang Panjang, bukan Istana Pagaruyung, TMII, atau museum Baanjuang Bukittinggi.

## Ukuran: yang diketahui dan yang belum diketahui

Penelusuran dilakukan dengan kata kunci PDIKM + ukuran bangunan, panjang/lebar, meter, luas bangunan/m². **Belum ditemukan denah ukur panjang × lebar × tinggi gedung utama yang dapat diverifikasi.**

- [Kajian Rest Area Silaing Bawah, Pemkot Padang Panjang, 2019](https://www.padangpanjang.go.id/public/publikasi/6316d307b1c8f_Laporan%20Akhir%20Kajian%20Rest%20Area_compressed.pdf), halaman PDF 89 dan 99: dokumentasi gedung dan luas **subkawasan**. Angka 10.000 m² dan 5.700 m² adalah kawasan depan/belakang, tidak digunakan sebagai luas rumah.
- [Prosiding ACE, tabel timbulan sampah kawasan PDIKM](https://repository.uniba.ac.id/432/1/PROSIDING_ACE6_2019_2.pdf), halaman tercetak 1042: tabel mencantumkan Gedung PDIKM 150 m² dalam konteks studi sampah. Tidak ada denah ukur yang menjelaskan batas area tersebut. Angka ini tidak cukup untuk menentukan panjang, lebar atau tinggi.
- [Wiemar, 2018, studi material PDIKM](https://e-journal.trisakti.ac.id/index.php/pakar/article/download/2720/2348): dokumentasi lapangan 2017, foto fasad, ukiran, tangga dan pondasi; bukan gambar ukur.

**Keputusan model (6 Desember 2026):** denah kelompok memberi panjang dan kedalaman badan 56 × 12,7 m. Denah tidak menentukan elevasi. Rasio bentang puncak terhadap tinggi sekitar 1,9:1 dibaca dari foto referensi; dengan bentang luar 56 m, tinggi puncak diperkirakan 29,5 m. Blockout horizontal 22,4 × 5,08 m memakai faktor X/Z 2,5; seluruh sumbu Y memakai faktor sekitar 2,29 agar siluet vertikal mengikuti foto. Figur pengunjung tetap 1,75 m dengan mata 1,64 m. Nilai 12,85 m pada diagram awal adalah tinggi puncak dalam koordinat blockout, bukan tinggi dunia terukur. Semua bagian arsitektur vertikal—termasuk lantai panggung, kolong, jendela, pintu dan tangga—mengikuti faktor Y yang sama agar model menjadi satu transformasi berskala dan tidak hanya memanjangkan tiang. Akibatnya lantai berada sekitar 5,57 m di atas tanah dan daun pintu sekitar 6,14 m; ini keluaran skala rekonstruksi yang masih perlu dicocokkan dengan pengukuran nyata. Sumber publik yang ditelusuri belum menyediakan denah ukur badan utama. Semua tinggi tersebut adalah estimasi visual, bukan ukuran survei PDIKM. [Sketsa denah kelompok](../docs/rencana-koto-piliang.md).

Skala pengunjung dinyatakan terpisah: tinggi badan 1,75 m, tinggi mata 1,64 m (asumsi selisih puncak kepala 11 cm), radius tabrakan 0,30 m. Satu unit dunia = satu meter model. Ada figur pengukur 175 cm di halaman yang bisa ditampilkan melalui panel Cahaya & skala. FOV bukan pengganti perubahan ukuran geometri.

## Bukti interior dan penerapan

1. [Inside the PDIKM, SpartacksCompatriot, CC BY-SA 3.0](https://commons.wikimedia.org/wiki/File:Inside_the_PDIKM.JPG): sumber visual utama beresolusi 5184 × 3456 yang sudah ada dalam proyek. Terlihat tikar, anyaman dinding/plafon miring, tiang kayu gelap, foto dengan bingkai berbagai ukuran, meja resepsionis, etalase, lampu gantung berbola kaca, dan lampu tabung pada balok. Perbaikan mengikuti benda yang tampak: armatur tabung dan lampu gantung diberi sumber cahaya tetap, lengan lampu melengkung, bingkai bertingkat, band tiang kembali kayu gelap, etalase dipindahkan dari sumbu tengah.
2. [Dokumentasi lapangan Firly Almeida 2018, repositori UNJ, lampiran halaman tercetak 187 / PDF 85](https://repository.unj.ac.id/75713/20/LAMPIRAN.pdf#page=85): dokumentasi foto koleksi PDIKM; sebagai sumber penelitian tambahan, tidak dibundel sebagai tekstur karena izin reproduksi terpisah belum jelas.
3. [Pete R., foto kunjungan Museum Bustanul Arifin PDIKM, bagian 8](https://www.bucketlistly.blog/posts/bukittinggi-best-things-to-do#8-learn-more-about-the-minangkabau-at-museum-bustanul-arifin-pdikm): sumber kunjungan tambahan, tidak diunduh/dimasukkan ke aplikasi; hak foto tetap fotografer.
4. [Katalog foto PDIKM](https://sites.google.com/view/koleksifotopdikm/beranda): konteks koleksi foto. Foto rumah gadang historis dalam katalog **bukan otomatis foto interior gedung PDIKM**; tidak dipakai untuk menebak denah museum.

Foto-foto mewakili tahun berbeda. Tata letak terkini belum terkonfirmasi. Isi bingkai aplikasi tetap berlabel foto referensi PDIKM, bukan mengaku salinan seluruh koleksi asli. Sudut interior yang tidak terlihat, jumlah/posisi armatur lengkap, dan isi etalase tetap penyederhanaan.

## Koreksi tekstur dari bug screenshot

Sumber asli: [Rumitnya Ukiran Minang, Pemkot Padang Panjang, PD-IDGov](https://commons.wikimedia.org/wiki/File:Rumitnya_Ukiran_Minang.jpg), 1024 × 682.

Pemetaan lama mengulang cuplikan kecil pada seluruh bidang dan memperlakukan UV sisi ekstrusi seperti UV muka. Hasilnya pola sangat rapat dan memanjang pada sisi lengkungan.

Versi baru menggunakan panel lengkap, tidak diulang, warna sRGB dan interpolasi bilinear. Koordinat searah jarum jam mulai kiri atas:

- Horizontal: (590,579), (850,562), (850,647), (590,666).
- Vertikal: (659,118), (707,111), (707,320), (659,330).

Muka ekstrusi diproyeksikan berdasarkan posisi XY. Sisi ekstrusi memakai material kayu polos. Panel di atas jendela dibagi menjadi tiga strip vertikal. Ini memperbaiki keterbacaan dan arah panel, **belum rekonstruksi semua ragam ukiran asli**, khususnya pada gable dan lengkungan. Resolusi sumber membatasi detail ketika dilihat dekat.

## Cahaya

Tiga sumber titik pada lampu gantung dan empat sumber spot pada armatur tabung; cahaya tidak mengikuti kamera. Keempat lampu tabung memiliki shadow map 512² yang dihitung sekali (lampu dan lantai tidak bergerak), sehingga lantai menghalangi cahayanya ke kolong; matahari 2048² diperbarui tiap frame. Lampu gantung tanpa bayangan, jangkauannya dibatasi 4,6 m agar tidak menembus lantai sampai ke tanah kolong. Fill lingkungan kecil tetap ada sebagai pendekatan pantulan tidak langsung; bukan lampu utama interior. Sakelar lampu memungkinkan pembuktian bahwa armatur memang menerangi ruangan.

Matahari mengorbit dalam demonstrasi 4 menit, bulan tampak saat malam. Bukan simulasi astronomis Padang Panjang atau intensitas lux hasil pengukuran. Siklus dimulai lewat tombol, dapat dijeda, dan berhenti saat preferensi reduced motion diaktifkan. Preset siang/malam tersedia.

## Penutupan sisi serambi

Dua dinding samping lorong masuk ditambahkan dari lantai ke balok atas; sisi luar panel ukiran, sisi dalam anyaman. Collider mencakup kedua lapisan. Detail sisi serambi merupakan rekonstruksi, bukan hasil ukur; kolong tetap pendekatan padat untuk navigasi.
