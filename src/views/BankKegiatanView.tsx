import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  Search, 
  Plus, 
  Filter, 
  Check, 
  Trash2, 
  BookOpen, 
  Layers, 
  ArrowRight,
  Smile,
  Upload,
  Download,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  X,
  Monitor
} from 'lucide-react';
import { BankActivityItem, PlayAreaType } from '../types';
import { fireJoyfulConfetti } from '../utils/confetti';
import {
  parseBankIdeCsv,
  buildSampleBankIdeCsv,
  CsvImportResult
} from '../utils/bankIdeCsvImporter';
import { PID_PRESETS, resolveBankActivityPid } from '../utils/pidHelper';

interface BankKegiatanViewProps {
  bankActivities: BankActivityItem[];
  onSaveBankActivities: (list: BankActivityItem[]) => void;
  onSelectActivityForRpph?: (activity: BankActivityItem) => void;
}

export const BankKegiatanView: React.FC<BankKegiatanViewProps> = ({
  bankActivities,
  onSaveBankActivities,
  onSelectActivityForRpph
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTema, setSelectedTema] = useState<string>('Semua');
  const [selectedArea, setSelectedArea] = useState<string>('Semua');

  // Modal Add Activity
  const [showAddModal, setShowAddModal] = useState(false);
  const [newNama, setNewNama] = useState('');
  const [newTema, setNewTema] = useState('Binatang Sahabat Kita');
  const [newSubTema, setNewSubTema] = useState('Binatang Peliharaan');
  const [newArea, setNewArea] = useState<PlayAreaType>('Main Seni & Kreativitas');
  const [newAlatBahan, setNewAlatBahan] = useState('');
  const [newTujuan, setNewTujuan] = useState('');
  const [newLangkah, setNewLangkah] = useState('');
  const [newPid, setNewPid] = useState('');

  // Modal Import CSV (Bank Ide PAUD)
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importRawText, setImportRawText] = useState('');
  const [importResult, setImportResult] = useState<CsvImportResult | null>(null);
  const [importFileError, setImportFileError] = useState<string | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const csvFileInputRef = useRef<HTMLInputElement>(null);

  // Extract unique themes
  const uniqueThemes = ['Semua', ...Array.from(new Set(bankActivities.map(b => b.tema)))];
  const uniqueAreas: ('Semua' | PlayAreaType)[] = [
    'Semua',
    'Main Balok',
    'Main Peran',
    'Main Sensorimotor',
    'Main Seni & Kreativitas',
    'Literasi & STEAM',
    'Keaksaraan Awal'
  ];

  // Filtering
  const filteredActivities = bankActivities.filter(act => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      act.namaKegiatan.toLowerCase().includes(q) ||
      act.alatBahan.toLowerCase().includes(q) ||
      act.tujuan.toLowerCase().includes(q) ||
      act.tema.toLowerCase().includes(q) ||
      act.subTema.toLowerCase().includes(q) ||
      resolveBankActivityPid(act).toLowerCase().includes(q);
    const matchTema = selectedTema === 'Semua' || act.tema === selectedTema;
    const matchArea = selectedArea === 'Semua' || act.area === selectedArea;
    return matchSearch && matchTema && matchArea;
  });

  const handleSaveNewActivity = () => {
    if (!newNama.trim()) {
      alert('Mohon isi nama kegiatan.');
      return;
    }

    const newItem: BankActivityItem = {
      id: `bank-${Date.now()}`,
      tema: newTema,
      subTema: newSubTema,
      kelompok: 'Semua',
      area: newArea,
      namaKegiatan: newNama,
      alatBahan: newAlatBahan || 'Bahan alam loose parts',
      tujuan: newTujuan || 'Mengeksplorasi sensorik dan kreativitas anak',
      langkah: newLangkah || 'Anak berkreasi mandiri didampingi fasilitasi guru.',
      asesmenTerkait: 'Dokumentasi Hasil Karya',
      perangkatInteraktifDigital:
        newPid.trim() ||
        resolveBankActivityPid({
          area: newArea,
          tema: newTema,
          namaKegiatan: newNama
        })
    };

    onSaveBankActivities([newItem, ...bankActivities]);
    setShowAddModal(false);
    // Reset
    setNewNama('');
    setNewAlatBahan('');
    setNewTujuan('');
    setNewLangkah('');
    setNewPid('');
    fireJoyfulConfetti();
  };

  const handleDeleteActivity = (id: string) => {
    if (confirm('Hapus ide kegiatan ini dari bank?')) {
      onSaveBankActivities(bankActivities.filter(b => b.id !== id));
    }
  };

  const resetImportState = () => {
    setImportFileName('');
    setImportRawText('');
    setImportResult(null);
    setImportFileError(null);
    setSkipDuplicates(true);
    setShowPasteBox(false);
    if (csvFileInputRef.current) {
      csvFileInputRef.current.value = '';
    }
  };

  const handleOpenImportModal = () => {
    resetImportState();
    setShowImportModal(true);
  };

  const handleCloseImportModal = () => {
    setShowImportModal(false);
    resetImportState();
  };

  const processCsvText = (text: string, sourceLabel: string) => {
    setImportFileError(null);
    setImportRawText(text);
    setImportFileName(sourceLabel);
    const parsed = parseBankIdeCsv(text);
    setImportResult(parsed);
  };

  const handleCsvFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
      setImportResult(null);
      setImportFileName(file.name);
      setImportFileError(
        'File .xlsx / .xls merupakan format Excel biner. Silakan buka di Excel atau Google Sheets lalu pilih "Save As / Unduh sebagai CSV (.csv)", atau salin isi tabelnya lalu tempel pada kolom "Tempel Teks CSV / Tabel Excel" di bawah.'
      );
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      // Deteksi signature ZIP/XLSX apabila file biner diganti ekstensinya menjadi .csv
      if (content.startsWith('PK\x03\x04')) {
        setImportResult(null);
        setImportFileName(file.name);
        setImportFileError(
          'Isi file terdeteksi sebagai dokumen Excel/ZIP terkompresi, bukan teks CSV murni. Mohon ekspor ulang sebagai CSV UTF-8 (.csv) terlebih dahulu.'
        );
        return;
      }
      processCsvText(content, file.name);
    };
    reader.onerror = () => {
      setImportResult(null);
      setImportFileError('Gagal membaca file dari perangkat. Pastikan file CSV tidak sedang dikunci aplikasi lain.');
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleDownloadSampleCsv = () => {
    const csvContent = buildSampleBankIdeCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'contoh-bank-ide-paud.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const existingActivityKeys = new Set(
    bankActivities.map((b) => `${b.namaKegiatan.trim().toLowerCase()}__${b.area}`)
  );

  const parsedItems = importResult?.items || [];
  const uniqueNewItems = parsedItems.filter(
    (item) => !existingActivityKeys.has(`${item.namaKegiatan.trim().toLowerCase()}__${item.area}`)
  );
  const itemsToImport = skipDuplicates ? uniqueNewItems : parsedItems;
  const duplicateCount = parsedItems.length - uniqueNewItems.length;

  const handleConfirmImportCsv = () => {
    if (itemsToImport.length === 0) return;
    onSaveBankActivities([...itemsToImport, ...bankActivities]);
    setSelectedTema('Semua');
    setSelectedArea('Semua');
    setSearchQuery('');
    handleCloseImportModal();
    fireJoyfulConfetti();
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-pink-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-400 via-rose-400 to-amber-300 text-white flex items-center justify-center text-2xl shadow-sm shadow-pink-200">
            💡
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-slate-800">
              Bank Ide Tema & Sentra Kegiatan Bermain PAUD
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              100+ referensi kegiatan loose parts, bermain peran, balok, sensori, seni & STEAM Kurikulum Merdeka
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenImportModal}
            className="px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5 transition-transform hover:scale-105 shrink-0"
          >
            <Upload className="w-4 h-4" />
            <span>Impor CSV Bank Ide</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 rounded-full bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-xs shadow-md shadow-pink-200 flex items-center gap-1.5 transition-transform hover:scale-105 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Tambah Ide Kegiatan</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-2xs space-y-3">
        
        <div className="flex flex-col md:flex-row items-center gap-3 justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto flex-1">
            {/* Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Cari ide kegiatan, bahan loose parts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-full text-xs focus:ring-2 focus:ring-pink-400 focus:outline-hidden"
              />
            </div>

            {/* Theme Select */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedTema}
                onChange={(e) => setSelectedTema(e.target.value)}
                className="w-full sm:w-52 px-3 py-2 border border-slate-200 rounded-full text-xs font-semibold text-slate-700 bg-white focus:ring-2 focus:ring-pink-400 focus:outline-hidden"
              >
                {uniqueThemes.map((tema) => (
                  <option key={tema} value={tema}>
                    {tema === 'Semua' ? 'Semua Tema' : tema}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 self-end md:self-auto">
            <span>Ditemukan: <strong className="text-pink-600">{filteredActivities.length}</strong> Kegiatan</span>
          </div>
        </div>

        {/* Filter Chips by Area */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
            Sentra:
          </span>
          {uniqueAreas.map((area) => (
            <button
              key={area}
              onClick={() => setSelectedArea(area)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 ${
                selectedArea === area
                  ? 'bg-pink-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {area}
            </button>
          ))}
        </div>

      </div>

      {/* Grid of Activity Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredActivities.length > 0 ? (
          filteredActivities.map((act) => {
            const areaBadgeStyles: Record<string, string> = {
              'Main Balok': 'bg-amber-100 text-amber-900 border-amber-300',
              'Main Peran': 'bg-pink-100 text-pink-900 border-pink-300',
              'Main Sensorimotor': 'bg-sky-100 text-sky-900 border-sky-300',
              'Main Seni & Kreativitas': 'bg-purple-100 text-purple-900 border-purple-300',
              'Literasi & STEAM': 'bg-emerald-100 text-emerald-900 border-emerald-300',
              'Keaksaraan Awal': 'bg-indigo-100 text-indigo-900 border-indigo-300',
            };

            return (
              <div
                key={act.id}
                className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${areaBadgeStyles[act.area] || 'bg-slate-100 text-slate-700'}`}>
                        {act.area}
                      </span>
                      {act.kelompok !== 'Semua' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-800 border border-orange-200">
                          Kelas {act.kelompok}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md shrink-0">
                      {act.tema.slice(0, 18)}
                    </span>
                  </div>

                  <h3 className="font-display font-bold text-sm text-slate-800 group-hover:text-pink-600 transition-colors leading-snug mb-2">
                    {act.namaKegiatan}
                  </h3>

                  <div className="space-y-1.5 text-xs text-slate-600 mb-3">
                    <div className="text-[11px]">
                      <strong className="text-slate-700">📦 Alat/Bahan: </strong>
                      <span className="text-slate-600">{act.alatBahan}</span>
                    </div>
                    <div className="text-[11px]">
                      <strong className="text-slate-700">🎯 Capaian: </strong>
                      <span className="text-slate-600">{act.tujuan}</span>
                    </div>
                    <div className="text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-600 italic">
                      " {act.langkah} "
                    </div>
                    <div className="text-[11px] bg-indigo-50/70 p-2.5 rounded-xl border border-indigo-100 text-indigo-950">
                      <strong className="text-indigo-800 inline-flex items-center gap-1">
                        <Monitor className="w-3 h-3" />
                        <span>PID Pembelajaran: </span>
                      </strong>
                      <span>{resolveBankActivityPid(act)}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                    ⭐ {act.asesmenTerkait}
                  </span>
                  
                  <button
                    onClick={() => handleDeleteActivity(act.id)}
                    className="p-1 rounded-md text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                    title="Hapus Ide"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-12 text-center bg-white rounded-3xl border border-slate-200">
            <span className="text-3xl block mb-2">🔍</span>
            <p className="text-slate-500 font-semibold text-xs">
              Tidak ada ide kegiatan yang cocok dengan pencarian Anda.
            </p>
          </div>
        )}
      </div>

      {/* Modal Add Activity */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-pink-200 animate-in fade-in zoom-in-95 duration-150 my-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-display font-bold text-lg text-slate-800">
                Tambah Ide Kegiatan Main Baru
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 my-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Kegiatan Main</label>
                <input
                  type="text"
                  placeholder="Contoh: Meronce Manik Bunga dari Sedotan Warna"
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-400 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sentra / Area Bermain</label>
                  <select
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value as PlayAreaType)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-400 focus:outline-hidden"
                  >
                    <option value="Main Balok">Main Balok</option>
                    <option value="Main Peran">Main Peran</option>
                    <option value="Main Sensorimotor">Main Sensorimotor</option>
                    <option value="Main Seni & Kreativitas">Main Seni & Kreativitas</option>
                    <option value="Literasi & STEAM">Literasi & STEAM</option>
                    <option value="Keaksaraan Awal">Keaksaraan Awal</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tema Terkait</label>
                  <input
                    type="text"
                    placeholder="Contoh: Tanaman Ceria"
                    value={newTema}
                    onChange={(e) => setNewTema(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-400 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alat & Bahan Main Loose Parts</label>
                <input
                  type="text"
                  placeholder="Contoh: Potongan sedotan aneka warna, benang wol, gunting aman"
                  value={newAlatBahan}
                  onChange={(e) => setNewAlatBahan(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-400 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tujuan Capaian Anak</label>
                <input
                  type="text"
                  placeholder="Contoh: Melatih kekuatan jemari tangan dan pola warna berselang-seling"
                  value={newTujuan}
                  onChange={(e) => setNewTujuan(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-400 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Langkah-langkah Ringkas</label>
                <textarea
                  rows={2}
                  placeholder="Anak memilih sedotan, memasukkan benang ke lubang sedotan secara bergantian..."
                  value={newLangkah}
                  onChange={(e) => setNewLangkah(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-400 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-indigo-800 mb-1">
                  💻 Penggunaan Perangkat Interaktif Digital (PID)
                </label>
                <div className="flex flex-wrap gap-1 mb-1.5">
                  {PID_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setNewPid(preset.text)}
                      className="px-2 py-0.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-semibold"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  placeholder="Opsional: biarkan kosong agar diisi otomatis sesuai Sentra/Tema, atau tulis penggunaan PID..."
                  value={newPid}
                  onChange={(e) => setNewPid(e.target.value)}
                  className="w-full px-3 py-2 border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-400 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveNewActivity}
                className="px-5 py-2 rounded-full bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs shadow-md shadow-pink-200 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                Simpan ke Bank Ide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Import CSV Bank Ide PAUD */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-emerald-200 my-6 flex flex-col max-h-[90vh]">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-800">
                    Impor CSV dari Bank Ide PAUD
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Mendukung ekspor CSV dari <strong>bankidepaud.vercel.app</strong> (Bank Ide Kegiatan & Laporan Mingguan) maupun CSV Excel (koma / titik koma).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseImportModal}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center shrink-0"
                title="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-4 text-xs pr-1">
              {/* Upload Box */}
              <input
                ref={csvFileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,application/vnd.ms-excel"
                onChange={handleCsvFileSelected}
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => csvFileInputRef.current?.click()}
                  className="p-4 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 text-left transition-colors flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-emerald-900 block">
                      Pilih File CSV dari Komputer
                    </span>
                    <span className="text-[11px] text-emerald-700 block truncate">
                      {importFileName ? `File: ${importFileName}` : 'Format .csv atau .tsv (UTF-8 / Excel)'}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPasteBox(!showPasteBox)}
                  className={`p-4 rounded-2xl border-2 text-left transition-colors flex items-center gap-3 ${
                    showPasteBox
                      ? 'border-sky-400 bg-sky-50'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block">
                      {showPasteBox ? 'Tutup Tempel Teks CSV' : 'Tempel Teks CSV / Tabel Excel'}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Salin baris tabel dari Excel / Google Sheets lalu tempel di sini
                    </span>
                  </div>
                </button>
              </div>

              {/* Paste CSV Box */}
              {showPasteBox && (
                <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-2">
                  <label className="block font-bold text-sky-900 text-[11px]">
                    Tempel isi CSV atau salinan tabel Excel (beserta baris judul kolomnya):
                  </label>
                  <textarea
                    rows={5}
                    value={importRawText}
                    onChange={(e) => setImportRawText(e.target.value)}
                    placeholder={'No,Nama Kegiatan Main,Kelompok Usia,Sentra / Area,Tema,Subtema,Alat & Bahan Loose Parts,Tujuan Capaian Anak,Langkah-langkah Ringkas\n1,Merancang Denah Rumah Adat,Kelompok A · 4–5 Tahun,Sentra Balok & Konstruksi,Aku Cinta Indonesia,Rumah Adat Nusantara,"1. Balok unit kayu","Anak mengenal keberagaman budaya","Pembukaan: ... Inti: ..."'}
                    className="w-full p-2.5 bg-white border border-sky-200 rounded-xl text-[11px] font-mono focus:ring-2 focus:ring-sky-400 focus:outline-hidden"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => processCsvText(importRawText, 'Teks Tempelan CSV')}
                      className="px-4 py-1.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px]"
                    >
                      Proses &amp; Pratinjau Data
                    </button>
                  </div>
                </div>
              )}

              {/* Error Banner */}
              {(importFileError || importResult?.errorMessage) && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-relaxed">
                    <strong className="block font-bold mb-0.5">File belum dapat diproses</strong>
                    <span>{importFileError || importResult?.errorMessage}</span>
                  </div>
                </div>
              )}

              {/* Preview Summary & Table */}
              {importResult && !importResult.errorMessage && parsedItems.length > 0 && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div className="text-[11px]">
                        <strong>{parsedItems.length} kegiatan</strong> berhasil dibaca (
                        {importResult.detectedFormat === 'bank-ide'
                          ? 'Format Bank Ide PAUD'
                          : importResult.detectedFormat === 'laporan-mingguan'
                          ? 'Format Laporan Mingguan PAUD'
                          : 'Format CSV Umum'}
                        ).{' '}
                        {duplicateCount > 0 && (
                          <span className="text-amber-800 font-semibold">
                            • {duplicateCount} kegiatan sama sudah ada di Bank Ide.
                          </span>
                        )}
                      </div>
                    </div>

                    {duplicateCount > 0 && (
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={skipDuplicates}
                          onChange={(e) => setSkipDuplicates(e.target.checked)}
                          className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>Lewati duplikat ({duplicateCount})</span>
                      </label>
                    )}
                  </div>

                  {itemsToImport.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] text-center font-semibold">
                      Semua kegiatan dalam file CSV ini sudah ada di Bank Ide Anda. Hilangkan centang "Lewati duplikat" jika ingin tetap mengimpor ulang.
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                      <div className="max-h-56 overflow-auto">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0">
                            <tr>
                              <th className="py-2 px-2.5 border-b border-slate-200 w-9 text-center">No</th>
                              <th className="py-2 px-2.5 border-b border-slate-200">Nama Kegiatan</th>
                              <th className="py-2 px-2.5 border-b border-slate-200 w-20 text-center">Kelompok</th>
                              <th className="py-2 px-2.5 border-b border-slate-200 w-36">Sentra / Area</th>
                              <th className="py-2 px-2.5 border-b border-slate-200 w-40">Tema &amp; Subtema</th>
                              <th className="py-2 px-2.5 border-b border-slate-200 w-40">Alat &amp; Bahan</th>
                              <th className="py-2 px-2.5 border-b border-slate-200 w-44">PID Pembelajaran</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {itemsToImport.slice(0, 50).map((item, idx) => (
                              <tr key={item.id} className="hover:bg-slate-50">
                                <td className="py-2 px-2.5 text-center text-slate-500">{idx + 1}</td>
                                <td className="py-2 px-2.5 font-bold text-slate-800">{item.namaKegiatan}</td>
                                <td className="py-2 px-2.5 text-center">
                                  <span className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-800 font-semibold text-[10px]">
                                    {item.kelompok === 'Semua' ? 'Semua' : `Kelas ${item.kelompok}`}
                                  </span>
                                </td>
                                <td className="py-2 px-2.5 text-slate-700">{item.area}</td>
                                <td className="py-2 px-2.5 text-slate-600">
                                  <span className="font-semibold text-slate-800 block">{item.tema}</span>
                                  <span className="text-[10px] text-slate-500">{item.subTema}</span>
                                </td>
                                <td className="py-2 px-2.5 text-slate-600 line-clamp-2">{item.alatBahan}</td>
                                <td className="py-2 px-2.5 text-indigo-800 text-[10px]">
                                  {resolveBankActivityPid(item)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {itemsToImport.length > 50 && (
                        <div className="bg-slate-50 px-3 py-1.5 text-[10px] text-slate-500 border-t border-slate-200 text-center">
                          Menampilkan 50 dari {itemsToImport.length} kegiatan yang siap diimpor.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="px-4 py-2 rounded-full border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Contoh Format CSV</span>
              </button>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseImportModal}
                  className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImportCsv}
                  disabled={itemsToImport.length === 0}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Impor {itemsToImport.length} Kegiatan ke Bank Ide</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
