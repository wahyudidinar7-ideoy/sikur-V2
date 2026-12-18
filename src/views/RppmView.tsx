import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  Printer, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  Calendar, 
  BookOpen, 
  Layers,
  Wand2,
  Download,
  Loader2,
  FileText,
  Monitor
} from 'lucide-react';
import { RppmItem, SchoolProfile, ClassType, SemesterType, Teacher } from '../types';
import { fireJoyfulConfetti } from '../utils/confetti';
import { getClassTeacher, getClassTeacherName, getPrincipalInfo } from '../utils/teacherSync';
import { TanggalPenetapanModal } from '../components/TanggalPenetapanModal';
import { KopSurat } from '../components/KopSurat';
import { downloadElementAsPdf, downloadElementAsWord } from '../utils/printHelper';
import { PID_PRESETS, getDefaultPidForRppm } from '../utils/pidHelper';

interface RppmViewProps {
  rppmList: RppmItem[];
  schoolProfile: SchoolProfile;
  teachers: Teacher[];
  activeClass: ClassType;
  onSaveRppmList: (list: RppmItem[]) => void;
  onNavigateToRpphWithTopic?: (rppm: RppmItem) => void;
}

export const RppmView: React.FC<RppmViewProps> = ({
  rppmList,
  schoolProfile,
  teachers,
  activeClass,
  onSaveRppmList,
  onNavigateToRpphWithTopic
}) => {
  const classRppmList = rppmList.filter(r => r.kelompok === activeClass);
  const [selectedRppmId, setSelectedRppmId] = useState<string>(classRppmList[0]?.id || '');
  const [isEditing, setIsEditing] = useState(false);
  const [showTanggalModal, setShowTanggalModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const printContentRef = useRef<HTMLDivElement>(null);

  const currentRppm = classRppmList.find(r => r.id === selectedRppmId) || classRppmList[0];
  const [formData, setFormData] = useState<RppmItem>(currentRppm);
  const classTeacher = currentRppm ? getClassTeacher(teachers, currentRppm.kelompok) : undefined;
  const classTeacherName = currentRppm ? getClassTeacherName(teachers, currentRppm.kelompok) : '';
  const principal = getPrincipalInfo(teachers, schoolProfile);
  const currentTanggalPenetapan = currentRppm
    ? currentRppm.tanggalPenetapan || currentRppm.rentangTanggal.split('-')[0].trim()
    : '';

  // Sync selectedRppmId when activeClass or rppmList changes
  React.useEffect(() => {
    if (!classRppmList.some(r => r.id === selectedRppmId)) {
      setSelectedRppmId(classRppmList[0]?.id || '');
    }
  }, [activeClass, rppmList]);

  // Sync formData when selection or activeClass changes
  React.useEffect(() => {
    if (currentRppm) {
      setFormData(currentRppm);
      setIsEditing(false);
    }
  }, [currentRppm?.id, activeClass, rppmList]);

  const handleSave = () => {
    const updated = rppmList.map(item => item.id === formData.id ? formData : item);
    onSaveRppmList(updated);
    setIsEditing(false);
    fireJoyfulConfetti();
  };

  const handleSaveTanggalPenetapan = (value: string) => {
    if (!currentRppm) return;
    const updatedItem: RppmItem = {
      ...formData,
      tanggalPenetapan: value.trim() || currentRppm.rentangTanggal.split('-')[0].trim(),
    };
    setFormData(updatedItem);
    const updated = rppmList.map(item => item.id === updatedItem.id ? updatedItem : item);
    onSaveRppmList(updated);
    setShowTanggalModal(false);
    fireJoyfulConfetti();
  };

  const handleAddNewRppm = () => {
    const nextWeek = (rppmList.length > 0 ? Math.max(...rppmList.map(r => r.mingguKe)) : 0) + 1;
    const newRppm: RppmItem = {
      id: `rppm-gen-${Date.now()}`,
      semester: schoolProfile.semesterAktif,
      bulan: 'Oktober 2026',
      mingguKe: nextWeek,
      kelompok: activeClass,
      rentangTanggal: '19 - 23 Oktober 2026',
      tema: 'Tanaman Ceria & Subur',
      subTema: 'Tanaman Buah Sehat',
      topik: 'Jeruk Manis & Apel Merah',
      tujuanPembelajaran: [
        'Anak bersyukur atas karunia buah sehat ciptaan Tuhan',
        'Mengenal warna, rasa, dan bentuk buah-buahan segar',
        'Terampil meremas, mengecap, dan mengupas buah dengan aman',
        'Senang berbagi buah bekal bersama teman sebaya'
      ],
      rencanaSenin: [
        'Mengamati aneka buah asli di kelas',
        'Mengecap irisan apel dengan pewarna makanan di kertas gambar',
        'Membangun toko buah sehat di sentra balok'
      ],
      rencanaSelasa: [
        'Mencicipi rasa manis, asam jeruk dengan mata tertutup',
        'Menghitung jumlah biji jeruk (angka 1-5)',
        'Bermain peran kasir buah cilik'
      ],
      rencanaRabu: [
        'Praktik memeras jeruk manis mandiri',
        'Membuat kolase kulit jeruk kering di atas pola pola buah',
        'Senam gerak lagu "Buah Sehat Bervitamin"'
      ],
      rencanaKamis: [
        'Membaca buku cerita bergambar "Pohon Apel yang Baik Hati"',
        'Meronce pola warna potongan spons buah',
        'Menyusun balok gerobak buah keliling'
      ],
      rencanaJumat: [
        'Makan salad buah bersama bunda di kelas',
        'Memilah sampah kulit buah organik ke komposter',
        'Refleksi dan apresiasi karya mingguan anak'
      ],
      alatBahan: [
        'Buah jeruk dan apel segar',
        'Cat air food-grade, kertas gambar A4',
        'Alat peras jeruk plastik manual',
        'Balok kayu unit sentra rancang bangun'
      ],
      teknikAsesmen: [
        'Ceklis Ketercapaian Pembelajaran',
        'Catatan Anekdot Sikap',
        'Dokumentasi Foto Hasil Karya'
      ],
      perangkatInteraktifDigital: getDefaultPidForRppm({
        tema: 'Tanaman Ceria & Subur',
        subTema: 'Tanaman Buah Sehat',
        topik: 'Jeruk Manis & Apel Merah',
        kelompok: activeClass
      })
    };

    onSaveRppmList([...rppmList, newRppm]);
    setSelectedRppmId(newRppm.id);
    fireJoyfulConfetti();
  };

  const handleDownloadPdf = async () => {
    if (!currentRppm || isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingPdf(true);
    try {
      await downloadElementAsPdf(printContentRef.current, {
        title: `RPPM_Minggu_${currentRppm.mingguKe}_Kelompok_${currentRppm.kelompok}`,
        orientation: 'landscape',
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadWord = async () => {
    if (!currentRppm || isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingWord(true);
    try {
      await downloadElementAsWord(printContentRef.current, {
        title: `RPPM_Minggu_${currentRppm.mingguKe}_Kelompok_${currentRppm.kelompok}`,
        orientation: 'landscape',
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  if (!currentRppm || !formData) {
    return (
      <div className="bg-white p-8 rounded-3xl text-center border border-slate-200">
        <p className="text-slate-500 mb-4">Belum ada dokumen RPPM untuk Kelas {activeClass}.</p>
        <button
          onClick={handleAddNewRppm}
          className="px-5 py-2.5 rounded-full bg-emerald-600 text-white font-bold text-xs"
        >
          + Buat RPPM Baru
        </button>
      </div>
    );
  }

  const effectivePid = formData.perangkatInteraktifDigital ?? getDefaultPidForRppm(formData);

  return (
    <>
    <div className={showPrintModal ? 'space-y-6 no-print' : 'space-y-6'}>
      
      {/* Top Banner */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-400 to-teal-500 text-white flex items-center justify-center text-2xl shadow-sm shadow-emerald-200">
            📝
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-slate-800">
              RPPM (Rencana Pelaksanaan Pembelajaran Mingguan)
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Desain kegiatan ragam main Senin s/d Jumat • Kurikulum Merdeka PAUD
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isEditing ? (
            <>
              <button
                onClick={() => { setFormData(currentRppm); setIsEditing(false); }}
                className="px-4 py-2 rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-xs"
              >
                Batal
              </button>
              <button
                onClick={handleSave}
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5 transition-transform hover:scale-105"
              >
                <Check className="w-4 h-4" />
                <span>Simpan RPPM</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setShowTanggalModal(true)}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-600" />
                <span>Edit Tanggal Penetapan</span>
              </button>
              <button
                onClick={handleAddNewRppm}
                className="px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Buat Minggu Baru</span>
              </button>
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit RPPM</span>
              </button>
              <button
                onClick={() => setShowPrintModal(true)}
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5 transition-transform hover:scale-105"
              >
                <Printer className="w-4 h-4" />
                <span>Pratinjau & Cetak RPPM</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Week Selector Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
        {classRppmList.map((rppm) => (
          <button
            key={rppm.id}
            onClick={() => setSelectedRppmId(rppm.id)}
            className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 ${
              currentRppm?.id === rppm.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Minggu ke-{rppm.mingguKe} (Kelas {rppm.kelompok}): {rppm.subTema}</span>
          </button>
        ))}
      </div>

      {/* Printable RPPM 1-Page Layout */}
      <div className="bg-white rounded-3xl p-6 lg:p-8 border border-slate-200/80 shadow-xs print-container">
        
        {/* Header Kop Surat (Official PAUD layout) */}
        <div className="mb-4 space-y-3">
          <KopSurat />
          <div className="text-center">
            <h1 className="font-display font-extrabold text-base lg:text-lg text-slate-900 uppercase underline">
              RENCANA PELAKSANAAN PEMBELAJARAN MINGGUAN (RPPM)
            </h1>
            <p className="text-[11px] text-slate-600 font-medium mt-0.5">
              Tahun Ajaran {schoolProfile.tahunAjaran} • Semester {currentRppm.semester} • Kelompok {currentRppm.kelompok} (Usia {currentRppm.kelompok === 'A' ? '4-5' : '5-6'} Th) • Guru Kelas: {classTeacherName}
            </p>
          </div>
        </div>

        {/* Identity Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-amber-50/60 p-4 rounded-2xl border border-amber-200/60 text-xs mb-5">
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Minggu Ke-</span>
            <span className="font-extrabold text-slate-800">Minggu {currentRppm.mingguKe} ({currentRppm.rentangTanggal})</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Tema Besar</span>
            <span className="font-extrabold text-emerald-800">{currentRppm.tema}</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Sub Tema</span>
            <span className="font-extrabold text-slate-800">{currentRppm.subTema}</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Topik / Fokus</span>
            <span className="font-extrabold text-orange-700">{currentRppm.topik}</span>
          </div>
        </div>

        {/* Tujuan Pembelajaran */}
        <div className="mb-5">
          <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
            <span>🎯</span> Tujuan Pembelajaran Minggu Ini:
          </h3>
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 text-xs space-y-1 text-slate-700">
            {formData.tujuanPembelajaran.map((tp, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold shrink-0">✓</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={tp}
                    onChange={(e) => {
                      const newTP = [...formData.tujuanPembelajaran];
                      newTP[idx] = e.target.value;
                      setFormData({ ...formData, tujuanPembelajaran: newTP });
                    }}
                    className="flex-1 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                ) : (
                  <span>{tp}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 5-Day Weekly Breakdown Table (Senin - Jumat) */}
        <div className="mb-5">
          <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
            <span>🗓️</span> Matriks Ragam Main Senin s/d Jumat:
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
            
            {/* SENIN */}
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col justify-between">
              <div>
                <div className="font-display font-bold text-xs text-amber-900 border-b border-amber-200 pb-1 mb-2">
                  SENIN
                </div>
                <ul className="space-y-1.5 text-slate-700 text-[11px]">
                  {formData.rencanaSenin.map((act, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-amber-600 font-bold">•</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* SELASA */}
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between">
              <div>
                <div className="font-display font-bold text-xs text-emerald-900 border-b border-emerald-200 pb-1 mb-2">
                  SELASA
                </div>
                <ul className="space-y-1.5 text-slate-700 text-[11px]">
                  {formData.rencanaSelasa.map((act, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">•</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* RABU */}
            <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200 flex flex-col justify-between">
              <div>
                <div className="font-display font-bold text-xs text-sky-900 border-b border-sky-200 pb-1 mb-2">
                  RABU
                </div>
                <ul className="space-y-1.5 text-slate-700 text-[11px]">
                  {formData.rencanaRabu.map((act, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-sky-600 font-bold">•</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* KAMIS */}
            <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200 flex flex-col justify-between">
              <div>
                <div className="font-display font-bold text-xs text-purple-900 border-b border-purple-200 pb-1 mb-2">
                  KAMIS
                </div>
                <ul className="space-y-1.5 text-slate-700 text-[11px]">
                  {formData.rencanaKamis.map((act, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-purple-600 font-bold">•</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* JUMAT */}
            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 flex flex-col justify-between">
              <div>
                <div className="font-display font-bold text-xs text-rose-900 border-b border-rose-200 pb-1 mb-2">
                  JUMAT
                </div>
                <ul className="space-y-1.5 text-slate-700 text-[11px]">
                  {formData.rencanaJumat.map((act, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-rose-600 font-bold">•</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

          </div>
        </div>

        {/* Alat & Bahan + Rencana Asesmen */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mb-6">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <span className="font-bold text-slate-800 block mb-1">📦 Alat, Media & Bahan Ajar Loose Parts:</span>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              {formData.alatBahan.join(', ')}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <span className="font-bold text-slate-800 block mb-1">⭐ Rencana Teknik Asesmen:</span>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              {formData.teknikAsesmen.join(', ')}
            </p>
          </div>
        </div>

        {/* Penggunaan Perangkat Interaktif Digital (PID) */}
        <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 text-xs mb-6">
          <div className="flex items-center gap-1.5 font-bold text-indigo-950 mb-1.5">
            <Monitor className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>💻 Penggunaan Perangkat Interaktif Digital (PID) dalam Pembelajaran:</span>
          </div>
          {isEditing ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {PID_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, perangkatInteraktifDigital: preset.text })
                    }
                    className="px-2.5 py-1 rounded-full bg-white hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold transition-colors"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={effectivePid}
                onChange={(e) =>
                  setFormData({ ...formData, perangkatInteraktifDigital: e.target.value })
                }
                placeholder="Tuliskan bentuk pemanfaatan Papan Interaktif Digital (PID) / media interaktif digital selama pembelajaran minggu ini..."
                className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-[11px] text-slate-700 focus:ring-2 focus:ring-indigo-400 focus:outline-hidden"
              />
            </div>
          ) : (
            <p className="text-slate-700 leading-relaxed text-[11px]">
              {effectivePid}
            </p>
          )}
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 text-center text-xs pt-4 border-t border-slate-200">
          <div>
            <p className="text-slate-600 mb-14">
              Mengetahui,<br />
              Kepala {schoolProfile.namaSekolah}
            </p>
            <p className="font-bold underline text-slate-900">
              {principal.nama}
            </p>
            <p className="text-[10px] text-slate-500">NIP. {principal.nip}</p>
          </div>
          <div>
            <p className="text-slate-600 mb-14">
              {schoolProfile.kota}, {currentTanggalPenetapan}<br />
              Guru Kelas {currentRppm.kelompok}
            </p>
            <p className="font-bold underline text-slate-900">
              {classTeacherName}
            </p>
            <p className="text-[10px] text-slate-500">
              {classTeacher?.nip && classTeacher.nip !== '-' ? `NIP. ${classTeacher.nip}` : 'Guru Kelas PAUD Merdeka'}
            </p>
          </div>
        </div>

      </div>

      <TanggalPenetapanModal
        isOpen={showTanggalModal}
        title="Edit Tanggal Penetapan RPPM"
        initialValue={currentTanggalPenetapan}
        helperText={`Akan ditampilkan pada pengesahan RPPM Minggu ke-${currentRppm.mingguKe} sebagai: ${schoolProfile.kota}, [Tanggal]`}
        onClose={() => setShowTanggalModal(false)}
        onSave={handleSaveTanggalPenetapan}
      />

    </div>

      {/* Print Preview Modal RPPM */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 lg:p-8 shadow-2xl my-8 border border-slate-200 max-h-[90vh] overflow-y-auto print-container print:max-h-none print:overflow-visible print:my-0">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800">
                  Pratinjau & Cetak RPPM (1 Lembar)
                </h3>
                <span className="text-xs text-slate-500">
                  Minggu ke-{currentRppm.mingguKe} • Kelompok {currentRppm.kelompok} • {currentRppm.tema}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={handleDownloadPdf}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{isDownloadingPdf ? 'Menyimpan PDF...' : 'Simpan PDF'}</span>
                </button>
                <button
                  onClick={handleDownloadWord}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingWord ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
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

            <div ref={printContentRef} className="mt-6 space-y-5 font-sans print:mt-0">
              {/* Header Kop Surat */}
              <KopSurat />
              <div className="text-center">
                <h1 className="font-display font-extrabold text-base lg:text-lg text-slate-900 uppercase underline">
                  RENCANA PELAKSANAAN PEMBELAJARAN MINGGUAN (RPPM)
                </h1>
                <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                  Tahun Ajaran {schoolProfile.tahunAjaran} • Semester {currentRppm.semester} • Kelompok {currentRppm.kelompok} (Usia {currentRppm.kelompok === 'A' ? '4-5' : '5-6'} Th) • Guru Kelas: {classTeacherName}
                </p>
              </div>

              {/* Identity Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-amber-50/60 p-4 rounded-2xl border border-amber-200/60 text-xs print-exact-colors">
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Minggu Ke-</span>
                  <span className="font-extrabold text-slate-800">Minggu {currentRppm.mingguKe} ({currentRppm.rentangTanggal})</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Tema Besar</span>
                  <span className="font-extrabold text-emerald-800">{currentRppm.tema}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Sub Tema</span>
                  <span className="font-extrabold text-slate-800">{currentRppm.subTema}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Topik / Fokus</span>
                  <span className="font-extrabold text-orange-700">{currentRppm.topik}</span>
                </div>
              </div>

              {/* Tujuan Pembelajaran */}
              <div>
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                  <span>🎯</span> Tujuan Pembelajaran Minggu Ini:
                </h3>
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 text-xs space-y-1 text-slate-700">
                  {formData.tujuanPembelajaran.map((tp, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold shrink-0">✓</span>
                      <span>{tp}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Matriks Ragam Main */}
              <div>
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                  <span>🗓️</span> Matriks Ragam Main Senin s/d Jumat:
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-5 print:grid-cols-5 gap-2.5 text-xs print-exact-colors">
                  {[
                    { day: 'SENIN', items: formData.rencanaSenin, box: 'bg-amber-50/70 border-amber-200', title: 'text-amber-900 border-amber-200', dot: 'text-amber-600' },
                    { day: 'SELASA', items: formData.rencanaSelasa, box: 'bg-emerald-50/70 border-emerald-200', title: 'text-emerald-900 border-emerald-200', dot: 'text-emerald-600' },
                    { day: 'RABU', items: formData.rencanaRabu, box: 'bg-sky-50/70 border-sky-200', title: 'text-sky-900 border-sky-200', dot: 'text-sky-600' },
                    { day: 'KAMIS', items: formData.rencanaKamis, box: 'bg-purple-50/70 border-purple-200', title: 'text-purple-900 border-purple-200', dot: 'text-purple-600' },
                    { day: 'JUMAT', items: formData.rencanaJumat, box: 'bg-rose-50/70 border-rose-200', title: 'text-rose-900 border-rose-200', dot: 'text-rose-600' },
                  ].map((col) => (
                    <div key={col.day} className={`p-3 rounded-2xl border ${col.box}`}>
                      <div className={`font-display font-bold text-xs border-b pb-1 mb-2 ${col.title}`}>
                        {col.day}
                      </div>
                      <ul className="space-y-1 text-slate-700 text-[11px]">
                        {col.items.map((act, i) => (
                          <li key={i} className="flex items-start gap-1">
                            <span className={`font-bold ${col.dot}`}>•</span>
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Alat & Bahan + Rencana Asesmen */}
              <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="font-bold text-slate-800 block mb-1">📦 Alat, Media & Bahan Ajar Loose Parts:</span>
                  <p className="text-slate-600 leading-relaxed text-[11px]">
                    {formData.alatBahan.join(', ')}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="font-bold text-slate-800 block mb-1">⭐ Rencana Teknik Asesmen:</span>
                  <p className="text-slate-600 leading-relaxed text-[11px]">
                    {formData.teknikAsesmen.join(', ')}
                  </p>
                </div>
              </div>

              {/* Penggunaan Perangkat Interaktif Digital (PID) */}
              <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 text-xs break-inside-avoid print-exact-colors">
                <span className="font-bold text-indigo-950 block mb-1">
                  💻 Penggunaan Perangkat Interaktif Digital (PID) dalam Pembelajaran:
                </span>
                <p className="text-slate-700 leading-relaxed text-[11px]">
                  {effectivePid}
                </p>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 text-center text-xs pt-4 border-t border-slate-200 break-inside-avoid">
                <div>
                  <p className="text-slate-600 mb-14">
                    Mengetahui,<br />
                    Kepala {schoolProfile.namaSekolah}
                  </p>
                  <p className="font-bold underline text-slate-900">
                    {principal.nama}
                  </p>
                  <p className="text-[10px] text-slate-500">NIP. {principal.nip}</p>
                </div>
                <div>
                  <p className="text-slate-600 mb-14">
                    {schoolProfile.kota}, {currentTanggalPenetapan}<br />
                    Guru Kelas {currentRppm.kelompok}
                  </p>
                  <p className="font-bold underline text-slate-900">
                    {classTeacherName}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {classTeacher?.nip && classTeacher.nip !== '-' ? `NIP. ${classTeacher.nip}` : 'Guru Kelas PAUD Merdeka'}
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
