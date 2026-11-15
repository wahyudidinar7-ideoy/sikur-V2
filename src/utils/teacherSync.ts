import { ClassType, SchoolProfile, Teacher } from '../types';

export function getClassTeacher(teachers: Teacher[], kelompok: ClassType): Teacher | undefined {
  const targetJabatan: Teacher['jabatan'] = kelompok === 'A' ? 'Guru Kelas A' : 'Guru Kelas B';
  return teachers.find((t) => t.jabatan === targetJabatan);
}

export function getClassTeacherName(teachers: Teacher[], kelompok: ClassType): string {
  const teacher = getClassTeacher(teachers, kelompok);
  if (teacher) return teacher.nama;
  return kelompok === 'A' ? 'Siti Nurhaliza, S.Pd' : 'Dewi Anggraeni, S.Pd';
}

export function getPrincipalInfo(
  teachers: Teacher[],
  schoolProfile: SchoolProfile
): { nama: string; nip: string } {
  const principal = teachers.find((t) => t.jabatan === 'Kepala Sekolah');
  return {
    nama: principal?.nama || schoolProfile.namaKepalaSekolah,
    nip: principal?.nip || schoolProfile.nipKepalaSekolah,
  };
}
