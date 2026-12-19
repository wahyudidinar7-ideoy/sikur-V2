import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  Printer, 
  Search, 
  Check, 
  Edit3, 
  User, 
  Award, 
  Layers, 
  Wand2, 
  Download,
  Calendar,
  Smile,
  Heart,
  Loader2,
  FileText,
  Upload,
  Trash2,
  X,
  Image as ImageIcon,
  RotateCcw,
  Copy
} from 'lucide-react';
import { RaportNarrative, Student, AssessmentRecord, SchoolProfile, SemesterType, ClassType, Teacher, ProtaItem } from '../types';
import {
  generateRaportNarrativeFromAssessments,
  generateProyekP5FromContext,
  ASSESSMENT_RATING_META,
  buildStudentAssessmentSyncKey,
  computeElementRatingsFromAssessments
} from '../utils/aiGenerator';
import { fireJoyfulConfetti } from '../utils/confetti';
import { getClassTeacher, getClassTeacherName, getPrincipalInfo } from '../utils/teacherSync';
import { TanggalPenetapanModal } from '../components/TanggalPenetapanModal';
import { KopSurat } from '../components/KopSurat';
import { downloadElementAsPdf, downloadElementAsWord, printElementNow } from '../utils/printHelper';
import {
  LOGO_PGRI_DATA_URL,
  loadSavedCoverLogo,
  saveCoverLogo,
  exportLogoAsPng,
  exportPgriLogoAsSvg
} from '../utils/coverArt';
import tkCoverKidsTop from '../assets/images/tk_cover_kids_top_1797588736563.jpg';
import tkCoverKidsBottom from '../assets/images/tk_cover_kids_bottom_1797588736508.jpg';

type NarrativeFieldKey =
  | 'narasiAgamaBudiPekerti'
  | 'narasiJatiDiri'
  | 'narasiLiterasiSteam'
  | 'narasiMotorik'
  | 'narasiSosialEmosional'
  | 'narasiBahasa';

const CAPAIAN_ASPECTS: {
  key: keyof AssessmentRecord['ratings'];
  narasiKey: NarrativeFieldKey;
  number: string;
  title: string;
  subtitle?: string;
  color: string;
  accentBorder: string;
  numBadgeClass: string;
}[] = [
  {
    key: 'agamaBudiPekerti',
    narasiKey: 'narasiAgamaBudiPekerti',
    number: '1',
    title: 'Nilai Agama dan Budi Pekerti',
    color: 'text-emerald-900',
    accentBorder: 'border-l-emerald-500',
    numBadgeClass: 'bg-emerald-600 text-white',
  },
  {
    key: 'jatiDiri',
    narasiKey: 'narasiJatiDiri',
    number: '2',
    title: 'Jati Diri (Kemandirian & Regulasi Diri)',
    color: 'text-sky-900',
    accentBorder: 'border-l-sky-500',
    numBadgeClass: 'bg-sky-600 text-white',
  },
  {
    key: 'literasiSteam',
    narasiKey: 'narasiLiterasiSteam',
    number: '3',
    title: 'Dasar-Dasar Literasi & STEAM',
    subtitle: 'Matematika, Sains, Teknologi, Rekayasa & Seni',
    color: 'text-purple-900',
    accentBorder: 'border-l-purple-500',
    numBadgeClass: 'bg-purple-600 text-white',
  },
  {
    key: 'motorik',
    narasiKey: 'narasiMotorik',
    number: '4',
    title: 'Keterampilan Fisik Motorik (Kasar & Halus)',
    color: 'text-amber-900',
    accentBorder: 'border-l-amber-500',
    numBadgeClass: 'bg-amber-600 text-white',
  },
  {
    key: 'sosialEmosional',
    narasiKey: 'narasiSosialEmosional',
    number: '5',
    title: 'Sosial Emosional & Gotong Royong',
    color: 'text-pink-900',
    accentBorder: 'border-l-pink-500',
    numBadgeClass: 'bg-pink-600 text-white',
  },
  {
    key: 'bahasa',
    narasiKey: 'narasiBahasa',
    number: '6',
    title: 'Kemampuan Bahasa & Komunikasi',
    color: 'text-blue-900',
    accentBorder: 'border-l-blue-500',
    numBadgeClass: 'bg-blue-600 text-white',
  },
];

