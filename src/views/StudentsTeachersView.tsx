import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  User, 
  Phone, 
  Calendar, 
  MapPin, 
  Star, 
  FileText,
  Check,
  Printer,
  BadgeCheck,
  CreditCard,
  Upload,
  Download,
  Loader2
} from 'lucide-react';
import { Student, Teacher, ClassType, SchoolProfile } from '../types';
import { fireJoyfulConfetti } from '../utils/confetti';
import { getPrincipalInfo, getClassTeacherName } from '../utils/teacherSync';
import { TanggalPenetapanModal } from '../components/TanggalPenetapanModal';
import { downloadElementAsPdf, downloadElementAsWord } from '../utils/printHelper';

interface StudentsTeachersViewProps {
  students: Student[];
  teachers: Teacher[];
  activeClass: ClassType;
  schoolProfile: SchoolProfile;
  onSaveStudents: (list: Student[]) => void;
  onSaveTeachers: (list: Teacher[]) => void;
  onSaveTanggalPenetapan: (tanggal: string) => void;
  onNavigateToAssessment: (studentId: string) => void;
  onNavigateToRaport: (studentId: string) => void;
}

export const StudentsTeachersView: React.FC<StudentsTeachersViewProps> = ({
  students,
  teachers,
  activeClass,
  schoolProfile,
  onSaveStudents,
  onSaveTeachers,
  onSaveTanggalPenetapan,
  onNavigateToAssessment,
  onNavigateToRaport
}) => {
  const [activeTab, setActiveTab] = useState<'siswa' | 'guru'>('siswa');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterClass, setFilterClass] = useState<string>(activeClass);

  // Student Modal state
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Teacher Modal state
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [teacherNama, setTeacherNama] = useState('');
  const [teacherNip, setTeacherNip] = useState('');
  const [teacherJabatan, setTeacherJabatan] = useState<Teacher['jabatan']>('Guru Kelas A');
  const [teacherPendidikan, setTeacherPendidikan] = useState('');
  const [teacherTelepon, setTeacherTelepon] = useState('');
  const [teacherFoto, setTeacherFoto] = useState('');

  // Print Preview Modals State
  const [showStudentPrintModal, setShowStudentPrintModal] = useState(false);
  const [printStudentFilter, setPrintStudentFilter] = useState<string>(filterClass);
  const [showTeacherPrintModal, setShowTeacherPrintModal] = useState(false);
  const [showIdCardModal, setShowIdCardModal] = useState(false);
  const [selectedIdCardTeacherId, setSelectedIdCardTeacherId] = useState<string>('all');
  const [showTanggalModal, setShowTanggalModal] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const studentPrintRef = useRef<HTMLDivElement>(null);
  const teacherPrintRef = useRef<HTMLDivElement>(null);
  const idCardPrintRef = useRef<HTMLDivElement>(null);

  const principal = getPrincipalInfo(teachers, schoolProfile);
  const anyPrintModalOpen = showStudentPrintModal || showTeacherPrintModal || showIdCardModal;
  const currentTanggalPenetapan = schoolProfile.tanggalPenetapanSiswaGuru || '14 Juli 2026';

  const handleSaveTanggalPenetapan = (value: string) => {
    onSaveTanggalPenetapan(value.trim() || '14 Juli 2026');
    setShowTanggalModal(false);
    fireJoyfulConfetti();
  };

  const handleOpenStudentPrint = () => {
    setPrintStudentFilter(filterClass);
    setShowStudentPrintModal(true);
  };

  const handleOpenTeacherIdCards = (teacherId: string = 'all') => {
    setSelectedIdCardTeacherId(teacherId);
    setShowIdCardModal(true);
  };

  const handleDownloadStudentsPdf = async () => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingPdf(true);
    try {
      await downloadElementAsPdf(studentPrintRef.current, {
        title: `Daftar_Siswa_${printStudentFilter === 'Semua' ? 'Semua_Kelas' : `Kelas_${printStudentFilter}`}`,
        orientation: 'landscape',
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadStudentsWord = async () => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingWord(true);
    try {
      await downloadElementAsWord(studentPrintRef.current, {
        title: `Daftar_Siswa_${printStudentFilter === 'Semua' ? 'Semua_Kelas' : `Kelas_${printStudentFilter}`}`,
        orientation: 'landscape',
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const handleDownloadTeachersPdf = async () => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingPdf(true);
    try {
      await downloadElementAsPdf(teacherPrintRef.current, {
        title: `Data_Guru_dan_Kepala_TK_${schoolProfile.namaSekolah}`,
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadTeachersWord = async () => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingWord(true);
    try {
      await downloadElementAsWord(teacherPrintRef.current, {
        title: `Data_Guru_dan_Kepala_TK_${schoolProfile.namaSekolah}`,
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const handleDownloadIdCardsPdf = async () => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingPdf(true);
    try {
      await downloadElementAsPdf(idCardPrintRef.current, {
        title: `Tanda_Pengenal_Guru_${schoolProfile.namaSekolah}`,
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadIdCardsWord = async () => {
    if (isDownloadingPdf || isDownloadingWord) return;
    setIsDownloadingWord(true);
    try {
      await downloadElementAsWord(idCardPrintRef.current, {
        title: `Tanda_Pengenal_Guru_${schoolProfile.namaSekolah}`,
      });
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const printableStudents = students.filter(s => {
    const matchClass = printStudentFilter === 'Semua' || s.kelompok === printStudentFilter;
    const matchSearch = s.namaLengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.namaPanggilan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.nisn.includes(searchQuery);
    return matchClass && matchSearch;
  });

  const printableIdTeachers = selectedIdCardTeacherId === 'all'
    ? teachers
    : teachers.filter(t => t.id === selectedIdCardTeacherId);

  // Form fields
  const [namaLengkap, setNamaLengkap] = useState('');
  const [namaPanggilan, setNamaPanggilan] = useState('');
  const [nisn, setNisn] = useState('');
  const [kelompok, setKelompok] = useState<ClassType>(activeClass);
  const [jenisKelamin, setJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [ttl, setTtl] = useState('');
  const [namaAyah, setNamaAyah] = useState('');
  const [namaIbu, setNamaIbu] = useState('');
  const [pekerjaan, setPekerjaan] = useState('');
  const [alamat, setAlamat] = useState('');
  const [telepon, setTelepon] = useState('');
  const [fotoUrl, setFotoUrl] = useState('');

  const filteredStudents = students.filter(s => {
    const matchClass = filterClass === 'Semua' || s.kelompok === filterClass;
    const matchSearch = s.namaLengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.namaPanggilan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.nisn.includes(searchQuery);
    return matchClass && matchSearch;
  });

  const handleOpenAddStudent = () => {
    setEditingStudent(null);
    setNamaLengkap('');
    setNamaPanggilan('');
    setNisn(`320109${Math.floor(1000 + Math.random() * 9000)}`);
    setKelompok(activeClass);
    setJenisKelamin('Laki-laki');
    setTtl('Depok, 10 Mei 2021');
    setNamaAyah('');
    setNamaIbu('');
    setPekerjaan('Karyawan / Wiraswasta');
    setAlamat('Jl. Ceria Makmur No. 10');
    setTelepon('0812-3456-7890');
    setFotoUrl(`https://api.dicebear.com/7.x/bottts/svg?seed=Anak${Date.now()}&backgroundColor=ffdfbf`);
    setShowStudentModal(true);
  };

  const handleOpenEditStudent = (s: Student) => {
    setEditingStudent(s);
    setNamaLengkap(s.namaLengkap);
    setNamaPanggilan(s.namaPanggilan);
    setNisn(s.nisn);
    setKelompok(s.kelompok);
    setJenisKelamin(s.jenisKelamin);
    setTtl(s.tempatTanggalLahir);
    setNamaAyah(s.namaAyah);
    setNamaIbu(s.namaIbu);
    setPekerjaan(s.pekerjaanOrtu);
    setAlamat(s.alamat);
    setTelepon(s.teleponOrtu);
    setFotoUrl(s.fotoUrl);
    setShowStudentModal(true);
  };

  const handleSaveStudent = () => {
    if (!namaLengkap.trim()) {
      alert('Nama lengkap murid wajib diisi.');
      return;
    }

    if (editingStudent) {
      const updated = students.map(s => s.id === editingStudent.id ? {
        ...s,
        namaLengkap,
        namaPanggilan: namaPanggilan || namaLengkap.split(' ')[0],
        nisn,
        kelompok,
        jenisKelamin,
        tempatTanggalLahir: ttl,
        namaAyah,
        namaIbu,
        pekerjaanOrtu: pekerjaan,
        alamat,
        teleponOrtu: telepon,
        fotoUrl
      } : s);
      onSaveStudents(updated);
    } else {
      const newStd: Student = {
        id: `std-${Date.now()}`,
        namaLengkap,
        namaPanggilan: namaPanggilan || namaLengkap.split(' ')[0],
        nisn,
        kelompok,
        jenisKelamin,
        tempatTanggalLahir: ttl,
        namaAyah,
        namaIbu,
        pekerjaanOrtu: pekerjaan,
        alamat,
        teleponOrtu: telepon,
        fotoUrl
      };
      onSaveStudents([...students, newStd]);
    }

    setShowStudentModal(false);
    fireJoyfulConfetti();
  };

  const handleDeleteStudent = (id: string) => {
    if (confirm('Yakin ingin menghapus data murid ini?')) {
      onSaveStudents(students.filter(s => s.id !== id));
    }
  };

  const handleStudentPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar (JPG, PNG, WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 360;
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
          setFotoUrl(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          setFotoUrl(result);
        }
      };
      img.onerror = () => setFotoUrl(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleTeacherPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar (JPG, PNG, WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 360;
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
          setTeacherFoto(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          setTeacherFoto(result);
        }
      };
      img.onerror = () => setTeacherFoto(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleOpenAddTeacher = () => {
    setEditingTeacher(null);
    setTeacherNama('');
    setTeacherNip('-');
    setTeacherJabatan('Guru Pendamping');
    setTeacherPendidikan('S1 PG-PAUD');
    setTeacherTelepon('0812-3456-7890');
    setTeacherFoto(`https://api.dicebear.com/7.x/avataaars/svg?seed=Guru${Date.now()}&hair=hijab`);
    setShowTeacherModal(true);
  };

  const handleOpenEditTeacher = (t: Teacher) => {
    setEditingTeacher(t);
    setTeacherNama(t.nama);
    setTeacherNip(t.nip);
    setTeacherJabatan(t.jabatan);
    setTeacherPendidikan(t.pendidikanTerakhir);
    setTeacherTelepon(t.telepon);
    setTeacherFoto(t.fotoUrl);
    setShowTeacherModal(true);
  };

  const handleSaveTeacher = () => {
    if (!teacherNama.trim()) {
      alert('Nama guru / kepala sekolah wajib diisi.');
      return;
    }

    if (editingTeacher) {
      const updated = teachers.map(t => t.id === editingTeacher.id ? {
        ...t,
        nama: teacherNama,
        nip: teacherNip,
        jabatan: teacherJabatan,
        pendidikanTerakhir: teacherPendidikan,
        telepon: teacherTelepon,
        fotoUrl: teacherFoto
      } : t);
      onSaveTeachers(updated);
    } else {
      const newTeacher: Teacher = {
        id: `t-${Date.now()}`,
        nama: teacherNama,
        nip: teacherNip,
        jabatan: teacherJabatan,
        pendidikanTerakhir: teacherPendidikan,
        telepon: teacherTelepon,
        fotoUrl: teacherFoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${Date.now()}&hair=hijab`
      };
      onSaveTeachers([...teachers, newTeacher]);
    }

    setShowTeacherModal(false);
    fireJoyfulConfetti();
  };

  const handleDeleteTeacher = (id: string) => {
    if (teachers.length <= 1) {
      alert('Minimal harus ada 1 guru atau kepala sekolah di satuan TK.');
      return;
    }
    if (confirm('Yakin ingin menghapus data guru / tenaga pendidik ini?')) {
      onSaveTeachers(teachers.filter(t => t.id !== id));
      fireJoyfulConfetti();
    }
  };

  return (
    <>
    <div className={anyPrintModalOpen ? 'space-y-6 no-print' : 'space-y-6'}>
      
      {/* Top Banner */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-emerald-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-400 to-teal-500 text-white flex items-center justify-center text-2xl shadow-sm shadow-emerald-200">
            🎒
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-slate-800">
              Data Terpadu Siswa & Tenaga Pendidik
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Terhubung langsung dengan lembar asesmen harian dan pembuatan raport narasi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowTanggalModal(true)}
            className="px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-600" />
            <span>Edit Tanggal Penetapan</span>
          </button>
          {activeTab === 'siswa' && (
            <>
              <button
                onClick={handleOpenStudentPrint}
                className="px-4 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-transform hover:scale-105"
              >
                <Printer className="w-4 h-4" />
                <span>Pratinjau & Cetak Siswa</span>
              </button>
              <button
                onClick={handleOpenAddStudent}
                className="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5 transition-transform hover:scale-105"
              >
                <Plus className="w-4 h-4" />
                <span>+ Tambah Siswa Baru</span>
              </button>
            </>
          )}
          {activeTab === 'guru' && (
            <>
              <button
                onClick={() => handleOpenTeacherIdCards('all')}
                className="px-4 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-transform hover:scale-105"
              >
                <CreditCard className="w-4 h-4" />
                <span>Pratinjau & Cetak Tanda Pengenal</span>
              </button>
              <button
                onClick={() => setShowTeacherPrintModal(true)}
                className="px-4 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-transform hover:scale-105"
              >
                <Printer className="w-4 h-4" />
                <span>Pratinjau & Cetak Guru</span>
              </button>
              <button
                onClick={handleOpenAddTeacher}
                className="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5 transition-transform hover:scale-105"
              >
                <Plus className="w-4 h-4" />
                <span>+ Tambah Guru / PTK</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs and Controls */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center p-1 bg-white rounded-2xl border border-slate-200 shadow-2xs">
          <button
            onClick={() => setActiveTab('siswa')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'siswa'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🎒 Data Murid ({students.length})
          </button>
          <button
            onClick={() => setActiveTab('guru')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'guru'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            👩‍🏫 Data Guru & Kepala TK ({teachers.length})
          </button>
        </div>

        {activeTab === 'siswa' && (
          <div className="flex items-center gap-2 flex-wrap">
            {/* Filter class */}
            <div className="flex items-center bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs text-xs font-bold">
              {['Semua', 'A', 'B'].map((cls) => (
                <button
                  key={cls}
                  onClick={() => setFilterClass(cls)}
                  className={`px-3 py-1.5 rounded-xl transition-all ${
                    filterClass === cls
                      ? 'bg-emerald-500 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cls === 'Semua' ? 'Semua Kelas' : `Kelas ${cls}`}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Cari nama / NISN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-2xl text-xs focus:ring-2 focus:ring-emerald-400 focus:outline-hidden w-44 md:w-56"
              />
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: DATA SISWA */}
      {activeTab === 'siswa' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-50/70 border-b border-emerald-100 text-emerald-950 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">No</th>
                  <th className="py-3.5 px-4 w-60">Foto & Nama Lengkap</th>
                  <th className="py-3.5 px-4 w-28">NISN / Kelas</th>
                  <th className="py-3.5 px-4">Tempat, Tanggal Lahir</th>
                  <th className="py-3.5 px-4">Orang Tua / Wali</th>
                  <th className="py-3.5 px-4 w-52 text-center">Aksi Cepat Terhubung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length > 0 ? (
                  filteredStudents.map((child, idx) => (
                    <tr key={child.id} className="hover:bg-amber-50/40 transition-colors">
                      <td className="py-3.5 px-4 text-center font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={child.fotoUrl}
                            alt={child.namaPanggilan}
                            className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 p-0.5 object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-800 block text-xs truncate">
                              {child.namaLengkap}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              Panggilan: <strong className="text-emerald-700">{child.namaPanggilan}</strong> ({child.jenisKelamin === 'Laki-laki' ? 'L' : 'P'})
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-700 block">{child.nisn}</span>
                        <span className="inline-block mt-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Kelas {child.kelompok}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600">
                        {child.tempatTanggalLahir}
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 text-[11px]">
                        <div>Ayah: {child.namaAyah || '-'}</div>
                        <div>Ibu: {child.namaIbu || '-'}</div>
                        <div className="text-slate-400">{child.teleponOrtu}</div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Direct Jump to Assessment */}
                          <button
                            onClick={() => onNavigateToAssessment(child.id)}
                            className="px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-bold flex items-center gap-1"
                            title="Buka Asesmen anak ini"
                          >
                            <Star className="w-3 h-3 text-sky-600" />
                            <span>Nilai</span>
                          </button>

                          {/* Direct Jump to Raport */}
                          <button
                            onClick={() => onNavigateToRaport(child.id)}
                            className="px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold flex items-center gap-1"
                            title="Buka Raport Narasi anak ini"
                          >
                            <FileText className="w-3 h-3 text-indigo-600" />
                            <span>Raport</span>
                          </button>

                          <button
                            onClick={() => handleOpenEditStudent(child)}
                            className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                            title="Edit Data"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteStudent(child.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Hapus Murid"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 italic">
                      Tidak ada murid ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: DATA GURU & KEPALA SEKOLAH */}
      {activeTab === 'guru' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {teachers.map((teacher) => (
            <div
              key={teacher.id}
              className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between"
            >
              <div className="text-center space-y-3">
                <img
                  src={teacher.fotoUrl}
                  alt={teacher.nama}
                  className="w-20 h-20 mx-auto rounded-full bg-emerald-50 border-2 border-emerald-400 p-1 object-cover shadow-xs"
                />
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {teacher.jabatan}
                  </span>
                  <h3 className="font-display font-bold text-base text-slate-800 mt-2">
                    {teacher.nama}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">NIP: {teacher.nip}</p>
                </div>

                <div className="pt-2 text-xs text-slate-600 space-y-1 text-left bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <div>
                    <strong className="text-slate-700">Pendidikan: </strong>
                    <span>{teacher.pendidikanTerakhir}</span>
                  </div>
                  <div>
                    <strong className="text-slate-700">Telepon: </strong>
                    <span>{teacher.telepon}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-emerald-600">
                  ✓ Dapodik PAUD
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={() => handleOpenTeacherIdCards(teacher.id)}
                    className="px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-bold text-xs flex items-center gap-1 transition-colors"
                    title="Pratinjau & Cetak Tanda Pengenal Guru"
                  >
                    <BadgeCheck className="w-3.5 h-3.5 text-sky-600" />
                    <span>Pratinjau & Cetak ID</span>
                  </button>
                  <button
                    onClick={() => handleOpenEditTeacher(teacher)}
                    className="px-3 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center gap-1 transition-colors"
                    title="Edit Profil Guru / Kepala TK"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                    <span>Edit Profil</span>
                  </button>
                  <button
                    onClick={() => handleDeleteTeacher(teacher.id)}
                    className="p-1 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Hapus Data Guru"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Student Modal */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-emerald-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-display font-bold text-lg text-slate-800">
                {editingStudent ? 'Edit Data Murid' : 'Tambah Data Murid Baru'}
              </h3>
              <button
                onClick={() => setShowStudentModal(false)}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 my-4 text-xs max-h-[70vh] overflow-y-auto pr-1">
              {/* Pas Foto Siswa Section */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-2.5">
                <label className="block font-bold text-emerald-950">
                  Pas Foto Siswa (3x4 / Foto Profil)
                </label>
                <div className="flex items-start gap-3.5">
                  <div className="w-20 h-24 rounded-2xl border-2 border-emerald-300 bg-white overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
                    {fotoUrl ? (
                      <img
                        src={fotoUrl}
                        alt={namaLengkap || 'Pas Foto Siswa'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-8 h-8 text-slate-300" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="cursor-pointer px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1.5 shadow-2xs transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Unggah Pas Foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleStudentPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setFotoUrl(`https://api.dicebear.com/7.x/avataaars/svg?seed=Putra${Date.now()}&backgroundColor=b6e3f4`)}
                        className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-[10px] font-semibold"
                      >
                        👦 Avatar Putra
                      </button>
                      <button
                        type="button"
                        onClick={() => setFotoUrl(`https://api.dicebear.com/7.x/avataaars/svg?seed=Putri${Date.now()}&backgroundColor=ffd5dc`)}
                        className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-[10px] font-semibold"
                      >
                        👧 Avatar Putri
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Atau tempel URL foto siswa (https://...)"
                      value={fotoUrl}
                      onChange={(e) => setFotoUrl(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Panggilan</label>
                  <input
                    type="text"
                    value={namaPanggilan}
                    onChange={(e) => setNamaPanggilan(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NISN</label>
                  <input
                    type="text"
                    value={nisn}
                    onChange={(e) => setNisn(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kelompok Kelas</label>
                  <select
                    value={kelompok}
                    onChange={(e) => setKelompok(e.target.value as ClassType)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  >
                    <option value="A">Kelompok A (4-5 Tahun)</option>
                    <option value="B">Kelompok B (5-6 Tahun)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                  <select
                    value={jenisKelamin}
                    onChange={(e) => setJenisKelamin(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tempat, Tanggal Lahir</label>
                  <input
                    type="text"
                    value={ttl}
                    onChange={(e) => setTtl(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Ayah</label>
                  <input
                    type="text"
                    value={namaAyah}
                    onChange={(e) => setNamaAyah(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Ibu</label>
                  <input
                    type="text"
                    value={namaIbu}
                    onChange={(e) => setNamaIbu(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">No. Telepon / WhatsApp Ortu</label>
                <input
                  type="text"
                  value={telepon}
                  onChange={(e) => setTelepon(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alamat Domisili</label>
                <input
                  type="text"
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowStudentModal(false)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveStudent}
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                Simpan Data Murid
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Teacher Modal */}
      {showTeacherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-emerald-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xl">👩‍🏫</span>
                <h3 className="font-display font-bold text-lg text-slate-800">
                  {editingTeacher ? 'Edit Profil Guru / Kepala TK' : 'Tambah Guru / Tenaga Pendidik Baru'}
                </h3>
              </div>
              <button
                onClick={() => setShowTeacherModal(false)}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 my-4 text-xs max-h-[70vh] overflow-y-auto pr-1">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Lengkap & Gelar Pendidik
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Siti Nurhaliza, S.Pd"
                  value={teacherNama}
                  onChange={(e) => setTeacherNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NIP (atau NUPTK/GTT)</label>
                  <input
                    type="text"
                    placeholder="19890412 201503 2 005 atau -"
                    value={teacherNip}
                    onChange={(e) => setTeacherNip(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jabatan / Tugas di Satuan</label>
                  <select
                    value={teacherJabatan}
                    onChange={(e) => setTeacherJabatan(e.target.value as Teacher['jabatan'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden font-medium"
                  >
                    <option value="Kepala Sekolah">Kepala Sekolah</option>
                    <option value="Guru Kelas A">Guru Kelas A (4-5 Th)</option>
                    <option value="Guru Kelas B">Guru Kelas B (5-6 Th)</option>
                    <option value="Guru Pendamping">Guru Pendamping / Sentra</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Pendidikan Terakhir & Program Studi
                </label>
                <input
                  type="text"
                  placeholder="Contoh: S1 PG-PAUD Universitas Negeri Jakarta"
                  value={teacherPendidikan}
                  onChange={(e) => setTeacherPendidikan(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nomor Telepon / WhatsApp
                </label>
                <input
                  type="text"
                  placeholder="Contoh: 0812-8877-6655"
                  value={teacherTelepon}
                  onChange={(e) => setTeacherTelepon(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:outline-hidden"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-2.5">
                <label className="block font-bold text-emerald-950">
                  Foto / Avatar Pendidik
                </label>
                <div className="flex items-start gap-3.5">
                  <div className="w-20 h-20 rounded-2xl border-2 border-emerald-300 bg-white overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
                    {teacherFoto ? (
                      <img
                        src={teacherFoto}
                        alt={teacherNama || 'Foto Pendidik'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-8 h-8 text-slate-300" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2 min-w-0">
                    <div>
                      <label className="cursor-pointer px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1.5 shadow-2xs transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleTeacherPhotoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-semibold">Avatar Pendidik:</span>
                      <button
                        type="button"
                        onClick={() => setTeacherFoto(`https://api.dicebear.com/7.x/avataaars/svg?seed=Hijab${Date.now()}&hair=hijab`)}
                        className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-[10px] font-semibold"
                      >
                        🧕 Hijab
                      </button>
                      <button
                        type="button"
                        onClick={() => setTeacherFoto(`https://api.dicebear.com/7.x/avataaars/svg?seed=GuruWanita${Date.now()}`)}
                        className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-[10px] font-semibold"
                      >
                        👩 Wanita
                      </button>
                      <button
                        type="button"
                        onClick={() => setTeacherFoto(`https://api.dicebear.com/7.x/avataaars/svg?seed=GuruPria${Date.now()}`)}
                        className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-[10px] font-semibold"
                      >
                        👨 Pria
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowTeacherModal(false)}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveTeacher}
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-200 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Simpan Profil Guru</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>

      {/* PRINT PREVIEW MODAL 1: DATA SISWA */}
      {showStudentPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
          <div className="bg-white rounded-3xl max-w-5xl w-full p-6 lg:p-8 shadow-2xl my-8 border border-slate-200 max-h-[90vh] overflow-y-auto print-container print:max-h-none print:overflow-visible print:my-0">
            
            {/* Modal Control Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800">
                  Pratinjau & Cetak Daftar Peserta Didik
                </h3>
                <span className="text-xs text-slate-500">
                  Format buku induk / daftar siswa resmi {schoolProfile.namaSekolah}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center bg-slate-100 p-1 rounded-full text-xs font-bold">
                  {['Semua', 'A', 'B'].map((cls) => (
                    <button
                      key={cls}
                      onClick={() => setPrintStudentFilter(cls)}
                      className={`px-3 py-1 rounded-full transition-all ${
                        printStudentFilter === cls
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cls === 'Semua' ? 'Semua Kelas' : `Kelas ${cls}`}
                    </button>
                  ))}
                </div>
                <button
                  onClick={handleDownloadStudentsPdf}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{isDownloadingPdf ? 'Menyimpan PDF...' : 'Simpan PDF'}</span>
                </button>
                <button
                  onClick={handleDownloadStudentsWord}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingWord ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                  <span>{isDownloadingWord ? 'Menyimpan Word...' : 'Simpan Word'}</span>
                </button>
                <button
                  onClick={() => setShowStudentPrintModal(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>

            {/* Printable Content */}
            <div ref={studentPrintRef} className="mt-6 space-y-5 font-sans print:mt-0">
              {/* Kop Surat */}
              <div className="text-center border-b-2 border-slate-800 pb-3">
                <h2 className="text-sm font-bold uppercase tracking-widest text-slate-900">
                  {schoolProfile.namaSekolah}
                </h2>
                <p className="text-[11px] text-slate-600">
                  {schoolProfile.alamat}, {schoolProfile.kecamatan}, {schoolProfile.kota} • Telp: {schoolProfile.telepon} • NPSN: {schoolProfile.npsn}
                </p>
              </div>

              <div className="text-center">
                <h1 className="font-display font-extrabold text-base uppercase tracking-wide text-slate-900 underline">
                  DAFTAR DATA PESERTA DIDIK
                </h1>
                <p className="text-xs text-slate-600 mt-1">
                  Tahun Ajaran {schoolProfile.tahunAjaran} • Semester {schoolProfile.semesterAktif} •{' '}
                  {printStudentFilter === 'Semua' ? 'Seluruh Kelompok (A & B)' : `Kelompok ${printStudentFilter}`}
                </p>
                <div className="flex items-center justify-center gap-3 mt-2 text-[11px] font-bold text-slate-700">
                  <span className="bg-emerald-50 border border-emerald-200 px-3 py-0.5 rounded-full">
                    Total: {printableStudents.length} Siswa
                  </span>
                  <span className="bg-sky-50 border border-sky-200 px-3 py-0.5 rounded-full">
                    Laki-laki: {printableStudents.filter(s => s.jenisKelamin === 'Laki-laki').length}
                  </span>
                  <span className="bg-pink-50 border border-pink-200 px-3 py-0.5 rounded-full">
                    Perempuan: {printableStudents.filter(s => s.jenisKelamin === 'Perempuan').length}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px] border-collapse border border-slate-300">
                  <thead className="bg-slate-100 text-slate-900 font-bold uppercase">
                    <tr>
                      <th className="py-2 px-2.5 border border-slate-300 text-center w-8">No</th>
                      <th className="py-2 px-2.5 border border-slate-300 text-center w-12">Foto</th>
                      <th className="py-2 px-2.5 border border-slate-300">Nama Lengkap & Panggilan</th>
                      <th className="py-2 px-2.5 border border-slate-300 text-center w-10">L/P</th>
                      <th className="py-2 px-2.5 border border-slate-300">NISN / Kelas</th>
                      <th className="py-2 px-2.5 border border-slate-300">Tempat, Tgl Lahir</th>
                      <th className="py-2 px-2.5 border border-slate-300">Orang Tua / Wali & Telp</th>
                      <th className="py-2 px-2.5 border border-slate-300">Alamat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printableStudents.length > 0 ? (
                      printableStudents.map((s, i) => (
                        <tr key={s.id} className="break-inside-avoid">
                          <td className="py-2 px-2.5 border border-slate-300 text-center font-bold">{i + 1}</td>
                          <td className="py-1.5 px-2 border border-slate-300 text-center">
                            <img
                              src={s.fotoUrl}
                              alt={s.namaPanggilan}
                              className="w-8 h-8 rounded-full mx-auto object-cover border border-slate-300"
                            />
                          </td>
                          <td className="py-2 px-2.5 border border-slate-300">
                            <div className="font-bold text-slate-900">{s.namaLengkap}</div>
                            <div className="text-[10px] text-slate-500">Panggilan: {s.namaPanggilan}</div>
                          </td>
                          <td className="py-2 px-2.5 border border-slate-300 text-center font-bold">
                            {s.jenisKelamin === 'Laki-laki' ? 'L' : 'P'}
                          </td>
                          <td className="py-2 px-2.5 border border-slate-300">
                            <div className="font-semibold">{s.nisn}</div>
                            <div className="text-[10px] text-slate-600">Kelompok {s.kelompok}</div>
                          </td>
                          <td className="py-2 px-2.5 border border-slate-300">{s.tempatTanggalLahir}</td>
                          <td className="py-2 px-2.5 border border-slate-300">
                            <div>Ayah: {s.namaAyah || '-'}</div>
                            <div>Ibu: {s.namaIbu || '-'}</div>
                            <div className="text-[10px] text-slate-500">{s.teleponOrtu}</div>
                          </td>
                          <td className="py-2 px-2.5 border border-slate-300 text-[10px]">{s.alamat}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-6 text-center text-slate-400 italic border border-slate-300">
                          Tidak ada data siswa untuk ditampilkan.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Signature Block */}
              <div className="pt-6 grid grid-cols-2 text-center text-xs break-inside-avoid">
                <div>
                  <p className="text-slate-600 mb-14">
                    Mengetahui,<br />
                    Kepala {schoolProfile.namaSekolah}
                  </p>
                  <p className="font-bold underline text-slate-900">{principal.nama}</p>
                  <p className="text-[11px] text-slate-600">NIP. {principal.nip}</p>
                </div>
                <div>
                  <p className="text-slate-600 mb-14">
                    {schoolProfile.kota}, {currentTanggalPenetapan}<br />
                    {printStudentFilter === 'A' || printStudentFilter === 'B'
                      ? `Guru Kelas ${printStudentFilter}`
                      : `Guru Kelas ${activeClass}`}
                  </p>
                  <p className="font-bold underline text-slate-900">
                    {getClassTeacherName(
                      teachers,
                      printStudentFilter === 'A' || printStudentFilter === 'B' ? printStudentFilter : activeClass
                    )}
                  </p>
                  <p className="text-[11px] text-slate-600">Penanggung Jawab Data Kelas</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRINT PREVIEW MODAL 2: DATA GURU & KEPALA TK */}
      {showTeacherPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 lg:p-8 shadow-2xl my-8 border border-slate-200 max-h-[90vh] overflow-y-auto print-container print:max-h-none print:overflow-visible print:my-0">
            
            {/* Modal Control Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800">
                  Pratinjau & Cetak Data Guru & Kepala TK
                </h3>
                <span className="text-xs text-slate-500">
                  Daftar resmi Kepala Sekolah dan Tenaga Pendidik PAUD
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={handleDownloadTeachersPdf}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{isDownloadingPdf ? 'Menyimpan PDF...' : 'Simpan PDF'}</span>
                </button>
                <button
                  onClick={handleDownloadTeachersWord}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingWord ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                  <span>{isDownloadingWord ? 'Menyimpan Word...' : 'Simpan Word'}</span>
                </button>
                <button
                  onClick={() => setShowTeacherPrintModal(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>

            {/* Printable Content */}
            <div ref={teacherPrintRef} className="mt-6 space-y-5 font-sans print:mt-0">
              {/* Kop Surat */}
              <div className="text-center border-b-2 border-slate-800 pb-3">
                <h2 className="text-sm font-bold uppercase tracking-widest text-slate-900">
                  {schoolProfile.namaSekolah}
                </h2>
                <p className="text-[11px] text-slate-600">
                  {schoolProfile.alamat}, {schoolProfile.kecamatan}, {schoolProfile.kota} • Telp: {schoolProfile.telepon} • NPSN: {schoolProfile.npsn}
                </p>
              </div>

              <div className="text-center">
                <h1 className="font-display font-extrabold text-base uppercase tracking-wide text-slate-900 underline">
                  DAFTAR DATA GURU & KEPALA TAMAN KANAK-KANAK
                </h1>
                <p className="text-xs text-slate-600 mt-1">
                  Tahun Ajaran {schoolProfile.tahunAjaran} • Semester {schoolProfile.semesterAktif} • Total {teachers.length} Pendidik & Tenaga Kependidikan
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px] border-collapse border border-slate-300">
                  <thead className="bg-slate-100 text-slate-900 font-bold uppercase">
                    <tr>
                      <th className="py-2 px-2.5 border border-slate-300 text-center w-8">No</th>
                      <th className="py-2 px-2.5 border border-slate-300 text-center w-14">Foto</th>
                      <th className="py-2 px-2.5 border border-slate-300">Nama Lengkap & Gelar</th>
                      <th className="py-2 px-2.5 border border-slate-300">NIP / NUPTK</th>
                      <th className="py-2 px-2.5 border border-slate-300">Jabatan / Tugas</th>
                      <th className="py-2 px-2.5 border border-slate-300">Pendidikan Terakhir</th>
                      <th className="py-2 px-2.5 border border-slate-300">No. Telepon / WA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teachers.map((t, i) => (
                      <tr key={t.id} className="break-inside-avoid">
                        <td className="py-2.5 px-2.5 border border-slate-300 text-center font-bold">{i + 1}</td>
                        <td className="py-1.5 px-2 border border-slate-300 text-center">
                          <img
                            src={t.fotoUrl}
                            alt={t.nama}
                            className="w-9 h-9 rounded-full mx-auto object-cover border border-slate-300"
                          />
                        </td>
                        <td className="py-2.5 px-2.5 border border-slate-300 font-bold text-slate-900">{t.nama}</td>
                        <td className="py-2.5 px-2.5 border border-slate-300">{t.nip}</td>
                        <td className="py-2.5 px-2.5 border border-slate-300 font-semibold text-emerald-800">{t.jabatan}</td>
                        <td className="py-2.5 px-2.5 border border-slate-300">{t.pendidikanTerakhir}</td>
                        <td className="py-2.5 px-2.5 border border-slate-300">{t.telepon}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Signature Block */}
              <div className="pt-6 grid grid-cols-2 text-center text-xs break-inside-avoid">
                <div></div>
                <div>
                  <p className="text-slate-600 mb-14">
                    {schoolProfile.kota}, {currentTanggalPenetapan}<br />
                    Kepala {schoolProfile.namaSekolah}
                  </p>
                  <p className="font-bold underline text-slate-900">{principal.nama}</p>
                  <p className="text-[11px] text-slate-600">NIP. {principal.nip}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRINT PREVIEW MODAL 3: TANDA PENGENAL (ID CARD) GURU MENARIK & SIAP CETAK */}
      {showIdCardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
          <div className="bg-white rounded-3xl max-w-5xl w-full p-6 lg:p-8 shadow-2xl my-8 border border-amber-200 max-h-[90vh] overflow-y-auto print-container print:max-h-none print:overflow-visible print:my-0">
            
            {/* Modal Control Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-800 flex items-center gap-2">
                  <span>🪪</span>
                  <span>Pratinjau & Cetak Tanda Pengenal Guru PAUD</span>
                </h3>
                <span className="text-xs text-slate-500">
                  Desain kartu identitas siap cetak, gunting & laminating untuk Kepala TK & Guru
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={selectedIdCardTeacherId}
                  onChange={(e) => setSelectedIdCardTeacherId(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-full text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-400"
                >
                  <option value="all">Semua Guru & Kepala TK ({teachers.length} Kartu)</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama} ({t.jabatan})
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleDownloadIdCardsPdf}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{isDownloadingPdf ? 'Menyimpan PDF...' : 'Simpan PDF'}</span>
                </button>
                <button
                  onClick={handleDownloadIdCardsWord}
                  disabled={isDownloadingPdf || isDownloadingWord}
                  className="px-5 py-2 rounded-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  {isDownloadingWord ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                  <span>{isDownloadingWord ? 'Menyimpan Word...' : 'Simpan Word'}</span>
                </button>
                <button
                  onClick={() => setShowIdCardModal(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div className="mt-4 mb-5 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center gap-2 no-print">
              <span>💡</span>
              <span>
                <strong>Tips Cetak:</strong> Aktifkan opsi <em>Background graphics / Grafis latar belakang</em> di dialog Print browser agar gradasi warna tanda pengenal tercetak penuh dan cerah. Garis putus-putus berfungsi sebagai panduan gunting.
              </span>
            </div>

            {/* Cards Grid */}
            <div ref={idCardPrintRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 gap-6 justify-items-center py-2">
              {printableIdTeachers.map((teacher, idx) => {
                const roleStyles =
                  teacher.jabatan === 'Kepala Sekolah'
                    ? {
                        headerBg: 'bg-amber-600',
                        headerGradient: 'from-amber-500 via-orange-500 to-rose-500',
                        badge: 'bg-amber-100 text-amber-900 border-amber-300',
                        ring: 'border-amber-300',
                        footer: 'bg-amber-50 text-amber-900 border-amber-200',
                        emoji: '👑',
                      }
                    : teacher.jabatan === 'Guru Kelas A'
                    ? {
                        headerBg: 'bg-emerald-600',
                        headerGradient: 'from-emerald-500 via-teal-500 to-cyan-500',
                        badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
                        ring: 'border-emerald-300',
                        footer: 'bg-emerald-50 text-emerald-900 border-emerald-200',
                        emoji: '🌟',
                      }
                    : teacher.jabatan === 'Guru Kelas B'
                    ? {
                        headerBg: 'bg-sky-600',
                        headerGradient: 'from-sky-500 via-blue-500 to-indigo-500',
                        badge: 'bg-sky-100 text-sky-900 border-sky-300',
                        ring: 'border-sky-300',
                        footer: 'bg-sky-50 text-sky-900 border-sky-200',
                        emoji: '🚀',
                      }
                    : {
                        headerBg: 'bg-rose-600',
                        headerGradient: 'from-pink-500 via-rose-400 to-purple-500',
                        badge: 'bg-pink-100 text-pink-900 border-pink-300',
                        ring: 'border-pink-300',
                        footer: 'bg-pink-50 text-pink-900 border-pink-200',
                        emoji: '🎨',
                      };

                return (
                  <div
                    key={teacher.id}
                    className="p-2 border-2 border-dashed border-slate-300 rounded-3xl bg-white break-inside-avoid print-exact-colors"
                  >
                    <div className="w-[252px] rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-white flex flex-col">
                      
                      {/* Lanyard Header Banner */}
                      <div className={`relative ${roleStyles.headerBg} bg-gradient-to-br ${roleStyles.headerGradient} text-white pt-3 pb-12 px-3.5 text-center overflow-hidden`}>
                        {/* Decorative circles */}
                        <div className="w-20 h-20 rounded-full bg-white/15 absolute -top-6 -left-6" />
                        <div className="w-16 h-16 rounded-full bg-white/15 absolute -bottom-4 -right-4" />

                        {/* Lanyard Punch Slot */}
                        <div className="w-11 h-2.5 rounded-full bg-white/95 border border-slate-200 mx-auto mb-2.5 shadow-inner relative z-10" />

                        <div className="relative z-10">
                          <div className="text-[11px] font-extrabold uppercase tracking-wide leading-[1.35] text-white mb-1.5 drop-shadow-xs">
                            🌈 {schoolProfile.namaSekolah}
                          </div>
                          <div
                            data-word-badge="true"
                            className="inline-block px-2.5 py-0.5 rounded-md bg-black/25 border border-white/30 text-[9px] font-bold tracking-normal leading-[1.3] text-white whitespace-nowrap"
                          >
                            NPSN: {schoolProfile.npsn} • {schoolProfile.kota}
                          </div>
                        </div>
                      </div>

                      {/* Portrait Avatar */}
                      <div className="-mt-9 relative z-10 flex justify-center">
                        <div className={`p-1 rounded-full bg-white shadow-md border-2 ${roleStyles.ring}`}>
                          <img
                            src={teacher.fotoUrl}
                            alt={teacher.nama}
                            className="w-20 h-20 rounded-full object-cover bg-slate-50"
                          />
                        </div>
                      </div>

                      {/* Teacher Details */}
                      <div className="px-3.5 pt-2.5 pb-3 text-center flex-1">
                        <div className="mb-2.5">
                          <h4 className="font-display font-extrabold text-[13.5px] text-slate-900 leading-[1.35] mb-2">
                            {teacher.nama}
                          </h4>
                          <div className="flex justify-center">
                            <div
                              data-word-badge="true"
                              className={`inline-block px-3 py-1 rounded-lg border text-[10px] font-extrabold uppercase tracking-normal leading-[1.3] whitespace-nowrap ${roleStyles.badge}`}
                            >
                              {roleStyles.emoji} {teacher.jabatan}
                            </div>
                          </div>
                        </div>

                        <div className="bg-slate-50/90 rounded-xl p-2.5 border border-slate-200 text-[10px] text-left leading-[1.35] mb-2.5">
                          <div className="flex justify-between items-start gap-2 mb-1.5">
                            <span className="text-slate-600 font-semibold shrink-0">NIP / NUPTK</span>
                            <span className="font-bold text-slate-900 text-right break-words min-w-0">{teacher.nip}</span>
                          </div>
                          <div className="flex justify-between items-start gap-2 mb-1.5">
                            <span className="text-slate-600 font-semibold shrink-0">Pendidikan</span>
                            <span className="font-bold text-slate-900 text-right break-words min-w-0">{teacher.pendidikanTerakhir}</span>
                          </div>
                          <div className="flex justify-between items-start gap-2 mb-1.5">
                            <span className="text-slate-600 font-semibold shrink-0">No. HP / WA</span>
                            <span className="font-bold text-slate-900 text-right break-words min-w-0">{teacher.telepon}</span>
                          </div>
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-slate-600 font-semibold shrink-0">Tahun Ajar</span>
                            <span className="font-extrabold text-emerald-700 text-right">{schoolProfile.tahunAjaran}</span>
                          </div>
                        </div>

                        {/* Barcode-style ID Strip */}
                        <div className="pt-0.5 flex flex-col items-center gap-1">
                          <div className="flex items-center justify-center gap-[2px] h-4 opacity-80">
                            {[2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1, 3, 2].map((w, bIdx) => (
                              <span
                                key={bIdx}
                                className="bg-slate-800 h-full inline-block rounded-2xs"
                                style={{ width: `${w}px` }}
                              />
                            ))}
                          </div>
                          <span className="text-[8.5px] font-mono font-bold tracking-wider text-slate-600 uppercase leading-tight">
                            PTK-{String(idx + 1).padStart(2, '0')} • {teacher.id.toUpperCase().slice(0, 10)}
                          </span>
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className={`px-3 py-2 border-t text-center text-[9px] font-extrabold tracking-wider uppercase leading-tight ${roleStyles.footer}`}>
                        Kartu Identitas Pendidik PAUD
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <TanggalPenetapanModal
        isOpen={showTanggalModal}
        title="Edit Tanggal Penetapan Data Terpadu Siswa & Tenaga Pendidik"
        initialValue={currentTanggalPenetapan}
        helperText={`Akan ditampilkan pada pengesahan cetak Data Siswa dan Data Guru sebagai: ${schoolProfile.kota}, [Tanggal]`}
        onClose={() => setShowTanggalModal(false)}
        onSave={handleSaveTanggalPenetapan}
      />
    </>
  );
};
