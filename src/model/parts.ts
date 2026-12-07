export type Lang = 'id' | 'min';

export interface PartTranslation {
  title: string;
  subtitle: string;
  category: string;
  description: string;
  evidence: string;
}

export interface PartEntry {
  tag: string;
  id: PartTranslation;
  min: PartTranslation;
}

export const partInfo = {
  roof: {
    tag: 'ATOK',
    id: {
      title: 'Atap & Gonjong',
      subtitle: 'Atok Ijuak Bagonjong',
      category: 'STRUKTUR ATAP · GONJONG ENAM',
      description:
        'Tiga pasang gonjong menjulang menyerupai tanduk kerbau dengan bubungan melengkung tajam dari ijuk hitam. Puncak ketujuh menaungi serambi masuk tepat pada sumbu tangga depan.',
      evidence:
        'Berdasarkan foto fasad depan PDIKM. Lengkung parabolik dan ketebalan ijuk disusun secara prosedural dari proporsi tampak depan.',
    },
    min: {
      title: 'Atok & Gonjong',
      subtitle: 'Atok Ijuak Bagonjong Anam',
      category: 'RANGKO ATOK · GONJONG ANAM',
      description:
        'Tigo pasang gonjong manjulang sarupo tanduak kabau jo bubuangan malangkuang tajam dari ijuak itam. Puncak katujuah manaungi surambi masuak tapek di sumbu janjang muko.',
      evidence:
        'Manuruik foto muko PDIKM. Langkuang atok jo taba ijuak disusun sacaro prosedural dari ukuran tampak muko.',
    },
  },
  body: {
    tag: 'BADAN',
    id: {
      title: 'Badan & Anjuang',
      subtitle: 'Badan Rumah Baanjuang',
      category: 'KONSTRUKSI UTAMA · KELARASAN KOTO PILIANG',
      description:
        'Badan rumah memanjang sembilan ruang dengan sayap anjuang yang ditinggikan di ujung kiri dan kanan. Dinding papan miring keluar mengikuti kaidah sambungan pasak kayu tanpa paku besi.',
      evidence:
        'Kedua anjuang mengikuti tipe Koto Piliang. Tinggi relatif fasad dan posisi bukaan merupakan perkiraan.',
    },
    min: {
      title: 'Badan & Anjuang',
      subtitle: 'Badan Rumah Gadang Baanjuang',
      category: 'BADAN UTAMO · LAREH KOTO PILIANG',
      description:
        'Badan rumah mamanjang sambilan ruang jo anjuang nan ditinggikan di ujuang kida jo suok. Dindiang papan miriang kalua manuruik adat sambuangan pasak kayu tanpo paku basi.',
      evidence:
        'Kaduo anjuang manuruik langgam Koto Piliang. Tinggi dindiang jo latak jandela masih pakiroan.',
    },
  },
  pillars: {
    tag: 'TONGGAK',
    id: {
      title: 'Tiang & Kolong',
      subtitle: 'Tonggak Tuo & Kolong',
      category: 'FONDASI PANGGUNG · UMPAK BATU SANDI',
      description:
        'Model memakai 48 tiang badan pada batu sandi. Empat baris menopang aula dan dua baris menerus ke setiap sayap. Susunan ini belum diverifikasi sebagai denah struktur asli. Kolong dibiarkan terbuka: lantai bertumpu pada balok induk dan balok silang dengan dasar 2,0 m dari tanah, sehingga pengunjung bisa berjalan di bawahnya. Papan lengkung antartiang memakai ukiran pada sisi depan dan kayu polos pada sisi belakang. Tinggi kolong 2,0 m dan balok 0,15 m adalah asumsi desain, bukan hasil survei.',
      evidence:
        'Barisan tiang luar dan tonggak ruang dalam merujuk foto eksterior serta ruang pamer PDIKM.',
    },
    min: {
      title: 'Tonggak & Kolong',
      subtitle: 'Tonggak Tuo & Sandi Batu',
      category: 'TONGGAK PANGGUANG · BATU SANDI',
      description:
        'Model mamakai 48 tonggak badan. Ampek baris di aula jo duo baris di tiap anjuang. Susunan iko alun diverifikasi sebagai denah asli. Kolong dibiaan tabukak: lantai batumpu ka balok induak jo balok silang nan dasarnyo 2,0 m dari tanah, jadi pangunjuang bisa bajalan di bawahnyo. Papan langkuang antartonggak baukia di muko, jo kayu polos di balakang. Tinggi kolong 2,0 m jo balok 0,15 m adolah asumsi rancangan, alun hasil ukua.',
      evidence:
        'Barisan tonggak lua jo tonggak ruang dalam marujuak foto lua sarato ruang pamer PDIKM.',
    },
  },
  stairs: {
    tag: 'JANJANG',
    id: {
      title: 'Tangga Masuk',
      subtitle: 'Janjang Naiak Surambi',
      category: 'SIRKULASI MASUK · SUMBU TENGAH',
      description:
        'Tangga batu berlapis ubin terakota menghubungkan pelataran halaman dengan pintu serambi. Pipi tangga berundak tegas mengarahkan langkah pengunjung naik menuju ruang pamer.',
      evidence:
        'Posisi sumbu tengah merujuk foto resmi Kemdikbud. Jumlah anak tangga dan kemiringan merupakan pendekatan proporsional.',
    },
    min: {
      title: 'Janjang Naiak',
      subtitle: 'Janjang Batu Surambi Muko',
      category: 'JALAN NAIK · SUMBU TANGAH',
      description:
        'Janjang batu balapih ubin merah mahubuangkan halaman muko jo pintu surambi. Pipi janjang baundak tageh manuntun langkah tamu naiak ka ruang pamer.',
      evidence:
        'Posisi sumbu tangah marujuak foto rasmi Kemdikbud. Jumlah anak janjang jo kamiriangan adolah pandakatan ukuran.',
    },
  },
  doors: {
    tag: 'SURAMBI',
    id: {
      title: 'Pintu & Serambi',
      subtitle: 'Pintu Gadang & Surambi Muko',
      category: 'BUKAAN UTAMA · ENGSEL INTERAKTIF',
      description:
        'Daun pintu ganda berukir ditempatkan di balik lengkungan serambi depan. Tekan tombol Buka Pintu atau tombol D pada keyboard untuk memutar kedua daun pintu ke arah tangga.',
      evidence:
        'Bukaan serambi terlihat pada foto referensi. Titik putar engsel dan sudut ayun 86 derajat dirancang untuk simulasi interaktif.',
    },
    min: {
      title: 'Pintu & Surambi',
      subtitle: 'Pintu Gadang & Surambi Muko',
      category: 'PINTU UTAMO · ENGSEL INTERAKTIF',
      description:
        'Daun pintu duo baukia dipasang di baliak langkuang surambi muko. Takan tombol Bukak Pintu atau huruf D di keyboard untuak mamuta kaduo daun pintu ka arah janjang.',
      evidence:
        'Bukaan surambi nampak di foto referensi. Titiak putar engsel jo suduik bukak 86 darajat dirancang untuak simulasi.',
    },
  },
  windows: {
    tag: 'JANDELA',
    id: {
      title: 'Jendela Fasad',
      subtitle: 'Jandela Angin & Anjuang',
      category: 'BUKAAN DEPAN DAN UJUNG ANJUANG',
      description:
        'Di tiap sisi serambi, empat jendela memiliki ambang yang sejajar. Tiga jendela berikutnya naik bertahap ke ujung anjuang. Bukaan sama besar di depan, belakang, dan kedua ujung. Klik daun atau kusen untuk mengayun satu jendela ke dalam. Tombol jendela menggerakkan semuanya.',
      evidence:
        'Empat bukaan tengah dan dua bukaan luar terlihat pada foto depan. Bukaan luar ketiga, simetri belakang dan ukuran daun merupakan perkiraan. Ayunan ke dalam mengikuti dokumentasi kunjungan PDIKM.',
    },
    min: {
      title: 'Jandela Rumah',
      subtitle: 'Jandela Angin & Anjuang',
      category: 'JANDELA MUKO JO UJUANG ANJUANG',
      description:
        'Di satiok sisi surambi ado ampek jandela sajaja. Tigo jandela barikuiknyo makin tinggi ka ujuang anjuang. Jandela samo gadang di muko, balakang, jo ujuang. Klik daun atau kusen untuak mambukak satu jandela ka dalam. Tombol jandela untuak kasadonyo.',
      evidence:
        'Ampek bukaan tangah jo duo bukaan lua tampak di foto muko. Bukaan lua katigo jo jandela ujuang sabalah lai masih pakiroan.',
    },
  },
  ornaments: {
    tag: 'UKIRAN',
    id: {
      title: 'Ukiran Minang',
      subtitle: 'Panel foto / rekonstruksi HD (AI)',
      category: 'PANEL RUJUKAN · INTERPRETASI DIGITAL',
      description:
        'Kayu di bawah gonjong serambi memuat satu deret petak tegak. Singkok ujung memuat tiga deret. Pilih HD atau foto untuk membandingkan isi petaknya di bawah cahaya yang sama.',
      evidence:
        'Susunan bidang merujuk foto Rhmtdns dan Detlef Langer. Mode foto memakai cuplikan serambi Rhmtdns dan panel Pemkot. Panel badan mengambil bidang foto Pemkot. Pada singkok, mode HD memakai sulur atlas AI. Nama motif singkok dan kedalaman alurnya belum terverifikasi.',
    },
    min: {
      title: 'Ukiran Minang',
      subtitle: 'Panel foto / rekonstruksi HD (AI)',
      category: 'PANEL RUJUAKAN · INTERPRETASI DIGITAL',
      description:
        'Mode HD mamakai interpretasi panel babantuan AI dari foto PDIKM. Mode foto ado untuak pambandiang. Namo jo katepatan motif alun dipariso ahli budaya.',
      evidence:
        'Susunan bidang marujuak foto Rhmtdns jo Detlef Langer. Mode foto mamakai cuplikan surambi Rhmtdns jo panel Pemkot Padang Panjang. Panel badan mamakai foto Pemkot. Singkok HD mamakai atlas AI.',
    },
  },
  interior: {
    tag: 'PUSTAKA',
    id: {
      title: 'Ruang Dalam PDIKM',
      subtitle: 'Galeri & Pustaka Budaya',
      category: 'INTERIOR DOKUMENTASI · TIKAR ROTAN & PLAFON BAMBU',
      description:
        'Aula pamer berlantai tikar rotan dan berplafon anyaman bambu miring, memuat balok pengikat tiang berukir, meja tamu, panel informasi model, etalase kaca, foto referensi PDIKM, dan lampu gantung. Isi koleksi tidak direkonstruksi sebagai artefak asli.',
      evidence:
        'Merujuk foto Inside the PDIKM.JPG (CC BY-SA 3.0). Tata letak perabot dan jalur masuk diadaptasi untuk navigasi; bukan denah terukur.',
    },
    min: {
      title: 'Ruang Dalam PDIKM',
      subtitle: 'Ruang Pamer & Pustaka Adat',
      category: 'RUANG DALAM · LAPIK ROTAN & LOTENG BAMBU',
      description:
        'Ruang pamer balantai lapik rotan jo loteng anyaman bambu miriang, mamuek balok pangikek tonggak baukia, meja tamu, panel informasi model, lamari kaco, foto rujuakan PDIKM, jo lampu gantuang. Isi koleksi bukan salinan artefak asli.',
      evidence:
        'Marujuak foto Inside the PDIKM.JPG (CC BY-SA 3.0). Susunan parabot di lua jangkauan foto disusun sacaro simetris.',
    },
  },
  rangkiang: {
    tag: 'LUMBUNG',
    id: {
      title: 'Rangkiang (Lumbung)',
      subtitle: 'Empat Lumbung Padi Halaman Depan',
      category: 'BANGUNAN PENDUKUNG · LUMBUNG ADAT',
      description:
        'Empat bangunan rangkiang berdiri simetris di kiri dan kanan jalan masuk halaman depan. Masing-masing bertumpu pada empat tiang kayu di atas umpak batu dengan kolong terbuka, badan miring keluar berpanel vertikal hitam-putih, singkok berukir, serta atap gonjong berpuncak ganda.',
      evidence:
        'Bentuk atap gonjong ganda, badan belang vertikal hitam-putih, dan posisi berjajar di halaman depan mengacu pada foto dokumentasi rangkiang PDIKM Padang Panjang. Ukuran metrik dan jarak antarunit merupakan pendekatan proporsional.',
    },
    min: {
      title: 'Rangkiang (Lumbuang)',
      subtitle: 'Ampek Lumbuang Padi Halaman Muko',
      category: 'BANGUNAN PANDUKUANG · LUMBUANG ADAIK',
      description:
        'Ampek bangunan rangkiang tagak sajaja di kida jo suok jalan masuak halaman muko. Tiok rangkiang batumpu di ateh ampek tonggak kayu jo kolong tabukak, badan miriang kalua bapanel itam-putiah, singkok baukia, sarato atok gonjong bapuncak duo.',
      evidence:
        'Bantuak atok gonjong duo, badan balang itam-putiah, jo lataknyo di halaman muko marujuak foto dokumentasi rangkiang PDIKM Padang Panjang. Ukuran jo jaraknyo adolah pandakatan proporsional.',
    },
  },
} as const satisfies Record<string, PartEntry>;

