# Atlas rekonstruksi panel berbantuan AI

Tanggal dibuat: 1 Desember 2026. Dibuat melalui imagegen atas permintaan pengguna agar tekstur lebih tajam. File master `pdikm-panels-hd-ai-original.png` berukuran **1254 × 1254 piksel** (ukuran aktual keluaran, bukan 2K/4K). Versi aplikasi `public/textures/pdikm-panels-hd-ai.webp` memakai dimensi yang sama, kompresi WebP kualitas 94 (~846 KiB).

## Sumber visual

- Detlef Langer, [Minangkabau Center.JPG](https://commons.wikimedia.org/wiki/File:Minangkabau_Center.JPG), CC BY-SA 3.0.
- Pemkot Padang Panjang, [Rumitnya Ukiran Minang.jpg](https://commons.wikimedia.org/wiki/File:Rumitnya_Ukiran_Minang.jpg), PD-IDGov.

Atlas adalah **interpretasi digital berbantuan AI** atas panel pada foto-foto tersebut. Bukan hasil fotografi lapangan, restorasi ilmiah, atau pengesahan motif oleh ahli. Detail digambar ulang dan bisa berbeda dari ukiran asli. Tidak diberi nama motif tradisional ataupun makna budaya yang belum terverifikasi. Adaptasi ini disediakan dengan [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), dengan atribusi sumber di atas; tidak menyiratkan dukungan fotografer atau pengelola PDIKM.

## Arahan generasi

Atlas ortografis netral, warna marun/merah, sulur krem, aksen kuning/hijau dan bingkai kayu gelap. Separuh kiri empat panel vertikal, separuh kanan empat panel horizontal. Tanpa teks, manusia, hewan, simbol tambahan atau klaim nama motif. Mengacu dua foto PDIKM yang sama. Tidak ada perspektif atau bangunan tambahan.

## Peta material kayu, 5 Desember 2026

Master PNG yang dipilih kelompok digunakan kembali. SHA-256 master adalah `b2f767c29e9dcce3f6627b2c888910208416416c9ffb25c286b693a0a6983ebe`. Arsip WebP awal tetap tersedia. Aplikasi kini memuat aset hasil olahan dari `public/textures/ukiran/`.

| Bidang | Resolusi warna dan tinggi | Dasar penyusunan |
|---|---:|---|
| Singkok serambi | 1280 × 1536 | Sumbu dan diagonal di atas, pita pemisah, satu deret petak tegak, lalu pita dasar. [Foto Rhmtdns](https://commons.wikimedia.org/wiki/File:PDIKM_saat_dipotret_digitalisasi.jpg). |
| Singkok ujung | 2048 × 1344 | Tiga deret petak dengan pita horizontal dan garis diagonal di atas. [Foto Detlef Langer](https://commons.wikimedia.org/wiki/File:Minangkabau_Center.JPG). |
| Lengkung pintu dan kolong | 896 × 560 | Pita kecil pada batas atas. Sulur menerus hingga kedua kaki lengkung. |
| Papan tegak | 192 × 1024 | Sepasang lajur tegak panjang dari foto Pemkot. |
| Kepala jendela | 320 × 592 | Dua petak pendek di atas bukaan, diluruskan bersama. |
| Lis | 768 × 58 | Pita sempit pada sambungan ambang. |
| Ambang | 768 × 270 | Panel horizontal tersendiri. [Foto detail Pemkot](https://commons.wikimedia.org/wiki/File:Rumitnya_Ukiran_Minang.jpg). |

Pada singkok serambi, pilihan **Foto** memetakan cuplikan kayu asli dari foto Rhmtdns. Koordinat batas kiri dan kanan diukur per baris agar atap dan langit berada di luar tekstur. Pilihan **HD** mempertahankan warna dan tutup merah dari cuplikan itu, kemudian mencampur detail sulur atlas ke petak bawah dan bidang diagonal. Pada badan rumah, kedua pilihan memakai cuplikan foto Pemkot per bidang. Mode HD menajamkan kontras lokal. Atlas AI digunakan pada singkok. Kedua pilihan memakai pembagian bidang yang sama. Resolusi berkas hasil olahan menunjukkan ukuran komposisi digital. Detail ukiran pada tiap sel tetap dibatasi oleh sumbernya. Motif yang persis terdapat pada puncak dan ukuran kedalaman pahat masih memerlukan pemeriksaan lapangan. [Peta sumber dan batas identifikasi](../riset-motif-pdikm.md).

Generator mencampur pigmen dengan warna serta serat kayu. Besarnya perubahan warna lokal menentukan jalur pahat setelah penyaringan. Pada peta tinggi, permukaan datar bernilai 205 dari 255 dan garis pahat turun hingga sekitar 60. PNG tinggi memakai data linier. Three.js membaca WebP warna sebagai sRGB dan menghitung efek alur dari arah cahaya. Karya turunan material pada folder `ukiran` tersedia dengan [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Kredit master dan foto di atas tetap berlaku.

Untuk menyusun ulang seluruh pasangan peta, jalankan `python scripts/bake-carvings.py` dari folder proyek dengan Pillow dan NumPy. Aset siap pakai sudah disertakan saat menjalankan aplikasi.

Perintah pengemasan aset (tanpa mengubah dimensi):

```bash
ffmpeg -hide_banner -loglevel error -i references/generated/pdikm-panels-hd-ai-original.png -c:v libwebp -quality 94 public/textures/pdikm-panels-hd-ai.webp
```
