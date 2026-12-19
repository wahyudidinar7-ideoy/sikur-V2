import { GoogleGenAI } from '@google/genai';
import { RpphItem, ClassType, SemesterType, AssessmentRecord, Student, RaportNarrative, AssessmentRating } from '../types';
import { getDefaultPidForRpph } from './pidHelper';

export interface GenerateRpphParams {
  kelompok: ClassType;
  semester: SemesterType;
  mingguKe: number;
  hari: string;
  tanggal: string;
  tema: string;
  subTema: string;
  subSubTema: string;
}

// Preset library for instant offline generation
const THEME_PRESETS: Record<string, {
  tujuan: string[];
  pembuka: { salam: string; apersepsi: string; gerak: string };
  kegiatan: {
    nama: string;
    area: 'Main Balok' | 'Main Peran' | 'Main Sensorimotor' | 'Main Seni & Kreativitas' | 'Literasi & STEAM';
    alatBahan: string;
    langkah: string;
    tujuan: string;
    asesmen: string;
  }[];
  penutup: { refleksi: string; pesan: string; besok: string };
}> = {
  'binatang': {
    tujuan: [
      'Menyayangi binatang sebagai makhluk hidup ciptaan Tuhan',
      'Mengenal ciri fisik, makanan, dan habitat binatang',
      'Mengembangkan motorik halus melalui kreasi seni bertema hewan',
      'Melatih kerja sama dan kesabaran saat bermain sentra balok dan peran'
    ],
    pembuka: {
      salam: 'Penyambutan ramah anak 5S, berbaris tertib, membaca doa sebelum belajar dan surat pendek pilihan.',
      apersepsi: 'Tebak suara binatang di kotak misteri dan mendengarkan dongeng interaktif fabel binatang cerdik.',
      gerak: 'Senam kelinci melompat dan menirukan kepakan sayap burung dengan iringan musik riang.'
    },
    kegiatan: [
      {
        nama: 'Rancang Bangun Miniatur Kebun Binatang Ceria',
        area: 'Main Balok',
        alatBahan: 'Balok kayu aneka geometri, miniatur hewan karet, rumput flanel, pagar mainan',
        langkah: 'Anak merancang zona hewan jinak dan hewan buas, membuat kandang bersekat, dan memasang gerbang masuk.',
        tujuan: 'Mengembangkan nalar spasial, klasifikasi, dan kerja sama gotong royong.',
        asesmen: 'Ceklis STEAM & Hasil Karya Rancang Bangun'
      },
      {
        nama: 'Bermain Peran Dokter Hewan & Klinik Satwa',
        area: 'Main Peran',
        alatBahan: 'Jas putih dokter cilik, stetoskop mainan, perban kain, botol obat mainan, buku pasien',
        langkah: 'Anak bergantian menjadi dokter yang memeriksa boneka hewan sakit dan pemilik yang menyayangi hewan.',
        tujuan: 'Melatih empati sosial emosional, komunikasi verbal, dan kosakata baru.',
        asesmen: 'Catatan Anekdot Sikap Empati'
      },
      {
        nama: 'Sensori Berburu Jejak & Menghitung Ikan di Pasir Kinetik',
        area: 'Main Sensorimotor',
        alatBahan: 'Baki baki pasir kinetik, stempel jejak kaki hewan, miniatur ikan, capit makanan anak',
        langkah: 'Anak mencap jejak kaki di pasir, menjepit ikan tersembunyi, dan mengelompokkannya sesuai angka tantangan 1-5.',
        tujuan: 'Kekuatan jemari pincer-grasp dan konsep pra-matematika membilang.',
        asesmen: 'Ceklis Keterampilan Motorik & Literasi STEAM'
      },
      {
        nama: 'Kolase Sayap Kupu-kupu dari Daun Kering Loose Parts',
        area: 'Main Seni & Kreativitas',
        alatBahan: 'Pola gambar kupu-kupu, daun kering aneka ukuran, lem kertas, krayon pastel',
        langkah: 'Anak memilih daun kering di halaman, menyusun simetri sayap kupu-kupu, dan menempelnya dengan rapi.',
        tujuan: 'Kreativitas seni visual dan penghargaan terhadap material alam ciptaan Tuhan.',
        asesmen: 'Hasil Karya Seni'
      }
    ],
    penutup: {
      refleksi: 'Recalling lingkaran: anak menceritakan hewan favoritnya dan bagian bermain yang paling menyenangkan.',
      pesan: 'Pesan moral: Selalu memberi makan dan tidak menyakiti hewan peliharaan di rumah.',
      besok: 'Info esok hari: Mengenal hewan laut dan membawa kerang hias jika punya.'
    }
  },
  'tanaman': {
    tujuan: [
      'Bersyukur kepada Tuhan atas tanaman buah, sayur, dan bunga yang bermanfaat',
      'Mengenal bagian tanaman (akar, batang, daun, bunga, buah) melalui pengamatan langsung',
      'Praktik merawat tanaman dengan menyiram dan menyiangi gulma',
      'Melatih estetika seni dengan memanfaatkan pewarna alami dan cap sayuran'
    ],
    pembuka: {
      salam: 'Senyum, sapa, salam, doa belajar, dan membaca selawat/doa kesehatan.',
      apersepsi: 'Mengamati tanaman hidup yang dibawa guru ke kelas dan meraba tekstur daun kasar dan halus.',
      gerak: 'Gerak lagu "Lihat Kebunku Penuh dengan Bunga" dengan gerakan melambai seperti pohon tertiup angin.'
    },
    kegiatan: [
      {
        nama: 'Eksperimen Menanam Biji Kecambah di Kapas Basah',
        area: 'Literasi & STEAM',
        alatBahan: 'Gelas transparan, kapas basah, biji kacang hijau, semprotan air mini',
        langkah: 'Anak menata kapas lembap di dasar gelas, menaruh 5 butir biji, memberi label nama, dan menyemprotkan air.',
        tujuan: 'Menumbuhkan daya nalar ilmiah, observasi perubahan, dan tanggung jawab.',
        asesmen: 'Catatan Anekdot Sikap Ilmiah'
      },
      {
        nama: 'Mengecap Motif Bunga dengan Batang Sayur Sawi & Belimbing',
        area: 'Main Seni & Kreativitas',
        alatBahan: 'Potongan batang sawi, belimbing iris bintang, cat air warna-warni, kertas gambar tebal',
        langkah: 'Mencelupkan penampang potongan sawi ke cat warna, lalu menekannya di kertas hingga membentuk kuntum mawar.',
        tujuan: 'Koordinasi motorik halus dan eksplorasi pola cetak alami.',
        asesmen: 'Hasil Karya Seni Visual'
      },
      {
        nama: 'Bermain Peran Pasar Buah & Toko Jus Segar',
        area: 'Main Peran',
        alatBahan: 'Replika aneka buah plastik, timbangan mainan, keranjang belanja, uang kertas mainan',
        langkah: 'Anak bergantian menjadi penjual buah ramah dan pembeli yang memilih buah segar serta menimbangnya.',
        tujuan: 'Literasi numerasi (menimbang, menghitung uang) dan keterampilan interaksi sosial.',
        asesmen: 'Catatan Anekdot Bahasa & Sosial Emosional'
      },
      {
        nama: 'Rancang Bangun Rumah Kaca & Taman Bunga Sekolah',
        area: 'Main Balok',
        alatBahan: 'Balok transparan mika, balok kayu natural, miniatur bunga plastik, stik es krim',
        langkah: 'Menyusun balok menjadi bangunan pembibitan tanaman bertingkat dengan pagar bunga warna-warni.',
        tujuan: 'Konsep keseimbangan dan kreativitas rancang bangun arsitektur.',
        asesmen: 'Hasil Karya Konstruksi'
      }
    ],
    penutup: {
      refleksi: 'Anak memperlihatkan hasil cap bunga dan menceritakan sayur atau buah kesukaannya.',
      pesan: 'Pesan moral: Rajin makan sayur dan buah setiap hari agar badan sehat kuat.',
      besok: 'Info esok hari: Praktik memotong buah pisang dengan pisau plastik dan membuat sate buah sehat.'
    }
  },
  'kendaraan': {
    tujuan: [
      'Mengenal jenis kendaraan darat, laut, dan udara serta fungsinya',
      'Mengenal aturan keselamatan berlalu lintas sederhana dan rambu jalan',
      'Mengembangkan imajinasi dan koordinasi fisik motorik melalui permainan transportasi'
    ],
    pembuka: {
      salam: 'Penyambutan penuh kehangatan, doa belajar, dan doa naik kendaraan darat/laut.',
      apersepsi: 'Tebak suara kendaraan (klakson mobil "tin-tin", bel kereta "tut-tut-tut", sirine pemadam).',
      gerak: 'Permainan gerak lampu lalu lintas: Merah berhenti mematung, Kuning siap-siap jalan di tempat, Hijau melangkah riang.'
    },
    kegiatan: [
      {
        nama: 'Membangun Sirkuit Kota & Jalur Rel Kereta Cepat',
        area: 'Main Balok',
        alatBahan: 'Balok unit kayu, jalur rel kayu magnetik, miniatur rambu lampu merah, mobil-mobilan',
        langkah: 'Anak berkolaborasi menghubungkan rel membentuk lingkaran besar, menambahkan terowongan dan jembatan flyover.',
        tujuan: 'Pemahaman konsep sirkuit tertutup, elevasi jembatan, dan kerja sama tim.',
        asesmen: 'Hasil Karya Rancang Bangun Balok'
      },
      {
        nama: 'Melipat Kertas Origami Menjadi Pesawat Terbang Ceria',
        area: 'Main Seni & Kreativitas',
        alatBahan: 'Kertas origami aneka warna, spidol untuk menghias jendela kabin, garis landasan pacu',
        langkah: 'Anak mengikuti arahan guru melipat sudut segitiga, melipat sayap, dan menerbangkannya di landasan karpet.',
        tujuan: 'Ketepatan lipatan jari (fine-motor), ketahanan fokus, dan uji coba aerodinamika sederhana.',
        asesmen: 'Ceklis Motorik Halus'
      },
      {
        nama: 'Bermain Peran Masinis & Loket Tiket Stasiun Kereta Api',
        area: 'Main Peran',
        alatBahan: 'Kursi berjejer seperti gerbong, topi masinis, peluit, kartu tiket berlubang, stempel',
        langkah: 'Anak memegang tiket, mengantre tertib masuk gerbong, dan bernyanyi "Naik Kereta Api" bersama.',
        tujuan: 'Mengenal konsep antre tertib, peran sosial, dan aturan umum fasilitas publik.',
        asesmen: 'Catatan Anekdot Sosial Emosional'
      },
      {
        nama: 'Eksperimen Mengapung & Tenggelam Perahu Plastisin di Air',
        area: 'Literasi & STEAM',
        alatBahan: 'Baskom air bening, adonan plastisin tahan air, koin mainan untuk muatan beban',
        langkah: 'Anak membentuk plastisin menjadi mangkuk perahu, mengapungkannya, lalu menambahkan koin satu per satu.',
        tujuan: 'Mengamati daya apung, perubahan bentuk, dan daya tampung beban perahu.',
        asesmen: 'Ceklis Nalar Kritis STEAM'
      }
    ],
    penutup: {
      refleksi: 'Recalling: menanyakan kendaraan apa yang pernah dinaiki anak bersama keluarga.',
      pesan: 'Pesan moral: Selalu memakai helm saat naik motor dan sabuk pengaman saat naik mobil.',
      besok: 'Info esok hari: Mengenal kendaraan udara roket luar angkasa dan membuat roket dari botol plastik.'
    }
  }
};

