# Atlas rekonstruksi panel berbantuan AI

Tanggal dibuat: 1 Desember 2026. Dibuat melalui imagegen atas permintaan pengguna agar tekstur lebih tajam. File master `pdikm-panels-hd-ai-original.png` berukuran **1254 × 1254 piksel** (ukuran aktual keluaran, bukan 2K/4K). Versi aplikasi `public/textures/pdikm-panels-hd-ai.webp` memakai dimensi yang sama, kompresi WebP kualitas 94 (~846 KiB).

## Sumber visual

- Detlef Langer, [Minangkabau Center.JPG](https://commons.wikimedia.org/wiki/File:Minangkabau_Center.JPG), CC BY-SA 3.0.
- Pemkot Padang Panjang, [Rumitnya Ukiran Minang.jpg](https://commons.wikimedia.org/wiki/File:Rumitnya_Ukiran_Minang.jpg), PD-IDGov.

Atlas adalah **interpretasi digital berbantuan AI** atas panel pada foto-foto tersebut. Bukan hasil fotografi lapangan, restorasi ilmiah, atau pengesahan motif oleh ahli. Detail digambar ulang dan bisa berbeda dari ukiran asli. Tidak diberi nama motif tradisional ataupun makna budaya yang belum terverifikasi. Adaptasi ini disediakan dengan [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), dengan atribusi sumber di atas; tidak menyiratkan dukungan fotografer atau pengelola PDIKM.

## Arahan generasi

Atlas ortografis netral, warna marun/merah, sulur krem, aksen kuning/hijau dan bingkai kayu gelap. Separuh kiri empat panel vertikal, separuh kanan empat panel horizontal. Tanpa teks, manusia, hewan, simbol tambahan atau klaim nama motif. Mengacu dua foto PDIKM yang sama. Tidak ada perspektif atau bangunan tambahan.

## Penggunaan

- `ornament.ts` mengambil panel vertikal kedua dari sisi kiri dan panel horizontal pertama dari sisi kanan.
- Tiap bidang mendapat satu panel dengan bingkai; tidak mengulang cuplikan kecil ribuan kali.
- Panel horizontal yang terlalu lebar dipecah menjadi dua bingkai agar sulur tidak melebar berlebihan.
- Muka dan sisi ekstrusi memakai material terpisah. Bidang muka gable memakai baris panel terpisah, bukan satu gambar yang diregangkan mengikuti segitiga.
- Pilihan **Tekstur HD (AI) / foto** mengembalikan material ke cuplikan foto asli untuk perbandingan. Foto asli tidak ditimpa.

Perintah pengemasan aset (tanpa mengubah dimensi):

```bash
ffmpeg -hide_banner -loglevel error -i references/generated/pdikm-panels-hd-ai-original.png -c:v libwebp -quality 94 public/textures/pdikm-panels-hd-ai.webp
```
