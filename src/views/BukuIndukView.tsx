import React, { useState, useRef, useMemo } from 'react';
import {
  BookOpen,
  Edit3,
  Check,
  Download,
  FileText,
  Loader2,
  Printer,
  Search,
  Calendar,
  AlertCircle,
  User,
} from 'lucide-react';
import {
  Student,
  Teacher,
  SchoolProfile,
  AssessmentRecord,
  RaportNarrative,
  StudentIndukRecord,
  ClassType,
  AssessmentRating,
} from '../types';
import { fireJoyfulConfetti } from '../utils/confetti';
import { generateRaportNarrativeFromAssessments } from '../utils/aiGenerator';
import { getClassTeacher, getClassTeacherName, getPrincipalInfo } from '../utils/teacherSync';
import { TanggalPenetapanModal } from '../components/TanggalPenetapanModal';
import { downloadElementAsPdf, downloadElementAsWord } from '../utils/printHelper';

interface BukuIndukViewProps {
  students: Student[];
  teachers: Teacher[];
  schoolProfile: SchoolProfile;
  assessments: AssessmentRecord[];
  raportList: RaportNarrative[];
  bukuIndukList: StudentIndukRecord[];
  activeClass: ClassType;
  onSaveStudents: (list: Student[]) => void;
  onSaveBukuIndukList: (list: StudentIndukRecord[]) => void;
  onSaveTanggalPenetapan: (tanggal: string) => void;
}

const RATING_LABELS: Record<AssessmentRating, string> = {
  BB: 'BB (Belum Berkembang)',
  MB: 'MB (Mulai Berkembang)',
  BSH: 'BSH (Berkembang Sesuai Harapan)',
  BSB: 'BSB (Berkembang Sangat Baik)',
};

const RATING_SCORE: Record<AssessmentRating, number> = {
  BB: 1,
  MB: 2,
  BSH: 3,
  BSB: 4,
};

function computeAverageRating(ratings: AssessmentRating[]): AssessmentRating | null {
  if (ratings.length === 0) return null;
  const avg = ratings.reduce((sum, r) => sum + RATING_SCORE[r], 0) / ratings.length;
  if (avg >= 3.5) return 'BSB';
  if (avg >= 2.5) return 'BSH';
  if (avg >= 1.5) return 'MB';
  return 'BB';
}

function buildDefaultIndukRecord(
  student: Student,
  studentIndex: number,
  schoolProfile: SchoolProfile
): StudentIndukRecord {
  const yearStart = schoolProfile.tahunAjaran.split('/')[0] || '2026';
  const defaultNoInduk = `${yearStart}.${student.kelompok}.${String(studentIndex + 1).padStart(3, '0')}`;
  return {
    studentId: student.id,
    nomorIndukSekolah: defaultNoInduk,
    agama: '',
    kewarganegaraan: 'Indonesia',
    anakKe: '',
    jumlahSaudara: '',
    bahasaSehariHari: 'Bahasa Indonesia',
    pendidikanAyah: '',
    pendidikanIbu: '',
    namaWali: '',
    tanggalDiterima: schoolProfile.tanggalPenetapanBukuInduk || '14 Juli 2026',
    kelompokAwal: student.kelompok,
    asalMasuk: 'Peserta Didik Baru (Dari Keluarga)',
    riwayatKelompok:
      student.kelompok === 'B'
        ? `Kelompok A • Naik ke Kelompok B (${schoolProfile.tahunAjaran})`
        : `Kelompok A (${schoolProfile.tahunAjaran})`,
    golonganDarah: '',
    riwayatKesehatan: '',
    statusAkhir: 'Aktif Mengikuti Pembelajaran',
    tanggalKeluarAtauLulus: '',
    nomorSttb: '',
    alasanKeluarAtauMelanjutkan: '',
    catatanPerkembanganAkhir: '',
  };
}