export type PartId = keyof typeof partInfo;

export const uiText = {
  id: {
    brandSub: 'PUSAT DOKUMENTASI MINANGKABAU',
    langLabel: 'Baso Minang',
    referencesBtn: 'Sumber Foto',
    helpBtn: 'Panduan',
    kickerSub: 'ARSITEKTUR BAANJUANG · KOTO PILIANG',
    location: 'Padang Panjang · Sumatera Barat',
    introCopy:
      'Amati konstruksi atap gonjong, ragam ukiran kayu, serta tata ruang dalam Pusat Dokumentasi dan Informasi Kebudayaan Minangkabau.',
    partsHeading: 'Komponen Arsitektur',
    partsCount: '9 Elemen',
    defaultCategory: 'KAJIAN STRUKTUR & RUANG',
    defaultTitle: 'Pilih komponen pada model atau daftar di atas.',
    defaultDescription:
      'Setiap bagian menampilkan fungsi konstruksi, tata ruang adat, serta batas antara rujukan foto asli dan rekonstruksi prosedural.',
    defaultEvidence:
      'Rekonstruksi mengacu pada foto dokumentasi terbuka PDIKM Padang Panjang.',
    clearSelection: 'Lepas sorotan komponen',
    proverbTitle: 'Alam Takambang Jadi Guru',
    proverbSub: 'Falsafah rancang bangun Minangkabau',
    sceneStatusReady: 'MODEL 3D AKTIF',
    sceneStatusLoading: 'MENYUSUN GEOMETRI',
    views: {
      perspective: 'Perspektif ¾',
      front: 'Tampak Depan',
      side: 'Tampak Samping',
      back: 'Tampak Belakang · Asumsi',
      ukiran: 'Detail ukiran singkok serambi',
      interior: 'Ruang Dalam · Galeri PDIKM',
      kolong: 'Kolong · Bawah Rumah',
      walk: 'Jalan · Sudut Pandang Pengunjung',
    },
    viewButtons: {
      perspective: '¾',
      front: 'Depan',
      side: 'Samping',
      back: 'Belakang',
      ukiran: 'Ukiran',
      interior: 'Dalam',
      kolong: 'Kolong',
    },
    captionLeft: 'REKONSTRUKSI PROSEDURAL THREE.JS',
    assumptions: {
      default: 'Fasad dan proporsi mengacu pada foto dokumentasi PDIKM',
      back: 'Dinding belakang disederhanakan menjadi papan polos berdasarkan foto sudut belakang',
      interior: 'Ruang dalam mengacu pada foto Inside the PDIKM.JPG (CC BY-SA 3.0)',
      kolong: 'Kolong 2,0 m dan balok 0,15 m adalah asumsi desain, bukan hasil survei',
      walk: 'Tabrakan didekati kotak sejajar sumbu · badan 1,75 m · mata 1,64 m',
    },
    dayLabel: 'Siang',
    nightLabel: 'Malam',
    doorOpenLabel: 'Buka pintu',
    doorCloseLabel: 'Tutup pintu',
    cutawayOpenLabel: 'Buka atap',
    cutawayCloseLabel: 'Tutup atap',
    tourStartLabel: 'Tur kamera',
    tourStopLabel: 'Hentikan tur',
    walkStartLabel: 'Jalan',
    walkStopLabel: 'Selesai jalan',
    walkHint:
      'W A S D jalan · Shift lari · Tahan dan seret untuk melihat · Klik daun pintu atau E di dekat pintu untuk buka/tutup · Klik bagian rumah untuk detail · Esc keluar',
    walkDoorBlocked: 'Menyingkir dari ambang pintu dulu',
    walkDoorOpen: 'E · Buka pintu / klik daun pintu',
    walkDoorClose: 'E · Tutup pintu / klik daun pintu',
    walkDoorApproach: 'Dekati pintu (maks. 2,5 m), lalu klik daun pintu atau tekan E.',
    resetLabel: 'Reset',
    exposureLabel: 'Eksposur',
    gestureHint:
      'Geser untuk memutar kamera · Gulir untuk zoom · Klik bagian rumah untuk membaca detail · Tekan L untuk Baso Minang',
    helpCategory: 'NAVIGASI & KONTROL INTERAKTIF',
    helpTitle: 'Panduan Pengamatan Model 3D',
    helpItems: [
      ['Putar Kamera 360°', 'Geser dengan tombol kiri mouse atau satu jari pada layar sentuh.'],
      ['Perbesar & Perkecil', 'Gunakan roda gulir mouse, cubit dua jari, atau tombol + dan −.'],
      ['Geser Sumbu Pandang', 'Geser dengan tombol kanan mouse atau dua jari secara bersamaan.'],
      [
        'Eksplorasi Komponen & Interior',
        'Klik langsung bagian bangunan pada kanvas 3D atau pilih dari daftar kiri. Gunakan tombol Dalam atau Buka atap untuk meninjau ruang pamer PDIKM.',
      ],
      [
        'Mode Jalan',
        'Tekan J atau tombol Jalan untuk menjelajah sebagai pengunjung: W A S D untuk berjalan, Shift untuk berlari, tahan dan seret untuk melihat sekeliling. Klik pintu serambi untuk membuka atau menutupnya, klik bagian rumah untuk membaca detailnya. Esc atau tombol sudut pandang untuk kembali. Tersedia pada perangkat dengan papan ketik.',
      ],
      [
        'Pintasan Papan Ketik',
        'R: reset kamera · D: buka/tutup pintu · C: buka/tutup atap · I: kamera ruang dalam · J: mode jalan · N: siang/malam · T: tur otomatis · L: ganti bahasa ID/MIN · Esc: tutup dialog atau keluar dari mode jalan.',
      ],
    ],
    helpFooter:
      'Interaksi kamera manual akan menghentikan tur otomatis. Penggeser Eksposur mengatur kecerahan tone mapping ACES Filmic.',
    refCategory: 'DOKUMENTASI OBJEK TUNGGAL · SUMBER TERBUKA',
    refTitle: 'Rujukan Visual Rumah Gadang PDIKM',
    refIntro:
      'Seluruh geometri mengacu pada satu bangunan fisik yang sama: Rumah Gadang Pusat Dokumentasi dan Informasi Kebudayaan Minangkabau (PDIKM) di Kelurahan Silaing Bawah, Padang Panjang.',
    refDisclosure:
      'Siluet atap gonjong, fasad depan, ukiran serambi, dan ruang pamer dalam mengacu langsung pada foto di atas. Ukuran metrik presisi, fasad belakang, serta mekanisme ayun engsel pintu merupakan pendekatan prosedural.',
    refLink: 'Lihat dokumen atribusi dan lisensi lengkap (sources.md) ↗',
    refSourceLink: 'Wikimedia Commons ↗',
  },
  min: {
    brandSub: 'PUSTAKA BUDAYA MINANGKABAU',
    langLabel: 'Bahasa Indonesia',
    referencesBtn: 'Rujuakan Foto',
    helpBtn: 'Patunjuak',
    kickerSub: 'ARSITEKTUR BAANJUANG · LAREH KOTO PILIANG',
    location: 'Padang Panjang · Sumatera Barat',
    introCopy:
      'Caliak bantuak atok gonjong, ragam ukiran kayu, sarato susunan ruang dalam Pusek Dokumentasi jo Informasi Kabudayaan Minangkabau.',
    partsHeading: 'Bagian Bangunan Adat',
    partsCount: '9 Bagian',
    defaultCategory: 'KAJIAN BANTUAK & RUANG ADAT',
    defaultTitle: 'Piliahlah bagian rumah pado model atau daftar di ateh.',
    defaultDescription:
      'Tiok bagian manunjuakkan guno rangko bangunan, susunan ruang adat, sarato bateh antaro rujuakan foto asli jo rekonstruksi prosedural.',
    defaultEvidence:
      'Rekonstruksi marujuak pado foto dokumentasi tabukak PDIKM Padang Panjang.',
    clearSelection: 'Hapuih sorotan bagian',
    proverbTitle: 'Alam Takambang Jadi Guru',
    proverbSub: 'Pituah adaik rancang bangun Minangkabau',
    sceneStatusReady: 'MODEL 3D AKTIF',
    sceneStatusLoading: 'MANYUSUN RANGKO',
    views: {
      perspective: 'Suduik Pandang ¾',
      front: 'Tampak Muko',
      side: 'Tampak Sampiang',
      back: 'Tampak Balakang · Asumsi',
      ukiran: 'Ukia singkok surambi',
      interior: 'Ruang Dalam · Pustaka PDIKM',
      kolong: 'Kolong · Bawah Rumah',
      walk: 'Bajalan · Pandangan Pangunjuang',
    },
    viewButtons: {
      perspective: '¾',
      front: 'Muko',
      side: 'Sampiang',
      back: 'Balakang',
      ukiran: 'Ukia',
      interior: 'Dalam',
      kolong: 'Kolong',
    },
    captionLeft: 'REKONSTRUKSI PROSEDURAL THREE.JS',
    assumptions: {
      default: 'Fasad muko jo ukuran marujuak foto dokumentasi PDIKM',
      back: 'Dindiang balakang dimodelkan jo papan polos manuruik foto suduik balakang',
      interior: 'Ruang dalam marujuak foto Inside the PDIKM.JPG (CC BY-SA 3.0)',
      kolong: 'Kolong 2,0 m jo balok 0,15 m adolah asumsi rancangan, alun hasil ukua',
      walk: 'Tabrakan didakati kotak sajajar sumbu · badan 1,75 m · mato 1,64 m',
    },
    dayLabel: 'Siang',
    nightLabel: 'Malam',
    doorOpenLabel: 'Bukak pintu',
    doorCloseLabel: 'Tutuik pintu',
    cutawayOpenLabel: 'Bukak atok',
    cutawayCloseLabel: 'Tutuik atok',
    tourStartLabel: 'Putar kamera',
    tourStopLabel: 'Hentikan putaran',
    walkStartLabel: 'Bajalan',
    walkStopLabel: 'Baranti bajalan',
    walkHint:
      'W A S D bajalan · Shift balari · Tahan jo gesa untuak mancaliak · Klik daun pintu atau E di dakek pintu untuak bukak/tutuik · Klik bagian rumah untuak keterangan · Esc kalua',
    walkDoorBlocked: 'Manyisiahlah dari ambang pintu dulu',
    walkDoorOpen: 'E · Bukak pintu / klik daun pintu',
    walkDoorClose: 'E · Tutuik pintu / klik daun pintu',
    walkDoorApproach: 'Dakeki pintu (maks. 2,5 m), lalu klik daun pintu atau takan E.',
    resetLabel: 'Reset',
    exposureLabel: 'Cahayo',
    gestureHint:
      'Gesa untuak mamuta kamera · Gulia untuak zoom · Klik bagian rumah untuak mambaco keterangan · Takan L untuak Bahasa Indonesia',
    helpCategory: 'PATUNJUAK KONTROL & KAMERA',
    helpTitle: 'Caro Maninjau Model 3D Rumah Gadang',
    helpItems: [
      ['Puta Kamera 360°', 'Gesa jo tombol kida mouse atau satu jari di laya sentuah.'],
      ['Pagadang & Pakaciak', 'Gunokan roda gulia mouse, cubik duo jari, atau tombol + jo −.'],
      ['Gesa Arah Pandang', 'Gesa jo tombol suok mouse atau duo jari samo-samo.'],
      [
        'Pilia Bagian & Ruang Dalam',
        'Klik lansuang bagian rumah di kanvas 3D atau piliah dari daftar kida. Gunokan tombol Dalam atau Bukak atok untuak mancaliak ruang pamer PDIKM.',
      ],
      [
        'Mode Bajalan',
        'Takan J atau tombol Bajalan untuak manjalajahi rumah sarupo pangunjuang: W A S D untuak bajalan, Shift untuak balari, tahan jo gesa untuak mancaliak sakaliliang. Klik pintu surambi untuak mambukak atau manutuiknyo, klik bagian rumah untuak mambaco keterangannyo. Esc atau tombol suduik pandang untuak baliak. Tasadio di parangkek nan ado papan ketik.',
      ],
      [
        'Tombol Papan Ketik',
        'R: reset kamera · D: bukak/tutuik pintu · C: bukak/tutuik atok · I: kamera ruang dalam · J: mode bajalan · N: siang/malam · T: putar otomatis · L: ganti bahaso ID/MIN · Esc: tutuik jandela atau kalua dari mode bajalan.',
      ],
    ],
    helpFooter:
      'Garak kamera manual akan maantikan putaran otomatis. Panggeser Cahayo maatuakan tarang tone mapping ACES Filmic.',
    refCategory: 'DOKUMENTASI SATU BANGUNAN · SUMBER TABUKAK',
    refTitle: 'Rujuakan Foto Rumah Gadang PDIKM',
    refIntro:
      'Sadonyo bantuak 3D marujuak pado satu bangunan fisik nan samo: Rumah Gadang Pusek Dokumentasi jo Informasi Kabudayaan Minangkabau (PDIKM) di Silaing Bawah, Padang Panjang.',
    refDisclosure:
      'Siluet atok gonjong, fasad muko, ukiran surambi, jo ruang pamer dalam manuruik foto di ateh. Ukuran metrik, dindiang balakang, sarato engsel pintu adolah pandakatan prosedural.',
    refLink: 'Caliak dokumen sumber jo lisensi langkok (sources.md) ↗',
    refSourceLink: 'Wikimedia Commons ↗',
  },
} as const;