const createAvatarFallbackDataUrl = (student: Student): string => {
  const initial = (student.namaPanggilan || student.namaLengkap || 'A').trim().charAt(0).toUpperCase();
  const bg = student.jenisKelamin === 'Perempuan' ? '#FCE7F3' : '#E0F2FE';
  const accent = student.jenisKelamin === 'Perempuan' ? '#DB2777' : '#0284C7';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <rect width="128" height="128" rx="20" fill="${bg}"/>
    <circle cx="64" cy="48" r="22" fill="${accent}" opacity="0.88"/>
    <path d="M26 112c0-21 17-34 38-34s38 13 38 34" fill="${accent}" opacity="0.88"/>
    <text x="64" y="56" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="bold" fill="#ffffff">${initial}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

interface RaportViewProps {
  students: Student[];
  raportList: RaportNarrative[];
  assessments: AssessmentRecord[];
  schoolProfile: SchoolProfile;
  teachers: Teacher[];
  activeClass: ClassType;
  protaList?: ProtaItem[];
  onSaveRaportList: (list: RaportNarrative[]) => void;
}

export const RaportView: React.FC<RaportViewProps> = ({
  students,
  raportList,
  assessments,
  schoolProfile,
  teachers,
  activeClass,
  protaList = [],
  onSaveRaportList
}) => {
  const classStudents = students.filter(s => s.kelompok === activeClass);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(classStudents[0]?.id || '');
  const [selectedSemester, setSelectedSemester] = useState<SemesterType>(schoolProfile.semesterAktif);
  const [isEditing, setIsEditing] = useState(false);
  const [showCoverPreview, setShowCoverPreview] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState<false | 'single' | 'batch'>(false);
  const [paperSize, setPaperSize] = useState<'f4' | 'a4'>('f4');
  const [showTanggalModal, setShowTanggalModal] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [printFallbackPdf, setPrintFallbackPdf] = useState<{ url: string; fileName: string } | null>(null);
  const [savedCoverLogo, setSavedCoverLogo] = useState<string | null>(() => loadSavedCoverLogo());
  const [showLogoModal, setShowLogoModal] = useState(false);
  const [draftCoverLogo, setDraftCoverLogo] = useState<string | null>(null);
  const [isExportingLogo, setIsExportingLogo] = useState(false);
  const [photoCopyModal, setPhotoCopyModal] = useState<
    | null
    | { mode: 'single'; sourceAspectKey: keyof AssessmentRecord['ratings']; photoUrl: string }
    | { mode: 'all' }
  >(null);
  const [copyPhotoElements, setCopyPhotoElements] = useState<(keyof AssessmentRecord['ratings'])[]>([]);
  const [copyPhotoTargetStudentIds, setCopyPhotoTargetStudentIds] = useState<string[]>([]);
  const [copyPhotoOnlyEmpty, setCopyPhotoOnlyEmpty] = useState<boolean>(true);
  const [copyPhotoIncludeSelf, setCopyPhotoIncludeSelf] = useState<boolean>(false);
  const printContentRef = useRef<HTMLDivElement>(null);

  const activeCoverLogo = savedCoverLogo || LOGO_PGRI_DATA_URL;

  const activeStudent = students.find(s => s.id === selectedStudentId) || classStudents[0];
  const studentKelompok = activeStudent?.kelompok || activeClass;
  const classTeacher = getClassTeacher(teachers, studentKelompok);
  const classTeacherName = getClassTeacherName(teachers, studentKelompok);
  const principal = getPrincipalInfo(teachers, schoolProfile);

  const syncRaportWithAssessments = (
    student: Student,
    existing: RaportNarrative | undefined,
    teacherName: string
  ): RaportNarrative => {
    const currentSyncKey = buildStudentAssessmentSyncKey(student.id, assessments);
    const hasAssessmentData = currentSyncKey !== 'empty';
    const elementSummaries = computeElementRatingsFromAssessments(student.id, assessments);
    const computedNilaiCapaian: RaportNarrative['nilaiCapaian'] = {
      agamaBudiPekerti: elementSummaries.agamaBudiPekerti.rating,
      jatiDiri: elementSummaries.jatiDiri.rating,
      literasiSteam: elementSummaries.literasiSteam.rating,
      motorik: elementSummaries.motorik.rating,
      sosialEmosional: elementSummaries.sosialEmosional.rating,
      bahasa: elementSummaries.bahasa.rating,
    };

    if (!existing) {
      return generateRaportNarrativeFromAssessments(
        student,
        selectedSemester,
        assessments,
        teacherName,
        principal.nama
      );
    }

    if (hasAssessmentData && existing.asesmenSyncKey !== currentSyncKey) {
      const auto = generateRaportNarrativeFromAssessments(
        student,
        selectedSemester,
        assessments,
        teacherName,
        principal.nama
      );
      const syncedProyekP5 = generateProyekP5FromContext(
        student,
        selectedSemester,
        assessments,
        existing.proyekP5?.judul
      );
      return {
        ...existing,
        narasiAgamaBudiPekerti: auto.narasiAgamaBudiPekerti,
        narasiJatiDiri: auto.narasiJatiDiri,
        narasiLiterasiSteam: auto.narasiLiterasiSteam,
        narasiMotorik: auto.narasiMotorik,
        narasiSosialEmosional: auto.narasiSosialEmosional,
        narasiBahasa: auto.narasiBahasa,
        proyekP5: syncedProyekP5,
        nilaiCapaian: auto.nilaiCapaian,
        asesmenSyncKey: currentSyncKey,
        tandaTangan: {
          guruKelas: teacherName,
          kepalaSekolah: principal.nama
        }
      };
    }

    return {
      ...existing,
      nilaiCapaian: hasAssessmentData ? computedNilaiCapaian : (existing.nilaiCapaian || computedNilaiCapaian),
      tandaTangan: {
        guruKelas: teacherName,
        kepalaSekolah: principal.nama
      }
    };
  };

  // Find or generate raport narrative for active student (auto-synced with assessments)
  const existingActiveRaport = raportList.find(
    r => r.studentId === activeStudent?.id && r.semester === selectedSemester
  );
  const activeRaport = activeStudent
    ? syncRaportWithAssessments(activeStudent, existingActiveRaport, classTeacherName)
    : null;

  const [formData, setFormData] = useState<RaportNarrative | null>(activeRaport);

  // Sync form when student, semester, assessments, or teachers change
  React.useEffect(() => {
    if (activeStudent) {
      const found = raportList.find(
        r => r.studentId === activeStudent.id && r.semester === selectedSemester
      );
      setFormData(syncRaportWithAssessments(activeStudent, found, classTeacherName));
      setIsEditing(false);
    }
  }, [selectedStudentId, selectedSemester, raportList, assessments, teachers, classTeacherName, principal.nama]);

  const handleSaveRaport = () => {
    if (!formData) return;
    const syncedFormData: RaportNarrative = {
      ...formData,
      asesmenSyncKey: buildStudentAssessmentSyncKey(formData.studentId, assessments),
      tandaTangan: {
        guruKelas: classTeacherName,
        kepalaSekolah: principal.nama
      }
    };
    const exists = raportList.some(
      r => r.studentId === syncedFormData.studentId && r.semester === syncedFormData.semester
    );
    let updated: RaportNarrative[];
    if (exists) {
      updated = raportList.map(r => 
        r.studentId === syncedFormData.studentId && r.semester === syncedFormData.semester ? syncedFormData : r
      );
    } else {
      updated = [...raportList, syncedFormData];
    }
    onSaveRaportList(updated);
    setIsEditing(false);
    fireJoyfulConfetti();
  };

  const handleSaveTanggalPenetapan = (value: string, applyAll?: boolean) => {
    if (!formData || !activeStudent) return;
    const cleanedTanggal = value.trim() || formData.tempatTanggalRapor;

    let updated: RaportNarrative[];
    if (applyAll) {
      const updatedMap = new Map<string, RaportNarrative>();
      raportList.forEach(r => {
        updatedMap.set(`${r.studentId}__${r.semester}`, r);
      });
      classStudents.forEach(student => {
        const key = `${student.id}__${selectedSemester}`;
        const existing = updatedMap.get(key);
        const teacherName = getClassTeacherName(teachers, student.kelompok);
        if (existing) {
          updatedMap.set(key, {
            ...existing,
            tempatTanggalRapor: cleanedTanggal,
            tandaTangan: {
              guruKelas: teacherName,
              kepalaSekolah: principal.nama,
            },
          });
        } else {
          const auto = generateRaportNarrativeFromAssessments(
            student,
            selectedSemester,
            assessments,
            teacherName,
            principal.nama
          );
          updatedMap.set(key, {
            ...auto,
            tempatTanggalRapor: cleanedTanggal,
          });
        }
      });
      updated = Array.from(updatedMap.values());
    } else {
      const syncedFormData: RaportNarrative = {
        ...formData,
        tempatTanggalRapor: cleanedTanggal,
        tandaTangan: {
          guruKelas: classTeacherName,
          kepalaSekolah: principal.nama,
        },
      };
      const exists = raportList.some(
        r => r.studentId === syncedFormData.studentId && r.semester === syncedFormData.semester
      );
      updated = exists
        ? raportList.map(r =>
            r.studentId === syncedFormData.studentId && r.semester === syncedFormData.semester
              ? syncedFormData
              : r
          )
        : [...raportList, syncedFormData];
    }

    setFormData({
      ...formData,
      tempatTanggalRapor: cleanedTanggal,
    });
    onSaveRaportList(updated);
    setShowTanggalModal(false);
    fireJoyfulConfetti();
  };

  const handleRegenerateNarrative = () => {
    if (!activeStudent) return;
    const auto = generateRaportNarrativeFromAssessments(
      activeStudent,
      selectedSemester,
      assessments,
      classTeacherName,
      principal.nama
    );
    setFormData(prev => ({
      ...(prev || auto),
      narasiAgamaBudiPekerti: auto.narasiAgamaBudiPekerti,
      narasiJatiDiri: auto.narasiJatiDiri,
      narasiLiterasiSteam: auto.narasiLiterasiSteam,
      narasiMotorik: auto.narasiMotorik,
      narasiSosialEmosional: auto.narasiSosialEmosional,
      narasiBahasa: auto.narasiBahasa,
      proyekP5: generateProyekP5FromContext(
        activeStudent,
        selectedSemester,
        assessments,
        prev?.proyekP5?.judul
      ),
      nilaiCapaian: auto.nilaiCapaian,
      asesmenSyncKey: auto.asesmenSyncKey,
      fotoCapaian: prev?.fotoCapaian,
      tandaTangan: {
        guruKelas: classTeacherName,
        kepalaSekolah: principal.nama,
      },
    }));
    setIsEditing(true);
    fireJoyfulConfetti();
  };

  const handleAdjustP5Narrative = (customJudul?: string) => {
    if (!activeStudent || !formData) return;
    const judulToUse = customJudul !== undefined ? customJudul : formData.proyekP5.judul;
    const updatedP5 = generateProyekP5FromContext(
      activeStudent,
      selectedSemester,
      assessments,
      judulToUse
    );
    setFormData({
      ...formData,
      proyekP5: updatedP5,
    });
  };

  const persistPhotoMapUpdate = (nextFotoCapaian: RaportNarrative['fotoCapaian']) => {
    if (!formData) return;
    const updatedRaport: RaportNarrative = {
      ...formData,
      fotoCapaian: nextFotoCapaian,
      tandaTangan: {
        guruKelas: classTeacherName,
        kepalaSekolah: principal.nama,
      },
    };
    setFormData(updatedRaport);

    if (!isEditing) {
      const exists = raportList.some(
        (r) => r.studentId === updatedRaport.studentId && r.semester === updatedRaport.semester
      );
      const updatedList = exists
        ? raportList.map((r) =>
            r.studentId === updatedRaport.studentId && r.semester === updatedRaport.semester
              ? updatedRaport
              : r
          )
        : [...raportList, updatedRaport];
      onSaveRaportList(updatedList);
    }
  };

  const handleUploadCapaianPhoto = (
    aspectKey: keyof AssessmentRecord['ratings'],
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !formData) return;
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
        const maxDim = 640;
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
        }
        const optimizedUrl = ctx ? canvas.toDataURL('image/jpeg', 0.84) : result;
        persistPhotoMapUpdate({
          ...(formData.fotoCapaian || {}),
          [aspectKey]: optimizedUrl,
        });
      };
      img.onerror = () => {
        persistPhotoMapUpdate({
          ...(formData.fotoCapaian || {}),
          [aspectKey]: result,
        });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveCapaianPhoto = (aspectKey: keyof AssessmentRecord['ratings']) => {
    if (!formData?.fotoCapaian) return;
    const nextMap = { ...formData.fotoCapaian };
    delete nextMap[aspectKey];
    persistPhotoMapUpdate(Object.keys(nextMap).length > 0 ? nextMap : undefined);
  };

  const handleOpenSinglePhotoCopy = (
    sourceAspectKey: keyof AssessmentRecord['ratings'],
    photoUrl: string
  ) => {
    if (!activeStudent) return;
    setPhotoCopyModal({ mode: 'single', sourceAspectKey, photoUrl });
    setCopyPhotoElements([sourceAspectKey]);
    setCopyPhotoTargetStudentIds(classStudents.filter(s => s.id !== activeStudent.id).map(s => s.id));
    setCopyPhotoOnlyEmpty(true);
    setCopyPhotoIncludeSelf(false);
  };

  const handleOpenAllPhotosCopy = () => {
    if (!activeStudent || !formData?.fotoCapaian) return;
    const availableKeys = CAPAIAN_ASPECTS
      .map(a => a.key)
      .filter(k => Boolean(formData.fotoCapaian?.[k]?.trim()));
    if (availableKeys.length === 0) return;
    setPhotoCopyModal({ mode: 'all' });
    setCopyPhotoElements(availableKeys);
    setCopyPhotoTargetStudentIds(classStudents.filter(s => s.id !== activeStudent.id).map(s => s.id));
    setCopyPhotoOnlyEmpty(true);
    setCopyPhotoIncludeSelf(false);
  };

  const toggleCopyPhotoElement = (key: keyof AssessmentRecord['ratings']) => {
    setCopyPhotoElements(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const toggleCopyPhotoStudent = (id: string) => {
    setCopyPhotoTargetStudentIds(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const handleApplyPhotoCopy = () => {
    if (!photoCopyModal || !activeStudent || !formData) return;
    if (copyPhotoElements.length === 0) return;

    const targetIds = new Set<string>(copyPhotoTargetStudentIds);
    if (copyPhotoIncludeSelf) {
      targetIds.add(activeStudent.id);
    }
    if (targetIds.size === 0) return;

    const updatedMap = new Map<string, RaportNarrative>();
    raportList.forEach(r => {
      updatedMap.set(`${r.studentId}__${r.semester}`, r);
    });
    // Ensure active student's latest formData is kept as source/base
    updatedMap.set(`${activeStudent.id}__${selectedSemester}`, {
      ...formData,
      tandaTangan: {
        guruKelas: classTeacherName,
        kepalaSekolah: principal.nama,
      },
    });

    const sourceFotoMap = formData.fotoCapaian || {};
    let nextActiveFotoMap = formData.fotoCapaian ? { ...formData.fotoCapaian } : undefined;

    targetIds.forEach(targetId => {
      const student = students.find(s => s.id === targetId);
      if (!student) return;
      const mapKey = `${student.id}__${selectedSemester}`;
      const existing = updatedMap.get(mapKey);
      const teacherName = getClassTeacherName(teachers, student.kelompok);
      const baseRaport = syncRaportWithAssessments(student, existing, teacherName);
      const nextFoto: NonNullable<RaportNarrative['fotoCapaian']> = {
        ...(baseRaport.fotoCapaian || {}),
      };

      copyPhotoElements.forEach(aspectKey => {
        const photoToApply =
          photoCopyModal.mode === 'single'
            ? photoCopyModal.photoUrl
            : sourceFotoMap[aspectKey]?.trim();
        if (!photoToApply) return;

        // Avoid overwriting existing photos if only-empty mode is enabled (except when explicitly copying single photo to self on another element)
        const alreadyHasPhoto = Boolean(nextFoto[aspectKey]?.trim());
        const isSourceSlot =
          student.id === activeStudent.id &&
          photoCopyModal.mode === 'single' &&
          aspectKey === photoCopyModal.sourceAspectKey;

        if (isSourceSlot) return;
        if (copyPhotoOnlyEmpty && alreadyHasPhoto) return;
        nextFoto[aspectKey] = photoToApply;
      });

      const finalFoto = Object.keys(nextFoto).length > 0 ? nextFoto : undefined;
      updatedMap.set(mapKey, {
        ...baseRaport,
        fotoCapaian: finalFoto,
      });

      if (student.id === activeStudent.id) {
        nextActiveFotoMap = finalFoto;
      }
    });

    setFormData({
      ...formData,
      fotoCapaian: nextActiveFotoMap,
    });
    onSaveRaportList(Array.from(updatedMap.values()));
    setPhotoCopyModal(null);
    fireJoyfulConfetti();
  };

  const activeStudentUploadedPhotoCount = CAPAIAN_ASPECTS.filter(a =>
    Boolean(formData?.fotoCapaian?.[a.key]?.trim())
  ).length;

  const handleDownloadPdf = async () => {
    if (isDownloadingPdf || isDownloadingWord || isPrinting) return;
    setIsDownloadingPdf(true);
    try {
      const title =
        showPrintModal === 'batch'
          ? `Raport_Kelas_${activeClass}_Semester_${selectedSemester}`
          : `Raport_${activeStudent?.namaLengkap || 'Siswa'}_Semester_${selectedSemester}`;
      await downloadElementAsPdf(printContentRef.current, {
        title,
        paperSize,
        marginMm: paperSize === 'f4' ? 15 : 10,
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadWord = async () => {
    if (isDownloadingPdf || isDownloadingWord || isPrinting) return;
    setIsDownloadingWord(true);
    try {
      const title =
        showPrintModal === 'batch'
          ? `Raport_Kelas_${activeClass}_Semester_${selectedSemester}`
          : `Raport_${activeStudent?.namaLengkap || 'Siswa'}_Semester_${selectedSemester}`;
      await downloadElementAsWord(printContentRef.current, {
        title,
        paperSize,
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const closePrintFallbackPdf = () => {
    if (printFallbackPdf?.url) {
      URL.revokeObjectURL(printFallbackPdf.url);
    }
    setPrintFallbackPdf(null);
  };

  const handlePrintToPrinter = async () => {
    if (isPrinting || isDownloadingPdf || isDownloadingWord) return;
    setIsPrinting(true);
    try {
      const title =
        showPrintModal === 'batch'
          ? `Raport_Kelas_${activeClass}_Semester_${selectedSemester}`
          : `Raport_${activeStudent?.namaLengkap || 'Siswa'}_Semester_${selectedSemester}`;
      const result = await printElementNow(printContentRef.current, {
        title,
        paperSize,
        marginMm: paperSize === 'f4' ? 15 : 10,
      });
      if (!result.printed && result.fallbackPdfUrl) {
        if (printFallbackPdf?.url) {
          URL.revokeObjectURL(printFallbackPdf.url);
        }
        setPrintFallbackPdf({
          url: result.fallbackPdfUrl,
          fileName: result.fileName || `${title}.pdf`,
        });
      }
    } finally {
      setIsPrinting(false);
    }
  };

  const handleOpenLogoModal = () => {
    setDraftCoverLogo(savedCoverLogo);
    setShowLogoModal(true);
  };

  const handleUploadCoverLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar logo (PNG, JPG, SVG, WEBP).');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      if (file.type === 'image/svg+xml') {
        setDraftCoverLogo(result);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 512;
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
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
        }
        setDraftCoverLogo(ctx ? canvas.toDataURL('image/png') : result);
      };
      img.onerror = () => setDraftCoverLogo(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveCoverLogo = () => {
    saveCoverLogo(draftCoverLogo);
    setSavedCoverLogo(draftCoverLogo);
    setShowLogoModal(false);
    fireJoyfulConfetti();
  };

  const handleExportLogoPng = async (sourceUrl?: string) => {
    if (isExportingLogo) return;
    setIsExportingLogo(true);
    try {
      await exportLogoAsPng(sourceUrl || activeCoverLogo, 'logo-sampul-raport.png');
    } finally {
      setIsExportingLogo(false);
    }
  };

  if (!activeStudent || !formData) {
    return (
      <div className="bg-white p-8 rounded-3xl text-center border border-slate-200">
        <p className="text-slate-500">Tidak ada siswa yang dipilih di Kelas {activeClass}.</p>
      </div>
    );
  }

  const getAspectArtwork = (
    student: Student,
    aspectKey: keyof AssessmentRecord['ratings'],
    raport: RaportNarrative
  ): { src: string; fallbackSrc: string; caption: string; isArtwork: boolean } => {
    const fallbackSrc = student.fotoUrl?.trim() || createAvatarFallbackDataUrl(student);
    const uploadedUrl = raport.fotoCapaian?.[aspectKey]?.trim();

    if (!uploadedUrl) {
      return {
        src: fallbackSrc,
        fallbackSrc: createAvatarFallbackDataUrl(student),
        caption: 'Avatar (Belum ada foto karya)',
        isArtwork: false,
      };
    }

    return {
      src: uploadedUrl,
      fallbackSrc,
      caption: 'Foto Hasil Karya',
      isArtwork: true,
    };
  };

  const getRaportForStudent = (student: Student): RaportNarrative => {
    const teacherName = getClassTeacherName(teachers, student.kelompok);
    const found = raportList.find(
      r => r.studentId === student.id && r.semester === selectedSemester
    );
    return syncRaportWithAssessments(student, found, teacherName);
  };

  const renderElementRatingBadge = (
    student: Student,
    aspectKey: keyof AssessmentRecord['ratings'],
    raport: RaportNarrative,
    compact = false
  ) => {
    const summary = computeElementRatingsFromAssessments(student.id, assessments)[aspectKey];
    const ratingCode = summary.hasData ? summary.rating : (raport.nilaiCapaian?.[aspectKey] || summary.rating);
    const meta = ASSESSMENT_RATING_META[ratingCode];
    return (
      <div className={`inline-flex flex-wrap items-center gap-2 ${compact ? 'text-[9.5pt]' : 'text-[10pt]'}`}>
        <span
          data-word-badge="true"
          className={`px-2.5 py-0.5 rounded-full border font-bold tracking-wide whitespace-nowrap leading-snug print-exact-colors ${meta.badgeClass}`}
        >
          {meta.code} · {meta.label}
        </span>
        <span className="text-[9pt] font-medium text-slate-500 whitespace-nowrap leading-snug">
          {summary.hasData
            ? `Otomatis dari ${summary.count} asesmen`
            : 'Default · belum ada asesmen'}
        </span>
      </div>
    );
  };

  const renderCoverSheet = (student: Student) => (
    <div
      className={`cover-page-sheet bg-white rounded-3xl p-4 sm:p-5 border-[4px] border-emerald-700 shadow-md print:shadow-none w-full mx-auto text-center flex flex-col box-border print:max-w-full print-exact-colors ${
        paperSize === 'f4' ? 'max-w-[760px] min-h-[1040px]' : 'max-w-[730px] min-h-[960px]'
      }`}
    >
      {/* Bingkai Dalam Cover Jilid Berlapis Emas & Hijau (Simetris Kanan-Kiri & Atas-Bawah) */}
      <div className="w-full flex-1 rounded-2xl border-2 border-dashed border-amber-400 bg-gradient-to-b from-amber-50/35 via-white to-emerald-50/35 p-6 sm:p-7 flex flex-col items-center justify-between text-center box-border print-exact-colors">
        {/* Bagian Atas: Logo PGRI + Kop Judul Resmi + Ornamen Gambar Anak TK Atas */}
        <div className="w-full flex flex-col items-center justify-center text-center gap-1.5">
          <div className="w-full flex items-center justify-center mb-1.5">
            <img
              src={activeCoverLogo}
              alt="Logo PGRI / Satuan Pendidikan"
              className="w-20 h-20 block mx-auto object-contain object-center"
            />
          </div>
          <h3 className="w-full text-center text-[11.5px] sm:text-[13px] uppercase font-extrabold tracking-[0.025em] text-slate-700 leading-snug whitespace-nowrap">
            YAYASAN PERWAKILAN YPLP PGRI KABUPATEN PANGANDARAN
          </h3>
          <h1 className="w-full text-center font-display font-extrabold text-[22px] sm:text-[25px] text-slate-900 uppercase tracking-[0.02em] leading-[1.25] mt-0.5 whitespace-nowrap">
            LAPORAN CAPAIAN PEMBELAJARAN
          </h1>
          <h2 className="w-full text-center font-display font-bold text-[15px] sm:text-[18px] text-emerald-700 uppercase tracking-[0.025em] leading-[1.3] mt-0.5 whitespace-nowrap">
            TAMAN KANAK-KANAK (PAUD MERDEKA)
          </h2>

          {/* Garis Pita Aksen Jilid */}
          <div className="w-full flex items-center justify-center my-2">
            <div className="w-56 h-1.5 rounded-full bg-gradient-to-r from-emerald-600 via-amber-400 to-rose-500 print-exact-colors" />
          </div>

          {/* Ornamen Ilustrasi Anak TK Atas */}
          <div className="w-full flex items-center justify-center">
            <div className="w-full max-w-[460px] mx-auto rounded-2xl overflow-hidden bg-white">
              <img
                src={tkCoverKidsTop}
                alt="Ilustrasi Anak TK Ceria Bermain dan Belajar"
                className="w-full h-28 sm:h-32 block object-contain object-center mx-auto"
              />
            </div>
          </div>
        </div>

        {/* Bagian Tengah: Plakat Identitas Murid ala Cover Jilid */}
        <div className="my-3 px-6 py-5 sm:px-8 sm:py-6 rounded-3xl bg-amber-50/90 border-2 border-amber-400 w-full max-w-[560px] mx-auto flex flex-col items-center text-center space-y-3 shadow-xs box-border print-exact-colors">
          <div className="w-full flex items-center justify-center">
            <img
              src={student.fotoUrl || createAvatarFallbackDataUrl(student)}
              alt={student.namaLengkap}
              onError={(e) => {
                const fallback = createAvatarFallbackDataUrl(student);
                if (e.currentTarget.src !== fallback) {
                  e.currentTarget.src = fallback;
                }
              }}
              className="w-24 h-24 sm:w-28 sm:h-28 block mx-auto rounded-full bg-white p-1 border-2 border-emerald-500 object-cover object-center shadow-sm"
            />
          </div>
          <div className="w-full text-center">
            <span className="w-full text-center text-xs font-extrabold text-slate-500 uppercase tracking-wider block whitespace-nowrap">
              Nama Lengkap Murid
            </span>
            <span className="w-full text-center font-display font-extrabold text-[20px] sm:text-[22px] text-slate-900 block mt-0.5 leading-snug">
              {student.namaLengkap}
            </span>
          </div>
          <div className="w-full text-center">
            <span className="w-full text-center text-xs font-extrabold text-slate-500 uppercase tracking-wider block whitespace-nowrap">
              Nomor Induk Siswa Nasional (NISN)
            </span>
            <span className="w-full text-center font-extrabold text-[16px] sm:text-[18px] text-slate-800 block mt-0.5 tracking-wide whitespace-nowrap">
              {student.nisn}
            </span>
          </div>
          <div className="w-full flex flex-col items-center text-center">
            <span className="w-full text-center text-xs font-extrabold text-slate-500 uppercase tracking-wider block whitespace-nowrap">
              Kelompok Belajar
            </span>
            <span
              data-word-badge="true"
              className="font-extrabold text-[13.5px] sm:text-[15px] text-emerald-900 bg-emerald-100 border border-emerald-300 px-5 py-1.5 rounded-full inline-flex items-center justify-center whitespace-nowrap mt-1 mx-auto"
            >
              {`Kelompok ${student.kelompok} (Usia ${student.kelompok === 'A' ? '4-5 Tahun' : '5-6 Tahun'})`}
            </span>
          </div>
        </div>

        {/* Bagian Bawah: Ornamen Taman Anak TK + Identitas Satuan PAUD */}
        <div className="w-full flex flex-col items-center justify-center text-center gap-2.5">
          <div className="w-full flex items-center justify-center">
            <div className="w-full max-w-[500px] mx-auto rounded-2xl overflow-hidden bg-white">
              <img
                src={tkCoverKidsBottom}
                alt="Ornamen Taman Bermain dan Belajar Anak TK"
                className="w-full h-24 sm:h-28 block object-contain object-center mx-auto"
              />
            </div>
          </div>

          <div className="w-full mx-auto pt-3 border-t-2 border-emerald-200 text-center flex flex-col items-center space-y-1">
            <p className="w-full text-center font-display font-extrabold text-[16px] sm:text-[18px] text-emerald-900 uppercase tracking-wide whitespace-nowrap">
              {schoolProfile.namaSekolah}
            </p>
            <p className="w-full text-center text-[9.5px] sm:text-[10.5px] font-semibold text-slate-700 leading-snug whitespace-nowrap">
              {schoolProfile.alamat}, {schoolProfile.kecamatan}, {schoolProfile.kota}
            </p>
            <p className="w-full text-center pt-0.5 text-[14px] sm:text-[15px] font-extrabold text-amber-700 whitespace-nowrap">
              Tahun Ajaran {schoolProfile.tahunAjaran}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNarrativeSheet = (student: Student, raport: RaportNarrative) => {
    const teacher = getClassTeacher(teachers, student.kelompok);
    const teacherName = getClassTeacherName(teachers, student.kelompok);
    return (
      <div className="bg-white rounded-3xl p-6 lg:p-8 border border-slate-200 space-y-5 print:border-none print:p-0">
        {/* Header Kop Resmi */}
        <KopSurat />
        <div className="text-center">
          <h1 className="font-display font-extrabold text-lg lg:text-xl text-slate-900 uppercase underline">
            LAPORAN PERKEMBANGAN MURID
          </h1>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            Semester {raport.semester} • Tahun Ajaran {raport.tahunAjaran}
          </p>
        </div>

        {/* Identitas Siswa Box */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-indigo-50/60 p-4 rounded-2xl border border-indigo-200/70 text-xs print-exact-colors">
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Nama Lengkap</span>
            <span className="font-extrabold text-slate-900">{student.namaLengkap}</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Nama Panggilan / Kelompok</span>
            <span className="font-extrabold text-indigo-900">{student.namaPanggilan} / Kelas {student.kelompok}</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">NISN</span>
            <span className="font-extrabold text-slate-800">{student.nisn}</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Tempat, Tanggal Lahir</span>
            <span className="font-semibold text-slate-800">{student.tempatTanggalLahir}</span>
          </div>
        </div>

        {/* 6 ELEMEN NARASI */}
        <div className="space-y-4">
          <h3 className="font-display font-bold text-[13pt] uppercase tracking-wider text-slate-800 border-b-2 border-slate-200 pb-1.5 flex items-center gap-2">
            <span>🌟</span>
            <span>I. Capaian Pembelajaran Kurikulum Merdeka PAUD</span>
          </h3>

          {CAPAIAN_ASPECTS.map((sec) => {
            const media = getAspectArtwork(student, sec.key, raport);
            return (
              <div
                key={sec.key}
                className={`p-4 rounded-2xl bg-white border border-slate-200 border-l-4 ${sec.accentBorder} break-inside-avoid space-y-3 print-exact-colors`}
              >
                {/* Full-width single-line header bar */}
                <div className="border-b border-slate-200/80 pb-2.5 space-y-1.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg font-display font-extrabold text-[11pt] flex items-center justify-center shrink-0 print-exact-colors ${sec.numBadgeClass}`}
                    >
                      {sec.number}
                    </span>
                    <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className={`font-display font-bold text-[12.5pt] leading-tight whitespace-nowrap ${sec.color}`}>
                        {sec.title}
                      </span>
                      {sec.subtitle && (
                        <span className="text-[9.5pt] font-medium text-slate-500 whitespace-nowrap">
                          ({sec.subtitle})
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="pl-8">
                    {renderElementRatingBadge(student, sec.key, raport, true)}
                  </div>
                </div>

                {/* Narrative (12pt) + Artwork photo */}
                <div className="flex flex-row items-start gap-4">
                  <p className="flex-1 min-w-0 font-sans text-[12pt] text-slate-800 leading-[1.68] text-justify tracking-[0.005em]">
                    {raport[sec.narasiKey]}
                  </p>
                  <div className="w-24 shrink-0 text-center space-y-1 pt-0.5">
                    <img
                      src={media.src}
                      alt={media.caption}
                      onError={(e) => {
                        if (e.currentTarget.src !== media.fallbackSrc) {
                          e.currentTarget.src = media.fallbackSrc;
                        }
                      }}
                      className={`w-24 h-24 rounded-xl object-cover border bg-white mx-auto ${
                        media.isArtwork ? 'border-slate-300' : 'border-amber-200 p-1 bg-amber-50/60'
                      }`}
                    />
                    <span className="text-[9px] text-slate-500 font-semibold leading-tight block">
                      {media.caption}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* II. PROYEK P5 */}
        <div className="p-4 rounded-2xl bg-amber-50/75 border border-amber-200 border-l-4 border-l-amber-500 space-y-2.5 break-inside-avoid print-exact-colors">
          <span className="font-display font-bold text-[12.5pt] uppercase tracking-wide text-amber-900 block border-b border-amber-200/80 pb-1.5">
            II. Proyek Penguatan Profil Pelajar Pancasila (P5)
          </span>
          <div className="font-bold text-[12pt] text-slate-900 leading-snug">
            Tema Proyek: {raport.proyekP5.judul}
          </div>
          <p className="font-sans text-[12pt] text-slate-800 leading-[1.68] text-justify">
            {raport.proyekP5.deskripsi}
          </p>
          <div className="text-[10.5pt] font-bold text-emerald-900 bg-emerald-100/80 border border-emerald-200 px-3 py-1 rounded-lg inline-block">
            Predikat Capaian: {raport.proyekP5.capaian}
          </div>
        </div>

        {/* III & IV */}
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 text-xs break-inside-avoid">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="font-display font-bold text-xs uppercase text-slate-800 block">
              III. Pertumbuhan Fisik & Kesehatan
            </span>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white p-2 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Tinggi Badan</span>
                <span className="font-bold text-slate-800">{raport.pertumbuhanFisik.tinggiBadan} cm</span>
              </div>
              <div className="bg-white p-2 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Berat Badan</span>
                <span className="font-bold text-slate-800">{raport.pertumbuhanFisik.beratBadan} kg</span>
              </div>
              <div className="bg-white p-2 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Lingkar Kepala</span>
                <span className="font-bold text-slate-800">{raport.pertumbuhanFisik.lingkarKepala} cm</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-600">
              <strong>Status Gizi: </strong> {raport.pertumbuhanFisik.statusGizi}
            </div>
            <div className="text-[11px] text-slate-600">
              <strong>Kesehatan Gigi: </strong> {raport.pertumbuhanFisik.kesehatanGigi}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="font-display font-bold text-xs uppercase text-slate-800 block">
              IV. Rekapitulasi Kehadiran
            </span>
            <div className="grid grid-cols-3 gap-2 text-center pt-2">
              <div className="bg-white p-2 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Sakit</span>
                <span className="font-bold text-slate-800">{raport.kehadiran.sakit} Hari</span>
              </div>
              <div className="bg-white p-2 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Izin</span>
                <span className="font-bold text-slate-800">{raport.kehadiran.izin} Hari</span>
              </div>
              <div className="bg-white p-2 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block">Tanpa Keterangan</span>
                <span className="font-bold text-slate-800">{raport.kehadiran.tanpaKeterangan} Hari</span>
              </div>
            </div>
          </div>
        </div>

        {/* V. Refleksi & Saran */}
        <div className="space-y-3 break-inside-avoid">
          <div className="p-4 rounded-2xl bg-rose-50/65 border border-rose-200 border-l-4 border-l-rose-400 print-exact-colors">
            <span className="font-display font-bold text-[11.5pt] text-rose-900 block mb-1.5">
              Refleksi &amp; Apresiasi Guru Pamong:
            </span>
            <p className="font-sans text-[12pt] text-slate-800 italic leading-[1.68]">
              "{raport.refleksiGuru}"
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-sky-50/65 border border-sky-200 border-l-4 border-l-sky-400 print-exact-colors">
            <span className="font-display font-bold text-[11.5pt] text-sky-900 block mb-1.5">
              Saran &amp; Kolaborasi untuk Orang Tua di Rumah:
            </span>
            <p className="font-sans text-[12pt] text-slate-800 leading-[1.68]">
              {raport.saranOrangTua}
            </p>
          </div>
        </div>

        {/* Tanda Tangan */}
        <div className="pt-7 border-t border-slate-300 grid grid-cols-3 gap-2 text-center text-[10pt] leading-[1.45] font-sans break-inside-avoid">
          <div className="min-w-0">
            <p className="text-slate-700 mb-14">
              <span className="block whitespace-nowrap">Mengetahui,</span>
              <span className="block whitespace-nowrap">Orang Tua / Wali Murid</span>
            </p>
            <p className="font-bold underline text-slate-900 whitespace-nowrap">( .......................... )</p>
            <p className="text-[9.5pt] text-slate-600 mt-0.5 whitespace-nowrap">Tanda Tangan &amp; Nama Terang</p>
          </div>
          <div className="min-w-0">
            <p className="text-slate-700 mb-14">
              <span className="block whitespace-nowrap">{raport.tempatTanggalRapor}</span>
              <span className="block whitespace-nowrap">Guru Pamong / Kelas</span>
            </p>
            <p className="font-bold underline text-slate-900 whitespace-nowrap">{teacherName}</p>
            <p className="text-[9.5pt] text-slate-600 mt-0.5 whitespace-nowrap">
              {teacher?.nip && teacher.nip !== '-'
                ? `NIP. ${teacher.nip}`
                : `Guru Kelas ${student.kelompok}`}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-slate-700 mb-14">
              <span className="block whitespace-nowrap">Mengetahui,</span>
              <span className="block whitespace-nowrap">Kepala {schoolProfile.namaSekolah}</span>
            </p>
            <p className="font-bold underline text-slate-900 whitespace-nowrap">{principal.nama}</p>
            <p className="text-[9.5pt] text-slate-600 mt-0.5 whitespace-nowrap">NIP. {principal.nip}</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
    <style>
      {`@media print {
        @page { size: ${paperSize === 'f4' ? '215mm 330mm' : '210mm 297mm'}; margin: 15mm; }
        .cover-page-sheet {
          min-height: ${paperSize === 'f4' ? '296mm' : '263mm'} !important;
          width: 100% !important;
          max-width: 100% !important;
          margin: 0 auto !important;
        }
      }`}
    </style>
    <div className={showPrintModal ? 'space-y-6 no-print' : 'space-y-6'}>
      
      {/* Top Banner */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-indigo-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 text-white flex items-center justify-center text-2xl shadow-sm shadow-indigo-200">
            📜
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-slate-800">
              Laporan Perkembangan Anak (Raport Narasi PAUD)
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Format resmi Kurikulum Merdeka PAUD Kemendikbudristek • Otomatisasi narasi kekuatan anak
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowCoverPreview(!showCoverPreview)}
            className="px-4 py-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-all"
          >
            {showCoverPreview ? '📄 Lihat Isi Raport' : '🎨 Lihat Sampul Raport'}
          </button>

          <button
            onClick={handleRegenerateNarrative}
            className="px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-transform hover:scale-105"
            title="Racik ulang narasi otomatis dari data ceklis asesmen"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Generate Narasi Otomatis</span>
          </button>

          {isEditing ? (
            <button
              onClick={handleSaveRaport}
              className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5 transition-transform hover:scale-105"
            >
              <Check className="w-4 h-4" />
              <span>Simpan Raport</span>
            </button>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Raport &amp; Narasi</span>
            </button>
          )}

          <button
            onClick={() => setShowTanggalModal(true)}
            className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-600" />
            <span>Edit Tanggal Penetapan</span>
          </button>

          <button
            onClick={() => setShowPrintModal('single')}
            className="px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5 transition-transform hover:scale-105"
          >
            <Printer className="w-4 h-4" />
            <span>Pratinjau & Cetak Raport</span>
          </button>

          <button
            onClick={() => setShowPrintModal('batch')}
            className="px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5 transition-transform hover:scale-105"
            title="Pratinjau dan cetak sekaligus raport seluruh anak kelas ini"
          >
            <Printer className="w-4 h-4" />
            <span>Pratinjau & Cetak 1 Kelas</span>
          </button>
        </div>
      </div>

      {/* Student Selector Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
        {classStudents.map((child) => (
          <button
            key={child.id}
            onClick={() => setSelectedStudentId(child.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 ${
              selectedStudentId === child.id
                ? 'bg-indigo-600 text-white shadow-xs font-extrabold'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <img
              src={child.fotoUrl}
              alt={child.namaPanggilan}
              className="w-5 h-5 rounded-full bg-white object-cover"
            />
            <span>{child.namaPanggilan}</span>
          </button>
        ))}
      </div>

      {/* VIEW: COVER RAPORT TK */}
      {showCoverPreview ? (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-center gap-2 bg-white px-4 py-3 rounded-2xl border border-emerald-200 shadow-2xs max-w-[760px] mx-auto">
            <button
              type="button"
              onClick={handleOpenLogoModal}
              className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Atur &amp; Simpan Logo Sampul</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportLogoPng()}
              disabled={isExportingLogo}
              className="px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExportingLogo ? 'Mengekspor...' : 'Ekspor Logo (PNG)'}</span>
            </button>
            <button
              type="button"
              onClick={() => exportPgriLogoAsSvg()}
              className="px-4 py-2 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor Logo PGRI (SVG)</span>
            </button>
          </div>

          <div className="flex justify-center py-2 print:py-0 print-container">
            {renderCoverSheet(activeStudent)}
          </div>
        </div>
      ) : (
        /* VIEW: OFFICIAL RAPORT NARASI ISI */
        <div className="bg-white rounded-3xl p-6 lg:p-10 border border-slate-200/80 shadow-xs print-container space-y-6">
          
          {/* Header Kop Resmi */}
          <KopSurat />
          <div className="text-center">
            <h1 className="font-display font-extrabold text-lg lg:text-xl text-slate-900 uppercase underline">
              LAPORAN PERKEMBANGAN MURID
            </h1>
            <p className="text-[11px] text-slate-600 font-medium mt-0.5">
              Semester {formData.semester} • Tahun Ajaran {formData.tahunAjaran}
            </p>
          </div>

          {/* Identitas Siswa Box */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-indigo-50/60 p-4 rounded-2xl border border-indigo-200/70 text-xs">
            <div>
              <span className="text-slate-500 text-[10px] uppercase font-bold block">Nama Lengkap</span>
              <span className="font-extrabold text-slate-900">{activeStudent.namaLengkap}</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase font-bold block">Nama Panggilan / Kelompok</span>
              <span className="font-extrabold text-indigo-900">{activeStudent.namaPanggilan} / Kelas {activeStudent.kelompok}</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase font-bold block">NISN</span>
              <span className="font-extrabold text-slate-800">{activeStudent.nisn}</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase font-bold block">Tempat, Tanggal Lahir</span>
              <span className="font-semibold text-slate-800">{activeStudent.tempatTanggalLahir}</span>
            </div>
          </div>

          {/* 6 ELEMEN NARASI CAPAIAN PEMBELAJARAN */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-200 pb-1.5">
              <h3 className="font-display font-bold text-[13pt] uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <span>🌟</span>
                <span>I. Capaian Pembelajaran Kurikulum Merdeka PAUD</span>
              </h3>
              {activeStudentUploadedPhotoCount > 0 && classStudents.length > 1 && (
                <button
                  type="button"
                  onClick={handleOpenAllPhotosCopy}
                  className="no-print px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 font-bold text-[11px] flex items-center gap-1.5 shadow-2xs transition-colors"
                  title="Salin & otomatis terapkan foto hasil karya murid ini ke murid lain"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Samakan Foto ke Kelas ({activeStudentUploadedPhotoCount})</span>
                </button>
              )}
            </div>

            {CAPAIAN_ASPECTS.map((sec) => {
              const media = getAspectArtwork(activeStudent, sec.key, formData);
              return (
                <div
                  key={sec.key}
                  className={`p-5 rounded-2xl bg-white border border-slate-200 border-l-4 ${sec.accentBorder} shadow-2xs space-y-3.5`}
                >
                  {/* Full-width clean single-line header */}
                  <div className="border-b border-slate-200/80 pb-2.5 space-y-1.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg font-display font-extrabold text-[11.5pt] flex items-center justify-center shrink-0 shadow-2xs ${sec.numBadgeClass}`}
                      >
                        {sec.number}
                      </span>
                      <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className={`font-display font-bold text-[13pt] leading-tight whitespace-nowrap ${sec.color}`}>
                          {sec.title}
                        </span>
                        {sec.subtitle && (
                          <span className="text-[10pt] font-medium text-slate-500 whitespace-nowrap">
                            ({sec.subtitle})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="pl-9">
                      {renderElementRatingBadge(activeStudent, sec.key, formData)}
                    </div>
                  </div>

                  {/* Narrative (12pt) + Artwork photo */}
                  <div className="flex flex-col sm:flex-row items-start gap-5">
                    <div className="flex-1 min-w-0 w-full">
                      {isEditing ? (
                        <textarea
                          rows={4}
                          value={formData[sec.narasiKey]}
                          onChange={(e) => setFormData({ ...formData, [sec.narasiKey]: e.target.value })}
                          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-sans text-[12pt] text-slate-800 leading-[1.68] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-300"
                        />
                      ) : (
                        <p className="font-sans text-[12pt] text-slate-800 leading-[1.68] text-justify tracking-[0.005em]">
                          {formData[sec.narasiKey]}
                        </p>
                      )}
                    </div>
                    <div className="w-28 shrink-0 text-center space-y-1.5 self-center sm:self-start">
                      <img
                        src={media.src}
                        alt={media.caption}
                        onError={(e) => {
                          if (e.currentTarget.src !== media.fallbackSrc) {
                            e.currentTarget.src = media.fallbackSrc;
                          }
                        }}
                        className={`w-24 h-24 rounded-xl object-cover border bg-white mx-auto shadow-2xs ${
                          media.isArtwork ? 'border-slate-300' : 'border-amber-200 p-1 bg-amber-50/60'
                        }`}
                      />
                      <span className="text-[10px] text-slate-500 font-semibold leading-tight block">
                        {media.caption}
                      </span>
                      <div className="no-print flex flex-wrap items-center justify-center gap-1 pt-0.5">
                        <label className="cursor-pointer px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] inline-flex items-center gap-1 shadow-2xs transition-colors">
                          <Upload className="w-3 h-3" />
                          <span>{media.isArtwork ? 'Ganti' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleUploadCapaianPhoto(sec.key, e)}
                            className="hidden"
                          />
                        </label>
                        {media.isArtwork && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenSinglePhotoCopy(sec.key, media.src)}
                              title="Salin & terapkan foto ini ke elemen lain atau murid lain"
                              className="p-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition-colors"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveCapaianPhoto(sec.key)}
                              title="Hapus foto hasil karya"
                              className="p-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* II. PROYEK PROFIL PELAJAR PANCASILA (P5) */}
          <div className="p-5 rounded-2xl bg-amber-50/75 border border-amber-200 border-l-4 border-l-amber-500 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-2">
              <span className="font-display font-bold text-[12.5pt] uppercase tracking-wide text-amber-900 block">
                II. Proyek Penguatan Profil Pelajar Pancasila (P5)
              </span>
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="no-print px-2.5 py-1 rounded-full bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[10px] flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit &amp; Sesuaikan</span>
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-2.5">
                {protaList.some(p => p.semester === selectedSemester && p.proyekP5) && (
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-amber-900 mb-1">
                      Pilih Tema Proyek dari PROTA (Semester {selectedSemester})
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          handleAdjustP5Narrative(e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-semibold text-slate-800"
                    >
                      <option value="">-- Pilih Tema Proyek P5 untuk menyesuaikan narasi --</option>
                      {Array.from(
                        new Set(
                          protaList
                            .filter(p => p.semester === selectedSemester && p.proyekP5?.trim())
                            .map(p => p.proyekP5.trim())
                        )
                      ).map((temaP5) => (
                        <option key={temaP5} value={temaP5}>
                          {temaP5}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">
                    Tema Proyek
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={formData.proyekP5.judul}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          proyekP5: { ...formData.proyekP5, judul: e.target.value },
                        })
                      }
                      className="flex-1 px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-bold text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => handleAdjustP5Narrative()}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-bold text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Sesuaikan Narasi</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">
                    Narasi Proyek P5 (Sesuai Tema &amp; Aktivitas)
                  </label>
                  <textarea
                    rows={3}
                    value={formData.proyekP5.deskripsi}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        proyekP5: { ...formData.proyekP5, deskripsi: e.target.value },
                      })
                    }
                    className="w-full p-3 bg-white border border-amber-300 rounded-xl font-sans text-[12pt] text-slate-800 leading-[1.68]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">
                    Predikat Capaian
                  </label>
                  <input
                    type="text"
                    value={formData.proyekP5.capaian}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        proyekP5: { ...formData.proyekP5, capaian: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-semibold text-emerald-900"
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="font-bold text-[12pt] text-slate-900 leading-snug">
                  Tema Proyek: {formData.proyekP5.judul}
                </div>
                <p className="font-sans text-[12pt] text-slate-800 leading-[1.68] text-justify">
                  {formData.proyekP5.deskripsi}
                </p>
                <div className="text-[10.5pt] font-bold text-emerald-900 bg-emerald-100/80 border border-emerald-200 px-3 py-1 rounded-lg inline-block">
                  Predikat Capaian: {formData.proyekP5.capaian}
                </div>
              </>
            )}
          </div>

          {/* III. PERTUMBUHAN FISIK & REKAP KEHADIRAN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Pertumbuhan Fisik */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-xs uppercase text-slate-800 block">
                  III. Pertumbuhan Fisik &amp; Kesehatan
                </span>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="no-print px-2.5 py-1 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[10px] flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      <label className="text-[10px] text-slate-500 font-semibold block mb-1">
                        Tinggi Badan (cm)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        value={formData.pertumbuhanFisik.tinggiBadan}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            pertumbuhanFisik: {
                              ...formData.pertumbuhanFisik,
                              tinggiBadan: Math.max(0, Number(e.target.value) || 0),
                            },
                          })
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 text-center focus:outline-hidden focus:ring-2 focus:ring-indigo-400"
                      />
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      <label className="text-[10px] text-slate-500 font-semibold block mb-1">
                        Berat Badan (kg)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        value={formData.pertumbuhanFisik.beratBadan}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            pertumbuhanFisik: {
                              ...formData.pertumbuhanFisik,
                              beratBadan: Math.max(0, Number(e.target.value) || 0),
                            },
                          })
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 text-center focus:outline-hidden focus:ring-2 focus:ring-indigo-400"
                      />
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      <label className="text-[10px] text-slate-500 font-semibold block mb-1">
                        Lingkar Kepala (cm)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        value={formData.pertumbuhanFisik.lingkarKepala}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            pertumbuhanFisik: {
                              ...formData.pertumbuhanFisik,
                              lingkarKepala: Math.max(0, Number(e.target.value) || 0),
                            },
                          })
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 text-center focus:outline-hidden focus:ring-2 focus:ring-indigo-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Status Gizi
                    </label>
                    <input
                      type="text"
                      value={formData.pertumbuhanFisik.statusGizi}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          pertumbuhanFisik: {
                            ...formData.pertumbuhanFisik,
                            statusGizi: e.target.value,
                          },
                        })
                      }
                      placeholder="Contoh: Gizi Baik / Normal"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Kesehatan Gigi
                    </label>
                    <input
                      type="text"
                      value={formData.pertumbuhanFisik.kesehatanGigi}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          pertumbuhanFisik: {
                            ...formData.pertumbuhanFisik,
                            kesehatanGigi: e.target.value,
                          },
                        })
                      }
                      placeholder="Contoh: Gigi bersih, rajin sikat gigi pagi & malam"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">Tinggi Badan</span>
                      <span className="font-bold text-slate-800">{formData.pertumbuhanFisik.tinggiBadan} cm</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">Berat Badan</span>
                      <span className="font-bold text-slate-800">{formData.pertumbuhanFisik.beratBadan} kg</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">Lingkar Kepala</span>
                      <span className="font-bold text-slate-800">{formData.pertumbuhanFisik.lingkarKepala} cm</span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong>Status Gizi: </strong> {formData.pertumbuhanFisik.statusGizi}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong>Kesehatan Gigi: </strong> {formData.pertumbuhanFisik.kesehatanGigi}
                  </div>
                </>
              )}
            </div>

            {/* Kehadiran */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-xs uppercase text-slate-800 block">
                  IV. Rekapitulasi Kehadiran
                </span>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="no-print px-2.5 py-1 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[10px] flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <label className="text-[10px] text-slate-500 font-semibold block mb-1 text-center">
                      Sakit (Hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.kehadiran.sakit}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          kehadiran: {
                            ...formData.kehadiran,
                            sakit: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                          },
                        })
                      }
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 text-center focus:outline-hidden focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <label className="text-[10px] text-slate-500 font-semibold block mb-1 text-center">
                      Izin (Hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.kehadiran.izin}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          kehadiran: {
                            ...formData.kehadiran,
                            izin: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                          },
                        })
                      }
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 text-center focus:outline-hidden focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <label className="text-[10px] text-slate-500 font-semibold block mb-1 text-center">
                      Tanpa Keterangan (Hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.kehadiran.tanpaKeterangan}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          kehadiran: {
                            ...formData.kehadiran,
                            tanpaKeterangan: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                          },
                        })
                      }
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 text-center focus:outline-hidden focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-center pt-2">
                  <div className="bg-white p-2 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">Sakit</span>
                    <span className="font-bold text-slate-800">{formData.kehadiran.sakit} Hari</span>
                  </div>
                  <div className="bg-white p-2 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">Izin</span>
                    <span className="font-bold text-slate-800">{formData.kehadiran.izin} Hari</span>
                  </div>
                  <div className="bg-white p-2 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">Tanpa Keterangan</span>
                    <span className="font-bold text-slate-800">{formData.kehadiran.tanpaKeterangan} Hari</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {isEditing && (
            <div className="no-print flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setFormData(activeRaport);
                  setIsEditing(false);
                }}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveRaport}
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Simpan Perubahan Raport</span>
              </button>
            </div>
          )}

          {/* V. REFLEKSI GURU & SARAN ORANG TUA */}
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-rose-50/65 border border-rose-200 border-l-4 border-l-rose-400">
              <span className="font-display font-bold text-[11.5pt] text-rose-900 block mb-1.5">
                Refleksi &amp; Apresiasi Guru Pamong:
              </span>
              {isEditing ? (
                <textarea
                  rows={3}
                  value={formData.refleksiGuru}
                  onChange={(e) => setFormData({ ...formData, refleksiGuru: e.target.value })}
                  className="w-full p-3 bg-white border border-rose-200 rounded-xl font-sans text-[12pt] text-slate-800 leading-[1.68]"
                />
              ) : (
                <p className="font-sans text-[12pt] text-slate-800 italic leading-[1.68]">
                  "{formData.refleksiGuru}"
                </p>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-sky-50/65 border border-sky-200 border-l-4 border-l-sky-400">
              <span className="font-display font-bold text-[11.5pt] text-sky-900 block mb-1.5">
                Saran &amp; Kolaborasi untuk Orang Tua di Rumah:
              </span>
              {isEditing ? (
                <textarea
                  rows={3}
                  value={formData.saranOrangTua}
                  onChange={(e) => setFormData({ ...formData, saranOrangTua: e.target.value })}
                  className="w-full p-3 bg-white border border-sky-200 rounded-xl font-sans text-[12pt] text-slate-800 leading-[1.68]"
                />
              ) : (
                <p className="font-sans text-[12pt] text-slate-800 leading-[1.68]">
                  {formData.saranOrangTua}
                </p>
              )}
            </div>
          </div>

          {/* LEMBAR TANDA TANGAN 3 PIHAK: Ortu, Guru, Kepala Sekolah */}
          <div className="pt-7 border-t border-slate-300 grid grid-cols-3 gap-2 text-center text-[10pt] leading-[1.45] font-sans overflow-x-auto">
            <div className="min-w-0">
              <p className="text-slate-700 mb-14">
                <span className="block whitespace-nowrap">Mengetahui,</span>
                <span className="block whitespace-nowrap">Orang Tua / Wali Murid</span>
              </p>
              <p className="font-bold underline text-slate-900 whitespace-nowrap">
                ( .......................... )
              </p>
              <p className="text-[9.5pt] text-slate-600 mt-0.5 whitespace-nowrap">Tanda Tangan &amp; Nama Terang</p>
            </div>

            <div className="min-w-0">
              <p className="text-slate-700 mb-14">
                <span className="block whitespace-nowrap">{formData.tempatTanggalRapor}</span>
                <span className="block whitespace-nowrap">Guru Pamong / Kelas</span>
              </p>
              <p className="font-bold underline text-slate-900 whitespace-nowrap">
                {classTeacherName}
              </p>
              <p className="text-[9.5pt] text-slate-600 mt-0.5 whitespace-nowrap">
                {classTeacher?.nip && classTeacher.nip !== '-'
                  ? `NIP. ${classTeacher.nip}`
                  : `Guru Kelas ${activeStudent.kelompok}`}
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-slate-700 mb-14">
                <span className="block whitespace-nowrap">Mengetahui,</span>
                <span className="block whitespace-nowrap">Kepala {schoolProfile.namaSekolah}</span>
              </p>
              <p className="font-bold underline text-slate-900 whitespace-nowrap">
                {principal.nama}
              </p>
              <p className="text-[9.5pt] text-slate-600 mt-0.5 whitespace-nowrap">NIP. {principal.nip}</p>
            </div>
          </div>

        </div>
      )}

      <TanggalPenetapanModal
        isOpen={showTanggalModal}
        title="Edit Tanggal Penetapan Raport"
        initialValue={formData.tempatTanggalRapor}
        placeholder="Contoh: Depok, 18 Desember 2026"
        cityPrefix={formData.tempatTanggalRapor.split(',')[0]?.trim() || schoolProfile.kota}
        helperText="Format disarankan: Kota, Tanggal (contoh: Depok, 18 Desember 2026)"
        applyAllLabel={`Terapkan juga untuk seluruh siswa Kelas ${activeClass} (Semester ${selectedSemester})`}
        onClose={() => setShowTanggalModal(false)}
        onSave={handleSaveTanggalPenetapan}
      />

    </div>

      {/* Print Preview Modal Raport (Single / Batch 1 Kelas) */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 lg:p-8 shadow-2xl my-8 border border-slate-200 max-h-[90vh] overflow-y-auto print-container print:max-h-none print:overflow-visible print:my-0">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800">
                  {showPrintModal === 'batch'
                    ? `Pratinjau & Cetak Raport 1 Kelas (${classStudents.length} Siswa - Kelas ${activeClass})`
                    : `Pratinjau & Cetak Raport - ${activeStudent.namaLengkap}`}
                </h3>
                <span className="text-xs text-slate-500">
                  Semester {selectedSemester} • Tahun Ajaran {schoolProfile.tahunAjaran} • Format: {showCoverPreview ? 'Sampul Raport' : 'Laporan Isi Narasi'} • Kertas: {paperSize === 'f4' ? 'F4 (21,5 × 33 cm)' : 'A4 (21 × 29,7 cm)'}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center bg-slate-100 p-1 rounded-full border border-slate-200 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setPaperSize('f4')}
                    className={`px-3 py-1 rounded-full transition-all ${
                      paperSize === 'f4'
                        ? 'bg-amber-500 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Kertas F4
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaperSize('a4')}
                    className={`px-3 py-1 rounded-full transition-all ${
                      paperSize === 'a4'
                        ? 'bg-amber-500 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Kertas A4
                  </button>
                </div>
                <button
                  onClick={() => setShowCoverPreview(!showCoverPreview)}
                  className="px-3.5 py-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs"
                >
                  {showCoverPreview ? '📄 Tampilkan Isi Raport' : '🎨 Tampilkan Sampul'}
                </button>
                {showCoverPreview && (
                  <button
                    type="button"
                    onClick={handleOpenLogoModal}
                    className="px-3.5 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center gap-1.5"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Logo &amp; Simpan</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePrintToPrinter}
                  disabled={isPrinting || isDownloadingPdf || isDownloadingWord}
                  title={`Cetak langsung ke printer (${paperSize.toUpperCase()})`}
                  className="px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  {isPrinting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                  <span>{isPrinting ? `Menyiapkan ${paperSize.toUpperCase()}...` : `Cetak ${paperSize.toUpperCase()}`}</span>
                </button>
                <button
                  onClick={handleDownloadPdf}
                  disabled={isPrinting || isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{isDownloadingPdf ? 'Menyimpan PDF...' : 'Simpan PDF'}</span>
                </button>
                <button
                  onClick={handleDownloadWord}
                  disabled={isPrinting || isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingWord ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                  <span>{isDownloadingWord ? 'Menyimpan Word...' : 'Simpan Word'}</span>
                </button>
                <button
                  onClick={() => {
                    closePrintFallbackPdf();
                    setShowPrintModal(false);
                  }}
                  className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div
              ref={printContentRef}
              className={
                showCoverPreview && showPrintModal === 'single'
                  ? 'p-6 sm:p-8 flex justify-center items-center print:p-0'
                  : 'mt-6 space-y-8 print:mt-0 print:space-y-0'
              }
            >
              {showPrintModal === 'single' ? (
                showCoverPreview
                  ? renderCoverSheet(activeStudent)
                  : renderNarrativeSheet(activeStudent, formData)
              ) : (
                classStudents.map((student, idx) => {
                  const studentRaport =
                    student.id === activeStudent.id
                      ? formData
                      : getRaportForStudent(student);
                  return (
                    <div
                      key={student.id}
                      className={idx < classStudents.length - 1 ? 'page-break pb-8 border-b-2 border-dashed border-slate-200 print:border-none print:pb-0' : ''}
                    >
                      {showCoverPreview
                        ? renderCoverSheet(student)
                        : renderNarrativeSheet(student, studentRaport)}
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>
      )}

      {/* Fallback Viewer Cetak Printer (saat browser preview membatasi dialog print langsung) */}
      {printFallbackPdf && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 flex flex-col max-h-[92vh]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h4 className="font-display font-bold text-base sm:text-lg text-slate-800 flex items-center gap-2">
                  <Printer className="w-5 h-5 text-indigo-600" />
                  <span>Cetak ke Printer ({paperSize.toUpperCase()})</span>
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik ikon Printer pada bar penampil dokumen di bawah untuk memilih printer, atau unduh file siap cetak.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={printFallbackPdf.url}
                  download={printFallbackPdf.fileName}
                  className="px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh PDF Siap Cetak ({paperSize.toUpperCase()})</span>
                </a>
                <button
                  type="button"
                  onClick={closePrintFallbackPdf}
                  className="p-2 rounded-full border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                  title="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="mt-4 flex-1 min-h-[65vh] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <iframe
                src={printFallbackPdf.url}
                title={`Dokumen Cetak ${paperSize.toUpperCase()}`}
                className="w-full h-[68vh] border-0"
              />
            </div>
          </div>
        </div>
      )}
      {/* Modal Ekspor, Unggah & Simpan Logo Sampul */}
      {showLogoModal && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs no-print overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-emerald-200 my-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800">
                  Ekspor &amp; Simpan Logo Sampul
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Unggah logo lembaga sendiri atau ekspor Logo PGRI untuk sampul jilid raport.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLogoModal(false)}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center shrink-0"
                title="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col items-center gap-3">
              <img
                src={draftCoverLogo || LOGO_PGRI_DATA_URL}
                alt="Pratinjau Logo Sampul"
                className="w-28 h-28 object-contain bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs"
              />
              <span className="text-[11px] font-semibold text-slate-600">
                {draftCoverLogo ? 'Logo Kustom Terpilih' : 'Logo PGRI Bawaan'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors">
                <Upload className="w-4 h-4" />
                <span>Unggah Logo Baru</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadCoverLogo}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => handleExportLogoPng(draftCoverLogo || LOGO_PGRI_DATA_URL)}
                disabled={isExportingLogo}
                className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>{isExportingLogo ? 'Mengekspor...' : 'Ekspor Logo (PNG)'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDraftCoverLogo(null)}
                  className="px-3 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Logo PGRI</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportPgriLogoAsSvg()}
                  className="px-3 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogoModal(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveCoverLogo}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* MODAL SALIN & OTOMATISASI FOTO HASIL KARYA */}
      {photoCopyModal && activeStudent && formData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs no-print">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-amber-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <Copy className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    {photoCopyModal.mode === 'single'
                      ? 'Salin & Terapkan Foto Elemen'
                      : 'Samakan Semua Foto Elemen ke Murid Lain'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Sumber dari <strong>{activeStudent.namaPanggilan}</strong> (Kelas {activeStudent.kelompok})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPhotoCopyModal(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {photoCopyModal.mode === 'single' && (
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs">
                <img
                  src={photoCopyModal.photoUrl}
                  alt="Foto yang disalin"
                  className="w-16 h-16 rounded-xl object-cover border border-amber-300 bg-white shrink-0"
                />
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold uppercase text-amber-800 block">
                    Foto yang Akan Disalin
                  </span>
                  <span className="font-bold text-slate-900">
                    {CAPAIAN_ASPECTS.find(a => a.key === photoCopyModal.sourceAspectKey)?.number}.{' '}
                    {CAPAIAN_ASPECTS.find(a => a.key === photoCopyModal.sourceAspectKey)?.title}
                  </span>
                </div>
              </div>
            )}

            {/* Choose Target Elements */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">
                  {photoCopyModal.mode === 'single'
                    ? 'Terapkan ke Elemen:'
                    : 'Elemen yang Disalin (sesuai nomor elemen):'}
                </span>
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      const keys =
                        photoCopyModal.mode === 'single'
                          ? CAPAIAN_ASPECTS.map(a => a.key)
                          : CAPAIAN_ASPECTS.map(a => a.key).filter(k => Boolean(formData.fotoCapaian?.[k]?.trim()));
                      setCopyPhotoElements(keys);
                    }}
                    className="font-bold text-sky-700 hover:underline"
                  >
                    Pilih Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setCopyPhotoElements([])}
                    className="font-semibold text-slate-500 hover:underline"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {CAPAIAN_ASPECTS.map(sec => {
                  const hasSource =
                    photoCopyModal.mode === 'single' || Boolean(formData.fotoCapaian?.[sec.key]?.trim());
                  const checked = copyPhotoElements.includes(sec.key);
                  return (
                    <label
                      key={sec.key}
                      className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-colors ${
                        !hasSource
                          ? 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
                          : checked
                          ? 'bg-sky-50 border-sky-300 text-sky-950 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={!hasSource}
                        checked={checked && hasSource}
                        onChange={() => toggleCopyPhotoElement(sec.key)}
                        className="rounded accent-sky-600"
                      />
                      <span className="truncate text-[11px]">
                        {sec.number}. {sec.title}
                      </span>
                    </label>
                  );
                })}
              </div>

              {photoCopyModal.mode === 'single' && (
                <label className="flex items-center gap-2 pt-1 cursor-pointer text-slate-700 text-[11px]">
                  <input
                    type="checkbox"
                    checked={copyPhotoIncludeSelf}
                    onChange={(e) => setCopyPhotoIncludeSelf(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  <span>
                    Sertakan juga murid ini (<strong>{activeStudent.namaPanggilan}</strong>) untuk menyamakan elemen lain yang dicentang
                  </span>
                </label>
              )}
            </div>

            {/* Choose Target Students */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">
                  Terapkan ke Murid Lain ({copyPhotoTargetStudentIds.length} dipilih):
                </span>
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setCopyPhotoTargetStudentIds(
                        classStudents.filter(s => s.id !== activeStudent.id).map(s => s.id)
                      )
                    }
                    className="font-bold text-sky-700 hover:underline"
                  >
                    1 Kelas {activeClass}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCopyPhotoTargetStudentIds(
                        students.filter(s => s.id !== activeStudent.id).map(s => s.id)
                      )
                    }
                    className="font-bold text-emerald-700 hover:underline"
                  >
                    Semua Kelas
                  </button>
                  <button
                    type="button"
                    onClick={() => setCopyPhotoTargetStudentIds([])}
                    className="font-semibold text-slate-500 hover:underline"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                {students
                  .filter(s => s.id !== activeStudent.id)
                  .sort((a, b) => {
                    if (a.kelompok === activeClass && b.kelompok !== activeClass) return -1;
                    if (a.kelompok !== activeClass && b.kelompok === activeClass) return 1;
                    return a.namaLengkap.localeCompare(b.namaLengkap);
                  })
                  .map(s => {
                    const checked = copyPhotoTargetStudentIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-amber-50 border-amber-300 text-amber-950 font-semibold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCopyPhotoStudent(s.id)}
                          className="rounded accent-amber-500"
                        />
                        <span className="truncate text-[11px]">
                          {s.namaPanggilan} — Kelas {s.kelompok}
                        </span>
                      </label>
                    );
                  })}
              </div>
            </div>

            {/* Skip existing toggle */}
            <label className="flex items-start gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer text-[11px] text-slate-700">
              <input
                type="checkbox"
                checked={copyPhotoOnlyEmpty}
                onChange={(e) => setCopyPhotoOnlyEmpty(e.target.checked)}
                className="rounded accent-sky-600 mt-0.5"
              />
              <span>
                <strong>Otomatis hanya isi slot foto yang masih kosong</strong> (tidak menimpa foto hasil karya yang sudah diunggah sebelumnya)
              </span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPhotoCopyModal(null)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApplyPhotoCopy}
                disabled={
                  copyPhotoElements.length === 0 ||
                  (copyPhotoTargetStudentIds.length === 0 && !copyPhotoIncludeSelf)
                }
                className="px-5 py-2 rounded-full bg-amber-400 hover:bg-amber-500 disabled:opacity-50 text-amber-950 font-extrabold text-xs shadow-sm flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Terapkan Foto Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