export async function generateAutoRpph(params: GenerateRpphParams): Promise<RpphItem> {
  const themeLower = params.tema.toLowerCase();
  let matchedKey = 'binatang';
  if (themeLower.includes('tanaman') || themeLower.includes('tumbuhan') || themeLower.includes('bunga') || themeLower.includes('buah')) {
    matchedKey = 'tanaman';
  } else if (themeLower.includes('kendaraan') || themeLower.includes('transportasi') || themeLower.includes('mobil') || themeLower.includes('jalan')) {
    matchedKey = 'kendaraan';
  } else if (themeLower.includes('binatang') || themeLower.includes('hewan') || themeLower.includes('kucing') || themeLower.includes('kelinci')) {
    matchedKey = 'binatang';
  }

  const preset = THEME_PRESETS[matchedKey] || THEME_PRESETS['binatang'];

  // Customize with params
  return {
    id: `rpph-gen-${Date.now()}`,
    kelompok: params.kelompok,
    semester: params.semester,
    mingguKe: params.mingguKe || 1,
    hari: params.hari || 'Senin',
    tanggal: params.tanggal || new Date().toISOString().split('T')[0],
    tema: params.tema,
    subTema: params.subTema,
    subSubTema: params.subSubTema || `Eksplorasi Menyenangkan ${params.subTema}`,
    tujuanPembelajaran: [
      `Anak bersyukur atas karunia Tuhan melalui topik ${params.subTema} (Nilai Agama)`,
      `Anak menunjukkan rasa bangga, mandiri, dan percaya diri saat beraktivitas (Jati Diri)`,
      `Anak mengeksplorasi konsep warna, bentuk, dan membilang berkaitan dengan ${params.subTema} (STEAM)`,
      `Anak terampil menggunakan koordinasi mata dan kedua tangan dalam berkarya (Motorik)`,
      `Anak aktif bertanya dan mengutarakan perasaannya dengan sopan (Bahasa)`
    ],
    kegiatanPembuka: {
      salamDanDoa: preset.pembuka.salam,
      sopPenyambutan: 'Pemeriksaan kebersihan tangan, menyapa hangat dengan senyum 5S, meletakkan botol minum di loker.',
      apersepsiDanLiterasi: `Berdialog hangat tentang pengalaman anak seputar topik "${params.subTema}". Guru menunjukkan buku gambar / media konkret terkait ${params.subSubTema || params.subTema}.`,
      gerakLaguFisik: preset.pembuka.gerak,
      waktu: '07.30 - 08.00 (30 Menit)'
    },
    kegiatanInti: preset.kegiatan.map((k, idx) => ({
      id: `act-gen-${Date.now()}-${idx}`,
      nama: `${k.nama} (Fokus: ${params.subTema})`,
      area: k.area,
      alatBahan: k.alatBahan,
      langkah: k.langkah,
      tujuanTerkait: k.tujuan,
      teknikAsesmen: k.asesmen
    })),
    istirahatMakan: {
      sopCuciTangan: 'Antre berbaris tertib di wastafel cuci tangan dengan sabun dan air mengalir, mengeringkan dengan serbet pribadi.',
      doaMakanDanBekal: 'Duduk melingkar di karpet, membaca doa sebelum dan sesudah makan, menikmati bekal bergizi seimbang tanpa berserakan.',
      mainBebasMotorik: 'Bermain bebas di halaman luar dengan pengawasan guru (ayunan, perosotan, jungkat-jungkit).',
      waktu: '09.30 - 10.15 (45 Menit)'
    },
    kegiatanPenutup: {
      recallingDanRefleksi: preset.penutup.refleksi,
      pesanKebaikanMoral: preset.penutup.pesan,
      doaPenutupDanSalam: 'Membaca doa sesudah belajar, doa naik kendaraan, doa kebaikan dunia akhirat, berpelukan/salam hangat.',
      infoKegiatanBesok: preset.penutup.besok,
      waktu: '10.15 - 10.30 (15 Menit)'
    },
    mediaSumberBelajar: [
      `Media konkret benda nyata bertema ${params.subTema}`,
      'Buku cerita bergambar anak PAUD Kurikulum Merdeka',
      'Lagu anak tematik ceria'
    ],
    teknikAsesmen: [
      'Ceklis Ketercapaian Tujuan Pembelajaran',
      'Catatan Anekdot Perilaku Anak',
      'Dokumentasi Foto Hasil Karya Siswa'
    ],
    perangkatInteraktifDigital: getDefaultPidForRpph({
      tema: params.tema,
      subTema: params.subTema,
      subSubTema: params.subSubTema || `Eksplorasi Menyenangkan ${params.subTema}`,
      kelompok: params.kelompok
    }),
    catatanGuru: `RPPH otomatis di-generate berdasarkan Kurikulum Merdeka PAUD untuk kelompok ${params.kelompok}. Siap disesuaikan dengan kearifan lokal satuan.`
  };
}

