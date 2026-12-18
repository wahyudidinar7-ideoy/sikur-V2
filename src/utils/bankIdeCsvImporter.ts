import { BankActivityItem, PlayAreaType } from '../types';
import { getDefaultPidForBankActivity } from './pidHelper';

export interface CsvImportResult {
  items: BankActivityItem[];
  totalRows: number;
  skippedEmptyRows: number;
  detectedFormat: 'bank-ide' | 'laporan-mingguan' | 'umum';
  detectedDelimiter: ',' | ';' | '\t';
  errorMessage?: string;
}

type CsvDelimiter = ',' | ';' | '\t';

function normalizeHeader(header: string): string {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[_/\\-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function detectCsvDelimiter(text: string): CsvDelimiter {
  const candidates: CsvDelimiter[] = [',', ';', '\t'];
  const sampleLines: string[] = [];
  let inQuotes = false;
  let current = '';

  for (let i = 0; i < text.length && sampleLines.length < 15; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '""';
        i++;
      } else {
        inQuotes = !inQuotes;
        current += ch;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (current.trim().length > 0) {
        sampleLines.push(current);
      }
      current = '';
      if (ch === '\r' && text[i + 1] === '\n') i++;
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0 && sampleLines.length < 15) {
    sampleLines.push(current);
  }

  const countUnquoted = (line: string, delim: string): number => {
    let quoted = false;
    let count = 0;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') {
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (!quoted && ch === delim) {
        count++;
      }
    }
    return count;
  };

  let bestDelimiter: CsvDelimiter = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = sampleLines.map((line) => countUnquoted(line, delim));
    const maxInAnyLine = counts.length > 0 ? Math.max(...counts) : 0;
    const totalCount = counts.reduce((sum, n) => sum + n, 0);
    if (maxInAnyLine > 0 && totalCount > bestScore) {
      bestScore = totalCount;
      bestDelimiter = delim;
    }
  }

  return bestDelimiter;
}

function parseCsvRows(text: string, delimiter: CsvDelimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' || ch === '\n') {
        row.push(cell.trim());
        if (row.some((c) => c.length > 0)) {
          rows.push(row);
        }
        row = [];
        cell = '';
        if (ch === '\r' && text[i + 1] === '\n') {
          i++;
        }
      } else {
        cell += ch;
      }
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) {
    rows.push(row);
  }

  return rows;
}

function mapKelompokUsia(raw: string): 'A' | 'B' | 'Semua' {
  const val = raw.toLowerCase().trim();
  if (!val) return 'Semua';
  if (/kelompok\s*a|\btk\s*a\b|4\D*5|3\D*4/.test(val)) return 'A';
  if (/kelompok\s*b|\btk\s*b\b|5\D*6/.test(val)) return 'B';
  return 'Semua';
}

function mapSentraToPlayArea(raw: string): PlayAreaType {
  const val = raw.toLowerCase().trim();
  if (!val) return 'Main Seni & Kreativitas';

  if (val.includes('balok') || val.includes('konstruksi')) return 'Main Balok';
  if (val.includes('peran') || val.includes('drama') || val.includes('profesi')) return 'Main Peran';
  if (
    val.includes('sensor') ||
    val.includes('alam') ||
    val.includes('motorik') ||
    val.includes('gerak') ||
    val.includes('musik')
  ) {
    return 'Main Sensorimotor';
  }
  if (val.includes('seni') || val.includes('krea')) return 'Main Seni & Kreativitas';
  if (val.includes('persiapan') || val.includes('keaksaraan') || val.includes('aksara')) {
    return 'Keaksaraan Awal';
  }
  if (val.includes('steam') || val.includes('literasi') || val.includes('imtaq') || val.includes('sains')) {
    return 'Literasi & STEAM';
  }
  return 'Main Seni & Kreativitas';
}

function cleanNumberedListToCommaText(raw: string): string {
  if (!raw.trim()) return '';
  const lines = raw
    .split(/\r?\n+/)
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '').trim())
    .filter((line) => line.length > 0 && line !== '-');
  return lines.join(', ');
}

function cleanMultilineText(raw: string, joiner = ' • '): string {
  if (!raw.trim()) return '';
  const lines = raw
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line !== '-');
  return lines.join(joiner);
}

