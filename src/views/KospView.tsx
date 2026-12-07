import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  Printer, 
  BookOpen, 
  Check, 
  Plus, 
  Trash2, 
  Edit3, 
  Award,
  Layers,
  Calendar,
  Download,
  Loader2,
  FileText
} from 'lucide-react';
import { KospData, SchoolProfile } from '../types';
import { fireJoyfulConfetti } from '../utils/confetti';
import { TanggalPenetapanModal } from '../components/TanggalPenetapanModal';
import { downloadElementAsPdf, downloadElementAsWord } from '../utils/printHelper';

interface KospViewProps {
  kospData: KospData;
  schoolProfile: SchoolProfile;
  onSaveKosp: (data: KospData) => void;
}

export const KospView: React.FC<KospViewProps> = ({
  kospData,
  schoolProfile,
  onSaveKosp
}) => {
  const [formData, setFormData] = useState<KospData>(kospData);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'karakteristik' | 'visi-misi' | 'p5' | 'kalender'>('karakteristik');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showPengawasModal, setShowPengawasModal] = useState(false);
  const [showTanggalModal, setShowTanggalModal] = useState(false);
  const [pengawasNama, setPengawasNama] = useState(kospData.namaPengawas || 'Dra. Hj. Nurjanah, M.Pd');
  const [pengawasNip, setPengawasNip] = useState(kospData.nipPengawas || '19710314 199803 2 004');
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const printContentRef = useRef<HTMLDivElement>(null);

  const currentNamaPengawas = formData.namaPengawas || 'Dra. Hj. Nurjanah, M.Pd';
  const currentNipPengawas = formData.nipPengawas || '19710314 199803 2 004';
  const currentTanggalPenetapan = formData.tanggalPenetapan || '14 Juli 2026';

  const defaultPilarKarakteristik = [
    {
      ikon: '🎮',
      judul: 'Play-Based Learning',
      deskripsi: 'Sentra bermain peran, sensori, balok, dan kreasi seni alami.',
    },
    {
      ikon: '🌱',
      judul: 'Loose Parts Nusantara',
      deskripsi: 'Pemanfaatan batu kali, ranting, biji-bijian, dan wadah daur ulang.',
    },
    {
      ikon: '❤️',
      judul: 'Budaya 5S & Ramah Anak',
      deskripsi: 'Senyum, Salam, Sapa, Sopan, Santun dan perlindungan anak.',
    },
  ];

  const currentPilarKarakteristik =
    formData.pilarKarakteristik && formData.pilarKarakteristik.length > 0
      ? formData.pilarKarakteristik
      : defaultPilarKarakteristik;

  const currentPengorganisasianDeskripsi =
    formData.pengorganisasianDeskripsi ??
    `Pembelajaran di ${schoolProfile.namaSekolah} dilaksanakan dengan model Sentra / Area (Bermain Balok, Main Peran, Sensorimotor, Seni & Kreativitas, Literasi & STEAM) dengan muatan 6 Dimensi Profil Pelajar Pancasila:`;

  const handleOpenEditPengawas = () => {
    setPengawasNama(currentNamaPengawas);
    setPengawasNip(currentNipPengawas);
    setShowPengawasModal(true);
  };

  const handleSavePengawas = () => {
    const updated: KospData = {
      ...formData,
      namaPengawas: pengawasNama.trim() || 'Dra. Hj. Nurjanah, M.Pd',
      nipPengawas: pengawasNip.trim() || '-',
    };
    setFormData(updated);
    onSaveKosp(updated);
    setShowPengawasModal(false);
    fireJoyfulConfetti();
  };

  const handleSaveTanggalPenetapan = (value: string) => {
    const updated: KospData = {
      ...formData,
      tanggalPenetapan: value.trim() || '14 Juli 2026',
    };
    setFormData(updated);
    onSaveKosp(updated);
    setShowTanggalModal(false);
    fireJoyfulConfetti();
  };

  const handleSave = () => {
    onSaveKosp(formData);
    setIsEditing(false);
    fireJoyfulConfetti();
  };

  const handleDownloadPdf = async () => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingPdf(true);
    try {
      await downloadElementAsPdf(printContentRef.current, {
        title: `KOSP_${schoolProfile.namaSekolah}_${schoolProfile.tahunAjaran}`,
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
        title: `KOSP_${schoolProfile.namaSekolah}_${schoolProfile.tahunAjaran}`,
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  return (
    <>
    <div className={showPrintModal ? 'space-y-6 no-print' : 'space-y-6'}>
      
      {/* Header bar with Print & Edit Actions */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-400 to-blue-500 text-white flex items-center justify-center text-2xl shadow-sm shadow-sky-200">
            📘
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-slate-800">
              KOSP (Kurikulum Operasional Satuan Pendidikan)
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Dokumen resmi kurikulum tingkat operasional {schoolProfile.namaSekolah} • Kurikulum Merdeka PAUD
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isEditing ? (
            <>
              <button
                onClick={() => { setFormData(kospData); setIsEditing(false); }}
                className="px-4 py-2 rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-xs"
              >
                Batal
              </button>
              <button
                onClick={handleSave}
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5 transition-transform hover:scale-105"
              >
                <Check className="w-4 h-4" />
                <span>Simpan KOSP</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setShowTanggalModal(true)}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
              >
                <Calendar className="w-4 h-4 text-slate-600" />
                <span>Edit Tanggal Penetapan</span>
              </button>
              <button
                onClick={handleOpenEditPengawas}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
              >
                <Edit3 className="w-4 h-4 text-slate-600" />
                <span>Edit Pengawas PAUD</span>
              </button>
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center gap-1.5 transition-all"
              >
                <Edit3 className="w-4 h-4 text-amber-700" />
                <span>Edit Dokumen KOSP</span>
              </button>
              <button
                onClick={() => setShowPrintModal(true)}
                className="px-5 py-2 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs shadow-md shadow-sky-200 flex items-center gap-1.5 transition-transform hover:scale-105"
              >
                <Printer className="w-4 h-4" />
                <span>Pratinjau & Cetak KOSP</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="no-print flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('karakteristik')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'karakteristik'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          🌿 1. Karakteristik Satuan
        </button>
        <button
          onClick={() => setActiveTab('visi-misi')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'visi-misi'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          🎯 2. Visi, Misi & Tujuan
        </button>
        <button
          onClick={() => setActiveTab('p5')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'p5'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          🌟 3. Enam Dimensi P5 PAUD
        </button>
        <button
          onClick={() => setActiveTab('kalender')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'kalender'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          🗓️ 4. Kalender Pendidikan
        </button>
      </div>

      {/* Main Content Sections based on Active Tab */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
        
        {/* TAB 1: Karakteristik Satuan */}
        {activeTab === 'karakteristik' && (
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-display font-bold text-lg text-slate-800">
                A. Karakteristik Satuan Pendidikan {schoolProfile.namaSekolah}
              </h2>
              <p className="text-xs text-slate-500">
                Menggambarkan kondisi lingkungan sosial, budaya, dan kekhasan pendekatan bermain di TK.
              </p>
            </div>

            {isEditing ? (
              <textarea
                rows={6}
                value={formData.karakteristik}
                onChange={(e) => setFormData({ ...formData, karakteristik: e.target.value })}
                className="w-full p-4 border border-slate-200 rounded-2xl text-xs leading-relaxed focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
              />
            ) : (
              <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {formData.karakteristik}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              {currentPilarKarakteristik.map((pilar, idx) => {
                const bgStyles = [
                  'bg-amber-50 border-amber-200 text-amber-900',
                  'bg-sky-50 border-sky-200 text-sky-900',
                  'bg-rose-50 border-rose-200 text-rose-900',
                ];
                const styleClass = bgStyles[idx % bgStyles.length];
                return (
                  <div key={idx} className={`p-4 rounded-2xl border text-xs ${styleClass}`}>
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={pilar.ikon}
                            onChange={(e) => {
                              const next = currentPilarKarakteristik.map((item, i) =>
                                i === idx ? { ...item, ikon: e.target.value } : item
                              );
                              setFormData({ ...formData, pilarKarakteristik: next });
                            }}
                            className="w-10 px-1.5 py-1 bg-white border border-slate-200 rounded-lg text-center text-xs"
                          />
                          <input
                            type="text"
                            value={pilar.judul}
                            onChange={(e) => {
                              const next = currentPilarKarakteristik.map((item, i) =>
                                i === idx ? { ...item, judul: e.target.value } : item
                              );
                              setFormData({ ...formData, pilarKarakteristik: next });
                            }}
                            className="flex-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={pilar.deskripsi}
                          onChange={(e) => {
                            const next = currentPilarKarakteristik.map((item, i) =>
                              i === idx ? { ...item, deskripsi: e.target.value } : item
                            );
                            setFormData({ ...formData, pilarKarakteristik: next });
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700"
                        />
                      </div>
                    ) : (
                      <>
                        <span className="font-bold block mb-1">
                          {pilar.ikon} {pilar.judul}
                        </span>
                        <span className="text-slate-600">{pilar.deskripsi}</span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Visi, Misi & Tujuan */}
        {activeTab === 'visi-misi' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display font-bold text-base text-slate-800 mb-2">
                B. Visi Lembaga
              </h2>
              {isEditing ? (
                <textarea
                  rows={3}
                  value={formData.visi}
                  onChange={(e) => setFormData({ ...formData, visi: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-2xl text-xs focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              ) : (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 text-xs font-semibold text-slate-800 italic">
                  "{formData.visi}"
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display font-bold text-base text-slate-800">
                  C. Misi Satuan Pendidikan
                </h2>
                {isEditing && (
                  <button
                    onClick={() => setFormData({ ...formData, misi: [...formData.misi, 'Misi baru...'] })}
                    className="text-xs font-bold text-emerald-600 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah Misi
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {formData.misi.map((m, idx) => (
                  <div key={idx} className="flex items-start gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
                    <span className="w-5 h-5 rounded-full bg-emerald-500 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    {isEditing ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={m}
                          onChange={(e) => {
                            const newM = [...formData.misi];
                            newM[idx] = e.target.value;
                            setFormData({ ...formData, misi: newM });
                          }}
                          className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
                        />
                        <button
                          onClick={() => {
                            const newM = formData.misi.filter((_, i) => i !== idx);
                            setFormData({ ...formData, misi: newM });
                          }}
                          className="text-rose-500 hover:text-rose-700 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-slate-700 font-medium">{m}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display font-bold text-base text-slate-800">
                  D. Tujuan Pembelajaran PAUD
                </h2>
                {isEditing && (
                  <button
                    onClick={() => setFormData({ ...formData, tujuan: [...formData.tujuan, 'Tujuan baru...'] })}
                    className="text-xs font-bold text-emerald-600 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah Tujuan
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {formData.tujuan.map((t, idx) => (
                  <div key={idx} className="flex items-start gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
                    <span className="w-5 h-5 rounded-full bg-sky-500 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    {isEditing ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={t}
                          onChange={(e) => {
                            const newT = [...formData.tujuan];
                            newT[idx] = e.target.value;
                            setFormData({ ...formData, tujuan: newT });
                          }}
                          className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
                        />
                        <button
                          onClick={() => {
                            const newT = formData.tujuan.filter((_, i) => i !== idx);
                            setFormData({ ...formData, tujuan: newT });
                          }}
                          className="text-rose-500 hover:text-rose-700 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-slate-700 font-medium">{t}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: 6 Dimensi P5 PAUD */}
        {activeTab === 'p5' && (
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-800">
                  E. Penguatan 6 Dimensi Profil Pelajar Pancasila (PAUD)
                </h2>
                <p className="text-xs text-slate-500">
                  Konsep integrasi nilai-nilai luhur Pancasila dalam pembiasaan harian dan proyek bermakna anak usia dini.
                </p>
              </div>
              {isEditing && (
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      dimensiP5: [
                        ...formData.dimensiP5,
                        {
                          nama: `${formData.dimensiP5.length + 1}. Dimensi Baru`,
                          deskripsi: 'Deskripsi dimensi profil pelajar Pancasila...',
                          fokusPaud: 'Contoh aktivitas pembiasaan di TK...',
                        },
                      ],
                    })
                  }
                  className="px-3.5 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Dimensi P5</span>
                </button>
              )}
            </div>

            {isEditing && (
              <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-1.5 text-xs">
                <label className="block font-bold text-sky-900">
                  Pengantar Pengorganisasian Pembelajaran (Muncul di Cetak KOSP Bagian III):
                </label>
                <textarea
                  rows={2}
                  value={currentPengorganisasianDeskripsi}
                  onChange={(e) =>
                    setFormData({ ...formData, pengorganisasianDeskripsi: e.target.value })
                  }
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formData.dimensiP5.map((dim, idx) => (
                <div key={idx} className="p-4 rounded-3xl bg-slate-50/80 border border-slate-200/80 text-xs space-y-2.5">
                  {isEditing ? (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center font-extrabold text-xs shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={dim.nama}
                          onChange={(e) => {
                            const updated = formData.dimensiP5.map((item, i) =>
                              i === idx ? { ...item, nama: e.target.value } : item
                            );
                            setFormData({ ...formData, dimensiP5: updated });
                          }}
                          className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                          placeholder="Nama Dimensi P5"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = formData.dimensiP5.filter((_, i) => i !== idx);
                            setFormData({ ...formData, dimensiP5: updated });
                          }}
                          className="text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50 shrink-0"
                          title="Hapus Dimensi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 text-[11px] mb-1">
                          Deskripsi Dimensi:
                        </label>
                        <textarea
                          rows={2}
                          value={dim.deskripsi}
                          onChange={(e) => {
                            const updated = formData.dimensiP5.map((item, i) =>
                              i === idx ? { ...item, deskripsi: e.target.value } : item
                            );
                            setFormData({ ...formData, dimensiP5: updated });
                          }}
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-emerald-800 text-[11px] mb-1">
                          Aktivitas di TK:
                        </label>
                        <textarea
                          rows={2}
                          value={dim.fokusPaud}
                          onChange={(e) => {
                            const updated = formData.dimensiP5.map((item, i) =>
                              i === idx ? { ...item, fokusPaud: e.target.value } : item
                            );
                            setFormData({ ...formData, dimensiP5: updated });
                          }}
                          className="w-full p-2.5 bg-white border border-emerald-200 rounded-xl text-xs text-emerald-900 focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-display font-bold text-sm text-slate-800 flex items-center gap-2">
                        <span className="w-7 h-7 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center font-extrabold text-xs shrink-0">
                          {idx + 1}
                        </span>
                        <span>{dim.nama}</span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {dim.deskripsi}
                      </p>
                      <div className="bg-white p-2.5 rounded-xl border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                        <span className="font-bold">Aktivitas di TK: </span>
                        {dim.fokusPaud}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: Kalender Pendidikan */}
        {activeTab === 'kalender' && (
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-800">
                  F. Kalender Akademik &amp; Agenda Tahunan
                </h2>
                <p className="text-xs text-slate-500">
                  Rangkaian kegiatan tema semester ganjil dan genap tahun ajaran {schoolProfile.tahunAjaran}.
                </p>
              </div>
              {isEditing && (
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      kalenderRingkas: [
                        ...formData.kalenderRingkas,
                        {
                          bulan: 'Bulan Baru',
                          kegiatan: 'Kegiatan akademik / agenda sekolah...',
                          keterangan: 'Keterangan',
                        },
                      ],
                    })
                  }
                  className="px-3.5 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Agenda</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100">
              {formData.kalenderRingkas.map((kal, idx) => (
                <div key={idx} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  {isEditing ? (
                    <>
                      <input
                        type="text"
                        value={kal.bulan}
                        onChange={(e) => {
                          const updated = formData.kalenderRingkas.map((item, i) =>
                            i === idx ? { ...item, bulan: e.target.value } : item
                          );
                          setFormData({ ...formData, kalenderRingkas: updated });
                        }}
                        placeholder="Bulan (cth: Juli 2026)"
                        className="w-full md:w-36 px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-emerald-700 shrink-0 focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                      />
                      <input
                        type="text"
                        value={kal.kegiatan}
                        onChange={(e) => {
                          const updated = formData.kalenderRingkas.map((item, i) =>
                            i === idx ? { ...item, kegiatan: e.target.value } : item
                          );
                          setFormData({ ...formData, kalenderRingkas: updated });
                        }}
                        placeholder="Nama kegiatan atau agenda"
                        className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-slate-800 font-semibold focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="text"
                          value={kal.keterangan}
                          onChange={(e) => {
                            const updated = formData.kalenderRingkas.map((item, i) =>
                              i === idx ? { ...item, keterangan: e.target.value } : item
                            );
                            setFormData({ ...formData, kalenderRingkas: updated });
                          }}
                          placeholder="Keterangan"
                          className="w-full md:w-44 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] text-slate-600 focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = formData.kalenderRingkas.filter((_, i) => i !== idx);
                            setFormData({ ...formData, kalenderRingkas: updated });
                          }}
                          className="text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50 shrink-0"
                          title="Hapus Agenda"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-bold text-emerald-700 w-32 shrink-0">
                        {kal.bulan}
                      </div>
                      <div className="flex-1 text-slate-800 font-semibold">
                        {kal.kegiatan}
                      </div>
                      <div className="text-[11px] text-slate-500 bg-slate-100 px-3 py-1 rounded-full shrink-0">
                        {kal.keterangan}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {isEditing && (
          <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => { setFormData(kospData); setIsEditing(false); }}
              className="px-4 py-2 rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-xs"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Simpan Perubahan KOSP</span>
            </button>
          </div>
        )}

      </div>
    </div>

      {/* Official Print Preview Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 lg:p-8 shadow-2xl my-8 border border-slate-200 max-h-[90vh] overflow-y-auto print-container print:max-h-none print:overflow-visible print:my-0">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 no-print">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800">
                  Pratinjau & Cetak Dokumen Resmi KOSP
                </h3>
                <span className="text-xs text-slate-500">
                  Format resmi pengesahan kurikulum dinas pendidikan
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
                  className="px-3 py-2 rounded-full border border-slate-200 text-slate-500 hover:bg-slate-100 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>

            {/* Official KOSP Document Sheet */}
            <div ref={printContentRef} className="mt-6 font-serif text-slate-900 text-sm space-y-6 max-w-3xl mx-auto print:mt-0 print:max-w-full">
              
              {/* Kop Surat Resmi */}
              <div className="text-center border-b-2 border-slate-900 pb-4">
                <h3 className="text-xs uppercase tracking-widest font-sans font-bold text-slate-600">
                  Pemerintah {schoolProfile.kota}
                </h3>
                <h3 className="text-xs uppercase tracking-wider font-sans font-bold text-slate-700 mt-0.5">
                  Dinas Pendidikan Pemuda dan Olahraga Kabupaten Pangandaran
                </h3>
                <h1 className="text-xl font-bold font-serif uppercase tracking-wider mt-1">
                  {schoolProfile.namaSekolah}
                </h1>
                <p className="text-xs font-sans text-slate-600 mt-1">
                  {schoolProfile.alamat}, {schoolProfile.kecamatan}, {schoolProfile.kota} • Telp: {schoolProfile.telepon} • NPSN: {schoolProfile.npsn}
                </p>
              </div>

              {/* Title */}
              <div className="text-center py-4">
                <h2 className="text-base font-bold uppercase underline tracking-wide">
                  KURIKULUM OPERASIONAL SATUAN PENDIDIKAN (KOSP)
                </h2>
                <p className="text-xs font-sans text-slate-700 mt-1">
                  TAHUN AJARAN {schoolProfile.tahunAjaran}
                </p>
              </div>

              {/* Body */}
              <div className="space-y-4 font-sans text-xs leading-relaxed text-slate-800">
                <section>
                  <h4 className="font-bold text-sm text-slate-900 mb-1">I. KARAKTERISTIK SATUAN PENDIDIKAN</h4>
                  <p className="text-justify">{formData.karakteristik}</p>
                  <div className="grid grid-cols-3 gap-2.5 mt-2.5">
                    {currentPilarKarakteristik.map((pilar, i) => (
                      <div key={i} className="p-2.5 rounded-xl border border-slate-300 bg-slate-50 text-[11px]">
                        <div className="font-bold text-slate-900">{pilar.judul}</div>
                        <div className="text-slate-600 mt-0.5">{pilar.deskripsi}</div>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h4 className="font-bold text-sm text-slate-900 mb-1">II. VISI, MISI DAN TUJUAN</h4>
                  <div className="space-y-2">
                    <div>
                      <span className="font-bold">A. Visi:</span>
                      <p className="italic ml-4">"{formData.visi}"</p>
                    </div>
                    <div>
                      <span className="font-bold">B. Misi:</span>
                      <ol className="list-decimal ml-6 space-y-1">
                        {formData.misi.map((m, i) => <li key={i}>{m}</li>)}
                      </ol>
                    </div>
                    <div>
                      <span className="font-bold">C. Tujuan Satuan:</span>
                      <ol className="list-decimal ml-6 space-y-1">
                        {formData.tujuan.map((t, i) => <li key={i}>{t}</li>)}
                      </ol>
                    </div>
                  </div>
                </section>

                <section>
                  <h4 className="font-bold text-sm text-slate-900 mb-1">III. ENAM DIMENSI PROFIL PELAJAR PANCASILA (P5 PAUD)</h4>
                  <p className="text-justify mb-2">
                    {currentPengorganisasianDeskripsi}
                  </p>
                  <ul className="list-disc ml-6 space-y-1.5">
                    {formData.dimensiP5.map((d, i) => (
                      <li key={i} className="break-inside-avoid">
                        <span className="font-bold">{d.nama}:</span> {d.deskripsi}
                        {d.fokusPaud && (
                          <div className="text-[11px] text-slate-600 italic mt-0.5">
                            Aktivitas di TK: {d.fokusPaud}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h4 className="font-bold text-sm text-slate-900 mb-2">IV. KALENDER PENDIDIKAN &amp; AGENDA TAHUNAN</h4>
                  <table className="w-full border-collapse border border-slate-300 text-[11px]">
                    <thead className="bg-slate-100 text-slate-900 font-bold">
                      <tr>
                        <th className="py-1.5 px-2.5 border border-slate-300 text-center w-10">No</th>
                        <th className="py-1.5 px-2.5 border border-slate-300 text-left w-32">Bulan / Waktu</th>
                        <th className="py-1.5 px-2.5 border border-slate-300 text-left">Kegiatan / Agenda Sekolah</th>
                        <th className="py-1.5 px-2.5 border border-slate-300 text-left w-44">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formData.kalenderRingkas.map((kal, i) => (
                        <tr key={i}>
                          <td className="py-1.5 px-2.5 border border-slate-300 text-center font-semibold">{i + 1}</td>
                          <td className="py-1.5 px-2.5 border border-slate-300 font-bold text-slate-800">{kal.bulan}</td>
                          <td className="py-1.5 px-2.5 border border-slate-300 text-slate-800">{kal.kegiatan}</td>
                          <td className="py-1.5 px-2.5 border border-slate-300 text-slate-600">{kal.keterangan}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>

              {/* Lembar Tanda Tangan Pengesahan */}
              <div className="pt-8 border-t border-slate-300 grid grid-cols-2 text-center text-xs font-sans">
                <div>
                  <p className="text-slate-600 mb-16">
                    Mengetahui,<br />
                    Pengawas Pembina PAUD
                  </p>
                  <p className="font-bold underline text-slate-900">
                    {currentNamaPengawas}
                  </p>
                  <p className="text-[11px] text-slate-600">NIP. {currentNipPengawas}</p>
                </div>
                <div>
                  <p className="text-slate-600 mb-16">
                    {schoolProfile.kota}, {currentTanggalPenetapan}<br />
                    Kepala {schoolProfile.namaSekolah}
                  </p>
                  <p className="font-bold underline text-slate-900">
                    {schoolProfile.namaKepalaSekolah}
                  </p>
                  <p className="text-[11px] text-slate-600">NIP. {schoolProfile.nipKepalaSekolah}</p>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Edit Pengawas Pembina PAUD Modal */}
      {showPengawasModal && (
        <div className="no-print fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-amber-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-display font-bold text-lg text-slate-800">
                Edit Pengawas Pembina PAUD
              </h3>
              <button
                onClick={() => setShowPengawasModal(false)}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 my-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Pengawas Pembina PAUD
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Dra. Hj. Nurjanah, M.Pd"
                  value={pengawasNama}
                  onChange={(e) => setPengawasNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  NIP Pengawas Pembina PAUD
                </label>
                <input
                  type="text"
                  placeholder="Contoh: 19710314 199803 2 004"
                  value={pengawasNip}
                  onChange={(e) => setPengawasNip(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowPengawasModal(false)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSavePengawas}
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Simpan Pengawas</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <TanggalPenetapanModal
        isOpen={showTanggalModal}
        title="Edit Tanggal Penetapan KOSP"
        initialValue={currentTanggalPenetapan}
        helperText={`Akan ditampilkan pada pengesahan KOSP sebagai: ${schoolProfile.kota}, [Tanggal]`}
        onClose={() => setShowTanggalModal(false)}
        onSave={handleSaveTanggalPenetapan}
      />
    </>
  );
};