export type AssessmentElementKey = keyof AssessmentRecord['ratings'];

export const ASSESSMENT_ELEMENT_KEYS: AssessmentElementKey[] = [
  'agamaBudiPekerti',
  'jatiDiri',
  'literasiSteam',
  'motorik',
  'sosialEmosional',
  'bahasa',
];

const RATING_SCORE_MAP: Record<AssessmentRating, number> = {
  BB: 1,
  MB: 2,
  BSH: 3,
  BSB: 4,
};

export const ASSESSMENT_RATING_META: Record<
  AssessmentRating,
  { code: AssessmentRating; label: string; badgeClass: string }
> = {
  BB: {
    code: 'BB',
    label: 'Belum Berkembang',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
  },
  MB: {
    code: 'MB',
    label: 'Mulai Berkembang',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  BSH: {
    code: 'BSH',
    label: 'Berkembang Sesuai Harapan',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  BSB: {
    code: 'BSB',
    label: 'Berkembang Sangat Baik',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
};

export interface ElementRatingSummary {
  rating: AssessmentRating;
  label: string;
  averageScore: number;
  count: number;
  hasData: boolean;
  distribution: Record<AssessmentRating, number>;
}

const scoreToRating = (score: number): AssessmentRating => {
  if (score < 1.5) return 'BB';
  if (score < 2.5) return 'MB';
  if (score < 3.5) return 'BSH';
  return 'BSB';
};

const getSortedStudentAssessments = (
  studentId: string,
  assessments: AssessmentRecord[]
): AssessmentRecord[] => {
  return assessments
    .filter(a => a.studentId === studentId)
    .slice()
    .sort((a, b) => {
      const dateCmp = (b.tanggal || '').localeCompare(a.tanggal || '');
      if (dateCmp !== 0) return dateCmp;
      return (b.id || '').localeCompare(a.id || '');
    });
};

export function buildStudentAssessmentSyncKey(
  studentId: string,
  assessments: AssessmentRecord[]
): string {
  const sorted = getSortedStudentAssessments(studentId, assessments);
  if (sorted.length === 0) return 'empty';
  return JSON.stringify(
    sorted.map(rec => ({
      id: rec.id,
      t: rec.tanggal || '',
      k: rec.kegiatanNama || '',
      r: [
        rec.ratings?.agamaBudiPekerti || '',
        rec.ratings?.jatiDiri || '',
        rec.ratings?.literasiSteam || '',
        rec.ratings?.motorik || '',
        rec.ratings?.sosialEmosional || '',
        rec.ratings?.bahasa || '',
      ],
      a: rec.catatanAnekdot || '',
      hk: rec.hasilKarya
        ? [
            rec.hasilKarya.namaKarya || '',
            rec.hasilKarya.deskripsi || '',
            rec.hasilKarya.analisisCapaian || '',
          ]
        : null,
      p: rec.portofolio || '',
    }))
  );
}

export function computeElementRatingsFromAssessments(
  studentId: string,
  assessments: AssessmentRecord[]
): Record<AssessmentElementKey, ElementRatingSummary> {
  const studentRecords = getSortedStudentAssessments(studentId, assessments);
  const result = {} as Record<AssessmentElementKey, ElementRatingSummary>;

  ASSESSMENT_ELEMENT_KEYS.forEach(key => {
    const distribution: Record<AssessmentRating, number> = { BB: 0, MB: 0, BSH: 0, BSB: 0 };
    let totalScore = 0;
    let count = 0;

    studentRecords.forEach(rec => {
      const r = rec.ratings?.[key];
      if (r && r in RATING_SCORE_MAP) {
        distribution[r] += 1;
        totalScore += RATING_SCORE_MAP[r];
        count += 1;
      }
    });

    if (count === 0) {
      result[key] = {
        rating: 'BSH',
        label: ASSESSMENT_RATING_META.BSH.label,
        averageScore: 0,
        count: 0,
        hasData: false,
        distribution,
      };
      return;
    }

    const averageScore = totalScore / count;
    const rating = scoreToRating(averageScore);
    result[key] = {
      rating,
      label: ASSESSMENT_RATING_META[rating].label,
      averageScore,
      count,
      hasData: true,
      distribution,
    };
  });

  return result;
}

const cleanSentence = (text?: string): string => {
  if (!text) return '';
  return text.trim().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
};

const shortenClause = (text: string, maxLen = 140): string => {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen).trim();
  const lastSpace = sliced.lastIndexOf(' ');
  return `${lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced}...`;
};

const buildRatingClause = (
  baseText: string,
  evidenceClause: string
): string => {
  if (!evidenceClause) return baseText;
  return `${baseText} ${evidenceClause}`;
};

const P5_THEME_PROFILES: {
  keywords: string[];
  narasi: Record<AssessmentRating, (nama: string) => string>;
}[] = [
  {
    keywords: ['hewan', 'binatang', 'satwa', 'kucing', 'kelinci', 'ikan', 'burung', 'kupu'],
    narasi: {
      BSB: (nama) => `${nama} menunjukkan kepedulian yang tinggi terhadap hewan sebagai makhluk hidup ciptaan Tuhan, aktif mengamati ciri fisik dan kebutuhan hewan, serta konsisten menunjukkan sikap menyayangi dan bertanggung jawab selama rangkaian proyek.`,
      BSH: (nama) => `${nama} berpartisipasi aktif dalam kegiatan mengenal dan menyayangi hewan, mampu menyebutkan cara merawat makhluk hidup sederhana, serta menunjukkan empati bersama teman-teman sekelas.`,
      MB: (nama) => `${nama} mulai tertarik mengenal aneka hewan dan belajar bersikap lembut terhadap makhluk hidup melalui bimbingan hangat guru selama rangkaian proyek.`,
      BB: (nama) => `${nama} masih membutuhkan pendampingan bertahap dalam mengenal cara menyayangi hewan serta diajak berinteraksi dengan cerita dan permainan bertema satwa secara menyenangkan.`,
    },
  },
  {
    keywords: ['tanam', 'kebun', 'sayur', 'bunga', 'buah', 'bumi', 'sampah', 'daur ulang', 'lingkungan', 'alam', 'air', 'berkelanjutan', 'hijau'],
    narasi: {
      BSB: (nama) => `${nama} berpartisipasi aktif dalam rangkaian proyek, tekun merawat tanaman dan menjaga kebersihan lingkungan sekitar, serta konsisten menunjukkan kepedulian terhadap kelestarian alam bersama teman sekelas.`,
      BSH: (nama) => `${nama} ikut serta dengan antusias dalam kegiatan menjaga lingkungan dan merawat tanaman sekolah, mampu membuang sampah pada tempatnya, serta senang bekerja sama dengan teman.`,
      MB: (nama) => `${nama} mulai mau terlibat dalam kegiatan kebersihan kelas dan merawat tanaman dengan arahan ringan guru serta terus dibiasakan mencintai lingkungan.`,
      BB: (nama) => `${nama} masih membutuhkan pendampingan dalam pembiasaan menjaga kebersihan dan merawat lingkungan sekitar melalui kegiatan bermain alam yang sederhana dan ceria.`,
    },
  },
  {
    keywords: ['kendaraan', 'transportasi', 'rambu', 'jalan', 'rekayasa', 'teknologi', 'balok', 'jembatan', 'kereta', 'pesawat', 'mobil'],
    narasi: {
      BSB: (nama) => `${nama} menunjukkan daya nalar kreatif dan kemampuan rekayasa yang sangat baik, aktif merancang serta membangun model karya, mematuhi aturan keselamatan sederhana, dan senang bekerja sama dalam tim proyek.`,
      BSH: (nama) => `${nama} antusias bereksplorasi dalam kegiatan merancang dan mengenal aturan keselamatan di jalan, mampu mengikuti langkah permainan sederhana, serta berbagi alat main bersama teman.`,
      MB: (nama) => `${nama} mulai tertarik menyusun konstruksi sederhana dan mengenal aturan keselamatan dengan contoh langsung serta bimbingan guru.`,
      BB: (nama) => `${nama} masih memerlukan pendampingan bertahap untuk mencoba menyusun bangun sederhana dan memahami aturan keselamatan melalui bermain peran yang menyenangkan.`,
    },
  },
  {
    keywords: ['budaya', 'nusantara', 'bhinneka', 'bersaudara', 'tradisional', 'indonesia', 'adat', 'daerah', 'berbeda'],
    narasi: {
      BSB: (nama) => `${nama} menunjukkan sikap saling menghargai keberagaman dengan sangat baik, antusias mengikuti pengenalan budaya Nusantara dan permainan tradisional, serta senang bergotong royong bersama teman tanpa membeda-bedakan.`,
      BSH: (nama) => `${nama} berpartisipasi ceria dalam rangkaian proyek keberagaman budaya, mau bermain permainan tradisional secara bergantian, dan menunjukkan sikap rukun bersama teman sekelas.`,
      MB: (nama) => `${nama} mulai mengenal keragaman budaya dan belajar menghargai teman dalam permainan kelompok tradisional dengan pendampingan hangat guru.`,
      BB: (nama) => `${nama} masih membutuhkan bimbingan perlahan untuk terlibat aktif dalam permainan kelompok dan mengenal kebiasaan baik saling menghargai sesama teman.`,
    },
  },
  {
    keywords: ['sehat', 'bersih', 'tubuh', 'jiwa', 'raga', 'gizi', 'makan', 'cuci tangan', 'keluarga', 'rumah', 'sayang'],
    narasi: {
      BSB: (nama) => `${nama} menunjukkan kemandirian dan kepedulian yang sangat baik terhadap kesehatan serta kebersihan diri, tertib menerapkan kebiasaan hidup sehat, dan penuh kasih sayang saat berinteraksi dengan teman maupun guru.`,
      BSH: (nama) => `${nama} mampu mengikuti kebiasaan hidup bersih dan sehat selama kegiatan proyek, rajin mencuci tangan, serta menunjukkan sikap sopan dan peduli dalam kelompok.`,
      MB: (nama) => `${nama} mulai terbiasa mengikuti rutinitas hidup bersih dan sehat dengan pengingat lembut dari guru serta semakin percaya diri merawat diri sendiri.`,
      BB: (nama) => `${nama} masih memerlukan pendampingan rutin dalam membiasakan perilaku hidup bersih dan sehat secara bertahap dan penuh kehangatan.`,
    },
  },
  {
    keywords: ['profesi', 'wirausaha', 'kewirausahaan', 'pasar', 'jual', 'dokter', 'polisi', 'guru', 'cita', 'pekerjaan', 'jati diri'],
    narasi: {
      BSB: (nama) => `${nama} tampil percaya diri dan penuh inisiatif saat mengenal berbagai profesi serta bermain peran, mampu berkolaborasi dengan tanggung jawab, dan menghargai peran setiap orang di lingkungan sekitar.`,
      BSH: (nama) => `${nama} aktif mengikuti simulasi kegiatan profesi dan berbagi peran bersama teman, mau menunggu giliran, serta menunjukkan rasa bangga terhadap tugas yang diselesaikan.`,
      MB: (nama) => `${nama} mulai berani mencoba peran sederhana bersama teman dengan arahan guru serta belajar mengenal tugas berbagai profesi di sekitar.`,
      BB: (nama) => `${nama} masih membutuhkan dorongan lembut dan pendampingan untuk berani tampil serta terlibat aktif dalam kegiatan bermain peran bersama teman.`,
    },
  },
  {
    keywords: ['angkasa', 'imajinasi', 'kreativitas', 'roket', 'bintang', 'planet', 'sains', 'steam', 'eksperimen', 'detektif', 'seni'],
    narasi: {
      BSB: (nama) => `${nama} menunjukkan rasa ingin tahu, imajinasi, dan kreativitas yang sangat tinggi selama proyek, berani bereksperimen mencoba ide baru, serta mampu menceritakan hasil karyanya dengan antusias.`,
      BSH: (nama) => `${nama} senang bereksplorasi dalam kegiatan proyek kreatif dan percobaan sederhana, aktif mengamati perubahan yang terjadi, serta bekerja sama merapikan alat bersama teman.`,
      MB: (nama) => `${nama} mulai tertarik mencoba eksperimen sederhana dan berkarya kreatif dengan contoh konkret serta pendampingan hangat dari guru.`,
      BB: (nama) => `${nama} masih memerlukan stimulasi bertahap melalui eksplorasi benda konkret yang menarik untuk menumbuhkan rasa ingin tahu dan keberanian berkreasi.`,
    },
  },
];

const P5_CAPAIAN_LABELS: Record<AssessmentRating, string> = {
  BSB: 'Berkembang Sangat Baik (Menunjukkan karakter Profil Pelajar Pancasila secara konsisten)',
  BSH: 'Berkembang Sesuai Harapan (Menunjukkan karakter Profil Pelajar Pancasila dalam kegiatan sehari-hari)',
  MB: 'Mulai Berkembang (Mulai membiasakan karakter Profil Pelajar Pancasila dengan bimbingan guru)',
  BB: 'Perlu Pendampingan (Memerlukan stimulasi dan pendampingan berkelanjutan dalam proyek)',
};

export function generateProyekP5FromContext(
  student: Student,
  semester: SemesterType,
  assessments: AssessmentRecord[],
  customJudul?: string
): RaportNarrative['proyekP5'] {
  const studentRecords = getSortedStudentAssessments(student.id, assessments);
  const elementSummaries = computeElementRatingsFromAssessments(student.id, assessments);
  const nama = student.namaPanggilan || student.namaLengkap;

  // Pick overall P5 rating from Pancasila-core elements (fallback to BSH when no records)
  const coreKeys: AssessmentElementKey[] = [
    'agamaBudiPekerti',
    'jatiDiri',
    'sosialEmosional',
    'literasiSteam',
  ];
  const scoredCore = coreKeys
    .map(k => elementSummaries[k])
    .filter(s => s.hasData);

  const p5Rating: AssessmentRating = scoredCore.length > 0
    ? scoreToRating(scoredCore.reduce((sum, s) => sum + s.averageScore, 0) / scoredCore.length)
    : 'BSH';

  const uniqueActivities = Array.from(
    new Set(studentRecords.map(r => cleanSentence(r.kegiatanNama)).filter(Boolean))
  );
  const latestKaryaRec = studentRecords.find(r => cleanSentence(r.hasilKarya?.namaKarya).length > 0);
  const latestKaryaNama = latestKaryaRec ? cleanSentence(latestKaryaRec.hasilKarya?.namaKarya) : '';

  const defaultJudul = semester === 'Ganjil'
    ? 'Aku Sayang Bumi: Menjaga Kebersihan & Merawat Lingkungan Sekolah'
    : 'Kita Semua Bersaudara: Mengenal Budaya Nusantara & Permainan Tradisional';

  const judul = customJudul?.trim() || defaultJudul;
  const searchPool = `${judul} ${uniqueActivities.join(' ')} ${latestKaryaNama}`.toLowerCase();

  // Match strictly on judul first, then fall back to combined activity context
  const judulLower = judul.toLowerCase();
  const matchedProfile =
    P5_THEME_PROFILES.find(p => p.keywords.some(kw => judulLower.includes(kw))) ||
    P5_THEME_PROFILES.find(p => p.keywords.some(kw => searchPool.includes(kw)));

  // Pick activities that relate to the chosen theme; fall back to up to 2 recent activities
  const matchedKeywords = matchedProfile?.keywords || [];
  const relatedActivities = matchedKeywords.length > 0
    ? uniqueActivities.filter(act => {
        const lower = act.toLowerCase();
        return matchedKeywords.some(kw => lower.includes(kw));
      })
    : [];
  const chosenActivities = (relatedActivities.length > 0 ? relatedActivities : uniqueActivities).slice(0, 2);
  const activityText = chosenActivities.join(' dan ');

  const baseNarasi = matchedProfile
    ? matchedProfile.narasi[p5Rating](nama)
    : p5Rating === 'BSB'
      ? `${nama} berpartisipasi sangat aktif dan antusias dalam rangkaian proyek "${judul}", konsisten menunjukkan sikap gotong royong, kemandirian, serta kreativitas bersama teman sekelas.`
      : p5Rating === 'BSH'
        ? `${nama} berpartisipasi aktif dalam rangkaian proyek "${judul}", mampu bekerja sama dengan teman sebaya, dan menunjukkan sikap positif selama kegiatan berlangsung.`
        : p5Rating === 'MB'
          ? `${nama} mulai terlibat dalam rangkaian proyek "${judul}" dengan bimbingan guru serta terus distimulasi untuk menumbuhkan kemandirian dan kerja sama.`
          : `${nama} masih membutuhkan pendampingan bertahap selama mengikuti rangkaian proyek "${judul}" agar lebih nyaman berinteraksi dan menyelesaikan kegiatan sederhana.`;

  let evidence = '';
  if (activityText && latestKaryaNama) {
    evidence = `Keterlibatan tersebut tampak saat Ananda mengikuti kegiatan ${activityText} serta menyelesaikan karya "${latestKaryaNama}".`;
  } else if (activityText) {
    evidence = `Keterlibatan tersebut tampak saat Ananda mengikuti kegiatan ${activityText}.`;
  } else if (latestKaryaNama) {
    evidence = `Hal ini juga tercermin melalui hasil karya "${latestKaryaNama}".`;
  }

  return {
    judul,
    deskripsi: buildRatingClause(baseNarasi, evidence),
    capaian: P5_CAPAIAN_LABELS[p5Rating],
  };
}

export function generateRaportNarrativeFromAssessments(
  student: Student,
  semester: SemesterType,
  assessments: AssessmentRecord[],
  teacherName: string,
  principalName: string
): RaportNarrative {
  const studentRecords = getSortedStudentAssessments(student.id, assessments);
  const elementSummaries = computeElementRatingsFromAssessments(student.id, assessments);
  const nama = student.namaPanggilan || student.namaLengkap;
  const syncKey = buildStudentAssessmentSyncKey(student.id, assessments);

  const nilaiCapaian: Record<AssessmentElementKey, AssessmentRating> = {
    agamaBudiPekerti: elementSummaries.agamaBudiPekerti.rating,
    jatiDiri: elementSummaries.jatiDiri.rating,
    literasiSteam: elementSummaries.literasiSteam.rating,
    motorik: elementSummaries.motorik.rating,
    sosialEmosional: elementSummaries.sosialEmosional.rating,
    bahasa: elementSummaries.bahasa.rating,
  };

  // Extract authentic assessment highlights (newest first)
  const latestAnekdotRec = studentRecords.find(r => cleanSentence(r.catatanAnekdot).length > 0);
  const latestAnekdot = latestAnekdotRec ? shortenClause(cleanSentence(latestAnekdotRec.catatanAnekdot), 130) : '';

  const latestKaryaRec = studentRecords.find(r => cleanSentence(r.hasilKarya?.namaKarya).length > 0);
  const latestKaryaNama = latestKaryaRec ? cleanSentence(latestKaryaRec.hasilKarya?.namaKarya) : '';
  const latestKaryaAnalisis = latestKaryaRec
    ? shortenClause(cleanSentence(latestKaryaRec.hasilKarya?.analisisCapaian), 115)
    : '';

  const latestPortfolioRec = studentRecords.find(r => cleanSentence(r.portofolio).length > 0);
  const latestPortfolio = latestPortfolioRec ? shortenClause(cleanSentence(latestPortfolioRec.portofolio), 115) : '';

  const uniqueActivities = Array.from(
    new Set(
      studentRecords
        .map(r => cleanSentence(r.kegiatanNama))
        .filter(Boolean)
    )
  ).slice(0, 2);
  const kegiatanLabel = uniqueActivities.join(' dan ');

  // 1. Nilai Agama dan Budi Pekerti
  const agamaTemplates: Record<AssessmentRating, string> = {
    BSB: `Alhamdulillah, Ananda ${nama} menunjukkan perkembangan yang BERKEMBANG SANGAT BAIK (BSB) dalam elemen Nilai Agama dan Budi Pekerti. ${nama} terbiasa berdoa dengan khusyuk sebelum dan sesudah kegiatan, mengucap salam dan bersalaman dengan santun, serta menunjukkan kasih sayang yang tulus kepada tanaman dan sesama ciptaan Allah SWT.`,
    BSH: `Alhamdulillah, Ananda ${nama} BERKEMBANG SESUAI HARAPAN (BSH) pada elemen Nilai Agama dan Budi Pekerti. Ananda sudah mengenal bacaan doa harian, mampu mempraktikkan gerakan berwudhu/ibadah bersama teman, serta mulai terbiasa memaafkan dan mengucap terima kasih.`,
    MB: `Alhamdulillah, Ananda ${nama} MULAI BERKEMBANG (MB) pada elemen Nilai Agama dan Budi Pekerti. Ananda sudah mulai mau mengikuti doa bersama dan mengucap salam dengan bimbingan hangat guru, serta terus distimulasi agar semakin terbiasa beribadah dan menyayangi sesama ciptaan Tuhan secara konsisten.`,
    BB: `Ananda ${nama} masih dalam tahap BELUM BERKEMBANG (BB) pada elemen Nilai Agama dan Budi Pekerti sehingga memerlukan pendampingan bertahap yang menyenangkan. Guru bersama orang tua perlu membiasakan rutinitas mengucap salam, doa sederhana, serta contoh perilaku baik setiap hari agar Ananda semakin nyaman menirunya.`,
  };
  const agamaEvidence = kegiatanLabel
    ? `Pembiasaan baik ini terlihat selama mengikuti kegiatan ${kegiatanLabel}.`
    : '';

  // 2. Jati Diri
  const jatiDiriTemplates: Record<AssessmentRating, string> = {
    BSB: `Pada elemen Jati Diri, Ananda ${nama} BERKEMBANG SANGAT BAIK (BSB). ${nama} memiliki kemandirian yang tinggi dalam merapikan barang pribadinya (sepatu, tas, botol minum), memiliki rasa percaya diri yang ceria saat tampil di depan kelas, serta menunjukkan kebiasaan hidup bersih dengan mencuci tangan memakai sabun secara tertib.`,
    BSH: `Pada elemen Jati Diri, Ananda ${nama} BERKEMBANG SESUAI HARAPAN (BSH). Ananda telah mampu mengenali emosi dirinya (senang, sedih, lelah), berani mencoba tantangan baru di sentra main, serta mampu mengelola emosi dengan bantuan kalimat penenang dari guru.`,
    MB: `Pada elemen Jati Diri, Ananda ${nama} MULAI BERKEMBANG (MB). Ananda mulai berani berpartisipasi dalam kegiatan rutin kelas dan merapikan perlengkapannya dengan arahan ringan guru. Pemberian pujian positif akan membantu menumbuhkan rasa percaya diri serta kemandiriannya.`,
    BB: `Pada elemen Jati Diri, Ananda ${nama} berada pada tahap BELUM BERKEMBANG (BB) dan masih membutuhkan pendampingan intensif dari guru. Ananda perlu lebih banyak diberi kesempatan memilih kegiatan main sederhana, mengenali perasaannya, serta dibiasakan menjaga kebersihan diri secara perlahan dan penuh kasih sayang.`,
  };
  const jatiDiriEvidence = latestAnekdot
    ? `Dari catatan anekdot guru teramati: "${latestAnekdot}".`
    : '';

  // 3. Literasi dan STEAM
  const steamTemplates: Record<AssessmentRating, string> = {
    BSB: `Kemampuan Dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni (STEAM) Ananda ${nama} BERKEMBANG SANGAT BAIK (BSB). ${nama} sangat antusias mengamati hal-hal baru, mahir menyusun pola rancang bangun balok bertingkat yang simetris, mampu mengelompokkan benda berdasarkan ukuran dan warna, serta telah mengenali simbol huruf awal namanya secara tepat.`,
    BSH: `Kemampuan Dasar Literasi dan STEAM Ananda ${nama} BERKEMBANG SESUAI HARAPAN (BSH). Ananda mampu membilang benda 1-10 dengan benda konkret, senang mendengarkan pembacaan buku cerita bergambar, serta aktif bereksplorasi dengan bahan loose parts alam (batu, daun, ranting) di sudut STEAM.`,
    MB: `Kemampuan Dasar Literasi dan STEAM Ananda ${nama} MULAI BERKEMBANG (MB). Ananda mulai tertarik mengamati gambar, mengelompokkan benda sederhana, serta mengenal bilangan awal dengan bantuan contoh konkret dari guru.`,
    BB: `Kemampuan Dasar Literasi dan STEAM Ananda ${nama} masih pada tahap BELUM BERKEMBANG (BB). Stimulasi melalui kegiatan bermain benda konkret, membaca nyaring cerita bergambar, dan eksplorasi warna atau bentuk secara santai sangat dianjurkan untuk menumbuhkan rasa ingin tahunya.`,
  };
  const steamEvidence = latestKaryaNama
    ? latestKaryaAnalisis
      ? `Hal ini tampak pada hasil karya "${latestKaryaNama}" (${latestKaryaAnalisis}).`
      : `Hal ini tercermin melalui hasil karya "${latestKaryaNama}".`
    : '';

  // 4. Fisik Motorik
  const motorikTemplates: Record<AssessmentRating, string> = {
    BSB: `Perkembangan Fisik Motorik Ananda ${nama} BERKEMBANG SANGAT BAIK (BSB). Gerakan motorik kasarnya sangat lincah, berani meniti papan titian keseimbangan, dan terampil melompat serta melempar-menangkap bola. Pada motorik halus, koordinasi memegang gunting anak, meronce, dan membentuk plastisin dilakukan dengan presisi dan jemari yang kuat.`,
    BSH: `Perkembangan Fisik Motorik Ananda ${nama} BERKEMBANG SESUAI HARAPAN (BSH). Ananda mampu melakukan gerakan senam irama dengan riang, melompat dengan dua kaki seimbang, serta semakin terbiasa menggunakan pensil/krayon dengan genggaman tiga jari (tripod grip) yang stabil.`,
    MB: `Perkembangan Fisik Motorik Ananda ${nama} MULAI BERKEMBANG (MB). Ananda mulai aktif mengikuti senam dan permainan gerak kasar, serta terus melatih kelenturan jari saat memegang krayon, menempel, atau meronce dengan pendampingan guru.`,
    BB: `Perkembangan Fisik Motorik Ananda ${nama} masih dalam tahap BELUM BERKEMBANG (BB) sehingga membutuhkan latihan bertahap yang menyenangkan. Permainan seperti meremas plastisin, memindahkan benda ringan, dan senam gerak lagu dianjurkan untuk menguatkan koordinasi motorik kasar dan halusnya.`,
  };
  const motorikEvidence = latestKaryaNama
    ? `Keterampilan koordinasi tangan dan mata juga terlihat saat Ananda menyelesaikan karya "${latestKaryaNama}".`
    : kegiatanLabel
      ? `Perkembangan ini teramati saat Ananda mengikuti kegiatan ${kegiatanLabel}.`
      : '';

  // 5. Sosial Emosional
  const sosioTemplates: Record<AssessmentRating, string> = {
    BSB: `Perkembangan Sosial Emosional Ananda ${nama} BERKEMBANG SANGAT BAIK (BSB). ${nama} memiliki empati yang tinggi, cepat menawarkan bantuan kepada teman yang membutuhkan, sabar menunggu giliran saat bermain bersama, serta mampu menyelesaikan perselisihan kecil dengan komunikasi yang damai.`,
    BSH: `Perkembangan Sosial Emosional Ananda ${nama} BERKEMBANG SESUAI HARAPAN (BSH). Ananda dapat diajak bekerja sama dalam kelompok kecil, mau berbagi alat main bersama teman sebaya, serta menunjukkan rasa bangga atas hasil usaha karya kelompoknya.`,
    MB: `Perkembangan Sosial Emosional Ananda ${nama} MULAI BERKEMBANG (MB). Ananda mulai mau bermain berdampingan dengan teman, belajar menunggu giliran, serta membutuhkan pengingat lembut dari guru saat berbagi mainan.`,
    BB: `Perkembangan Sosial Emosional Ananda ${nama} masih pada tahap BELUM BERKEMBANG (BB) dan memerlukan bimbingan hangat. Guru serta orang tua perlu memberi contoh sikap berbagi, bergantian, dan mendampingi Ananda mengekspresikan perasaan dengan kata-kata sederhana.`,
  };
  const sosioEvidence = latestAnekdot
    ? `Catatan observasi autentik menunjukkan: "${latestAnekdot}".`
    : '';

  // 6. Bahasa & Komunikasi
  const bahasaTemplates: Record<AssessmentRating, string> = {
    BSB: `Kemampuan Bahasa dan Komunikasi Ananda ${nama} BERKEMBANG SANGAT BAIK (BSB). ${nama} mampu mengungkapkan ide, cerita, dan perasaannya menggunakan kalimat majemuk yang runtut dan jelas. Ananda juga sangat ekspresif saat bermain peran dan mampu menjawab pertanyaan terbuka "mengapa" dan "bagaimana" dengan cerdas.`,
    BSH: `Kemampuan Bahasa Ananda ${nama} BERKEMBANG SESUAI HARAPAN (BSH). Ananda mampu menyimak instruksi sederhana dengan baik, senang mengulang lagu anak-anak bersama guru, serta mulai berani menceritakan pengalaman liburannya di depan teman-teman sekelas.`,
    MB: `Kemampuan Bahasa Ananda ${nama} MULAI BERKEMBANG (MB). Ananda mulai merespons pertanyaan sederhana dan menirukan kosakata baru saat diajak berbincang. Kebiasaan membacakan buku cerita dan berdialog dua arah akan memperkaya keberanian bicaranya.`,
    BB: `Kemampuan Bahasa Ananda ${nama} berada pada tahap BELUM BERKEMBANG (BB) sehingga membutuhkan stimulasi komunikasi rutin. Ajak Ananda berbincang hangat, menamai benda-benda di sekitar, dan mendengarkan lagu anak secara teratur agar perbendaharaan katanya terus bertambah.`,
  };
  const bahasaEvidence = latestPortfolio
    ? `Bukti dokumentasi portofolio mencatat: "${latestPortfolio}".`
    : kegiatanLabel
      ? `Ananda juga berlatih menyimak dan berkomunikasi dalam kegiatan ${kegiatanLabel}.`
      : '';

  const narasiAgama = buildRatingClause(agamaTemplates[nilaiCapaian.agamaBudiPekerti], agamaEvidence);
  const narasiJatiDiri = buildRatingClause(jatiDiriTemplates[nilaiCapaian.jatiDiri], jatiDiriEvidence);
  const narasiLiterasiSteam = buildRatingClause(steamTemplates[nilaiCapaian.literasiSteam], steamEvidence);
  const narasiMotorik = buildRatingClause(motorikTemplates[nilaiCapaian.motorik], motorikEvidence);
  const narasiSosialEmosional = buildRatingClause(sosioTemplates[nilaiCapaian.sosialEmosional], sosioEvidence);
  const narasiBahasa = buildRatingClause(bahasaTemplates[nilaiCapaian.bahasa], bahasaEvidence);

  return {
    studentId: student.id,
    semester,
    tahunAjaran: '2026/2027',
    narasiAgamaBudiPekerti: narasiAgama,
    narasiJatiDiri,
    narasiLiterasiSteam,
    narasiMotorik,
    narasiSosialEmosional,
    narasiBahasa,
    nilaiCapaian,
    asesmenSyncKey: syncKey,
    proyekP5: generateProyekP5FromContext(student, semester, assessments),
    pertumbuhanFisik: {
      tinggiBadan: student.kelompok === 'A' ? 105.5 : 112.0,
      beratBadan: student.kelompok === 'A' ? 17.2 : 20.4,
      lingkarKepala: student.kelompok === 'A' ? 50.0 : 51.5,
      kesehatanGigi: 'Gigi susu bersih, terawat, tidak ada karang gigi atau karies.',
      statusGizi: 'Status Gizi Baik & Sangat Baik (Sesuai Kurva Standar Kemenkes/WHO)'
    },
    kehadiran: {
      sakit: 1,
      izin: 0,
      tanpaKeterangan: 0
    },
    refleksiGuru: `Ananda ${nama} adalah murid yang sangat ceria, penuh rasa ingin tahu, dan disenangi teman-temannya. Teruslah bertumbuh menjadi anak sholeh/sholehah yang berakhlak mulia dan membanggakan keluarga tercinta.`,
    saranOrangTua: `Diharapkan ayah dan bunda senantiasa mempertahankan rutinitas dialog hangat di rumah, membacakan buku cerita sebelum tidur, serta memberi apresiasi positif atas setiap usaha kecil yang dilakukan Ananda ${nama}.`,
    tempatTanggalRapor: semester === 'Ganjil' ? 'Depok, 18 Desember 2026' : 'Depok, 19 Juni 2027',
    tandaTangan: {
      guruKelas: teacherName || 'Siti Nurhaliza, S.Pd',
      kepalaSekolah: principalName || 'Dra. Hj. Sri Wahyuni, M.Pd'
    }
  };
}