function splitTemaAndSubtema(raw: string): { tema: string; subTema: string } {
  const cleaned = raw.trim();
  if (!cleaned) return { tema: '', subTema: '' };
  const parenMatch = cleaned.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch) {
    return {
      tema: parenMatch[1].trim(),
      subTema: parenMatch[2].trim(),
    };
  }
  const dashSplit = cleaned.split(/\s*[—–\-•|/]\s*/);
  if (dashSplit.length >= 2) {
    return {
      tema: dashSplit[0].trim(),
      subTema: dashSplit.slice(1).join(' - ').trim(),
    };
  }
  return { tema: cleaned, subTema: '' };
}

interface ColumnIndices {
  namaKegiatan: number;
  kelompokUsia: number;
  sentra: number;
  tema: number;
  subTema: number;
  temaDanSubtema: number;
  alatBahan: number;
  tujuan: number;
  langkah: number;
  pemantik: number;
  asesmen: number;
  pid: number;
}

function detectColumnIndices(headerRow: string[]): ColumnIndices {
  const normalized = headerRow.map(normalizeHeader);

  const findCol = (patterns: RegExp[]): number => {
    for (const pat of patterns) {
      const idx = normalized.findIndex((h) => pat.test(h));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  return {
    namaKegiatan: findCol([
      /^nama kegiatan main$/,
      /^nama kegiatan$/,
      /nama kegiatan/,
      /judul kegiatan/,
      /^kegiatan main$/,
      /^kegiatan$/,
      /^aktivitas$/,
    ]),
    kelompokUsia: findCol([/^kelompok usia$/, /^usia$/, /^kelompok$/, /kelompok.*usia/, /^kelas$/]),
    sentra: findCol([/^sentra area$/, /^sentra$/, /^area bermain$/, /^area$/, /sentra/]),
    tema: findCol([/^tema$/, /^tema besar$/, /^tema mingguan$/, /^tema pembelajaran$/]),
    subTema: findCol([/^subtema$/, /^sub tema$/, /^sub\s*tema\b/]),
    temaDanSubtema: findCol([/tema\s*&\s*sub\s*tema/, /tema\s+dan\s+sub\s*tema/, /tema.*sub\s*tema/]),
    alatBahan: findCol([
      /alat\s*&\s*bahan/,
      /alat.*bahan/,
      /loose\s*parts/,
      /^alat$/,
      /^bahan$/,
    ]),
    tujuan: findCol([/tujuan capaian/, /^tujuan$/, /capaian/, /tujuan pembelajaran/]),
    langkah: findCol([/langkah/, /alur kegiatan/, /instruksi/, /cara bermain/, /deskripsi/]),
    pemantik: findCol([/pemantik/, /catatan/, /refleksi/]),
    asesmen: findCol([/asesmen/, /penilaian/]),
    pid: findCol([/perangkat\s*interaktif\s*digital/, /\bpid\b/, /perangkat\s*digital/, /media\s*digital/]),
  };
}

/**
 * Mem-parsing file CSV (atau salinan teks CSV/TSV dari Excel) yang diekspor dari
 * aplikasi https://bankidepaud.vercel.app/ (baik format Bank Ide PAUD maupun Laporan Mingguan).
 */
export function parseBankIdeCsv(rawText: string): CsvImportResult {
  let cleaned = (rawText || '').replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return {
      items: [],
      totalRows: 0,
      skippedEmptyRows: 0,
      detectedFormat: 'umum',
      detectedDelimiter: ',',
      errorMessage: 'Isi file CSV kosong. Silakan unggah file .csv atau tempel data CSV terlebih dahulu.',
    };
  }

  // Tangani direktif Excel seperti "sep=;" atau "sep=," pada baris pertama
  let forcedDelimiter: CsvDelimiter | null = null;
  const firstLineMatch = cleaned.match(/^sep=([,;\t])\r?\n/i);
  if (firstLineMatch) {
    const d = firstLineMatch[1];
    if (d === ',' || d === ';' || d === '\t') {
      forcedDelimiter = d;
    }
    cleaned = cleaned.slice(firstLineMatch[0].length).trim();
  }

  const delimiter = forcedDelimiter || detectCsvDelimiter(cleaned);
  const rows = parseCsvRows(cleaned, delimiter);

  if (rows.length < 2) {
    return {
      items: [],
      totalRows: 0,
      skippedEmptyRows: 0,
      detectedFormat: 'umum',
      detectedDelimiter: delimiter,
      errorMessage:
        'File CSV tidak memiliki baris header dan data yang cukup. Pastikan terdapat baris judul kolom dan minimal 1 baris kegiatan.',
    };
  }

  // Cari baris header (mendukung laporan mingguan yang punya beberapa baris metadata di bagian atas)
  let headerRowIndex = -1;
  let cols: ColumnIndices | null = null;

  const scanLimit = Math.min(rows.length, 20);
  for (let i = 0; i < scanLimit; i++) {
    const candidateCols = detectColumnIndices(rows[i]);
    const matchedScore = [
      candidateCols.namaKegiatan,
      candidateCols.sentra,
      candidateCols.alatBahan,
      candidateCols.tujuan,
      candidateCols.langkah,
      candidateCols.tema >= 0 ? candidateCols.tema : candidateCols.temaDanSubtema,
    ].filter((idx) => idx >= 0).length;

    if (candidateCols.namaKegiatan >= 0 && matchedScore >= 2) {
      headerRowIndex = i;
      cols = candidateCols;
      break;
    }
  }

  if (headerRowIndex === -1 || !cols) {
    return {
      items: [],
      totalRows: 0,
      skippedEmptyRows: 0,
      detectedFormat: 'umum',
      detectedDelimiter: delimiter,
      errorMessage:
        'Header kolom CSV tidak dikenali. Pastikan file CSV berasal dari ekspor Bank Ide PAUD (memiliki kolom seperti "Nama Kegiatan Main", "Sentra / Area", "Tema", "Alat & Bahan Loose Parts").',
    };
  }

  const normalizedHeaders = rows[headerRowIndex].map(normalizeHeader);
  const detectedFormat: CsvImportResult['detectedFormat'] =
    cols.temaDanSubtema >= 0 || normalizedHeaders.includes('hari')
      ? 'laporan-mingguan'
      : normalizedHeaders.some((h) => h.includes('pertanyaan pemantik') || h.includes('durasi'))
      ? 'bank-ide'
      : 'umum';

  const items: BankActivityItem[] = [];
  let skippedEmptyRows = 0;
  const timestamp = Date.now();

  for (let r = headerRowIndex + 1; r < rows.length; r++) {
    const row = rows[r];
    const getVal = (idx: number) => (idx >= 0 && idx < row.length ? row[idx].trim() : '');

    const namaKegiatan = getVal(cols.namaKegiatan);
    if (!namaKegiatan || namaKegiatan === '-' || /^belum ada kegiatan/i.test(namaKegiatan)) {
      skippedEmptyRows++;
      continue;
    }

    const rawSentra = getVal(cols.sentra);
    const rawUsia = getVal(cols.kelompokUsia);
    let tema = getVal(cols.tema);
    let subTema = getVal(cols.subTema);

    if ((!tema || !subTema) && cols.temaDanSubtema >= 0) {
      const split = splitTemaAndSubtema(getVal(cols.temaDanSubtema));
      if (!tema) tema = split.tema;
      if (!subTema) subTema = split.subTema;
    }

    const alatBahan = cleanNumberedListToCommaText(getVal(cols.alatBahan));
    const tujuan = cleanMultilineText(getVal(cols.tujuan));
    const langkahBase = cleanMultilineText(getVal(cols.langkah), ' ');
    const pemantik = cleanMultilineText(getVal(cols.pemantik));
    const asesmen = getVal(cols.asesmen);

    const langkah =
      langkahBase && pemantik && pemantik !== '-'
        ? `${langkahBase} (Pemantik: ${pemantik})`
        : langkahBase || pemantik || 'Anak berkreasi mandiri dengan pendampingan fasilitasi guru.';

    const finalTema = tema || 'Tema PAUD Merdeka';
    const finalArea = mapSentraToPlayArea(rawSentra);
    const pidCsv = cleanMultilineText(getVal(cols.pid));

    items.push({
      id: `bank-csv-${timestamp}-${r}-${Math.random().toString(36).slice(2, 6)}`,
      tema: finalTema,
      subTema: subTema || 'Kegiatan Sentra Bermain',
      kelompok: mapKelompokUsia(rawUsia),
      area: finalArea,
      namaKegiatan,
      alatBahan: alatBahan || 'Bahan alam dan media loose parts',
      tujuan: tujuan || 'Mengembangkan kreativitas, kemandirian, dan eksplorasi anak.',
      langkah,
      asesmenTerkait: asesmen || 'Observasi & Dokumentasi Hasil Karya',
      perangkatInteraktifDigital:
        pidCsv || getDefaultPidForBankActivity(finalArea, finalTema, namaKegiatan),
    });
  }

  if (items.length === 0) {
    return {
      items: [],
      totalRows: Math.max(0, rows.length - headerRowIndex - 1),
      skippedEmptyRows,
      detectedFormat,
      detectedDelimiter: delimiter,
      errorMessage:
        'Tidak ada baris kegiatan yang dapat diimpor. Periksa kembali isi kolom "Nama Kegiatan Main" pada file CSV Anda.',
    };
  }

  return {
    items,
    totalRows: rows.length - headerRowIndex - 1,
    skippedEmptyRows,
    detectedFormat,
    detectedDelimiter: delimiter,
  };
}

/**
 * Menghasilkan contoh file CSV UTF-8 yang kompatibel penuh dengan format
 * ekspor aplikasi https://bankidepaud.vercel.app/
 */
export function buildSampleBankIdeCsv(): string {
  const headers = [
    'No',
    'Nama Kegiatan Main',
    'Kelompok Usia',
    'Sentra / Area',
    'Tema',
    'Subtema',
    'Durasi (Menit)',
    'Alat & Bahan Loose Parts',
    'Tujuan Capaian Anak',
    'Langkah-langkah Ringkas',
    'Pertanyaan Pemantik',
    'Perangkat Interaktif Digital (PID)',
  ];

  const rows = [
    [
      '1',
      'Merancang Denah Rumah Adat & Kain Nusantara',
      'Kelompok A · 4–5 Tahun',
      'Sentra Balok & Konstruksi',
      'Aku Cinta Indonesia',
      'Rumah Adat Nusantara',
      '45',
      '1. Balok unit kayu berbagai bentuk dan segitiga atap\n2. Potongan kain perca batik atau tenun\n3. Stik es krim dan ranting kayu bersih',
      '[Nilai Agama & Budi Pekerti] Anak mengenal keberagaman budaya sebagai ciptaan Tuhan.\n[Jati Diri] Anak mampu bekerja sama merancang bangunan sederhana.',
      'Pembukaan: Ajak anak mengamati gambar rumah adat.\nInti: Anak menyusun balok menjadi rumah adat bersama teman.\nRefleksi: Anak menceritakan bagian rumah yang dibuat.',
      'Bagian rumah mana yang paling kamu sukai?',
      'Papan Interaktif Digital (PID) menampilkan foto rumah adat Nusantara & memotret hasil bangunan balok anak untuk sesi recalling.',
    ],
    [
      '2',
      'Eksperimen Meramu Jamu & Aroma Rempah Nusantara',
      'Kelompok B · 5–6 Tahun',
      'Sentra Bahan Alam & Sains',
      'Aku Sayang Bumi',
      'Tanaman Obat Keluarga',
      '50',
      '1. Kunyit, jahe, sereh, daun pandan\n2. Cobek kayu mainan, mangkuk kecil, sendok takar\n3. Air matang dan gelas plastik bening',
      '[Dasar Literasi & STEAM] Anak mengamati perubahan warna dan aroma bahan alam.',
      'Pembukaan: Anak mencium aroma rempah.\nInti: Anak menumbuk dan mencampur bahan dengan air lalu mengamati warnanya.\nRefleksi: Anak menyebutkan urutan bahan yang dipakai.',
      'Bagaimana warna air setelah dicampur kunyit?',
      'Papan Interaktif Digital (PID) menayangkan video singkat manfaat tanaman obat keluarga & kuis sentuh mencocokkan nama rempah.',
    ],
  ];

  const escapeCell = (val: string) => {
    const escaped = val.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  return (
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\r\n')
  );
}
