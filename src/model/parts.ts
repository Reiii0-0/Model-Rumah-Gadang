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

const museumEvidence = {
	id: 'Model 3D ini merupakan representasi edukatif, bukan reproduksi terukur dari koleksi PDIKM yang telah diverifikasi. Detail bentuk, bahan, dan asal objek fisik dapat berbeda.',
	min: 'Model 3D iko adolah gambaran edukatif, bukan salinan nan alah diverifikasi dari koleksi PDIKM. Rupo, bahan, jo asal bendonyo bisa babedo.',
} as const;

function museumEntry(
	tag: string,
	id: Omit<PartTranslation, 'evidence'>,
	min: Omit<PartTranslation, 'evidence'>
): PartEntry {
	return {
		tag,
		id: {
			...id,
			evidence: museumEvidence.id,
		},
		min: {
			...min,
			evidence: museumEvidence.min,
		},
	};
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
	museumSongket: museumEntry(
		'TENUN',
		{
			title: 'Songket Minangkabau',
			subtitle: 'Kain Tenun Tradisional',
			category: 'TEKSTIL ADAT',
			description: 'Kain tenun tradisional dengan motif hias yang dapat menggunakan benang emas. Songket menjadi bagian dari busana adat dan dikenakan dalam berbagai kesempatan penting, termasuk upacara dan perayaan.',
		},
		{
			title: 'Songket Minangkabau',
			subtitle: 'Kain Tenun Adaik',
			category: 'KAIN TRADISIONAL',
			description: 'Kain tenun adaik nan mamakai ragam motif hias, kadang-kadang jo benang ameh. Songket dipakai dalam pakaian adaik, terutama pado upacara jo perayaan penting.',
		}
	),

	museumSuntiang: museumEntry(
		'SUNTIANG',
		{
			title: 'Suntiang Pengantin',
			subtitle: 'Hiasan Kepala Pengantin',
			category: 'BUSANA PERNIKAHAN ADAT',
			description: 'Hiasan kepala berornamen yang dikenakan pengantin perempuan dalam sejumlah tradisi pernikahan Minangkabau. Bentuk dan susunan suntiang dapat berbeda menurut daerah serta adat setempat.',
		},
		{
			title: 'Suntiang Pangantin',
			subtitle: 'Hiasan Kapalo Pangantin',
			category: 'PAKAIAN KAWIN ADAIK',
			description: 'Hiasan kapalo nan dipakai pangantin padusi dalam tradisi perkawinan Minangkabau. Bantuak jo susunan suntiang bisa babedo manuruik daerah jo adaik nagari.',
		}
	),

	museumJewelry: museumEntry(
		'PERHIASAN',
		{
			title: 'Perhiasan Adat',
			subtitle: 'Gelang dan Kalung',
			category: 'AKSESORI BUSANA ADAT',
			description: 'Gelang dan kalung merupakan bagian dari perlengkapan busana adat. Perhiasan dapat menunjukkan keindahan, keterampilan kerajinan logam, serta kekayaan ragam pakaian tradisional.',
		},
		{
			title: 'Parhiasan Adaik',
			subtitle: 'Gelang jo Kaluang',
			category: 'AKSESORI PAKAIAN ADAIK',
			description: 'Gelang jo kaluang manjadi bagian dari pakaian adaik. Parhiasan iko manunjuakkan kaindahan jo kapandaian karajinan logam dalam tradisi pakaian Minangkabau.',
		}
	),

	museumKeris: museumEntry(
		'KERIS',
		{
			title: 'Keris',
			subtitle: 'Senjata Tradisional',
			category: 'SENJATA DAN WARISAN SEJARAH',
			description: 'Senjata tikam tradisional yang memiliki bentuk bilah dan hulu khas. Keris dapat berkaitan dengan sejarah, identitas, dan perlengkapan adat di berbagai wilayah Nusantara.',
		},
		{
			title: 'Karih',
			subtitle: 'Sanjato Tradisional',
			category: 'SENJATO JO WARISAN SEJARAH',
			description: 'Sanjato tikam tradisional nan punyo bilah jo hulu nan khas. Karih bisa dikaitkan jo sejarah, identitas, sarato perlengkapan adaik di wilayah Nusantara.',
		}
	),

	museumKlewang: museumEntry(
		'KLEWANG',
		{
			title: 'Klewang',
			subtitle: 'Pedang Tradisional',
			category: 'SENJATA TRADISIONAL',
			description: 'Senjata berbentuk pedang yang ditampilkan sebagai bagian dari pengenalan sejarah persenjataan tradisional. Bentuk model ini merupakan penyederhanaan untuk kebutuhan pameran digital.',
		},
		{
			title: 'Klewang',
			subtitle: 'Pedang Tradisional',
			category: 'SENJATO TRADISIONAL',
			description: 'Sanjato bantuak pedang nan ditampilkan untuak mangenalkan sejarah sanjato tradisional. Bantuak model iko disederhanakan untuak pameran digital.',
		}
	),

	museumTalempong: museumEntry(
		'TALEMPONG',
		{
			title: 'Talempong',
			subtitle: 'Alat Musik Perkusi',
			category: 'KESENIAN MUSIK TRADISIONAL',
			description: 'Alat musik perkusi berbentuk gong kecil berpencu yang dimainkan dalam kelompok. Talempong hadir dalam berbagai kesenian dan pertunjukan tradisional Minangkabau.',
		},
		{
			title: 'Talempong',
			subtitle: 'Alat Musik Pukul',
			category: 'KESENIAN MUSIK TRADISIONAL',
			description: 'Alat musik pukua nan bantuak gong ketek bapencu. Talempong dimainkan basamo-samo dalam berbagai kesenian jo pertunjukan tradisional Minangkabau.',
		}
	),

	museumGandang: museumEntry(
		'GANDANG',
		{
			title: 'Gandang',
			subtitle: 'Gendang Tradisional',
			category: 'KESENIAN MUSIK TRADISIONAL',
			description: 'Alat musik tabuh yang menghasilkan irama dalam pertunjukan tradisional. Gandang digunakan dalam berbagai kelompok musik dan kesenian daerah.',
		},
		{
			title: 'Gandang',
			subtitle: 'Gandang Tradisional',
			category: 'KESENIAN MUSIK TRADISIONAL',
			description: 'Alat musik tabuh nan mangaluakan irama dalam pertunjukan tradisional. Gandang dipakai dalam berbagai kelompok musik jo kesenian daerah.',
		}
	),

	museumSaluang: museumEntry(
		'SALUANG',
		{
			title: 'Saluang',
			subtitle: 'Suling Bambu',
			category: 'KESENIAN MUSIK TRADISIONAL',
			description: 'Alat musik tiup tradisional yang dibuat dari bambu. Saluang dikenal sebagai salah satu instrumen dalam kesenian musik Minangkabau, termasuk tradisi dendang.',
		},
		{
			title: 'Saluang',
			subtitle: 'Suling Bambu',
			category: 'KESENIAN MUSIK TRADISIONAL',
			description: 'Alat musik tiup tradisional nan dibuek dari bambu. Saluang dikenal sebagai salah satu alat musik dalam kesenian Minangkabau, tamasuak tradisi dendang.',
		}
	),

	museumCarano: museumEntry(
		'CARANO',
		{
			title: 'Carano',
			subtitle: 'Wadah Sirih Pinang',
			category: 'ADAT DAN UPACARA',
			description: 'Wadah penyajian sirih pinang yang digunakan dalam konteks adat dan penyambutan. Carano berkaitan dengan tata penghormatan serta tata cara dalam pertemuan adat.',
		},
		{
			title: 'Carano',
			subtitle: 'Wadah Siriah Pinang',
			category: 'ADAik JO UPACARA',
			description: 'Wadah untuak manyajikan siriah pinang dalam acara adaik jo panyambutan. Carano bakaitan jo caro mamuliakan tamu dalam partamuan adaik.',
		}
	),

	museumSirihPinang: museumEntry(
		'SIRIH',
		{
			title: 'Sirih Pinang',
			subtitle: 'Perlengkapan Penyambutan',
			category: 'TRADISI DAN KERAMAHTAMAHAN',
			description: 'Daun sirih dan bahan pelengkapnya merupakan bagian dari tradisi penyambutan dan sejumlah prosesi adat. Penyajiannya mencerminkan penghormatan kepada tamu.',
		},
		{
			title: 'Siriah Pinang',
			subtitle: 'Pakalengkapan Panyambutan',
			category: 'TRADISI JO KARAMAHAN',
			description: 'Daun siriah jo bahan palengkapnyo manjadi bagian dari tradisi manyambuik tamu jo babarapo prosesi adaik. Sajian iko manunjuakkan sikap mamuliakan tamu.',
		}
	),

	museumRumahGadang: museumEntry(
		'RUMAH',
		{
			title: 'Miniatur Rumah Gadang',
			subtitle: 'Arsitektur Rumah Adat',
			category: 'ARSITEKTUR MINANGKABAU',
			description: 'Miniatur yang memperlihatkan bentuk umum Rumah Gadang, termasuk atap bergonjong dan badan rumah yang ditinggikan. Rumah Gadang merupakan pusat kehidupan keluarga dan adat dalam masyarakat Minangkabau.',
		},
		{
			title: 'Miniatur Rumah Gadang',
			subtitle: 'Bantuak Rumah Adaik',
			category: 'ARSITEKTUR MINANGKABAU',
			description: 'Miniatur nan manunjuakkan bantuak umum Rumah Gadang, tamasuak atok bagonjong jo badan rumah nan ditinggikan. Rumah Gadang manjadi pusat kahidupan kaluarga jo adaik Minangkabau.',
		}
	),

	museumTambo: museumEntry(
		'TAMBO',
		{
			title: 'Tambo Minangkabau',
			subtitle: 'Naskah Sejarah dan Tradisi',
			category: 'SASTRA DAN PENGETAHUAN ADAT',
			description: 'Tambo merupakan tradisi narasi sejarah dan asal-usul Minangkabau yang diwariskan melalui tuturan maupun naskah. Isinya berkaitan dengan ingatan kolektif, silsilah, dan adat.',
		},
		{
			title: 'Tambo Minangkabau',
			subtitle: 'Naskah Sejarah jo Tradisi',
			category: 'SASTRA JO PANGATAHUAN ADAIK',
			description: 'Tambo adolah tradisi carito sejarah jo asal-usua Minangkabau nan diwariskan lewat tuturan atau naskah. Isinyo bakaitan jo ingatan basamo, silsilah, jo adaik.',
		}
	),

	museumCookingPot: museumEntry(
		'PERIUK',
		{
			title: 'Periuk Tradisional',
			subtitle: 'Peralatan Memasak',
			category: 'KEHIDUPAN SEHARI-HARI',
			description: 'Wadah memasak yang mewakili peralatan dapur tradisional. Peralatan semacam ini memperlihatkan hubungan antara bahan pangan, teknik memasak, dan kehidupan rumah tangga.',
		},
		{
			title: 'Pariuak Tradisional',
			subtitle: 'Pakalengkapan Masak',
			category: 'KAHIDUPAN SAHARI-HARI',
			description: 'Wadah untuak memasak nan mewakili pakalengkapan dapur tradisional. Benda iko manunjuakkan hubungan antaro bahan pangan, caro memasak, jo kahidupan rumah tanggo.',
		}
	),

	museumCookingPaddle: museumEntry(
		'PENGADUK',
		{
			title: 'Pengaduk Kayu',
			subtitle: 'Peralatan Dapur',
			category: 'KERAJINAN DAN KEHIDUPAN HARIAN',
			description: 'Alat kayu sederhana untuk mengaduk bahan makanan selama proses memasak. Bentuk dan ukurannya dapat berbeda sesuai fungsi dan kebiasaan dapur.',
		},
		{
			title: 'Pangaduk Kayu',
			subtitle: 'Pakalengkapan Dapur',
			category: 'KERAJINAN JO KAHIDUPAN SAHARIAN',
			description: 'Alat kayu sederhana untuak mangaduk bahan makanan salamo memasak. Bantuak jo ukurannyo bisa babedo manuruik guno jo kabiasaan dapur.',
		}
	),

	museumWeavingLoom: museumEntry(
		'TENUN',
		{
			title: 'Alat Tenun',
			subtitle: 'Perlengkapan Pembuatan Kain',
			category: 'KERAJINAN TEKSTIL',
			description: 'Peralatan yang digunakan dalam proses menyusun benang menjadi kain. Alat tenun membantu menjelaskan keterampilan dan proses panjang di balik pembuatan kain tradisional seperti songket.',
		},
		{
			title: 'Alat Tenun',
			subtitle: 'Pakalengkapan Mambuek Kain',
			category: 'KERAJINAN KAIN',
			description: 'Pakalengkapan untuak manyusun banang manjadi kain. Alat tenun manunjuakkan kapandaian jo proses panjang dalam mambuek kain tradisional sarupo songket.',
		}
	),

	museumSpices: museumEntry(
		'BUMBU',
		{
			title: 'Rempah dan Bumbu',
			subtitle: 'Bahan Masakan Tradisional',
			category: 'KULINER MINANGKABAU',
			description: 'Kumpulan bahan masakan yang mewakili kekayaan rempah dalam tradisi kuliner Minangkabau. Beragam bumbu digunakan dalam hidangan seperti rendang dan masakan adat lainnya.',
		},
		{
			title: 'Rampi jo Bumbu',
			subtitle: 'Bahan Masakan Tradisional',
			category: 'KULINER MINANGKABAU',
			description: 'Kumpulan bahan masakan nan mewakili kayaan rampi dalam kuliner Minangkabau. Babarapo bumbu dipakai dalam masakan sarupo randang jo hidangan adaik lainnyo.',
		}
	),
} as const satisfies Record<string, PartEntry>;

