import React, { useState } from 'react';
import { 
  Sparkles, 
  Check, 
  Search, 
  Camera, 
  User, 
  CheckCircle2, 
  Clock, 
  Smile, 
  Image as ImageIcon, 
  AlertCircle,
  Zap,
  Printer,
  Download,
  FileText,
  Loader2,
  Upload,
  Trash2,
  Plus,
  Copy,
  X,
  History
} from 'lucide-react';
import {
  AssessmentRecord,
  Student,
  ClassType,
  AssessmentRating,
  RpphItem,
  SchoolProfile,
  Teacher
} from '../types';
import { fireJoyfulConfetti } from '../utils/confetti';
import { initialSchoolProfile } from '../data/initialData';
import { getClassTeacher, getClassTeacherName, getPrincipalInfo } from '../utils/teacherSync';
import { KopSurat } from '../components/KopSurat';
import { downloadElementAsPdf, downloadElementAsWord } from '../utils/printHelper';

interface AssessmentViewProps {
  students: Student[];
  assessments: AssessmentRecord[];
  rpphList: RpphItem[];
  activeClass: ClassType;
  selectedStudentId?: string;
  schoolProfile?: SchoolProfile;
  teachers?: Teacher[];
  onSaveAssessment: (record: AssessmentRecord) => void;
  onBatchSaveAssessments: (records: AssessmentRecord[]) => void;
  onDeleteAssessment?: (id: string) => void;
}