export const BukuIndukView: React.FC<BukuIndukViewProps> = ({
  students,
  teachers,
  schoolProfile,
  assessments,
  raportList,
  bukuIndukList,
  activeClass,
  onSaveStudents,
  onSaveBukuIndukList,
  onSaveTanggalPenetapan,
}) => {
  const [filterClass, setFilterClass] = useState<'Semua' | ClassType>(activeClass);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => {
    const firstInClass = students.find((s) => s.kelompok === activeClass) || students[0];
    return firstInClass?.id || '';
  });

  const [showEditModal, setShowEditModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showTanggalModal, setShowTanggalModal] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);

  const sheetRef = useRef<HTMLDivElement>(null);
  const modalSheetRef = useRef<HTMLDivElement>(null);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchClass = filterClass === 'Semua' || s.kelompok === filterClass;
      const q = searchQuery.toLowerCase();
      const matchSearch =
        s.namaLengkap.toLowerCase().includes(q) ||
        s.namaPanggilan.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q);
      return matchClass && matchSearch;
    });
  }, [students, filterClass, searchQuery]);

  const activeStudent =
    filteredStudents.find((s) => s.id === selectedStudentId) ||
    students.find((s) => s.id === selectedStudentId) ||
    filteredStudents[0] ||
    students[0];

  const activeStudentIndex = activeStudent
    ? Math.max(
        0,
        students.findIndex((s) => s.id === activeStudent.id)
      )
    : 0;

  const currentIndukRecord: StudentIndukRecord | null = useMemo(() => {
    if (!activeStudent) return null;
    const defaults = buildDefaultIndukRecord(activeStudent, activeStudentIndex, schoolProfile);
    const saved = bukuIndukList.find((r) => r.studentId === activeStudent.id);
    return saved ? { ...defaults, ...saved } : defaults;
  }, [activeStudent, activeStudentIndex, bukuIndukList, schoolProfile]);

  const principal = getPrincipalInfo(teachers, schoolProfile);
  const currentTanggalPenetapan = schoolProfile.tanggalPenetapanBukuInduk || '14 Juli 2026';

  const classTeacher = activeStudent
    ? getClassTeacher(teachers, activeStudent.kelompok)
    : undefined;
  const classTeacherName = activeStudent
    ? getClassTeacherName(teachers, activeStudent.kelompok)
    : '';

  // Auto-pull Lampiran Perkembangan Akhir from saved Raport or auto-generate from assessments
  const activeRaport: RaportNarrative | null = useMemo(() => {
    if (!activeStudent) return null;
    const savedGenap = raportList.find(
      (r) => r.studentId === activeStudent.id && r.semester === 'Genap'
    );
    const savedActive = raportList.find(
      (r) => r.studentId === activeStudent.id && r.semester === schoolProfile.semesterAktif
    );
    const savedAny = raportList.find((r) => r.studentId === activeStudent.id);
    if (savedActive) return savedActive;
    if (savedGenap) return savedGenap;
    if (savedAny) return savedAny;
    return generateRaportNarrativeFromAssessments(
      activeStudent,
      schoolProfile.semesterAktif,
      assessments,
      classTeacherName,
      principal.nama
    );
  }, [
    activeStudent,
    raportList,
    assessments,
    schoolProfile.semesterAktif,
    classTeacherName,
    principal.nama,
  ]);

  // Assessment summary stats for Lampiran Hasil Perkembangan Akhir
  const studentAssessments = useMemo(() => {
    if (!activeStudent) return [];
    return assessments.filter((a) => a.studentId === activeStudent.id);
  }, [assessments, activeStudent]);

  const aspectRatingsSummary = useMemo(() => {
    return {
      agamaBudiPekerti: computeAverageRating(
        studentAssessments.map((a) => a.ratings.agamaBudiPekerti)
      ),
      jatiDiri: computeAverageRating(studentAssessments.map((a) => a.ratings.jatiDiri)),
      literasiSteam: computeAverageRating(studentAssessments.map((a) => a.ratings.literasiSteam)),
      motorik: computeAverageRating(studentAssessments.map((a) => a.ratings.motorik)),
      sosialEmosional: computeAverageRating(
        studentAssessments.map((a) => a.ratings.sosialEmosional)
      ),
      bahasa: computeAverageRating(studentAssessments.map((a) => a.ratings.bahasa)),
    };
  }, [studentAssessments]);

  // Detect empty fields so the user knows clearly what is still empty and can click Edit
  const emptyFields = useMemo(() => {
    if (!activeStudent || !currentIndukRecord) return [] as string[];
    const missing: string[] = [];
    if (!currentIndukRecord.nomorIndukSekolah.trim()) missing.push('No. Induk Sekolah');
    if (!activeStudent.nisn.trim()) missing.push('NISN');
    if (!activeStudent.tempatTanggalLahir.trim()) missing.push('Tempat & Tgl Lahir');
    if (!currentIndukRecord.agama.trim()) missing.push('Agama');
    if (!currentIndukRecord.anakKe.trim()) missing.push('Anak ke-');
    if (!currentIndukRecord.jumlahSaudara.trim()) missing.push('Jumlah Saudara');
    if (!currentIndukRecord.golonganDarah.trim()) missing.push('Golongan Darah');
    if (!activeStudent.alamat.trim()) missing.push('Alamat Lengkap');
    if (!activeStudent.namaAyah.trim()) missing.push('Nama Ayah');
    if (!currentIndukRecord.pendidikanAyah.trim()) missing.push('Pendidikan Ayah');
    if (!activeStudent.namaIbu.trim()) missing.push('Nama Ibu');
    if (!currentIndukRecord.pendidikanIbu.trim()) missing.push('Pendidikan Ibu');
    if (!activeStudent.pekerjaanOrtu.trim()) missing.push('Pekerjaan Orang Tua');
    if (!activeStudent.teleponOrtu.trim()) missing.push('Telepon / WA Ortu');
    if (!currentIndukRecord.riwayatKesehatan.trim()) missing.push('Catatan Kesehatan / Imunisasi');
    return missing;
  }, [activeStudent, currentIndukRecord]);

  // Edit Form State
  const [editStudentForm, setEditStudentForm] = useState<Student | null>(null);
  const [editIndukForm, setEditIndukForm] = useState<StudentIndukRecord | null>(null);

  const handleOpenEditModal = () => {
    if (!activeStudent || !currentIndukRecord) return;
    setEditStudentForm({ ...activeStudent });
    setEditIndukForm({ ...currentIndukRecord });
    setShowEditModal(true);
  };

  const handleSaveEditModal = () => {
    if (!editStudentForm || !editIndukForm) return;
    if (!editStudentForm.namaLengkap.trim()) {
      alert('Nama lengkap peserta didik wajib diisi.');
      return;
    }

    // Update Student record so Data Peserta Didik stays synced
    const updatedStudents = students.map((s) =>
      s.id === editStudentForm.id ? editStudentForm : s
    );
    onSaveStudents(updatedStudents);

    // Update or insert StudentIndukRecord
    const exists = bukuIndukList.some((r) => r.studentId === editIndukForm.studentId);
    const updatedIndukList = exists
      ? bukuIndukList.map((r) => (r.studentId === editIndukForm.studentId ? editIndukForm : r))
      : [...bukuIndukList, editIndukForm];
    onSaveBukuIndukList(updatedIndukList);

    setShowEditModal(false);
    fireJoyfulConfetti();
  };

  const handleSaveTanggal = (value: string) => {
    onSaveTanggalPenetapan(value.trim() || '14 Juli 2026');
    setShowTanggalModal(false);
    fireJoyfulConfetti();
  };

  const handleDownloadPdf = async (useModalRef = false) => {
    if (!activeStudent || isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingPdf(true);
    try {
      const target = useModalRef ? modalSheetRef.current : sheetRef.current;
      await downloadElementAsPdf(target, {
        title: `Buku_Induk_${activeStudent.namaLengkap}_Kelompok_${activeStudent.kelompok}`,
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadWord = async (useModalRef = false) => {
    if (!activeStudent || isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingWord(true);
    try {
      const target = useModalRef ? modalSheetRef.current : sheetRef.current;
      await downloadElementAsWord(target, {
        title: `Buku_Induk_${activeStudent.namaLengkap}_Kelompok_${activeStudent.kelompok}`,
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  if (!activeStudent || !currentIndukRecord || !activeRaport) {
    return (
      <div className="bg-white p-8 rounded-3xl text-center border border-slate-200">
        <p className="text-slate-500 text-sm">
          Belum ada Data Peserta Didik. Silakan tambahkan data siswa di menu Data Siswa &amp; Guru.
        </p>
      </div>
    );
  }

  const renderFieldValue = (val: string, placeholderText = 'Belum diisi') => {
    if (val && val.trim()) {
      return <span className="font-semibold text-slate-900">{val}</span>;
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
        {placeholderText}
      </span>
    );
  };

  const renderDocumentSheet = (isPreviewModal = false) => {
    const perkembanganTambahan =
      currentIndukRecord.catatanPerkembanganAkhir.trim() || activeRaport.refleksiGuru;

    return (
      <div className="space-y-8 font-sans text-slate-900 text-xs">
        {/* HALAMAN 1: BUKU INDUK & RIWAYAT PESERTA DIDIK DI TK */}
        <div className="page-break bg-white rounded-3xl p-6 lg:p-8 border border-slate-200 space-y-5 print:border-none print:p-0">
          {/* Kop Surat Resmi */}
          <div className="border-b-2 border-slate-900 pb-3 text-center">
            <p className="text-[11px] uppercase tracking-widest font-bold text-slate-600">
              Pemerintah {schoolProfile.kota}
            </p>
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-700 mt-0.5">
              Dinas Pendidikan Pemuda dan Olahraga Kabupaten Pangandaran
            </p>
            <h2 className="font-display font-extrabold text-lg text-slate-900 uppercase mt-0.5">
              {schoolProfile.namaSekolah}
            </h2>
            <p className="text-[11px] text-slate-600">
              {schoolProfile.alamat}, {schoolProfile.kecamatan}, {schoolProfile.kota} • Telp:{' '}
              {schoolProfile.telepon} • NPSN: {schoolProfile.npsn}
            </p>
          </div>

          <div className="text-center">
            <h1 className="font-display font-extrabold text-base lg:text-lg uppercase tracking-wide text-slate-900 underline">
              BUKU INDUK REGISTER PESERTA DIDIK PAUD / TK
            </h1>
            <p className="text-[11px] text-slate-600 font-semibold mt-0.5">
              Nomor Induk Sekolah: <strong>{currentIndukRecord.nomorIndukSekolah}</strong> • NISN:{' '}
              <strong>{activeStudent.nisn || '-'}</strong> • Tahun Ajaran {schoolProfile.tahunAjaran}
            </p>
          </div>

          {/* Pas Foto + Ringkasan Identitas */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 bg-emerald-50/50 p-4 rounded-2xl border border-emerald-200/80 print-exact-colors">
            <div className="w-24 h-28 rounded-xl border-2 border-slate-300 bg-white overflow-hidden shrink-0 flex items-center justify-center">
              {activeStudent.fotoUrl ? (
                <img
                  src={activeStudent.fotoUrl}
                  alt={activeStudent.namaLengkap}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-8 h-8 text-slate-300" />
              )}
            </div>
            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  Nama Lengkap Peserta Didik
                </span>
                <span className="font-display font-extrabold text-sm text-slate-900">
                  {activeStudent.namaLengkap}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  Kelompok / Usia Saat Ini
                </span>
                <span className="font-bold text-emerald-800">
                  Kelompok {activeStudent.kelompok} (
                  {activeStudent.kelompok === 'A' ? 'Usia 4-5 Tahun' : 'Usia 5-6 Tahun'})
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  Nomor Induk Sekolah / NISN
                </span>
                <span className="font-bold text-slate-800">
                  {currentIndukRecord.nomorIndukSekolah} / {activeStudent.nisn || '-'}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  Status Peserta Didik di Sekolah
                </span>
                <span className="font-bold text-sky-800">{currentIndukRecord.statusAkhir}</span>
              </div>
            </div>
          </div>

          {/* A. KETERANGAN PRIBADI PESERTA DIDIK */}
          <div className="break-inside-avoid">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-800 mb-2 border-b border-slate-200 pb-1">
              A. Keterangan Pribadi Peserta Didik (Sumber: Data Peserta Didik)
            </h3>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold w-52">
                    1. Nama Lengkap
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(activeStudent.namaLengkap)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    2. Nama Panggilan
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(activeStudent.namaPanggilan)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    3. Nomor Induk / NISN
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(currentIndukRecord.nomorIndukSekolah)} /{' '}
                    {renderFieldValue(activeStudent.nisn)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    4. Jenis Kelamin
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(activeStudent.jenisKelamin)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    5. Tempat, Tanggal Lahir
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(activeStudent.tempatTanggalLahir)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    6. Agama &amp; Kewarganegaraan
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(currentIndukRecord.agama)} •{' '}
                    {renderFieldValue(currentIndukRecord.kewarganegaraan)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    7. Anak ke- / Jumlah Saudara
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    Anak ke-{renderFieldValue(currentIndukRecord.anakKe, '...')}{' '}
                    dari {renderFieldValue(currentIndukRecord.jumlahSaudara, '...')} bersaudara
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    8. Bahasa Sehari-hari / Gol. Darah
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(currentIndukRecord.bahasaSehariHari)} • Gol. Darah:{' '}
                    {renderFieldValue(currentIndukRecord.golonganDarah)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    9. Alamat Tempat Tinggal
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(activeStudent.alamat)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* B. KETERANGAN ORANG TUA / WALI */}
          <div className="break-inside-avoid">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-800 mb-2 border-b border-slate-200 pb-1">
              B. Keterangan Orang Tua / Wali Peserta Didik
            </h3>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold w-52">
                    1. Nama Ayah / Pendidikan
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(activeStudent.namaAyah)} (Pendidikan:{' '}
                    {renderFieldValue(currentIndukRecord.pendidikanAyah)})
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    2. Nama Ibu / Pendidikan
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(activeStudent.namaIbu)} (Pendidikan:{' '}
                    {renderFieldValue(currentIndukRecord.pendidikanIbu)})
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    3. Pekerjaan Orang Tua / Wali
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(activeStudent.pekerjaanOrtu)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    4. No. Telepon / WhatsApp
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(activeStudent.teleponOrtu)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    5. Nama Wali (Jika Ada)
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {currentIndukRecord.namaWali.trim()
                      ? currentIndukRecord.namaWali
                      : '-'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* C. RIWAYAT PESERTA DIDIK DI SEKOLAH TK */}
          <div className="break-inside-avoid">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-800 mb-2 border-b border-slate-200 pb-1">
              C. Riwayat Peserta Didik di Taman Kanak-Kanak (TK)
            </h3>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold w-52">
                    1. Tanggal Diterima di TK
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(currentIndukRecord.tanggalDiterima)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    2. Kelompok Awal Masuk &amp; Asal
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    Kelompok {currentIndukRecord.kelompokAwal} •{' '}
                    {renderFieldValue(currentIndukRecord.asalMasuk)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    3. Riwayat Kelompok / Kelas
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(currentIndukRecord.riwayatKelompok)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    4. Catatan Kesehatan &amp; Imunisasi
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {renderFieldValue(currentIndukRecord.riwayatKesehatan)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    5. Status Pendidikan Akhir
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300 font-bold text-emerald-800">
                    {currentIndukRecord.statusAkhir}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                    6. Tgl Lulus / Keluar &amp; No. STTB
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-300">
                    {currentIndukRecord.statusAkhir === 'Aktif Mengikuti Pembelajaran'
                      ? 'Masih Aktif Belajar'
                      : `${currentIndukRecord.tanggalKeluarAtauLulus || '-'} • No. STTB/Surat: ${
                          currentIndukRecord.nomorSttb || '-'
                        }`}
                  </td>
                </tr>
                {currentIndukRecord.alasanKeluarAtauMelanjutkan.trim() && (
                  <tr>
                    <td className="py-1.5 px-2.5 border border-slate-300 bg-slate-50 font-semibold">
                      7. Melanjutkan ke SD / Keterangan
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-300">
                      {currentIndukRecord.alasanKeluarAtauMelanjutkan}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* HALAMAN 2: LAMPIRAN HASIL PERKEMBANGAN AKHIR PESERTA DIDIK */}
        <div className="bg-white rounded-3xl p-6 lg:p-8 border border-slate-200 space-y-5 print:border-none print:p-0">
          <div className="border-b-2 border-slate-900 pb-3 text-center">
            <p className="text-[11px] uppercase tracking-widest font-bold text-slate-600">
              Lampiran Buku Induk Peserta Didik • {schoolProfile.namaSekolah}
            </p>
            <h2 className="font-display font-extrabold text-base lg:text-lg text-slate-900 uppercase mt-0.5">
              LAMPIRAN HASIL PERKEMBANGAN AKHIR PESERTA DIDIK
            </h2>
            <p className="text-[11px] text-slate-600 font-medium">
              Nama: <strong>{activeStudent.namaLengkap}</strong> • No. Induk:{' '}
              <strong>{currentIndukRecord.nomorIndukSekolah}</strong> • Kelompok{' '}
              {activeStudent.kelompok} • Tahun Ajaran {schoolProfile.tahunAjaran}
            </p>
          </div>

          {/* 1. Rekap Penilaian Harian (Asesmen Anak) */}
          <div className="break-inside-avoid">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-800 mb-2">
              I. Rekapitulasi Penilaian Capaian Perkembangan ({studentAssessments.length} Catatan Asesmen)
            </h3>
            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead className="bg-slate-100 text-slate-900 font-bold">
                <tr>
                  <th className="py-1.5 px-2.5 border border-slate-300 text-center w-8">No</th>
                  <th className="py-1.5 px-2.5 border border-slate-300 text-left">
                    Aspek / Elemen Perkembangan PAUD
                  </th>
                  <th className="py-1.5 px-2.5 border border-slate-300 text-left w-56">
                    Predikat Capaian Akhir
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Nilai Agama dan Budi Pekerti', val: aspectRatingsSummary.agamaBudiPekerti },
                  { label: 'Jati Diri (Kemandirian & Sosial Emosional)', val: aspectRatingsSummary.jatiDiri },
                  { label: 'Dasar Literasi, Matematika & STEAM', val: aspectRatingsSummary.literasiSteam },
                  { label: 'Keterampilan Fisik Motorik (Kasar & Halus)', val: aspectRatingsSummary.motorik },
                  { label: 'Sosial Emosional & Gotong Royong', val: aspectRatingsSummary.sosialEmosional },
                  { label: 'Kemampuan Bahasa & Komunikasi', val: aspectRatingsSummary.bahasa },
                ].map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5 px-2.5 border border-slate-300 text-center font-bold">
                      {idx + 1}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-300 font-semibold">
                      {row.label}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-300 font-bold text-emerald-800">
                      {row.val ? RATING_LABELS[row.val] : 'Belum ada data asesmen harian'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 2. Ringkasan Narasi Hasil Perkembangan Akhir (Dari Raport) */}
          <div className="space-y-2.5">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              II. Ringkasan Narasi Hasil Perkembangan Akhir Anak (Kurikulum Merdeka PAUD)
            </h3>

            {[
              { title: '1. Nilai Agama dan Budi Pekerti', body: activeRaport.narasiAgamaBudiPekerti },
              { title: '2. Jati Diri', body: activeRaport.narasiJatiDiri },
              { title: '3. Dasar-Dasar Literasi & STEAM', body: activeRaport.narasiLiterasiSteam },
              { title: '4. Fisik Motorik', body: activeRaport.narasiMotorik },
              { title: '5. Sosial Emosional', body: activeRaport.narasiSosialEmosional },
              { title: '6. Bahasa & Komunikasi', body: activeRaport.narasiBahasa },
            ].map((item, idx) => (
              <div
                key={idx}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] break-inside-avoid"
              >
                <span className="font-bold text-slate-900 block mb-0.5">{item.title}</span>
                <p className="text-slate-700 leading-relaxed text-justify">{item.body}</p>
              </div>
            ))}
          </div>

          {/* 3. Proyek P5, Pertumbuhan Fisik, Kehadiran & Catatan Akhir */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] break-inside-avoid">
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1 print-exact-colors">
              <span className="font-bold text-amber-900 block uppercase">
                III. Proyek Penguatan Profil Pelajar Pancasila (P5)
              </span>
              <div className="font-bold text-slate-800">
                Tema: {activeRaport.proyekP5.judul}
              </div>
              <p className="text-slate-700 leading-relaxed">{activeRaport.proyekP5.deskripsi}</p>
              <div className="font-bold text-emerald-800 pt-0.5">
                Capaian: {activeRaport.proyekP5.capaian}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="font-bold text-slate-900 block uppercase">
                IV. Pertumbuhan Fisik &amp; Rekap Kehadiran Akhir
              </span>
              <p className="text-slate-700">
                Tinggi Badan: <strong>{activeRaport.pertumbuhanFisik.tinggiBadan} cm</strong> • Berat
                Badan: <strong>{activeRaport.pertumbuhanFisik.beratBadan} kg</strong> • Lingkar
                Kepala: <strong>{activeRaport.pertumbuhanFisik.lingkarKepala} cm</strong>
              </p>
              <p className="text-slate-700">
                Status Gizi: <strong>{activeRaport.pertumbuhanFisik.statusGizi}</strong>
              </p>
              <p className="text-slate-700">
                Kehadiran: Sakit <strong>{activeRaport.kehadiran.sakit}</strong> hr • Izin{' '}
                <strong>{activeRaport.kehadiran.izin}</strong> hr • Tanpa Keterangan{' '}
                <strong>{activeRaport.kehadiran.tanpaKeterangan}</strong> hr
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-[11px] break-inside-avoid print-exact-colors">
            <span className="font-bold text-emerald-950 block mb-0.5">
              V. Catatan Kesimpulan Perkembangan Akhir Peserta Didik:
            </span>
            <p className="text-slate-700 italic leading-relaxed">"{perkembanganTambahan}"</p>
          </div>

          {/* Tanda Tangan Pengesahan */}
          <div className="pt-6 border-t border-slate-300 grid grid-cols-3 text-center text-xs break-inside-avoid">
            <div>
              <p className="text-slate-600 mb-14">
                Mengetahui,
                <br />
                Orang Tua / Wali Murid
              </p>
              <p className="font-bold underline text-slate-900">
                {activeStudent.namaAyah || activeStudent.namaIbu || '( ............................ )'}
              </p>
              <p className="text-[10px] text-slate-500">Orang Tua / Wali Peserta Didik</p>
            </div>

            <div>
              <p className="text-slate-600 mb-14">
                {schoolProfile.kota}, {currentTanggalPenetapan}
                <br />
                Guru Kelas {activeStudent.kelompok}
              </p>
              <p className="font-bold underline text-slate-900">{classTeacherName}</p>
              <p className="text-[10px] text-slate-500">
                {classTeacher?.nip && classTeacher.nip !== '-'
                  ? `NIP. ${classTeacher.nip}`
                  : 'Guru Kelas PAUD'}
              </p>
            </div>

            <div>
              <p className="text-slate-600 mb-14">
                Mengetahui,
                <br />
                Kepala {schoolProfile.namaSekolah}
              </p>
              <p className="font-bold underline text-slate-900">{principal.nama}</p>
              <p className="text-[10px] text-slate-500">NIP. {principal.nip}</p>
            </div>
          </div>

          {!isPreviewModal && (
            <div className="text-[10px] text-slate-400 text-right no-print">
              Terhubung otomatis dengan Data Peserta Didik, Asesmen Harian &amp; Raport Akhir
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className={showPrintModal ? 'space-y-6 no-print' : 'space-y-6'}>
        {/* Top Banner */}
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-emerald-200/80 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center text-2xl shadow-sm shadow-emerald-200">
              📚
            </div>
            <div>
              <h1 className="font-display font-extrabold text-xl text-slate-800">
                Buku Induk Siswa Otomatis &amp; Lampiran Perkembangan Akhir
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Data otomatis terisi dari Data Peserta Didik, Asesmen Harian, dan Raport Akhir
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowTanggalModal(true)}
              className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
            >
              <Calendar className="w-3.5 h-3.5 text-slate-600" />
              <span>Edit Tanggal Penetapan</span>
            </button>

            <button
              onClick={handleOpenEditModal}
              className="px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 font-extrabold text-xs flex items-center gap-1.5 shadow-2xs transition-transform hover:scale-105"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Data Buku Induk</span>
            </button>

            <button
              onClick={() => setShowPrintModal(true)}
              className="px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-transform hover:scale-105"
            >
              <Printer className="w-4 h-4" />
              <span>Pratinjau</span>
            </button>

            <button
              onClick={() => handleDownloadPdf(false)}
              disabled={isDownloadingPdf || isDownloadingWord}
              className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              {isDownloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{isDownloadingPdf ? 'Menyimpan PDF...' : 'Simpan PDF'}</span>
            </button>

            <button
              onClick={() => handleDownloadWord(false)}
              disabled={isDownloadingPdf || isDownloadingWord}
              className="px-4 py-2 rounded-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              {isDownloadingWord ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span>{isDownloadingWord ? 'Menyimpan Word...' : 'Simpan Word'}</span>
            </button>
          </div>
        </div>

        {/* Filter & Student Selector */}
        <div className="no-print bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-full text-xs font-bold">
              {(['Semua', 'A', 'B'] as const).map((cls) => (
                <button
                  key={cls}
                  onClick={() => setFilterClass(cls)}
                  className={`px-3.5 py-1.5 rounded-full transition-all ${
                    filterClass === cls
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cls === 'Semua' ? 'Semua Kelas' : `Kelompok ${cls}`}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                placeholder="Cari nama anak atau NISN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-400"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {filteredStudents.map((s) => {
              const isSelected = s.id === activeStudent.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setSelectedStudentId(s.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl border text-xs font-bold shrink-0 transition-all ${
                    isSelected
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  <img
                    src={s.fotoUrl}
                    alt={s.namaPanggilan}
                    className="w-6 h-6 rounded-full object-cover bg-white border border-slate-200"
                  />
                  <span>{s.namaLengkap}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {s.kelompok}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Missing Fields Alert Banner + Quick Edit Button */}
        {emptyFields.length > 0 && (
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50 border border-amber-300 p-4 rounded-2xl text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Terdapat {emptyFields.length} kolom data Buku Induk yang masih kosong untuk{' '}
                  {activeStudent.namaLengkap}:
                </p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  {emptyFields.join(', ')}
                </p>
              </div>
            </div>
            <button
              onClick={handleOpenEditModal}
              className="px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-2xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit &amp; Lengkapi Data</span>
            </button>
          </div>
        )}

        {/* Main Sheet */}
        <div ref={sheetRef}>{renderDocumentSheet(false)}</div>
      </div>

      {/* Print Preview Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 lg:p-8 shadow-2xl my-8 border border-slate-200 max-h-[90vh] overflow-y-auto print-container print:max-h-none print:overflow-visible print:my-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-600" />
                  <span>Pratinjau Buku Induk - {activeStudent.namaLengkap}</span>
                </h3>
                <span className="text-xs text-slate-500">
                  Riwayat Peserta Didik TK &amp; Lampiran Hasil Perkembangan Akhir
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => handleDownloadPdf(true)}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>{isDownloadingPdf ? 'Menyimpan PDF...' : 'Simpan PDF'}</span>
                </button>
                <button
                  onClick={() => handleDownloadWord(true)}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingWord ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  <span>{isDownloadingWord ? 'Menyimpan Word...' : 'Simpan Word'}</span>
                </button>
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div ref={modalSheetRef} className="mt-6 print:mt-0">
              {renderDocumentSheet(true)}
            </div>
          </div>
        </div>
      )}

      {/* Edit Buku Induk & Missing Data Modal */}
      {showEditModal && editStudentForm && editIndukForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs overflow-y-auto no-print">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-amber-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xl">📚</span>
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-800">
                    Edit &amp; Lengkapi Data Buku Induk Siswa
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Perubahan identitas utama otomatis tersinkron ke Data Peserta Didik
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 my-4 text-xs max-h-[70vh] overflow-y-auto pr-1">
              {/* Section 1: Identitas Pribadi */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="font-bold text-slate-800 uppercase text-[11px]">
                  A. Identitas Pribadi Peserta Didik
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nomor Induk Sekolah
                    </label>
                    <input
                      type="text"
                      value={editIndukForm.nomorIndukSekolah}
                      onChange={(e) =>
                        setEditIndukForm({ ...editIndukForm, nomorIndukSekolah: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">NISN</label>
                    <input
                      type="text"
                      value={editStudentForm.nisn}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, nisn: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      value={editStudentForm.namaLengkap}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, namaLengkap: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nama Panggilan
                    </label>
                    <input
                      type="text"
                      value={editStudentForm.namaPanggilan}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, namaPanggilan: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Jenis Kelamin
                    </label>
                    <select
                      value={editStudentForm.jenisKelamin}
                      onChange={(e) =>
                        setEditStudentForm({
                          ...editStudentForm,
                          jenisKelamin: e.target.value as 'Laki-laki' | 'Perempuan',
                        })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Tempat, Tanggal Lahir
                    </label>
                    <input
                      type="text"
                      value={editStudentForm.tempatTanggalLahir}
                      onChange={(e) =>
                        setEditStudentForm({
                          ...editStudentForm,
                          tempatTanggalLahir: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Agama</label>
                    <select
                      value={editIndukForm.agama}
                      onChange={(e) =>
                        setEditIndukForm({ ...editIndukForm, agama: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    >
                      <option value="">-- Pilih Agama --</option>
                      <option value="Islam">Islam</option>
                      <option value="Kristen Protestan">Kristen Protestan</option>
                      <option value="Katolik">Katolik</option>
                      <option value="Hindu">Hindu</option>
                      <option value="Buddha">Buddha</option>
                      <option value="Konghucu">Konghucu</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Kewarganegaraan
                    </label>
                    <input
                      type="text"
                      value={editIndukForm.kewarganegaraan}
                      onChange={(e) =>
                        setEditIndukForm({ ...editIndukForm, kewarganegaraan: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Anak ke-</label>
                      <input
                        type="text"
                        placeholder="1"
                        value={editIndukForm.anakKe}
                        onChange={(e) =>
                          setEditIndukForm({ ...editIndukForm, anakKe: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Jml Saudara
                      </label>
                      <input
                        type="text"
                        placeholder="2"
                        value={editIndukForm.jumlahSaudara}
                        onChange={(e) =>
                          setEditIndukForm({ ...editIndukForm, jumlahSaudara: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Bahasa Sehari-hari
                      </label>
                      <input
                        type="text"
                        value={editIndukForm.bahasaSehariHari}
                        onChange={(e) =>
                          setEditIndukForm({ ...editIndukForm, bahasaSehariHari: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Gol. Darah
                      </label>
                      <select
                        value={editIndukForm.golonganDarah}
                        onChange={(e) =>
                          setEditIndukForm({ ...editIndukForm, golonganDarah: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                      >
                        <option value="">-- Pilih --</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="AB">AB</option>
                        <option value="O">O</option>
                        <option value="-">Belum Diketahui</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Alamat Tempat Tinggal
                  </label>
                  <input
                    type="text"
                    value={editStudentForm.alamat}
                    onChange={(e) =>
                      setEditStudentForm({ ...editStudentForm, alamat: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Section 2: Orang Tua / Wali */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="font-bold text-slate-800 uppercase text-[11px]">
                  B. Data Orang Tua / Wali
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Ayah</label>
                    <input
                      type="text"
                      value={editStudentForm.namaAyah}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, namaAyah: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Pendidikan Ayah
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: S1 / SMA"
                      value={editIndukForm.pendidikanAyah}
                      onChange={(e) =>
                        setEditIndukForm({ ...editIndukForm, pendidikanAyah: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Ibu</label>
                    <input
                      type="text"
                      value={editStudentForm.namaIbu}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, namaIbu: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Pendidikan Ibu
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: S1 / D3 / SMA"
                      value={editIndukForm.pendidikanIbu}
                      onChange={(e) =>
                        setEditIndukForm({ ...editIndukForm, pendidikanIbu: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Pekerjaan Orang Tua / Wali
                    </label>
                    <input
                      type="text"
                      value={editStudentForm.pekerjaanOrtu}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, pekerjaanOrtu: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      No. Telepon / WhatsApp
                    </label>
                    <input
                      type="text"
                      value={editStudentForm.teleponOrtu}
                      onChange={(e) =>
                        setEditStudentForm({ ...editStudentForm, teleponOrtu: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Wali (Opsional jika ada)
                  </label>
                  <input
                    type="text"
                    placeholder="-"
                    value={editIndukForm.namaWali}
                    onChange={(e) =>
                      setEditIndukForm({ ...editIndukForm, namaWali: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Section 3: Riwayat di TK */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-3">
                <h4 className="font-bold text-emerald-950 uppercase text-[11px]">
                  C. Riwayat Peserta Didik di Sekolah TK &amp; Perkembangan Akhir
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Tanggal Diterima di TK
                    </label>
                    <input
                      type="text"
                      value={editIndukForm.tanggalDiterima}
                      onChange={(e) =>
                        setEditIndukForm({ ...editIndukForm, tanggalDiterima: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Kelompok Awal Masuk
                    </label>
                    <select
                      value={editIndukForm.kelompokAwal}
                      onChange={(e) =>
                        setEditIndukForm({
                          ...editIndukForm,
                          kelompokAwal: e.target.value as ClassType,
                        })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    >
                      <option value="A">Kelompok A (4-5 Th)</option>
                      <option value="B">Kelompok B (5-6 Th)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Asal Masuk Peserta Didik
                    </label>
                    <input
                      type="text"
                      value={editIndukForm.asalMasuk}
                      onChange={(e) =>
                        setEditIndukForm({ ...editIndukForm, asalMasuk: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Status Pendidikan Akhir
                    </label>
                    <select
                      value={editIndukForm.statusAkhir}
                      onChange={(e) =>
                        setEditIndukForm({
                          ...editIndukForm,
                          statusAkhir: e.target.value as StudentIndukRecord['statusAkhir'],
                        })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    >
                      <option value="Aktif Mengikuti Pembelajaran">
                        Aktif Mengikuti Pembelajaran
                      </option>
                      <option value="Lulus / Tamat Belajar (STTB)">
                        Lulus / Tamat Belajar (STTB)
                      </option>
                      <option value="Pindah Sekolah">Pindah Sekolah</option>
                      <option value="Keluar">Keluar</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Riwayat Kelompok / Kenaikan Kelas
                  </label>
                  <input
                    type="text"
                    value={editIndukForm.riwayatKelompok}
                    onChange={(e) =>
                      setEditIndukForm({ ...editIndukForm, riwayatKelompok: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Catatan Kesehatan / Imunisasi / Alergi
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Sehat, imunisasi dasar lengkap, tidak ada alergi"
                    value={editIndukForm.riwayatKesehatan}
                    onChange={(e) =>
                      setEditIndukForm({ ...editIndukForm, riwayatKesehatan: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                {editIndukForm.statusAkhir !== 'Aktif Mengikuti Pembelajaran' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tanggal Lulus / Keluar
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: 18 Juni 2027"
                        value={editIndukForm.tanggalKeluarAtauLulus}
                        onChange={(e) =>
                          setEditIndukForm({
                            ...editIndukForm,
                            tanggalKeluarAtauLulus: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nomor STTB / Surat Pindah
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: PAUD/STTB/2027/001"
                        value={editIndukForm.nomorSttb}
                        onChange={(e) =>
                          setEditIndukForm({ ...editIndukForm, nomorSttb: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Melanjutkan ke SD / Alasan Pindah
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Melanjutkan ke SDN 01 Sukamaju"
                        value={editIndukForm.alasanKeluarAtauMelanjutkan}
                        onChange={(e) =>
                          setEditIndukForm({
                            ...editIndukForm,
                            alasanKeluarAtauMelanjutkan: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                )}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Catatan Khusus Lampiran Perkembangan Akhir (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Kosongkan untuk otomatis mengambil refleksi dari Raport Narasi anak..."
                    value={editIndukForm.catatanPerkembanganAkhir}
                    onChange={(e) =>
                      setEditIndukForm({
                        ...editIndukForm,
                        catatanPerkembanganAkhir: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveEditModal}
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Simpan Data Buku Induk</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <TanggalPenetapanModal
        isOpen={showTanggalModal}
        title="Edit Tanggal Penetapan Buku Induk"
        initialValue={currentTanggalPenetapan}
        helperText={`Akan ditampilkan pada pengesahan Buku Induk sebagai: ${schoolProfile.kota}, [Tanggal]`}
        onClose={() => setShowTanggalModal(false)}
        onSave={handleSaveTanggal}
      />
    </>
  );
};
