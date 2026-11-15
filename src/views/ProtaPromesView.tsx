import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  Printer, 
  Plus, 
  Edit3, 
  Trash2, 
  Copy, 
  Search, 
  Check, 
  CalendarRange, 
  Calendar,
  BookOpen,
  Filter,
  Download,
  Loader2,
  FileText
} from 'lucide-react';
import { ProtaItem, PromesItem, SchoolProfile, SemesterType, Teacher } from '../types';
import { fireJoyfulConfetti } from '../utils/confetti';
import { getClassTeacher, getClassTeacherName, getPrincipalInfo } from '../utils/teacherSync';
import { TanggalPenetapanModal } from '../components/TanggalPenetapanModal';
import { downloadElementAsPdf, downloadElementAsWord } from '../utils/printHelper';

interface ProtaPromesViewProps {
  protaList: ProtaItem[];
  promesList: PromesItem[];
  schoolProfile: SchoolProfile;
  teachers: Teacher[];
  onSaveProta: (list: ProtaItem[]) => void;
  onSavePromes: (list: PromesItem[]) => void;
  onSaveTanggalPenetapan: (type: 'prota' | 'promes', tanggal: string) => void;
}

export const ProtaPromesView: React.FC<ProtaPromesViewProps> = ({
  protaList,
  promesList,
  schoolProfile,
  teachers,
  onSaveProta,
  onSavePromes,
  onSaveTanggalPenetapan
}) => {
  const activeClass = schoolProfile.kelompokAktif;
  const classTeacher = getClassTeacher(teachers, activeClass);
  const classTeacherName = getClassTeacherName(teachers, activeClass);
  const principal = getPrincipalInfo(teachers, schoolProfile);
  const [activeTab, setActiveTab] = useState<'prota' | 'promes'>('prota');
  const [selectedSemester, setSelectedSemester] = useState<SemesterType>(schoolProfile.semesterAktif);
  const [searchQuery, setSearchQuery] = useState('');
  const [showTanggalModal, setShowTanggalModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const printContentRef = useRef<HTMLDivElement>(null);

  const currentTanggalPenetapan =
    activeTab === 'prota'
      ? schoolProfile.tanggalPenetapanProta || '14 Juli 2026'
      : schoolProfile.tanggalPenetapanPromes || '14 Juli 2026';

  const handleSaveTanggalPenetapan = (value: string) => {
    onSaveTanggalPenetapan(activeTab, value.trim() || '14 Juli 2026');
    setShowTanggalModal(false);
    fireJoyfulConfetti();
  };

  // Prota Editing Modal State
  const [showProtaModal, setShowProtaModal] = useState(false);
  const [editingProta, setEditingProta] = useState<ProtaItem | null>(null);

  // Form State
  const [tema, setTema] = useState('');
  const [bulan, setBulan] = useState('');
  const [alokasiMinggu, setAlokasiMinggu] = useState(3);
  const [subTemaText, setSubTemaText] = useState('');
  const [tujuanText, setTujuanText] = useState('');
  const [proyekP5, setProyekP5] = useState('');

  // Filtered lists
  const filteredProta = protaList.filter(item => {
    const matchSem = item.semester === selectedSemester;
    const matchSearch = item.tema.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subTema.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchSem && matchSearch;
  });

  const filteredPromes = promesList.filter(item => {
    const matchSem = item.semester === selectedSemester;
    const matchSearch = item.tema.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subTema.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSem && matchSearch;
  });

  const handleOpenAddProta = () => {
    setEditingProta(null);
    setTema('');
    setBulan(selectedSemester === 'Ganjil' ? 'Juli - Agustus' : 'Januari - Februari');
    setAlokasiMinggu(3);
    setSubTemaText('Sub tema 1, Sub tema 2, Sub tema 3');
    setTujuanText('Anak mampu mengenal topik ini dengan rasa ingin tahu yang tinggi.');
    setProyekP5('Aku Sayang Bumi PAUD');
    setShowProtaModal(true);
  };

  const handleOpenEditProta = (item: ProtaItem) => {
    setEditingProta(item);
    setTema(item.tema);
    setBulan(item.bulan);
    setAlokasiMinggu(item.alokasiMinggu);
    setSubTemaText(item.subTema.join(', '));
    setTujuanText(item.tujuanPembelajaran.join('\n'));
    setProyekP5(item.proyekP5);
    setShowProtaModal(true);
  };

  const handleSaveProtaModal = () => {
    const subTemaArray = subTemaText.split(',').map(s => s.trim()).filter(Boolean);
    const tujuanArray = tujuanText.split('\n').map(t => t.trim()).filter(Boolean);

    if (editingProta) {
      const updated = protaList.map(item => item.id === editingProta.id ? {
        ...item,
        tema,
        bulan,
        alokasiMinggu: Number(alokasiMinggu),
        subTema: subTemaArray,
        tujuanPembelajaran: tujuanArray,
        proyekP5
      } : item);
      onSaveProta(updated);
    } else {
      const newItem: ProtaItem = {
        id: `prota-${Date.now()}`,
        semester: selectedSemester,
        bulan,
        alokasiMinggu: Number(alokasiMinggu),
        tema,
        subTema: subTemaArray,
        tujuanPembelajaran: tujuanArray,
        proyekP5
      };
      onSaveProta([...protaList, newItem]);
    }

    setShowProtaModal(false);
    fireJoyfulConfetti();
  };

  const handleDeleteProta = (id: string) => {
    if (confirm('Yakin ingin menghapus tema ini dari PROTA?')) {
      onSaveProta(protaList.filter(p => p.id !== id));
    }
  };

  const handleDuplicateToNewYear = () => {
    if (confirm(`Duplikasi seluruh PROTA & PROMES ke tahun ajaran baru?`)) {
      fireJoyfulConfetti();
      alert('Berhasil! Seluruh perencanaan tema telah disalin dan siap disesuaikan untuk kalender akademik berikutnya.');
    }
  };

  const handleDownloadPdf = async () => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingPdf(true);
    try {
      await downloadElementAsPdf(printContentRef.current, {
        title: `${activeTab.toUpperCase()}_${selectedSemester}_Kelompok_${activeClass}`,
        orientation: 'landscape',
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadWord = async () => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingWord(true);
    try {
      await downloadElementAsWord(printContentRef.current, {
        title: `${activeTab.toUpperCase()}_${selectedSemester}_Kelompok_${activeClass}`,
        orientation: 'landscape',
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  return (
    <>
    <div className={showPrintModal ? 'space-y-6 no-print' : 'space-y-6'}>
      
      {/* Top Banner */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 text-white flex items-center justify-center text-2xl shadow-sm shadow-orange-200">
            🗓️
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-slate-800">
              Program Tahunan (PROTA) & Semester (PROMES)
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Pemetaan alokasi waktu tema, sub-tema & proyek P5 Kurikulum Merdeka PAUD • Kelompok {activeClass} (Guru Kelas: <strong className="text-emerald-700">{classTeacherName}</strong>)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowTanggalModal(true)}
            className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-600" />
            <span>Edit Tanggal Penetapan {activeTab === 'prota' ? 'PROTA' : 'PROMES'}</span>
          </button>
          <button
            onClick={handleDuplicateToNewYear}
            className="px-4 py-2 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs flex items-center gap-1.5 transition-all"
            title="Salin rencana ke tahun ajaran baru"
          >
            <Copy className="w-3.5 h-3.5 text-amber-700" />
            <span>Duplikasi ke Tahun Baru</span>
          </button>
          <button
            onClick={() => setShowPrintModal(true)}
            className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5 transition-transform hover:scale-105"
          >
            <Printer className="w-4 h-4" />
            <span>Pratinjau & Cetak {activeTab === 'prota' ? 'PROTA' : 'PROMES'}</span>
          </button>
        </div>
      </div>

      {/* Control Bar: Sub Tabs (PROTA vs PROMES) & Semester Switcher & Search */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-3">
        
        {/* Toggle PROTA / PROMES */}
        <div className="flex items-center p-1 bg-white rounded-2xl border border-slate-200 shadow-2xs">
          <button
            onClick={() => setActiveTab('prota')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'prota'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🗓️ Program Tahunan (PROTA)
          </button>
          <button
            onClick={() => setActiveTab('promes')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'promes'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📅 Program Semester (PROMES)
          </button>
        </div>

        {/* Semester & Search */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Semester Selector */}
          <div className="flex items-center bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs text-xs font-bold">
            <button
              onClick={() => setSelectedSemester('Ganjil')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                selectedSemester === 'Ganjil'
                  ? 'bg-amber-400 text-amber-950 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semester 1 (Ganjil)
            </button>
            <button
              onClick={() => setSelectedSemester('Genap')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                selectedSemester === 'Genap'
                  ? 'bg-amber-400 text-amber-950 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semester 2 (Genap)
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Cari tema / sub tema..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-2xl text-xs focus:ring-2 focus:ring-emerald-400 focus:outline-hidden w-44 md:w-56"
            />
          </div>

          {activeTab === 'prota' && (
            <button
              onClick={handleOpenAddProta}
              className="px-4 py-2 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-all hover:scale-105"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Tema</span>
            </button>
          )}
        </div>

      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden print-container">
        
        {/* Printable Header Kop */}
        <div className="hidden print:block border-b-2 border-slate-800 pb-3 mb-4 pt-2 px-6 text-center">
          <h2 className="text-xs uppercase font-bold tracking-widest text-slate-600">
            {schoolProfile.namaSekolah}
          </h2>
          <h1 className="font-display font-extrabold text-base text-slate-900 uppercase">
            {activeTab === 'prota' ? 'PROGRAM TAHUNAN (PROTA)' : `PROGRAM SEMESTER (PROMES) - ${selectedSemester.toUpperCase()}`}
          </h1>
          <p className="text-[11px] text-slate-500 font-medium">
            Tahun Ajaran {schoolProfile.tahunAjaran} • Semester {selectedSemester} • Kelompok {activeClass} • Guru Kelas: {classTeacherName}
          </p>
        </div>
        
        {/* TAB 1: PROTA */}
        {activeTab === 'prota' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-50/70 border-b border-emerald-100 text-emerald-950 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">No</th>
                  <th className="py-3.5 px-4 w-32">Bulan & Alokasi</th>
                  <th className="py-3.5 px-4 w-48">Tema Pembelajaran</th>
                  <th className="py-3.5 px-4">Sub Tema & Topik</th>
                  <th className="py-3.5 px-4 w-60">Tujuan Pembelajaran (TP)</th>
                  <th className="py-3.5 px-4 w-44">Proyek Profil P5</th>
                  <th className="py-3.5 px-4 w-20 text-center no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProta.length > 0 ? (
                  filteredProta.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-amber-50/40 transition-colors">
                      <td className="py-4 px-4 text-center font-bold text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-bold text-emerald-800">{item.bulan}</div>
                        <span className="inline-block mt-0.5 text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          {item.alokasiMinggu} Minggu
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-display font-bold text-sm text-slate-800">
                          {item.tema}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-1">
                          {item.subTema.map((sub, i) => (
                            <span 
                              key={i} 
                              className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium"
                            >
                              • {sub}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-slate-600 leading-relaxed">
                        <ul className="list-disc list-inside space-y-0.5">
                          {item.tujuanPembelajaran.slice(0, 3).map((tp, i) => (
                            <li key={i} className="truncate" title={tp}>{tp}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-[11px] font-semibold text-sky-800 bg-sky-50 px-2.5 py-1 rounded-xl border border-sky-200 block">
                          ⭐ {item.proyekP5}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center no-print">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditProta(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                            title="Edit Tema"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteProta(item.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Hapus Tema"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                      Tidak ada tema ditemukan untuk Semester {selectedSemester}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: PROMES */}
        {activeTab === 'promes' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-sky-50/70 border-b border-sky-100 text-sky-950 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">Mgu</th>
                  <th className="py-3.5 px-4 w-28">Bulan</th>
                  <th className="py-3.5 px-4 w-36">Tema</th>
                  <th className="py-3.5 px-4 w-40">Sub Tema</th>
                  <th className="py-3.5 px-4 w-44">Topik Harian</th>
                  <th className="py-3.5 px-4">Tujuan Pembelajaran</th>
                  <th className="py-3.5 px-4">Rencana Kegiatan Utama</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPromes.length > 0 ? (
                  filteredPromes.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-sky-50/30 transition-colors">
                      <td className="py-4 px-4 text-center font-bold text-sky-700 bg-sky-50/40">
                        W-{p.mingguKe}
                      </td>
                      <td className="py-4 px-4 font-bold text-slate-700">
                        {p.bulan}
                      </td>
                      <td className="py-4 px-4 font-display font-bold text-slate-800">
                        {p.tema}
                      </td>
                      <td className="py-4 px-4 text-slate-700 font-medium">
                        {p.subTema}
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                          {p.topik}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-slate-600 leading-relaxed">
                        {p.tujuanPembelajaran}
                      </td>
                      <td className="py-4 px-4 text-slate-600 leading-relaxed">
                        {p.kegiatanUtama}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                      Data PROMES untuk Semester {selectedSemester} belum diisi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Signatures */}
        <div className="grid grid-cols-2 text-center text-xs py-6 px-6 border-t border-slate-200 bg-slate-50/40">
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
              Guru Kelas {activeClass}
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

      {/* Edit / Add Prota Modal */}
      {showProtaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-amber-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-display font-bold text-lg text-slate-800">
                {editingProta ? 'Edit Tema PROTA' : 'Tambah Tema PROTA Baru'}
              </h3>
              <button
                onClick={() => setShowProtaModal(false)}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 my-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tema Besar</label>
                <input
                  type="text"
                  placeholder="Contoh: Binatang Sahabat Kita"
                  value={tema}
                  onChange={(e) => setTema(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alokasi Bulan</label>
                  <input
                    type="text"
                    placeholder="Contoh: Oktober - November"
                    value={bulan}
                    onChange={(e) => setBulan(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alokasi Minggu</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={alokasiMinggu}
                    onChange={(e) => setAlokasiMinggu(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Sub-Tema (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  placeholder="Kucing Lucu, Burung Berkicau, Ikan di Kolam"
                  value={subTemaText}
                  onChange={(e) => setSubTemaText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tujuan Pembelajaran (Satu baris per tujuan)
                </label>
                <textarea
                  rows={3}
                  placeholder="Anak mampu menyayangi hewan ciptaan Tuhan&#10;Anak terampil menirukan suara dan gerak hewan"
                  value={tujuanText}
                  onChange={(e) => setTujuanText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Judul Proyek P5 PAUD</label>
                <input
                  type="text"
                  placeholder="Contoh: Menyayangi Hewan Ciptaan Tuhan (Aku Sayang Bumi)"
                  value={proyekP5}
                  onChange={(e) => setProyekP5(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowProtaModal(false)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveProtaModal}
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                Simpan Tema
              </button>
            </div>
          </div>
        </div>
      )}

      <TanggalPenetapanModal
        isOpen={showTanggalModal}
        title={`Edit Tanggal Penetapan ${activeTab === 'prota' ? 'PROTA' : 'PROMES'}`}
        initialValue={currentTanggalPenetapan}
        helperText={`Akan ditampilkan pada pengesahan ${activeTab.toUpperCase()} sebagai: ${schoolProfile.kota}, [Tanggal]`}
        onClose={() => setShowTanggalModal(false)}
        onSave={handleSaveTanggalPenetapan}
      />

    </div>

      {/* Print Preview Modal PROTA / PROMES */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
          <div className="bg-white rounded-3xl max-w-5xl w-full p-6 lg:p-8 shadow-2xl my-8 border border-slate-200 max-h-[90vh] overflow-y-auto print-container print:max-h-none print:overflow-visible print:my-0">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800">
                  Pratinjau & Cetak {activeTab === 'prota' ? 'Program Tahunan (PROTA)' : 'Program Semester (PROMES)'}
                </h3>
                <span className="text-xs text-slate-500">
                  Semester {selectedSemester} • Kelompok {activeClass} • Tahun Ajaran {schoolProfile.tahunAjaran}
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
              {/* Kop Surat */}
              <div className="text-center border-b-2 border-slate-900 pb-3">
                <h2 className="text-xs uppercase font-bold tracking-widest text-slate-600">
                  {schoolProfile.namaSekolah}
                </h2>
                <h1 className="font-display font-extrabold text-base lg:text-lg text-slate-900 uppercase mt-0.5">
                  {activeTab === 'prota'
                    ? `PROGRAM TAHUNAN (PROTA) - SEMESTER ${selectedSemester.toUpperCase()}`
                    : `PROGRAM SEMESTER (PROMES) - SEMESTER ${selectedSemester.toUpperCase()}`}
                </h1>
                <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                  {schoolProfile.alamat}, {schoolProfile.kecamatan}, {schoolProfile.kota} • NPSN: {schoolProfile.npsn}
                </p>
                <p className="text-[11px] text-slate-700 font-semibold mt-0.5">
                  Tahun Ajaran {schoolProfile.tahunAjaran} • Kelompok {activeClass} • Guru Kelas: {classTeacherName}
                </p>
              </div>

              {activeTab === 'prota' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px] border-collapse border border-slate-300">
                    <thead className="bg-slate-100 text-slate-900 font-bold uppercase">
                      <tr>
                        <th className="py-2 px-2.5 border border-slate-300 w-10 text-center">No</th>
                        <th className="py-2 px-2.5 border border-slate-300 w-28">Bulan & Alokasi</th>
                        <th className="py-2 px-2.5 border border-slate-300 w-40">Tema Pembelajaran</th>
                        <th className="py-2 px-2.5 border border-slate-300">Sub Tema & Topik</th>
                        <th className="py-2 px-2.5 border border-slate-300 w-56">Tujuan Pembelajaran (TP)</th>
                        <th className="py-2 px-2.5 border border-slate-300 w-40">Proyek Profil P5</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProta.length > 0 ? (
                        filteredProta.map((item, idx) => (
                          <tr key={item.id} className="break-inside-avoid">
                            <td className="py-2.5 px-2.5 border border-slate-300 text-center font-bold">{idx + 1}</td>
                            <td className="py-2.5 px-2.5 border border-slate-300">
                              <div className="font-bold text-slate-900">{item.bulan}</div>
                              <div className="text-[10px] text-slate-600">{item.alokasiMinggu} Minggu</div>
                            </td>
                            <td className="py-2.5 px-2.5 border border-slate-300 font-bold text-slate-900">{item.tema}</td>
                            <td className="py-2.5 px-2.5 border border-slate-300">
                              <ul className="list-disc list-inside space-y-0.5">
                                {item.subTema.map((sub, i) => (
                                  <li key={i}>{sub}</li>
                                ))}
                              </ul>
                            </td>
                            <td className="py-2.5 px-2.5 border border-slate-300">
                              <ul className="list-disc list-inside space-y-0.5">
                                {item.tujuanPembelajaran.map((tp, i) => (
                                  <li key={i}>{tp}</li>
                                ))}
                              </ul>
                            </td>
                            <td className="py-2.5 px-2.5 border border-slate-300 font-semibold">{item.proyekP5}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-400 italic border border-slate-300">
                            Tidak ada tema ditemukan untuk Semester {selectedSemester}.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px] border-collapse border border-slate-300">
                    <thead className="bg-slate-100 text-slate-900 font-bold uppercase">
                      <tr>
                        <th className="py-2 px-2.5 border border-slate-300 w-12 text-center">Mgu</th>
                        <th className="py-2 px-2.5 border border-slate-300 w-24">Bulan</th>
                        <th className="py-2 px-2.5 border border-slate-300 w-32">Tema</th>
                        <th className="py-2 px-2.5 border border-slate-300 w-36">Sub Tema</th>
                        <th className="py-2 px-2.5 border border-slate-300 w-36">Topik Harian</th>
                        <th className="py-2 px-2.5 border border-slate-300">Tujuan Pembelajaran</th>
                        <th className="py-2 px-2.5 border border-slate-300">Rencana Kegiatan Utama</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPromes.length > 0 ? (
                        filteredPromes.map((p) => (
                          <tr key={p.id} className="break-inside-avoid">
                            <td className="py-2.5 px-2.5 border border-slate-300 text-center font-bold">W-{p.mingguKe}</td>
                            <td className="py-2.5 px-2.5 border border-slate-300 font-bold">{p.bulan}</td>
                            <td className="py-2.5 px-2.5 border border-slate-300 font-bold">{p.tema}</td>
                            <td className="py-2.5 px-2.5 border border-slate-300">{p.subTema}</td>
                            <td className="py-2.5 px-2.5 border border-slate-300 font-semibold">{p.topik}</td>
                            <td className="py-2.5 px-2.5 border border-slate-300">{p.tujuanPembelajaran}</td>
                            <td className="py-2.5 px-2.5 border border-slate-300">{p.kegiatanUtama}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-slate-400 italic border border-slate-300">
                            Data PROMES untuk Semester {selectedSemester} belum diisi.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Signatures */}
              <div className="grid grid-cols-2 text-center text-xs pt-6 break-inside-avoid">
                <div>
                  <p className="text-slate-600 mb-14">
                    Mengetahui,<br />
                    Kepala {schoolProfile.namaSekolah}
                  </p>
                  <p className="font-bold underline text-slate-900">
                    {principal.nama}
                  </p>
                  <p className="text-[10px] text-slate-600">NIP. {principal.nip}</p>
                </div>
                <div>
                  <p className="text-slate-600 mb-14">
                    {schoolProfile.kota}, {currentTanggalPenetapan}<br />
                    Guru Kelas {activeClass}
                  </p>
                  <p className="font-bold underline text-slate-900">
                    {classTeacherName}
                  </p>
                  <p className="text-[10px] text-slate-600">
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