export const AssessmentView: React.FC<AssessmentViewProps> = ({
  students,
  assessments,
  rpphList,
  activeClass,
  selectedStudentId,
  schoolProfile = initialSchoolProfile,
  teachers = [],
  onSaveAssessment,
  onBatchSaveAssessments,
  onDeleteAssessment
}) => {
  const classStudents = students.filter(s => s.kelompok === activeClass);
  
  // Selected child
  const [activeStudentId, setActiveStudentId] = useState<string>(
    selectedStudentId || classStudents[0]?.id || ''
  );
  const activeStudent = students.find(s => s.id === activeStudentId) || classStudents[0];

  // Mode: 'single' (detail 1 anak) vs 'quick' (asesmen cepat 1 kelas)
  const [viewMode, setViewMode] = useState<'single' | 'quick'>('single');
  const [previewMode, setPreviewMode] = useState<'single' | 'class' | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const singleExportRef = React.useRef<HTMLDivElement>(null);
  const classExportRef = React.useRef<HTMLDivElement>(null);
  const previewModalRef = React.useRef<HTMLDivElement>(null);

  const principal = getPrincipalInfo(teachers, schoolProfile);
  const classTeacher = getClassTeacher(teachers, activeClass);
  const classTeacherName = getClassTeacherName(teachers, activeClass);

  // Form state for single student
  const [tanggal, setTanggal] = useState<string>(new Date().toISOString().split('T')[0]);
  const [kegiatanNama, setKegiatanNama] = useState<string>('Sentra Balok Kandang Kucing & Topeng Wajah');
  
  // 6 Aspect ratings
  const [ratings, setRatings] = useState<AssessmentRecord['ratings']>({
    agamaBudiPekerti: 'BSH',
    jatiDiri: 'BSH',
    literasiSteam: 'BSB',
    motorik: 'BSH',
    sosialEmosional: 'BSH',
    bahasa: 'BSB'
  });

  const [catatanAnekdot, setCatatanAnekdot] = useState<string>('');
  const [portofolio, setPortofolio] = useState<string>('');
  const [namaKarya, setNamaKarya] = useState<string>('');
  const [fotoKarya, setFotoKarya] = useState<string>('');
  const [deskripsiKarya, setDeskripsiKarya] = useState<string>('');
  const [analisisCapaian, setAnalisisCapaian] = useState<string>('');

  // Selected saved record ID (null = mode tambah asesmen baru)
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const pendingSelectRecordRef = React.useRef<string | null>(null);

  // Modals for delete & copy
  const [deleteTarget, setDeleteTarget] = useState<AssessmentRecord | null>(null);
  const [copyTarget, setCopyTarget] = useState<AssessmentRecord | null>(null);
  const [copyMode, setCopyMode] = useState<'same' | 'other'>('same');
  const [copyTargetStudentId, setCopyTargetStudentId] = useState<string>('');
  const [copyTargetTanggal, setCopyTargetTanggal] = useState<string>(new Date().toISOString().split('T')[0]);
  const [copyTargetKegiatan, setCopyTargetKegiatan] = useState<string>('');
  const [copyIncludeAnekdot, setCopyIncludeAnekdot] = useState<boolean>(true);
  const [copyIncludeKarya, setCopyIncludeKarya] = useState<boolean>(true);
  const [showDeleteKaryaConfirm, setShowDeleteKaryaConfirm] = useState<boolean>(false);

  const hasHasilKarya = Boolean(
    namaKarya.trim() || fotoKarya.trim() || deskripsiKarya.trim() || analisisCapaian.trim()
  );

  const DEFAULT_RATINGS: AssessmentRecord['ratings'] = {
    agamaBudiPekerti: 'BSH',
    jatiDiri: 'BSH',
    literasiSteam: 'BSH',
    motorik: 'BSH',
    sosialEmosional: 'BSH',
    bahasa: 'BSH'
  };

  const getSortedAssessmentsForStudent = (studentId: string): AssessmentRecord[] => {
    return assessments
      .filter(a => a.studentId === studentId)
      .slice()
      .sort((a, b) => {
        const dateCmp = (b.tanggal || '').localeCompare(a.tanggal || '');
        if (dateCmp !== 0) return dateCmp;
        return (b.id || '').localeCompare(a.id || '');
      });
  };

  const activeStudentAssessments = activeStudent
    ? getSortedAssessmentsForStudent(activeStudent.id)
    : [];

  const loadRecordIntoForm = (record: AssessmentRecord) => {
    setSelectedRecordId(record.id);
    setTanggal(record.tanggal);
    setKegiatanNama(record.kegiatanNama || '');
    setRatings({ ...record.ratings });
    setCatatanAnekdot(record.catatanAnekdot || '');
    setPortofolio(record.portofolio || '');
    if (record.hasilKarya) {
      setNamaKarya(record.hasilKarya.namaKarya || '');
      setFotoKarya(record.hasilKarya.fotoUrl || '');
      setDeskripsiKarya(record.hasilKarya.deskripsi || '');
      setAnalisisCapaian(record.hasilKarya.analisisCapaian || '');
    } else {
      setNamaKarya('');
      setFotoKarya('');
      setDeskripsiKarya('');
      setAnalisisCapaian('');
    }
  };

  const resetFormForNewAssessment = (targetStudent?: Student) => {
    const today = new Date().toISOString().split('T')[0];
    setSelectedRecordId(null);
    setTanggal(today);
    setKegiatanNama('');
    setRatings({ ...DEFAULT_RATINGS });
    setCatatanAnekdot(
      targetStudent
        ? `Saat kegiatan hari ini, ${targetStudent.namaPanggilan} terlihat antusias, mandiri memilih bahan bermain, dan mampu menyelesaikan tugas dengan gembira.`
        : ''
    );
    setPortofolio('');
    setNamaKarya('');
    setFotoKarya('');
    setDeskripsiKarya('');
    setAnalisisCapaian('');
  };

  // Sample artwork presets for preschool teachers to pick easily
  const SAMPLE_ARTWORKS = [
    {
      nama: 'Topeng Kucing Kuning Ceria',
      url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=400&q=80',
      deskripsi: 'Piring kertas diwarnai spons kuning rapi dengan 3 kumis benang wol di kanan-kiri simetris.',
      analisis: 'Koordinasi motorik halus dan ketelitian menempel sangat baik.'
    },
    {
      nama: 'Menara Balok Kayu 6 Tingkat',
      url: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=400&q=80',
      deskripsi: 'Balok persegi panjang disusun vertikal seimbang dengan gerbang masuk kandang.',
      analisis: 'Konsep keseimbangan gravitasi dan spasial STEAM sangat menonjol.'
    },
    {
      nama: 'Kolase Sayap Kupu-kupu Daun Kering',
      url: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=400&q=80',
      deskripsi: 'Daun nangka kering digunting membentuk pola sayap kupu-kupu yang rapi.',
      analisis: 'Apresiasi seni visual dan pemanfaatan bahan alam loose parts.'
    },
    {
      nama: 'Ikan Playdough Plastisin Berwarna',
      url: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=400&q=80',
      deskripsi: 'Plastisin dibulatkan dan dipipihkan dengan telapak tangan membentuk badan ikan.',
      analisis: 'Kekuatan genggaman jari dan eksplorasi tekstur kenyal plastisin.'
    }
  ];

  // Load assessment record when switching student
  React.useEffect(() => {
    if (!activeStudent) return;
    const studentList = getSortedAssessmentsForStudent(activeStudent.id);

    if (pendingSelectRecordRef.current) {
      const targetId = pendingSelectRecordRef.current;
      pendingSelectRecordRef.current = null;
      const foundPending = studentList.find(a => a.id === targetId);
      if (foundPending) {
        loadRecordIntoForm(foundPending);
        return;
      }
      // If just added right before state settled, keep current form state
      return;
    }

    if (studentList.length > 0) {
      loadRecordIntoForm(studentList[0]);
    } else {
      resetFormForNewAssessment(activeStudent);
    }
  }, [activeStudentId]);

  const handleSaveSingle = () => {
    if (!activeStudent) return;

    const recordId = selectedRecordId || `asm-${activeStudent.id}-${Date.now()}`;
    const cleanedKegiatan = kegiatanNama.trim() || 'Kegiatan Pembelajaran Harian';
    const newRecord: AssessmentRecord = {
      id: recordId,
      studentId: activeStudent.id,
      kelompok: activeStudent.kelompok || activeClass,
      tanggal,
      kegiatanNama: cleanedKegiatan,
      ratings: { ...ratings },
      catatanAnekdot: catatanAnekdot || `Ananda ${activeStudent.namaPanggilan} mengikuti kegiatan sentra dengan tertib dan ceria.`,
      hasilKarya: fotoKarya || namaKarya || deskripsiKarya || analisisCapaian ? {
        namaKarya: namaKarya || 'Karya Seni Bermain',
        fotoUrl: fotoKarya || 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=400&q=80',
        deskripsi: deskripsiKarya || 'Karya dibuat dengan mandiri',
        analisisCapaian: analisisCapaian || 'Berkembang Sesuai Harapan'
      } : undefined,
      portofolio: portofolio.trim() || undefined
    };

    onSaveAssessment(newRecord);
    setSelectedRecordId(newRecord.id);
    setKegiatanNama(cleanedKegiatan);
    fireJoyfulConfetti();
  };

  const handleStartAddNew = () => {
    if (!activeStudent) return;
    resetFormForNewAssessment(activeStudent);
  };

  const handleOpenCopyModal = (record?: AssessmentRecord) => {
    if (!activeStudent) return;
    const source: AssessmentRecord = record || {
      id: selectedRecordId || '__draft__',
      studentId: activeStudent.id,
      kelompok: activeStudent.kelompok || activeClass,
      tanggal,
      kegiatanNama: kegiatanNama.trim() || 'Kegiatan Pembelajaran Harian',
      ratings: { ...ratings },
      catatanAnekdot,
      hasilKarya: fotoKarya || namaKarya || deskripsiKarya || analisisCapaian ? {
        namaKarya: namaKarya || 'Karya Seni Bermain',
        fotoUrl: fotoKarya || '',
        deskripsi: deskripsiKarya || '',
        analisisCapaian: analisisCapaian || ''
      } : undefined,
      portofolio: portofolio.trim() || undefined
    };

    const otherCandidate =
      classStudents.find(s => s.id !== activeStudent.id) ||
      students.find(s => s.id !== activeStudent.id);

    setCopyTarget(source);
    setCopyMode('same');
    setCopyTargetStudentId(otherCandidate?.id || activeStudent.id);
    setCopyTargetTanggal(new Date().toISOString().split('T')[0]);
    setCopyTargetKegiatan(source.kegiatanNama || '');
    setCopyIncludeAnekdot(true);
    setCopyIncludeKarya(Boolean(source.hasilKarya));
  };

  const handleConfirmCopy = () => {
    if (!copyTarget || !activeStudent) return;
    const targetStudent =
      copyMode === 'other'
        ? students.find(s => s.id === copyTargetStudentId) || activeStudent
        : activeStudent;

    const copiedId = `asm-${targetStudent.id}-${Date.now()}`;
    const copiedRecord: AssessmentRecord = {
      id: copiedId,
      studentId: targetStudent.id,
      kelompok: targetStudent.kelompok || activeClass,
      tanggal: copyTargetTanggal || new Date().toISOString().split('T')[0],
      kegiatanNama: copyTargetKegiatan.trim() || copyTarget.kegiatanNama || 'Kegiatan Pembelajaran Harian',
      ratings: { ...copyTarget.ratings },
      catatanAnekdot: copyIncludeAnekdot
        ? copyTarget.catatanAnekdot
        : `Ananda ${targetStudent.namaPanggilan} mengikuti kegiatan ${copyTargetKegiatan.trim() || copyTarget.kegiatanNama || 'pembelajaran'} dengan antusias dan ceria.`,
      hasilKarya: copyIncludeKarya && copyTarget.hasilKarya
        ? { ...copyTarget.hasilKarya }
        : undefined,
      portofolio: copyTarget.portofolio || undefined
    };

    onSaveAssessment(copiedRecord);
    setCopyTarget(null);

    if (targetStudent.id !== activeStudent.id) {
      pendingSelectRecordRef.current = copiedRecord.id;
      setActiveStudentId(targetStudent.id);
    }
    loadRecordIntoForm(copiedRecord);
    fireJoyfulConfetti();
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget || !activeStudent) return;
    const deletedId = deleteTarget.id;
    const deletedStudentId = deleteTarget.studentId;
    setDeleteTarget(null);
    setShowDeleteKaryaConfirm(false);

    if (onDeleteAssessment) {
      onDeleteAssessment(deletedId);
    }

    if (deletedStudentId === activeStudent.id && selectedRecordId === deletedId) {
      setNamaKarya('');
      setFotoKarya('');
      setDeskripsiKarya('');
      setAnalisisCapaian('');
      resetFormForNewAssessment(activeStudent);
    }
  };

  const handleConfirmDeleteHasilKarya = () => {
    setNamaKarya('');
    setFotoKarya('');
    setDeskripsiKarya('');
    setAnalisisCapaian('');
    setShowDeleteKaryaConfirm(false);

    if (selectedRecordId) {
      const existing = assessments.find(a => a.id === selectedRecordId);
      if (existing && existing.hasilKarya) {
        onSaveAssessment({
          ...existing,
          hasilKarya: undefined
        });
      }
    }
  };

  // Quick assessment matrix state: studentId -> aspect -> rating
  const [quickRatings, setQuickRatings] = useState<Record<string, AssessmentRecord['ratings']>>(() => {
    const init: Record<string, AssessmentRecord['ratings']> = {};
    classStudents.forEach(s => {
      const exist = assessments.find(a => a.studentId === s.id);
      init[s.id] = exist ? { ...exist.ratings } : {
        agamaBudiPekerti: 'BSH',
        jatiDiri: 'BSH',
        literasiSteam: 'BSH',
        motorik: 'BSH',
        sosialEmosional: 'BSH',
        bahasa: 'BSH'
      };
    });
    return init;
  });

  const handleSaveQuickClass = () => {
    const newRecords: AssessmentRecord[] = classStudents.map(student => {
      const studentRates = quickRatings[student.id] || {
        agamaBudiPekerti: 'BSH',
        jatiDiri: 'BSH',
        literasiSteam: 'BSH',
        motorik: 'BSH',
        sosialEmosional: 'BSH',
        bahasa: 'BSH'
      };
      return {
        id: `asm-quick-${student.id}-${Date.now()}`,
        studentId: student.id,
        kelompok: activeClass,
        tanggal,
        kegiatanNama,
        ratings: studentRates,
        catatanAnekdot: `Penilaian berkala kelas ${activeClass} pada kegiatan ${kegiatanNama}. Ananda ${student.namaPanggilan} menunjukkan keterlibatan aktif.`
      };
    });

    onBatchSaveAssessments(newRecords);
    fireJoyfulConfetti();
    alert(`Berhasil menyimpan asesmen cepat untuk seluruh siswa Kelas ${activeClass}! 🎉`);
  };

  const handleDownloadSinglePdf = async (useModalRef = false) => {
    if (!activeStudent || isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingPdf(true);
    try {
      const target = useModalRef ? previewModalRef.current : singleExportRef.current;
      await downloadElementAsPdf(target, {
        title: `Asesmen_Anak_${activeStudent.namaLengkap}_${tanggal}`,
        orientation: 'portrait',
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadSingleWord = async (useModalRef = false) => {
    if (!activeStudent || isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingWord(true);
    try {
      const target = useModalRef ? previewModalRef.current : singleExportRef.current;
      await downloadElementAsWord(target, {
        title: `Asesmen_Anak_${activeStudent.namaLengkap}_${tanggal}`,
        orientation: 'portrait',
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const handleDownloadClassPdf = async (useModalRef = false) => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingPdf(true);
    try {
      const target = useModalRef ? previewModalRef.current : classExportRef.current;
      await downloadElementAsPdf(target, {
        title: `Asesmen_1_Kelas_${activeClass}_${tanggal}`,
        orientation: 'landscape',
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadClassWord = async (useModalRef = false) => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingWord(true);
    try {
      const target = useModalRef ? previewModalRef.current : classExportRef.current;
      await downloadElementAsWord(target, {
        title: `Asesmen_1_Kelas_${activeClass}_${tanggal}`,
        orientation: 'landscape',
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const handleArtworkPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar (JPG, PNG, WEBP).');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 720;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          setFotoKarya(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          setFotoKarya(result);
        }
      };
      img.onerror = () => setFotoKarya(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const RATING_DESCRIPTIONS = {
    BB: { label: 'BB', title: 'Belum Berkembang', color: 'bg-rose-100 text-rose-800 border-rose-300' },
    MB: { label: 'MB', title: 'Mulai Berkembang', color: 'bg-amber-100 text-amber-900 border-amber-300' },
    BSH: { label: 'BSH', title: 'Berkembang Sesuai Harapan', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    BSB: { label: 'BSB', title: 'Berkembang Sangat Baik', color: 'bg-sky-100 text-sky-800 border-sky-300' },
  };

  const ASPEK_LIST: { key: keyof AssessmentRecord['ratings']; label: string; desc: string }[] = [
    { key: 'agamaBudiPekerti', label: '1. Nilai Agama & Budi Pekerti', desc: 'Doa, adab sopan santun, menyayangi ciptaan Tuhan' },
    { key: 'jatiDiri', label: '2. Jati Diri', desc: 'Kemandirian, percaya diri, kebersihan diri, regulasi emosi' },
    { key: 'literasiSteam', label: '3. Literasi & STEAM', desc: 'Membilang, nalar kritis, pola balok, sains & loose parts' },
    { key: 'motorik', label: '4. Keterampilan Motorik', desc: 'Motorik kasar (melompat, seimbang) & halus (gunting, meronce)' },
    { key: 'sosialEmosional', label: '5. Sosial Emosional', desc: 'Berbagi alat main, mengantre giliran, empati pada teman' },
    { key: 'bahasa', label: '6. Kemampuan Bahasa', desc: 'Berbicara runtut, menjawab pertanyaan, menyimak cerita' },
  ];

  const renderSingleExportSheet = () => (
    <div className="bg-white p-6 space-y-5 font-sans text-slate-900 text-xs">
      {/* Kop Surat Resmi */}
      <KopSurat />

      <div className="text-center">
        <h1 className="font-display font-extrabold text-base uppercase tracking-wide text-slate-900 underline">
          ASESMEN &amp; PENILAIAN AUTENTIK MURID
        </h1>
        <p className="text-[11px] text-slate-600 font-semibold mt-0.5">
          Kurikulum Merdeka PAUD • Tahun Ajaran {schoolProfile.tahunAjaran} • Semester{' '}
          {schoolProfile.semesterAktif}
        </p>
      </div>

      {activeStudent && (
        <>
          {/* Identitas Anak */}
          <div className="flex items-center gap-4 bg-sky-50/70 p-4 rounded-2xl border border-sky-200 break-inside-avoid print-exact-colors">
            <img
              src={activeStudent.fotoUrl}
              alt={activeStudent.namaLengkap}
              className="w-16 h-20 rounded-xl object-cover bg-white border border-slate-300 shrink-0"
            />
            <div className="flex-1 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  Nama Lengkap Anak
                </span>
                <span className="font-extrabold text-slate-900">
                  {activeStudent.namaLengkap} ({activeStudent.namaPanggilan})
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  NISN / Kelompok
                </span>
                <span className="font-bold text-slate-800">
                  {activeStudent.nisn || '-'} / Kelompok {activeStudent.kelompok}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  Tanggal Penilaian
                </span>
                <span className="font-bold text-slate-800">{tanggal}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  Kegiatan Main yang Diamati
                </span>
                <span className="font-bold text-sky-900">{kegiatanNama || '-'}</span>
              </div>
            </div>
          </div>

          {/* A. Skala Capaian Perkembangan 6 Aspek PAUD */}
          <div className="break-inside-avoid">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-800 mb-2">
              A. Ceklis Skala Capaian Perkembangan 6 Aspek PAUD
            </h3>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead className="bg-slate-100 text-slate-900 font-bold">
                <tr>
                  <th className="py-2 px-2.5 border border-slate-300 text-left w-56">
                    Aspek Perkembangan
                  </th>
                  <th className="py-2 px-2.5 border border-slate-300 text-left">
                    Indikator Pengamatan
                  </th>
                  <th className="py-2 px-2.5 border border-slate-300 text-center w-44">
                    Capaian Perkembangan
                  </th>
                </tr>
              </thead>
              <tbody>
                {ASPEK_LIST.map((asp) => {
                  const val = ratings[asp.key];
                  const meta = RATING_DESCRIPTIONS[val];
                  return (
                    <tr key={asp.key}>
                      <td className="py-2 px-2.5 border border-slate-300 font-bold text-slate-800">
                        {asp.label}
                      </td>
                      <td className="py-2 px-2.5 border border-slate-300 text-slate-600">
                        {asp.desc}
                      </td>
                      <td className="py-2 px-2.5 border border-slate-300 text-center font-bold text-slate-900">
                        {meta.label} ({meta.title})
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* B. Catatan Anekdot */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-300 break-inside-avoid space-y-1">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-800">
              B. Catatan Anekdot Harian (Perilaku Unik &amp; Otentik)
            </h3>
            <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
              {catatanAnekdot ||
                `Saat kegiatan ${kegiatanNama}, ${activeStudent.namaPanggilan} mengikuti kegiatan dengan antusias dan gembira.`}
            </p>
          </div>

          {/* C. Hasil Karya */}
          <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 break-inside-avoid space-y-2 print-exact-colors">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-800">
              C. Dokumentasi &amp; Analisis Hasil Karya Anak
            </h3>
            {namaKarya || fotoKarya || deskripsiKarya || analisisCapaian ? (
              <div className="flex items-start gap-4">
                {fotoKarya && (
                  <img
                    src={fotoKarya}
                    alt={namaKarya || 'Hasil Karya'}
                    className="w-32 h-24 rounded-xl object-cover border border-slate-300 bg-white shrink-0"
                  />
                )}
                <div className="space-y-1 text-xs flex-1">
                  <p>
                    <strong>Nama Karya:</strong> {namaKarya || '-'}
                  </p>
                  <p>
                    <strong>Deskripsi Karya:</strong> {deskripsiKarya || '-'}
                  </p>
                  <p>
                    <strong>Analisis Capaian Guru:</strong> {analisisCapaian || '-'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">
                Tidak ada dokumentasi foto hasil karya pada penilaian tanggal ini.
              </p>
            )}
          </div>

          {/* Tanda Tangan */}
          <div className="pt-6 border-t border-slate-300 grid grid-cols-2 text-center text-xs break-inside-avoid">
            <div>
              <p className="text-slate-600 mb-14">
                Mengetahui,
                <br />
                Kepala {schoolProfile.namaSekolah}
              </p>
              <p className="font-bold underline text-slate-900">{principal.nama}</p>
              <p className="text-[10px] text-slate-500">NIP. {principal.nip}</p>
            </div>
            <div>
              <p className="text-slate-600 mb-14">
                {schoolProfile.kota}, {tanggal}
                <br />
                Guru Kelas {activeClass}
              </p>
              <p className="font-bold underline text-slate-900">{classTeacherName}</p>
              <p className="text-[10px] text-slate-500">
                {classTeacher?.nip && classTeacher.nip !== '-'
                  ? `NIP. ${classTeacher.nip}`
                  : 'Guru Kelas PAUD'}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );

  const renderClassExportSheet = () => (
    <div className="bg-white p-6 space-y-5 font-sans text-slate-900 text-xs">
      {/* Kop Surat Resmi */}
      <KopSurat />

      <div className="text-center">
        <h1 className="font-display font-extrabold text-base uppercase tracking-wide text-slate-900 underline">
          REKAPITULASI ASESMEN &amp; PENILAIAN AUTENTIK ANAK (1 KELAS)
        </h1>
        <p className="text-[11px] text-slate-700 font-semibold mt-1">
          Kelompok {activeClass} • Tanggal: {tanggal} • Tahun Ajaran {schoolProfile.tahunAjaran} •
          Semester {schoolProfile.semesterAktif}
        </p>
        <p className="text-[11px] text-slate-600 mt-0.5">
          Kegiatan Main: <strong>{kegiatanNama || '-'}</strong>
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-slate-300 text-[11px]">
          <thead className="bg-amber-50 text-slate-900 font-bold uppercase">
            <tr>
              <th className="py-2 px-2 border border-slate-300 text-center w-9">No</th>
              <th className="py-2 px-2.5 border border-slate-300 text-left w-52">
                Nama Lengkap Murid
              </th>
              <th className="py-2 px-2 border border-slate-300 text-center w-24">NISN</th>
              <th className="py-2 px-2 border border-slate-300 text-center">1. Agama &amp; Moral</th>
              <th className="py-2 px-2 border border-slate-300 text-center">2. Jati Diri</th>
              <th className="py-2 px-2 border border-slate-300 text-center">3. Literasi &amp; STEAM</th>
              <th className="py-2 px-2 border border-slate-300 text-center">4. Motorik</th>
              <th className="py-2 px-2 border border-slate-300 text-center">5. Sosial Emosional</th>
              <th className="py-2 px-2 border border-slate-300 text-center">6. Bahasa</th>
            </tr>
          </thead>
          <tbody>
            {classStudents.map((child, idx) => {
              const currentRates = quickRatings[child.id] || {
                agamaBudiPekerti: 'BSH',
                jatiDiri: 'BSH',
                literasiSteam: 'BSH',
                motorik: 'BSH',
                sosialEmosional: 'BSH',
                bahasa: 'BSH',
              };
              return (
                <tr key={child.id}>
                  <td className="py-2 px-2 border border-slate-300 text-center font-bold">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-2.5 border border-slate-300">
                    <span className="font-bold text-slate-900 block">{child.namaLengkap}</span>
                    <span className="text-[10px] text-slate-500">({child.namaPanggilan})</span>
                  </td>
                  <td className="py-2 px-2 border border-slate-300 text-center font-mono">
                    {child.nisn || '-'}
                  </td>
                  {ASPEK_LIST.map((asp) => (
                    <td
                      key={asp.key}
                      className="py-2 px-2 border border-slate-300 text-center font-extrabold text-slate-900"
                    >
                      {currentRates[asp.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="text-[10px] text-slate-600 font-semibold">
        Keterangan Capaian: BB = Belum Berkembang • MB = Mulai Berkembang • BSH = Berkembang Sesuai
        Harapan • BSB = Berkembang Sangat Baik
      </div>

      {/* Tanda Tangan */}
      <div className="pt-6 border-t border-slate-300 grid grid-cols-2 text-center text-xs break-inside-avoid">
        <div>
          <p className="text-slate-600 mb-14">
            Mengetahui,
            <br />
            Kepala {schoolProfile.namaSekolah}
          </p>
          <p className="font-bold underline text-slate-900">{principal.nama}</p>
          <p className="text-[10px] text-slate-500">NIP. {principal.nip}</p>
        </div>
        <div>
          <p className="text-slate-600 mb-14">
            {schoolProfile.kota}, {tanggal}
            <br />
            Guru Kelas {activeClass}
          </p>
          <p className="font-bold underline text-slate-900">{classTeacherName}</p>
          <p className="text-[10px] text-slate-500">
            {classTeacher?.nip && classTeacher.nip !== '-'
              ? `NIP. ${classTeacher.nip}`
              : 'Guru Kelas PAUD'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-sky-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-400 via-blue-500 to-indigo-500 text-white flex items-center justify-center text-2xl shadow-sm shadow-sky-200">
            ⭐
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-slate-800">
              Asesmen & Penilaian Autentik Anak (PAUD Merdeka)
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Ceklis 6 aspek capaian, catatan anekdot perilaku, dan dokumentasi foto hasil karya anak
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mode switch */}
          <div className="flex items-center bg-slate-100 p-1 rounded-full border border-slate-200 text-xs font-bold">
            <button
              onClick={() => setViewMode('single')}
              className={`px-3.5 py-1.5 rounded-full transition-all ${
                viewMode === 'single'
                  ? 'bg-sky-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              👤 Nilai 1 Anak Detail
            </button>
            <button
              onClick={() => setViewMode('quick')}
              className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1 ${
                viewMode === 'quick'
                  ? 'bg-amber-400 text-amber-950 shadow-2xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>⚡ Asesmen Cepat 1 Kelas</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: SINGLE STUDENT DETAILED ASSESSMENT */}
      {viewMode === 'single' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Left Column: Children list */}
          <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 px-2">
              <span className="font-display font-bold text-xs text-slate-700 uppercase tracking-wider">
                Daftar Anak Kelas {activeClass}
              </span>
              <span className="text-[11px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">
                {classStudents.length} Siswa
              </span>
            </div>

            <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
              {classStudents.map((child) => {
                const isSelected = child.id === activeStudent?.id;
                const childAssessments = assessments.filter(a => a.studentId === child.id);
                const hasAssessed = childAssessments.length > 0;

                return (
                  <button
                    key={child.id}
                    onClick={() => setActiveStudentId(child.id)}
                    className={`w-full p-2.5 rounded-2xl text-left flex items-center justify-between gap-2.5 transition-all ${
                      isSelected
                        ? 'bg-sky-500 text-white shadow-md shadow-sky-200 font-bold scale-[1.01]'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={child.fotoUrl}
                        alt={child.namaLengkap}
                        className="w-8 h-8 rounded-full bg-white border border-slate-200 p-0.5 object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {child.namaPanggilan}
                        </div>
                        <div className={`text-[10px] truncate ${isSelected ? 'text-sky-100' : 'text-slate-400'}`}>
                          {child.namaLengkap}
                        </div>
                      </div>
                    </div>

                    {hasAssessed ? (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        ✓ {childAssessments.length}
                      </span>
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" title="Belum dinilai" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column (3 Cols): Assessment Form for Active Child */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Student Identity Card */}
            <div className="bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600 rounded-3xl p-5 text-white shadow-md flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3.5">
                <img
                  src={activeStudent?.fotoUrl}
                  alt={activeStudent?.namaLengkap}
                  className="w-14 h-14 rounded-full bg-white p-1 border-2 border-white/60 object-cover shadow-sm"
                />
                <div>
                  <h2 className="font-display font-extrabold text-lg tracking-tight">
                    {activeStudent?.namaLengkap} ({activeStudent?.namaPanggilan})
                  </h2>
                  <div className="text-xs text-sky-100 flex items-center gap-2 mt-0.5">
                    <span>NISN: {activeStudent?.nisn}</span>
                    <span>•</span>
                    <span>Kelompok {activeStudent?.kelompok}</span>
                    <span>•</span>
                    <span>{activeStudent?.tempatTanggalLahir}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="px-3 py-1.5 bg-white/20 text-white rounded-xl text-xs font-bold border border-white/30 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Riwayat & Kelola Asesmen Anak (Tambah, Salin, Hapus) */}
            <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-sky-600" />
                  <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-700">
                    Riwayat Asesmen {activeStudent?.namaPanggilan}
                  </h3>
                  <span className="text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full">
                    {activeStudentAssessments.length} Catatan
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleStartAddNew}
                    disabled={!activeStudent}
                    className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Asesmen</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenCopyModal()}
                    disabled={!activeStudent}
                    className="px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-500 disabled:opacity-60 text-amber-950 font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors"
                    title="Salin asesmen ini untuk murid yang sama atau murid lain"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Asesmen</span>
                  </button>
                  {selectedRecordId && (
                    <button
                      type="button"
                      onClick={() => {
                        const rec = activeStudentAssessments.find(a => a.id === selectedRecordId);
                        if (rec) setDeleteTarget(rec);
                      }}
                      disabled={!activeStudent}
                      className="px-3.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1.5 transition-colors"
                      title="Hapus asesmen yang sedang dipilih"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Asesmen</span>
                    </button>
                  )}
                </div>
              </div>

              {activeStudentAssessments.length === 0 ? (
                <div className="text-center py-4 px-3 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                  Belum ada catatan asesmen untuk <strong>{activeStudent?.namaPanggilan}</strong>. Isi lembar di bawah lalu klik <strong>Simpan Asesmen</strong>.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {activeStudentAssessments.map((rec) => {
                    const isActiveRec = rec.id === selectedRecordId;
                    return (
                      <div
                        key={rec.id}
                        onClick={() => loadRecordIntoForm(rec)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            loadRecordIntoForm(rec);
                          }
                        }}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-2 text-xs ${
                          isActiveRec
                            ? 'bg-sky-50 border-sky-400 ring-1 ring-sky-300 shadow-2xs'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`font-extrabold text-[11px] ${isActiveRec ? 'text-sky-900' : 'text-slate-800'}`}>
                              {rec.tanggal}
                            </span>
                            {rec.hasilKarya && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                                Karya
                              </span>
                            )}
                            {isActiveRec && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-600 text-white">
                                Dipilih
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-slate-700 truncate" title={rec.kegiatanNama}>
                            {rec.kegiatanNama || 'Kegiatan Pembelajaran Harian'}
                          </p>
                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            {ASPEK_LIST.map((asp, idx) => {
                              const rate = rec.ratings?.[asp.key] || 'BSH';
                              const meta = RATING_DESCRIPTIONS[rate];
                              return (
                                <span
                                  key={asp.key}
                                  title={`${asp.label}: ${meta.title}`}
                                  className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${meta.color}`}
                                >
                                  {idx + 1}:{rate}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div
                          className="flex flex-col gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenCopyModal(rec)}
                            title="Salin asesmen ini"
                            className="p-1.5 rounded-lg bg-white hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rec)}
                            title="Hapus asesmen ini"
                            className="p-1.5 rounded-lg bg-white hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Assessment Input Sheet */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
              {/* Status mode banner */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold border ${
                    selectedRecordId
                      ? 'bg-sky-50 text-sky-800 border-sky-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {selectedRecordId
                    ? `Mode: Mengedit Asesmen (${tanggal})`
                    : 'Mode: Tambah Asesmen Baru'}
                </span>
                {selectedRecordId && (
                  <button
                    type="button"
                    onClick={handleStartAddNew}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Buat Asesmen Baru</span>
                  </button>
                )}
              </div>
              
              {/* Context activity */}
              <div>
                <label className="block font-display font-bold text-xs uppercase tracking-wider text-slate-700 mb-1">
                  Kegiatan Main yang Diamati:
                </label>
                <input
                  type="text"
                  value={kegiatanNama}
                  onChange={(e) => setKegiatanNama(e.target.value)}
                  placeholder="Contoh: Sentra Balok Kandang Kucing & Topeng Wajah"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-sky-400 focus:outline-hidden"
                />
              </div>

              {/* SECTION 1: CHECKLIST 6 ASPEK PERKEMBANGAN PAUD */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="font-display font-bold text-sm text-slate-800">
                    A. Skala Capaian Perkembangan 6 Aspek PAUD
                  </h3>
                  <div className="flex items-center gap-2 text-[10px] text-slate-500 font-bold">
                    <span className="text-rose-600">BB = Belum</span>
                    <span className="text-amber-600">MB = Mulai</span>
                    <span className="text-emerald-600">BSH = Sesuai</span>
                    <span className="text-sky-600">BSB = Sangat Baik</span>
                  </div>
                </div>

                <div className="space-y-3">
                  {ASPEK_LIST.map((asp) => {
                    const currentRating = ratings[asp.key];

                    return (
                      <div 
                        key={asp.key}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 block text-xs">
                            {asp.label}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {asp.desc}
                          </span>
                        </div>

                        {/* 4 Rating Buttons */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {(['BB', 'MB', 'BSH', 'BSB'] as AssessmentRating[]).map((r) => {
                            const isSelected = currentRating === r;
                            const meta = RATING_DESCRIPTIONS[r];

                            return (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setRatings({ ...ratings, [asp.key]: r })}
                                className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all border ${
                                  isSelected
                                    ? r === 'BSB' 
                                      ? 'bg-sky-500 text-white border-sky-500 shadow-xs font-extrabold scale-105'
                                      : r === 'BSH'
                                      ? 'bg-emerald-500 text-white border-emerald-500 shadow-xs font-extrabold scale-105'
                                      : r === 'MB'
                                      ? 'bg-amber-400 text-amber-950 border-amber-400 shadow-xs font-extrabold scale-105'
                                      : 'bg-rose-500 text-white border-rose-500 shadow-xs font-extrabold scale-105'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                                title={meta.title}
                              >
                                {r}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 2: CATATAN ANEKDOT */}
              <div className="space-y-2 pt-2">
                <h3 className="font-display font-bold text-sm text-slate-800 flex items-center gap-2">
                  <span>📖</span>
                  <span>B. Catatan Anekdot Harian (Perilaku Unik & Otentik)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Tuliskan interaksi nyata anak, ucapan/dialog menarik, atau respon emosi saat menyelesaikan tantangan main.
                </p>
                <textarea
                  rows={3}
                  value={catatanAnekdot}
                  onChange={(e) => setCatatanAnekdot(e.target.value)}
                  placeholder="Contoh: Saat bermain peran dokter hewan, Rayyan berinisiatif menenangkan boneka kucing yang menangis sambil berbisik: Jangan takut ya meong, ini obatnya manis..."
                  className="w-full p-3.5 border border-slate-200 rounded-2xl text-xs leading-relaxed focus:ring-2 focus:ring-sky-400 focus:outline-hidden"
                />
              </div>

              {/* SECTION 3: HASIL KARYA ANAK */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-slate-800 flex items-center gap-2">
                    <span>🖼️</span>
                    <span>C. Penilaian Hasil Karya Anak</span>
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 font-semibold">
                      Opsional jika ada produk seni/balok
                    </span>
                    {hasHasilKarya && (
                      <button
                        type="button"
                        onClick={() => setShowDeleteKaryaConfirm(true)}
                        className="px-3 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] inline-flex items-center gap-1 transition-colors"
                        title="Hapus seluruh data penilaian hasil karya pada asesmen ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus Hasil Karya</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick preset artwork selector */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                    Contoh Karya:
                  </span>
                  {SAMPLE_ARTWORKS.map((sample, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setNamaKarya(sample.nama);
                        setFotoKarya(sample.url);
                        setDeskripsiKarya(sample.deskripsi);
                        setAnalisisCapaian(sample.analisis);
                      }}
                      className="px-3 py-1 rounded-full bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 text-[11px] font-semibold border border-slate-200 whitespace-nowrap shrink-0 transition-all"
                    >
                      + {sample.nama}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 text-xs mb-1">Nama Hasil Karya</label>
                    <input
                      type="text"
                      placeholder="Contoh: Topeng Wajah Kucing Kuning"
                      value={namaKarya}
                      onChange={(e) => setNamaKarya(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />

                    <label className="block font-semibold text-slate-700 text-xs mt-2.5 mb-1">
                      Foto Karya / Dokumentasi (Upload dari PC)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="cursor-pointer px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-2xs transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Foto dari PC</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleArtworkPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {fotoKarya && (
                        <button
                          type="button"
                          onClick={() => setFotoKarya('')}
                          className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs inline-flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Foto</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Pilih file foto hasil karya dari perangkat Anda (JPG, PNG, WEBP).
                    </p>

                    <label className="block font-semibold text-slate-700 text-xs mt-2.5 mb-1">Deskripsi Hasil Karya</label>
                    <textarea
                      rows={2}
                      placeholder="Apa yang dibuat anak, warna yang dipilih..."
                      value={deskripsiKarya}
                      onChange={(e) => setDeskripsiKarya(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 text-xs mb-1">Pratinjau Foto Karya</label>
                    <div className="h-40 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center relative">
                      {fotoKarya ? (
                        <img
                          src={fotoKarya}
                          alt="Hasil Karya"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center text-slate-400 p-4">
                          <ImageIcon className="w-8 h-8 mx-auto mb-1 opacity-50" />
                          <span className="text-[11px]">Belum ada foto karya terpilih</span>
                        </div>
                      )}
                    </div>

                    <label className="block font-semibold text-slate-700 text-xs mt-2.5 mb-1">Analisis Capaian Guru</label>
                    <input
                      type="text"
                      placeholder="Contoh: Koordinasi motorik halus berkembang sangat baik"
                      value={analisisCapaian}
                      onChange={(e) => setAnalisisCapaian(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Save & Export Buttons */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode('single')}
                  disabled={!activeStudent}
                  className="px-4 py-2.5 rounded-full bg-slate-700 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>Pratinjau</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSinglePdf(false)}
                  disabled={isDownloadingPdf || isDownloadingWord || !activeStudent}
                  className="px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
                >
                  {isDownloadingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>{isDownloadingPdf ? 'Menyimpan PDF...' : 'Simpan PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSingleWord(false)}
                  disabled={isDownloadingPdf || isDownloadingWord || !activeStudent}
                  className="px-4 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
                >
                  {isDownloadingWord ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  <span>{isDownloadingWord ? 'Menyimpan Word...' : 'Simpan Word'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveSingle}
                  className="px-6 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-md shadow-indigo-200 flex items-center gap-2 transition-transform hover:scale-105"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {selectedRecordId
                      ? `Perbarui Asesmen ${activeStudent?.namaPanggilan}`
                      : `Simpan Asesmen Baru ${activeStudent?.namaPanggilan} 🎉`}
                  </span>
                </button>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* MODE 2: QUICK ASSESSMENT 1 CLASS (5 MINUTES) */}
      {viewMode === 'quick' && (
        <div className="bg-white rounded-3xl p-6 border border-amber-200/80 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">⚡</span>
                <h2 className="font-display font-extrabold text-base text-slate-800">
                  Asesmen Cepat Satu Kelas (5 Menit Selesai)
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik tombol nilai (BB, MB, BSH, BSB) pada baris masing-masing anak, lalu simpan sekaligus dalam 1 klik!
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => setPreviewMode('class')}
                className="px-4 py-2.5 rounded-full bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Pratinjau</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadClassPdf(false)}
                disabled={isDownloadingPdf || isDownloadingWord}
                className="px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
              >
                {isDownloadingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isDownloadingPdf ? 'Menyimpan PDF...' : 'Simpan PDF'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadClassWord(false)}
                disabled={isDownloadingPdf || isDownloadingWord}
                className="px-4 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
              >
                {isDownloadingWord ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                <span>{isDownloadingWord ? 'Menyimpan Word...' : 'Simpan Word'}</span>
              </button>
              <button
                type="button"
                onClick={handleSaveQuickClass}
                className="px-6 py-2.5 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 font-extrabold text-xs shadow-md flex items-center gap-2 transition-transform hover:scale-105"
              >
                <Check className="w-4 h-4" />
                <span>Simpan Asesmen Cepat 1 Kelas 🎉</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-amber-50/70 border-b border-amber-100 text-amber-950 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-3 w-40">Siswa</th>
                  <th className="py-3 px-3 text-center">1. Agama & Moral</th>
                  <th className="py-3 px-3 text-center">2. Jati Diri</th>
                  <th className="py-3 px-3 text-center">3. STEAM</th>
                  <th className="py-3 px-3 text-center">4. Motorik</th>
                  <th className="py-3 px-3 text-center">5. Sosial Emosional</th>
                  <th className="py-3 px-3 text-center">6. Bahasa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classStudents.map((child) => {
                  const currentRates = quickRatings[child.id] || {
                    agamaBudiPekerti: 'BSH',
                    jatiDiri: 'BSH',
                    literasiSteam: 'BSH',
                    motorik: 'BSH',
                    sosialEmosional: 'BSH',
                    bahasa: 'BSH'
                  };

                  return (
                    <tr key={child.id} className="hover:bg-amber-50/30 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <img
                            src={child.fotoUrl}
                            alt={child.namaPanggilan}
                            className="w-7 h-7 rounded-full bg-white border border-slate-200 object-cover"
                          />
                          <div>
                            <span className="font-bold text-slate-800 block">{child.namaPanggilan}</span>
                            <span className="text-[10px] text-slate-400 truncate max-w-[120px] block">{child.namaLengkap}</span>
                          </div>
                        </div>
                      </td>

                      {/* 6 Aspects */}
                      {ASPEK_LIST.map((asp) => {
                        const val = currentRates[asp.key];

                        return (
                          <td key={asp.key} className="py-3 px-2 text-center">
                            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-200">
                              {(['MB', 'BSH', 'BSB'] as AssessmentRating[]).map((r) => {
                                const isSel = val === r;
                                return (
                                  <button
                                    key={r}
                                    type="button"
                                    onClick={() => {
                                      setQuickRatings({
                                        ...quickRatings,
                                        [child.id]: {
                                          ...currentRates,
                                          [asp.key]: r
                                        }
                                      });
                                    }}
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                                      isSel
                                        ? r === 'BSB'
                                          ? 'bg-sky-500 text-white font-extrabold shadow-2xs'
                                          : r === 'BSH'
                                          ? 'bg-emerald-500 text-white font-extrabold shadow-2xs'
                                          : 'bg-amber-400 text-amber-950 font-extrabold shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    {r}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRATINJAU MODAL (1 ANAK / 1 KELAS) */}
      {previewMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
          <div
            className={`bg-white rounded-3xl ${
              previewMode === 'class' ? 'max-w-5xl' : 'max-w-4xl'
            } w-full p-6 lg:p-8 shadow-2xl my-8 border border-slate-200 max-h-[90vh] overflow-y-auto print-container print:max-h-none print:overflow-visible print:my-0`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800 flex items-center gap-2">
                  <Printer className="w-5 h-5 text-sky-600" />
                  <span>
                    {previewMode === 'single'
                      ? `Pratinjau Asesmen & Penilaian Autentik - ${activeStudent?.namaLengkap || ''}`
                      : `Pratinjau Rekap Asesmen 1 Kelas (Kelompok ${activeClass})`}
                  </span>
                </h3>
                <span className="text-xs text-slate-500">
                  Periksa kesesuaian data sebelum disimpan sebagai PDF atau Word
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() =>
                    previewMode === 'single'
                      ? handleDownloadSinglePdf(true)
                      : handleDownloadClassPdf(true)
                  }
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
                  type="button"
                  onClick={() =>
                    previewMode === 'single'
                      ? handleDownloadSingleWord(true)
                      : handleDownloadClassWord(true)
                  }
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
                  type="button"
                  onClick={() => setPreviewMode(null)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div ref={previewModalRef} className="mt-6 print:mt-0 border border-slate-200 rounded-2xl overflow-hidden">
              {previewMode === 'single' ? renderSingleExportSheet() : renderClassExportSheet()}
            </div>
          </div>
        </div>
      )}

      {/* HIDDEN PRINTABLE EXPORT SHEET 1: SINGLE CHILD ASSESSMENT */}
      <div
        aria-hidden="true"
        className="fixed -left-[99999px] top-0 pointer-events-none opacity-0 no-print"
        style={{ width: '794px' }}
      >
        <div ref={singleExportRef}>{renderSingleExportSheet()}</div>
      </div>

      {/* HIDDEN PRINTABLE EXPORT SHEET 2: FULL CLASS QUICK ASSESSMENT */}
      <div
        aria-hidden="true"
        className="fixed -left-[99999px] top-0 pointer-events-none opacity-0 no-print"
        style={{ width: '1123px' }}
      >
        <div ref={classExportRef}>{renderClassExportSheet()}</div>
      </div>

      {/* MODAL KONFIRMASI HAPUS ASESMEN */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs no-print">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Hapus Catatan Asesmen?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tindakan ini akan memperbarui nilai rapor otomatis.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100 text-xs space-y-1">
              <p className="font-bold text-slate-900">
                {activeStudent?.namaLengkap || 'Murid'} ({deleteTarget.tanggal})
              </p>
              <p className="text-slate-700">{deleteTarget.kegiatanNama || 'Kegiatan Pembelajaran Harian'}</p>
              {deleteTarget.hasilKarya && (
                <p className="text-[11px] font-semibold text-rose-700 pt-1">
                  Bagian C. Penilaian Hasil Karya (&ldquo;{deleteTarget.hasilKarya.namaKarya || 'Karya Seni Bermain'}&rdquo;) juga akan otomatis terhapus.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus Asesmen</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL SALIN ASESMEN */}
      {copyTarget && activeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs no-print">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-amber-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <Copy className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Salin Asesmen &amp; Penilaian Autentik
                  </h3>
                  <p className="text-xs text-slate-500">
                    Duplikasi penilaian dari <strong>{activeStudent.namaPanggilan}</strong> ({copyTarget.tanggal})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCopyTarget(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Target choice */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCopyMode('same')}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    copyMode === 'same'
                      ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold ring-1 ring-amber-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-extrabold">Untuk Murid Ini</div>
                  <div className="text-[11px] opacity-80 truncate">{activeStudent.namaLengkap}</div>
                </button>
                <button
                  type="button"
                  onClick={() => setCopyMode('other')}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    copyMode === 'other'
                      ? 'bg-sky-50 border-sky-400 text-sky-950 font-bold ring-1 ring-sky-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-extrabold">Ke Murid Lain</div>
                  <div className="text-[11px] opacity-80">Pilih murid tujuan</div>
                </button>
              </div>

              {copyMode === 'other' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pilih Murid Tujuan</label>
                  <select
                    value={copyTargetStudentId}
                    onChange={(e) => setCopyTargetStudentId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold bg-white focus:ring-2 focus:ring-sky-400 focus:outline-hidden"
                  >
                    {classStudents
                      .filter(s => s.id !== activeStudent.id)
                      .map(s => (
                        <option key={s.id} value={s.id}>
                          {s.namaLengkap} ({s.namaPanggilan}) — Kelas {s.kelompok}
                        </option>
                      ))}
                    {students
                      .filter(s => s.kelompok !== activeClass && s.id !== activeStudent.id)
                      .map(s => (
                        <option key={s.id} value={s.id}>
                          {s.namaLengkap} ({s.namaPanggilan}) — Kelas {s.kelompok}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tanggal Asesmen Salinan</label>
                  <input
                    type="date"
                    value={copyTargetTanggal}
                    onChange={(e) => setCopyTargetTanggal(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-sky-400 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Kegiatan</label>
                  <input
                    type="text"
                    value={copyTargetKegiatan}
                    onChange={(e) => setCopyTargetKegiatan(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-sky-400 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="font-bold text-slate-700 block">Bagian yang Ikut Disalin:</span>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={true}
                    disabled
                    className="rounded accent-sky-600"
                  />
                  <span>Nilai capaian 6 aspek perkembangan (wajib disalin)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={copyIncludeAnekdot}
                    onChange={(e) => setCopyIncludeAnekdot(e.target.checked)}
                    className="rounded accent-sky-600"
                  />
                  <span>Catatan anekdot harian</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={copyIncludeKarya}
                    disabled={!copyTarget.hasilKarya}
                    onChange={(e) => setCopyIncludeKarya(e.target.checked)}
                    className="rounded accent-sky-600"
                  />
                  <span className={!copyTarget.hasilKarya ? 'text-slate-400' : ''}>
                    Dokumentasi &amp; analisis hasil karya {!copyTarget.hasilKarya ? '(kosong)' : ''}
                  </span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCopyTarget(null)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmCopy}
                className="px-5 py-2 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 font-extrabold text-xs shadow-sm flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin &amp; Simpan Asesmen</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS HASIL KARYA */}
      {showDeleteKaryaConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs no-print">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Hapus Penilaian Hasil Karya?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Catatan asesmen lainnya tetap tersimpan aman.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteKaryaConfirm(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100 text-xs space-y-1">
              <p className="font-bold text-slate-900">
                {namaKarya || 'Penilaian Hasil Karya'}
              </p>
              <p className="text-slate-700">
                Nama karya, foto, deskripsi, dan analisis capaian pada asesmen ini akan dihapus.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowDeleteKaryaConfirm(false)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteHasilKarya}
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus Hasil Karya</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