export type PartId = keyof typeof partInfo;

export const uiText = {
	id: {
		brandSub: 'PUSAT DOKUMENTASI MINANGKABAU',
		langLabel: 'Baso Minang',
		referencesBtn: 'Sumber Foto',
		helpBtn: 'Panduan',
		location: 'Padang Panjang · Sumatera Barat',
		introCopy:
			'Amati konstruksi atap gonjong, ragam ukiran kayu, serta tata ruang dalam Pusat Dokumentasi dan Informasi Kebudayaan Minangkabau.',
		tabArchitecture: 'Arsitektur',
		tabMuseum: 'Koleksi museum',
		partListLabel: 'Daftar komponen',
		focusTitle: 'Orbit: sorot komponen dan arahkan kamera ke sana',
		infoTitle: 'Jalan: tampilkan keterangan tanpa memindahkan posisi Anda',
		sidebarCollapse: 'Lipat panel samping',
		sidebarExpand: 'Buka panel samping',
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
			masuk: 'Masuk · Serambi',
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
			masuk: 'Masuk',
		},
		modeGroup: 'Mode tampilan',
		modeOrbit: 'Orbit',
		modeWalk: 'Jalan',
		modeOrbitTitle: 'Orbit: putar kamera mengelilingi rumah',
		modeWalkTitle: 'Jalan: jelajahi sebagai pengunjung (J)',
		zones: {
			halaman: 'Halaman',
			halamanDepan: 'Halaman depan',
			serambi: 'Serambi',
			aula: 'Aula',
			anjuang: 'Anjuang',
			kolong: 'Kolong',
		},
		timeTitle: 'Waktu',
		timeSlider: 'Waktu (00–24 jam)',
		timePresetGroup: 'Waktu cepat',
		timePresets: { 7: 'Pagi', 12: 'Siang', 17.75: 'Senja', 20: 'Malam' },
		cycleStart: '▶ Siklus',
		cycleStop: '⏸ Siklus',
		cycleTitle: 'Siklus matahari–bulan (4 menit)',
		lampTitle: 'Lampu',
		lampAuto: 'Otomatis',
		lampAutoTitle: 'Menyala dari senja sampai malam',
		lampIndoor: 'Dalam',
		lampOutdoor: 'Luar',
		lampNames: { gantung: 'Gantung', tabung: 'Tabung', taman: 'Taman', jalan: 'Jalan' },
		settingsLabel: 'Pengaturan',
		textureHd: 'Detail HD / foto',
		textureStatusHd: 'Badan dari foto Pemkot. Sulur singkok HD dibantu AI.',
		textureStatusBasic: 'Cuplikan foto PDIKM',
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
		walkHint: [
			{ keys: ['W', 'A', 'S', 'D'], text: 'bergerak' },
			{ keys: ['Shift'], text: 'lari' },
			{ keys: [], text: 'Tahan + seret: lihat' },
			{ keys: ['Klik', 'E'], text: 'pintu' },
			{ keys: ['Esc'], text: 'kembali ke orbit' },
		],
		walkDoorBlocked: 'Menyingkir dari ambang pintu dulu',
		walkDoorOpen: 'E · Buka pintu / klik daun pintu',
		walkDoorClose: 'E · Tutup pintu / klik daun pintu',
		walkDoorApproach: 'Dekati pintu (maks. 2,5 m), lalu klik daun pintu atau tekan E.',
		resetLabel: 'Reset',
		exposureLabel: 'Eksposur',
		gestureHint: [
			{ keys: ['Seret'], text: 'putar' },
			{ keys: ['Klik kanan'], text: 'geser' },
			{ keys: ['Gulir'], text: 'zoom' },
			{ keys: ['Klik'], text: 'bagian rumah: detail' },
			{ keys: ['J'], text: 'mode jalan' },
			{ keys: ['L'], text: 'bahasa' },
		],
		gestureHintShort: [
			{ keys: ['Seret'], text: 'putar' },
			{ keys: ['Cubit'], text: 'zoom' },
			{ keys: ['Ketuk'], text: 'detail' },
		],
		toolsLabel: 'TAMPILAN',
		dimensions: 'Ukuran model (dari konstanta layout.ts): denah {L} × {D} m, lantai {F} m di atas tanah, puncak gonjong sekitar {P} m. Tinggi adalah estimasi visual, bukan hasil survei lapangan.',
		helpCategory: 'NAVIGASI & KONTROL INTERAKTIF',
		helpTitle: 'Panduan Pengamatan Model 3D',
		helpItems: [
			['Mode Orbit', 'Seret untuk memutar kamera, klik kanan lalu seret untuk menggeser, gulir atau cubit dua jari untuk zoom (tombol + dan − juga bisa). Pilih sudut pandang di kanan atas, termasuk Masuk untuk berdiri di serambi menghadap pintu.'],
			['Komponen & Koleksi', 'Klik bagian rumah pada model atau pilih dari tab Arsitektur / Koleksi museum di kiri. Di mode Orbit, tombol daftar (ikon bidik) juga mengarahkan kamera ke komponen; di mode Jalan (ikon ⓘ) hanya keterangannya yang tampil. Panel kiri bisa dilipat dengan tombol ⟨.'],
			['Mode Jalan', 'Tekan J atau tombol Jalan di kiri atas. W A S D bergerak · Shift lari · tahan dan seret untuk melihat · klik daun pintu atau tekan E di dekat pintu · klik bagian rumah untuk detail · Esc kembali ke orbit. Khusus perangkat dengan papan ketik dan mouse.'],
			['Waktu & Lampu', 'Geser waktu atau pilih Pagi, Siang, Senja, Malam; ▶ Siklus memutar satu hari dalam 4 menit. Lampu Otomatis menyala dari senja sampai malam. Menekan tombol lampu mana pun beralih ke kendali manual per kelompok (Dalam: gantung, tabung · Luar: taman, jalan).'],
			['Pintasan Papan Ketik', 'J: mode jalan · Esc: kembali ke orbit, tutup dialog, atau lepas sorotan · R: reset kamera · D: buka/tutup pintu · C: buka/tutup atap · I: kamera ruang dalam · N: siang ↔ malam · T: tur kamera · L: ganti bahasa ID/MIN.'],
		],
		helpFooter:
			'Interaksi kamera manual menghentikan tur otomatis. Detail HD/foto dan Eksposur (kecerahan tone mapping ACES Filmic) ada di menu Pengaturan ⚙ pada toolbar.',
		walkTouchOnly: 'khusus desktop',
		walkTouchTitle: 'Mode jalan memerlukan papan ketik dan mouse',
		panelFold: 'Buka atau tutup panel',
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
		location: 'Padang Panjang · Sumatera Barat',
		introCopy:
			'Caliak bantuak atok gonjong, ragam ukiran kayu, sarato susunan ruang dalam Pusek Dokumentasi jo Informasi Kabudayaan Minangkabau.',
		tabArchitecture: 'Arsitektur',
		tabMuseum: 'Koleksi museum',
		partListLabel: 'Daftar bagian',
		focusTitle: 'Orbit: soroti bagian jo arahan kamera ka sinan',
		infoTitle: 'Bajalan: tampilkan keterangan tanpa mamindahan posisi',
		sidebarCollapse: 'Lipek panel sampiang',
		sidebarExpand: 'Bukak panel sampiang',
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
			masuk: 'Masuak · Surambi',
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
			masuk: 'Masuak',
		},
		modeGroup: 'Mode tampilan',
		modeOrbit: 'Orbit',
		modeWalk: 'Bajalan',
		modeOrbitTitle: 'Orbit: putar kamera kaliliang rumah',
		modeWalkTitle: 'Bajalan: jalajahi sarupo pangunjuang (J)',
		zones: {
			halaman: 'Halaman',
			halamanDepan: 'Halaman muko',
			serambi: 'Surambi',
			aula: 'Ruang tangah',
			anjuang: 'Anjuang',
			kolong: 'Kolong',
		},
		timeTitle: 'Wakatu',
		timeSlider: 'Wakatu (00–24 jam)',
		timePresetGroup: 'Wakatu capek',
		timePresets: { 7: 'Pagi', 12: 'Siang', 17.75: 'Sanjo', 20: 'Malam' },
		cycleStart: '▶ Siklus',
		cycleStop: '⏸ Siklus',
		cycleTitle: 'Siklus matohari–bulan (4 menit)',
		lampTitle: 'Lampu',
		lampAuto: 'Otomatis',
		lampAutoTitle: 'Iduik dari sanjo sampai malam',
		lampIndoor: 'Dalam',
		lampOutdoor: 'Lua',
		lampNames: { gantung: 'Gantuang', tabung: 'Tabuang', taman: 'Taman', jalan: 'Jalan' },
		settingsLabel: 'Pangaturan',
		textureHd: 'Detail HD / foto',
		textureStatusHd: 'Badan mamakai foto Pemkot. Sulur singkok HD dibantu AI.',
		textureStatusBasic: 'Potongan foto PDIKM',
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
		walkHint: [
			{ keys: ['W', 'A', 'S', 'D'], text: 'bajalan' },
			{ keys: ['Shift'], text: 'balari' },
			{ keys: [], text: 'Tahan + gesa: caliak' },
			{ keys: ['Klik', 'E'], text: 'pintu' },
			{ keys: ['Esc'], text: 'baliak ka orbit' },
		],
		walkDoorBlocked: 'Manyisiahlah dari ambang pintu dulu',
		walkDoorOpen: 'E · Bukak pintu / klik daun pintu',
		walkDoorClose: 'E · Tutuik pintu / klik daun pintu',
		walkDoorApproach: 'Dakeki pintu (maks. 2,5 m), lalu klik daun pintu atau takan E.',
		resetLabel: 'Reset',
		exposureLabel: 'Cahayo',
		gestureHint: [
			{ keys: ['Gesa'], text: 'puta' },
			{ keys: ['Klik suok'], text: 'gesa' },
			{ keys: ['Gulia'], text: 'zoom' },
			{ keys: ['Klik'], text: 'bagian rumah: keterangan' },
			{ keys: ['J'], text: 'mode bajalan' },
			{ keys: ['L'], text: 'bahaso' },
		],
		gestureHintShort: [
			{ keys: ['Gesa'], text: 'puta' },
			{ keys: ['Cubik'], text: 'zoom' },
			{ keys: ['Ketuak'], text: 'keterangan' },
		],
		toolsLabel: 'TAMPILAN',
		dimensions: 'Ukuran model (dari konstanta layout.ts): denah {L} × {D} m, lantai {F} m di ateh tanah, puncak gonjong sakitar {P} m. Tinggi adolah pakiroan, alun hasil ukua di lapangan.',
		helpCategory: 'PATUNJUAK KONTROL & KAMERA',
		helpTitle: 'Caro Maninjau Model 3D Rumah Gadang',
		helpItems: [
			['Mode Orbit', 'Gesa untuak mamuta kamera, klik suok lalu gesa untuak manggeser, gulia atau cubik duo jari untuak zoom (tombol + jo − bisa juo). Piliah suduik pandang di suok ateh, tamasuak Masuak untuak tagak di surambi mahadok pintu.'],
			['Bagian & Koleksi', 'Klik bagian rumah di model atau piliah dari tab Arsitektur / Koleksi museum di kida. Di mode Orbit, tombol daftar (ikon bidik) juo maarahan kamera ka bagian tu; di mode Bajalan (ikon ⓘ) hanyo keterangannyo nan tampil. Panel kida bisa dilipek jo tombol ⟨.'],
			['Mode Bajalan', 'Takan J atau tombol Bajalan di kida ateh. W A S D bajalan · Shift balari · tahan jo gesa untuak mancaliak · klik daun pintu atau takan E di dakek pintu · klik bagian rumah untuak keterangan · Esc baliak ka orbit. Khusus parangkek nan ado papan ketik jo mouse.'],
			['Wakatu & Lampu', 'Gesa wakatu atau piliah Pagi, Siang, Sanjo, Malam; ▶ Siklus mamutar sahari dalam 4 menit. Lampu Otomatis iduik dari sanjo sampai malam. Manakan tombol lampu ma sajo baraliah ka kandali manual per kalompok (Dalam: gantuang, tabuang · Lua: taman, jalan).'],
			['Tombol Papan Ketik', 'J: mode bajalan · Esc: baliak ka orbit, tutuik jandela, atau hapuih sorotan · R: reset kamera · D: bukak/tutuik pintu · C: bukak/tutuik atok · I: kamera ruang dalam · N: siang ↔ malam · T: putar kamera · L: ganti bahaso ID/MIN.'],
		],
		helpFooter:
			'Garak kamera manual maantikan putaran otomatis. Detail HD/foto jo Cahayo (tarang tone mapping ACES Filmic) ado di menu Pangaturan ⚙ di toolbar.',
		walkTouchOnly: 'khusus desktop',
		walkTouchTitle: 'Mode bajalan paralu papan ketik jo mouse',
		panelFold: 'Bukak atau tutuik panel',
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