import { BankActivityItem, PlayAreaType, RpphItem, RppmItem } from '../types';

export const PID_PRESETS: { label: string; text: string }[] = [
  {
    label: 'Papan Interaktif Digital (PID)',
    text: 'Papan Interaktif Digital (PID / Smartboard) untuk penayangan cerita animasi tematik, tebak gambar & suara sentuh, serta kuis mencocokkan pola secara bergiliran (terbimbing 10–15 menit).',
  },
  {
    label: 'Audio-Visual & Gerak Lagu Digital',
    text: 'Layar PID / Smart TV & speaker aktif untuk menayangkan video gerak-lagu tematik serta pengenalan kosakata bergambar interaktif.',
  },
  {
    label: 'Tablet / Kartu AR Edukatif',
    text: 'Tablet kelas / gawai terbimbing guru untuk memindai kartu gambar interaktif (AR/QR Edukasi) dan mendokumentasikan proses eksplorasi karya anak.',
  },
  {
    label: 'Eksplorasi Sentra + Permainan Sentuh PID',
    text: 'Kombinasi media konkret loose parts dengan Papan Interaktif Digital (PID) untuk simulasi membilang, menyusun huruf/pola, dan refleksi foto karya anak.',
  },
];

export function getDefaultPidForRppm(rppm: Pick<RppmItem, 'tema' | 'subTema' | 'topik' | 'kelompok'>): string {
  const focus = rppm.topik || rppm.subTema || rppm.tema;
  return `Pemanfaatan Papan Interaktif Digital (PID / Smartboard) & audio-visual kelas untuk penayangan cerita tematik "${focus}", permainan sentuh mencocokkan gambar/angka Kelompok ${rppm.kelompok}, serta refleksi dokumentasi karya harian (durasi terarah 10–15 menit/sesi).`;
}

export function getDefaultPidForRpph(
  rpph: Pick<RpphItem, 'tema' | 'subTema' | 'subSubTema' | 'kelompok'>
): string {
  const topic = rpph.subSubTema || rpph.subTema || rpph.tema;
  return `Guru memanfaatkan Papan Interaktif Digital (PID / Smartboard) pada kegiatan pembuka dan penguatan konsep "${topic}" melalui tayangan visual/suara interaktif, permainan sentuh bergiliran sesuai usia Kelompok ${rpph.kelompok}, serta menampilkan foto hasil karya anak saat recalling penutup (durasi terbimbing 10–15 menit).`;
}

export function getDefaultPidForBankActivity(
  area: PlayAreaType,
  tema: string,
  namaKegiatan?: string
): string {
  const cleanTema = tema || 'tema pembelajaran';
  switch (area) {
    case 'Main Balok':
      return `Papan Interaktif Digital (PID) menampilkan contoh foto/denah inspirasi konstruksi ${cleanTema} dan memotret hasil bangunan balok anak untuk sesi recalling.`;
    case 'Main Peran':
      return `Papan Interaktif Digital (PID) & audio kelas memutar latar suara suasana dan kartu visual peran bertema ${cleanTema} untuk memperkaya kosakata dialog anak.`;
    case 'Main Sensorimotor':
      return `Layar PID menampilkan video panduan gerak-irama tematik ${cleanTema} dan timer visual permainan sensori terbimbing.`;
    case 'Main Seni & Kreativitas':
      return `Papan Interaktif Digital (PID) menampilkan ragam inspirasi pola warna/bentuk ${cleanTema} serta galeri foto apresiasi hasil karya anak.`;
    case 'Keaksaraan Awal':
      return `Papan Interaktif Digital (PID) digunakan untuk permainan sentuh mengenal huruf awal, suku kata, dan mencocokkan kata bergambar bertema ${cleanTema}.`;
    case 'Literasi & STEAM':
    default:
      return `Papan Interaktif Digital (PID) menampilkan video fenomena sains/eksperimen ${
        namaKegiatan ? `"${namaKegiatan}"` : cleanTema
      } serta kuis sentuh berhitung dan klasifikasi sederhana.`;
  }
}

export function resolveBankActivityPid(act: Pick<BankActivityItem, 'area' | 'tema' | 'namaKegiatan' | 'perangkatInteraktifDigital'>): string {
  const custom = act.perangkatInteraktifDigital?.trim();
  return custom || getDefaultPidForBankActivity(act.area, act.tema, act.namaKegiatan);
}
