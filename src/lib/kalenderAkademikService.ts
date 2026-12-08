import { KalenderAkademikEvent } from '../types';
import {
  isSupabaseConfigured,
  loadMasterDataFromSupabase,
  saveMasterDataToSupabase,
  subscribeMasterDataFromSupabase,
  supabase,
} from '../services/supabase';

export const OFFICIAL_NOTIF_LOGO_URL =
  'https://cdn.phototourl.com/member/2026-11-24-cf78346d-63c9-44eb-99d6-25e243ba1e51.png';

export const KALENDER_LOCAL_STORAGE_KEY = 'sim_kalender';
export const KALENDER_NOTIF_ENABLED_KEY = 'sim_kalender_hp_notif_enabled';
export const KALENDER_NOTIF_SENT_LOG_KEY = 'sim_kalender_hp_notif_sent_v1';
export const KALENDER_SEEDED_FLAG_KEY = 'sim_kalender_almaliki_seeded_v1';
const MADIN_KALENDER_TABLE = 'madin_kalender_akademik';

// ============================================================================
// REAL-TIME MASEHI <-> HIJRIYAH FORMATTER (UMM AL-QURA)
// ============================================================================
const hijriFullFormatter = new Intl.DateTimeFormat('id-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const hijriShortFormatter = new Intl.DateTimeFormat('id-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'long',
});

const masehiLongFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const masehiShortFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function parseIsoDateLocal(isoDate: string): Date | null {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const trimmed = isoDate.trim().slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    const fallback = new Date(isoDate);
    return isNaN(fallback.getTime()) ? null : fallback;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day, 12, 0, 0);
  return isNaN(d.getTime()) ? null : d;
}

export function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatHijriFull(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? parseIsoDateLocal(dateInput) : dateInput;
  if (!d) return '-';
  try {
    return hijriFullFormatter.format(d);
  } catch {
    return '-';
  }
}

export function formatHijriDayMonth(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? parseIsoDateLocal(dateInput) : dateInput;
  if (!d) return '-';
  try {
    return hijriShortFormatter.format(d);
  } catch {
    return '-';
  }
}

export function getHijriParts(dateInput: Date | string): {
  day: string;
  month: string;
  year: string;
  full: string;
} {
  const d = typeof dateInput === 'string' ? parseIsoDateLocal(dateInput) : dateInput;
  if (!d) return { day: '', month: '', year: '', full: '' };
  try {
    const parts = hijriFullFormatter.formatToParts(d);
    const day = parts.find((p) => p.type === 'day')?.value || '';
    const month = parts.find((p) => p.type === 'month')?.value || '';
    const year = parts.find((p) => p.type === 'year')?.value || '';
    return {
      day,
      month,
      year,
      full: hijriFullFormatter.format(d),
    };
  } catch {
    const full = formatHijriFull(d);
    return { day: '', month: '', year: '', full };
  }
}

export function formatMasehiLong(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? parseIsoDateLocal(dateInput) : dateInput;
  if (!d) return '-';
  try {
    return masehiLongFormatter.format(d);
  } catch {
    return typeof dateInput === 'string' ? dateInput : '-';
  }
}

export function formatMasehiShort(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? parseIsoDateLocal(dateInput) : dateInput;
  if (!d) return '-';
  try {
    return masehiShortFormatter.format(d);
  } catch {
    return typeof dateInput === 'string' ? dateInput : '-';
  }
}

// ============================================================================
// DATA RESMI KALENDER AKADEMIK PONDOK PESANTREN SALAF AL MALIKI
// (SEMESTER GANJIL & SEMESTER GENAP)
// ============================================================================
export const OFFICIAL_ALMALIKI_KALENDER_EVENTS: KalenderAkademikEvent[] = [
  // ======================== SEMESTER GANJIL ========================
  {
    id: 'ALM-GANJIL-01',
    judul: 'Rapat Pengajar Ponpes Salaf Al Maliki',
    tanggalMulai: '2026-12-11',
    tanggalHijriyah: '2 Rajab',
    semester: 'Semester Ganjil',
    waktu: '19.30 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Aula Utama Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Rapat koordinasi dewan pengajar Madrasah Diniyah Ponpes Salaf Al Maliki.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Pengajar & Pengurus Madin',
  },
  {
    id: 'ALM-GANJIL-02',
    judul: 'Rapat Kaleh Yayasan dan Romo Kyai',
    tanggalMulai: '2026-12-14',
    tanggalHijriyah: '5 Rajab',
    semester: 'Semester Ganjil',
    waktu: '19.30 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Ndalem Pengasuh / Kantor Yayasan',
    deskripsi: 'Rapat gabungan bersama Yayasan dan Romo Kyai membahas kebijakan pesantren & madrasah.',
    isUrgentNotif: true,
    sasaran: 'Yayasan, Pengasuh & Pengurus Inti',
  },
  {
    id: 'ALM-GANJIL-03',
    judul: 'Ujian Muhafadzoh Akhirusannah',
    tanggalMulai: '2026-12-24',
    tanggalHijriyah: '15 Rajab',
    semester: 'Semester Ganjil',
    waktu: '18.30 - 22.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah (1 Tsanawiyah - 3 Aliyah)',
    deskripsi: 'Pelaksanaan ujian hafalan nadzhom/muhafadzoh akhirusannah seluruh jenjang kelas.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Dewan Penguji',
  },
  {
    id: 'ALM-GANJIL-04',
    judul: 'Her Muhafadzoh',
    tanggalMulai: '2026-12-28',
    tanggalHijriyah: '19 Rajab',
    semester: 'Semester Ganjil',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Ujian susulan / perbaikan (Her) muhafadzoh bagi santri yang belum tuntas.',
    isUrgentNotif: false,
    sasaran: 'Santri Peserta Her Muhafadzoh',
  },
  {
    id: 'ALM-GANJIL-05',
    judul: 'Koreksian Kitab',
    tanggalMulai: '2027-01-02',
    tanggalHijriyah: '24 Rajab',
    semester: 'Semester Ganjil',
    waktu: '19.00 - 22.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Pemeriksaan dan penilaian kelengkapan makna gandul/pegon kitab kuning santri.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Wali Kelas',
  },
  {
    id: 'ALM-GANJIL-06',
    judul: 'Her Koreksian Kitab',
    tanggalMulai: '2027-01-04',
    tanggalHijriyah: '26 Rajab',
    semester: 'Semester Ganjil',
    waktu: '19.00 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Perbaikan dan pemeriksaan ulang koreksian kitab santri.',
    isUrgentNotif: false,
    sasaran: 'Santri Peserta Her Koreksian',
  },
  {
    id: 'ALM-GANJIL-07',
    judul: 'Ujian Semester Genap',
    tanggalMulai: '2027-01-06',
    tanggalHijriyah: '28 Rajab',
    semester: 'Semester Ganjil',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Seluruh Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Pembukaan ujian tulis semester Madrasah Diniyah Ponpes Salaf Al Maliki.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Pengawas Ujian',
  },
  {
    id: 'ALM-GANJIL-08',
    judul: 'Selesai Ujian',
    tanggalMulai: '2027-01-12',
    tanggalHijriyah: "4 Sya'ban",
    semester: 'Semester Ganjil',
    waktu: '21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Madrasah Diniyah Ponpes Salaf Al Maliki',
    deskripsi: 'Penutupan rangkaian ujian tulis semester dan pengumpulan lembar jawaban ke sekretariat.',
    isUrgentNotif: false,
    sasaran: 'Panitia Ujian & Seluruh Santri',
  },
  {
    id: 'ALM-GANJIL-09',
    judul: 'Ujian Baca Kitab Bersama Romo Yai',
    tanggalMulai: '2027-01-16',
    tanggalSelesai: '2027-01-17',
    tanggalHijriyah: "8–9 Sya'ban",
    semester: 'Semester Ganjil',
    waktu: '08.00 - 16.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ndalem / Aula Utama Ponpes Salaf Al Maliki',
    deskripsi: 'Ujian membaca dan memahami kitab kuning secara langsung di hadapan Romo Kyai.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Dewan Penguji',
  },
  {
    id: 'ALM-GANJIL-10',
    judul: 'Ziarah',
    tanggalMulai: '2027-01-20',
    tanggalHijriyah: "12 Sya'ban",
    semester: 'Semester Ganjil',
    waktu: '06.00 WIB - Selesai',
    kategori: 'Kegiatan',
    lokasi: 'Makam Masyayikh & Wali Allah',
    deskripsi: 'Kegiatan ziarah bersama santri, asatidz, dan pengurus menjelang liburan.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Pengurus',
  },
  {
    id: 'ALM-GANJIL-11',
    judul: 'Libur',
    tanggalMulai: '2027-01-23',
    tanggalHijriyah: "15 Sya'ban",
    semester: 'Semester Ganjil',
    waktu: 'Seharian',
    kategori: 'Libur',
    lokasi: 'Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Awal masa libur madrasah pertengahan / akhir Sya\'ban.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri',
  },
  {
    id: 'ALM-GANJIL-12',
    judul: 'Balik ke Pondok Wajib Pasaran',
    tanggalMulai: '2027-02-07',
    tanggalHijriyah: "30 Sya'ban",
    semester: 'Semester Ganjil',
    waktu: 'Maksimal 17.00 WIB',
    kategori: 'Kegiatan',
    lokasi: 'Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Seluruh santri wajib kembali ke pondok untuk mengikuti ngaji pasaran bulan Ramadhan.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Wali Santri',
  },
  {
    id: 'ALM-GANJIL-13',
    judul: 'Libur Idul Fitri',
    tanggalMulai: '2027-02-27',
    tanggalHijriyah: '20 Ramadhan',
    semester: 'Semester Ganjil',
    waktu: 'Seharian',
    kategori: 'Libur',
    lokasi: 'Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Libur akhir Ramadhan menyambut Hari Raya Idul Fitri.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Asatidz',
  },
  {
    id: 'ALM-GANJIL-14',
    judul: 'Rapat Pengurus Pondok',
    tanggalMulai: '2027-03-09',
    tanggalHijriyah: '15 Syawal',
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Sekretariat Pondok',
    deskripsi: 'Rapat pengurus persiapan kedatangan santri pasca Idul Fitri dan pembukaan tahun ajaran.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Pengurus Pondok',
  },
  {
    id: 'ALM-GANJIL-15',
    judul: 'Balik Pondok',
    tanggalMulai: '2027-03-27',
    tanggalHijriyah: '18 Syawal',
    semester: 'Semester Ganjil',
    waktu: 'Maksimal 17.00 WIB',
    kategori: 'Kegiatan',
    lokasi: 'Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Batas akhir santri kembali ke pondok pesantren setelah libur Idul Fitri.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Kamtib',
  },
  {
    id: 'ALM-GANJIL-16',
    judul: 'Masuk Madin',
    tanggalMulai: '2027-03-29',
    tanggalHijriyah: '20 Syawal',
    semester: 'Semester Ganjil',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Kegiatan',
    lokasi: 'Gedung Madrasah Diniyah Al Maliki',
    deskripsi: 'Hari pertama kegiatan belajar mengajar aktif Madrasah Diniyah pasca libur Syawal.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Asatidz',
  },
  {
    id: 'ALM-GANJIL-17',
    judul: 'Buka Kantor Sekretariat & Mulai Pendaftaran Santri Baru',
    tanggalMulai: '2027-03-30',
    tanggalHijriyah: '21 Syawal',
    semester: 'Semester Ganjil',
    waktu: '08.00 - 16.00 WIB',
    kategori: 'Kegiatan',
    lokasi: 'Kantor Sekretariat Ponpes Salaf Al Maliki',
    deskripsi: 'Pembukaan resmi pelayanan kantor sekretariat dan penerimaan santri baru.',
    isUrgentNotif: false,
    sasaran: 'Panitia PSB & Wali Calon Santri',
  },
  {
    id: 'ALM-GANJIL-18',
    judul: 'Pengarahan Pengurus/Pengajar & Pembagian Mapel/Silabus',
    tanggalMulai: '2027-04-02',
    tanggalHijriyah: '24 Syawal',
    semester: 'Semester Ganjil',
    waktu: '19.30 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Aula Utama Pondok',
    deskripsi: 'Pengarahan teknis kepengurusan, pembagian jadwal mengajar, dan penyerahan silabus kitab.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Pengurus & Asatidz',
  },
  {
    id: 'ALM-GANJIL-19',
    judul: 'Halal bi Halal',
    tanggalMulai: '2027-04-04',
    tanggalHijriyah: '26 Syawal',
    semester: 'Semester Ganjil',
    waktu: '08.00 WIB - Selesai',
    kategori: 'Pengajian',
    lokasi: 'Halaman Utama Ponpes Salaf Al Maliki',
    deskripsi: 'Silaturahmi akbar Halal bi Halal keluarga besar Pondok Pesantren Salaf Al Maliki.',
    isUrgentNotif: true,
    sasaran: 'Pengasuh, Asatidz, Wali Santri & Alumni',
  },
  {
    id: 'ALM-GANJIL-20',
    judul: 'Rapat Panitia Bahtsul Masail',
    tanggalMulai: '2027-04-07',
    tanggalHijriyah: '29 Syawal',
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Sekretariat Pondok',
    deskripsi: 'Rapat penyusunan panitia dan rumusan musyawarah Bahtsul Masail.',
    isUrgentNotif: false,
    sasaran: 'Panitia Bahtsul Masail',
  },
  {
    id: 'ALM-GANJIL-21',
    judul: 'Rapat Pengurus Intruksi Tamrin',
    tanggalMulai: '2027-04-09',
    tanggalHijriyah: "2 Dzulqa'dah",
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Pengurus Pondok',
    deskripsi: 'Rapat pengurus membahas instruksi dan teknis pelaksanaan tamrin santri.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Pengurus',
  },
  {
    id: 'ALM-GANJIL-22',
    judul: 'Pelaksanaan Tes Ujian Masuk',
    tanggalMulai: '2027-04-10',
    tanggalHijriyah: "3 Dzulqa'dah",
    semester: 'Semester Ganjil',
    waktu: '08.00 - 12.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Tes penempatan kelas (imtikhan qabul) bagi santri baru Madrasah Diniyah.',
    isUrgentNotif: false,
    sasaran: 'Calon Santri Baru & Penguji',
  },
  {
    id: 'ALM-GANJIL-23',
    judul: 'Rapat Pengurus Murotilil Quran',
    tanggalMulai: '2027-04-15',
    tanggalHijriyah: "8 Dzulqa'dah",
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Pengurus Pondok',
    deskripsi: 'Rapat koordinasi program dan pembinaan Murotilil Quran santri.',
    isUrgentNotif: false,
    sasaran: 'Pengurus Bagian Quran',
  },
  {
    id: 'ALM-GANJIL-24',
    judul: 'Rapat Bahtsul Masail',
    tanggalMulai: '2027-05-06',
    tanggalHijriyah: "29 Dzulqa'dah",
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Aula Utama Pondok',
    deskripsi: 'Rapat finalisasi kesiapan forum Bahtsul Masail tingkat pondok pesantren.',
    isUrgentNotif: false,
    sasaran: 'Pengurus & Panitia Bahtsul Masail',
  },
  {
    id: 'ALM-GANJIL-25',
    judul: 'Penutupan Tes Ujian Masuk & Pendaftaran Santri Baru',
    tanggalMulai: '2027-05-08',
    tanggalHijriyah: '1 Dzulhijjah',
    semester: 'Semester Ganjil',
    waktu: '16.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Kantor Sekretariat Ponpes Salaf Al Maliki',
    deskripsi: 'Penutupan resmi pendaftaran santri baru dan rangkaian tes masuk kelas Madrasah.',
    isUrgentNotif: false,
    sasaran: 'Panitia PSB & Sekretariat',
  },
  {
    id: 'ALM-GANJIL-26',
    judul: 'Rapat Pengurus',
    tanggalMulai: '2027-05-14',
    tanggalHijriyah: '7 Dzulhijjah',
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Pengurus Pondok',
    deskripsi: 'Rapat evaluasi bulanan pengurus pondok pesantren dan persiapan Idul Adha.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Pengurus Pondok',
  },
  {
    id: 'ALM-GANJIL-27',
    judul: 'Libur Idul Adha',
    tanggalMulai: '2027-05-17',
    tanggalSelesai: '2027-05-19',
    tanggalHijriyah: '10–12 Dzulhijjah',
    semester: 'Semester Ganjil',
    waktu: '3 Hari',
    kategori: 'Libur',
    lokasi: 'Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Libur Hari Raya Idul Adha dan Hari Tasyrik (10-12 Dzulhijjah).',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Asatidz',
  },
  {
    id: 'ALM-GANJIL-28',
    judul: 'Rapat Pengurus Bahtsul Masail',
    tanggalMulai: '2027-06-04',
    tanggalHijriyah: '28 Dzulhijjah',
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Pengurus Pondok',
    deskripsi: 'Rapat pengurus dan tim perumus materi Bahtsul Masail akhir tahun Hijriyah.',
    isUrgentNotif: false,
    sasaran: 'Pengurus & Tim Lajnah Bahtsul Masail',
  },
  {
    id: 'ALM-GANJIL-29',
    judul: 'Rapat Pengurus',
    tanggalMulai: '2027-06-11',
    tanggalHijriyah: '6 Muharram',
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Pengurus Pondok',
    deskripsi: 'Rapat rutin pengurus di awal bulan Muharram.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Pengurus Pondok',
  },
  {
    id: 'ALM-GANJIL-30',
    judul: 'Rapat Madin Persiapan Ujian',
    tanggalMulai: '2027-06-18',
    tanggalHijriyah: '13 Muharram',
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Ruang Guru Madrasah Diniyah',
    deskripsi: 'Rapat penyusunan soal, jadwal pengawas, dan teknis Ujian Semester Ganjil.',
    isUrgentNotif: true,
    sasaran: 'Pengurus Madin & Dewan Asatidz',
  },
  {
    id: 'ALM-GANJIL-31',
    judul: "Instruksi Muraja'ah Ujian & Koreksian Kitab",
    tanggalMulai: '2027-06-25',
    tanggalHijriyah: '10 Muharram',
    semester: 'Semester Ganjil',
    waktu: '18.30 WIB - Selesai',
    kategori: 'Kegiatan',
    lokasi: 'Seluruh Kelas & Asrama Pondok',
    deskripsi: "Instruksi resmi pekan muraja'ah bersama dan penertiban makna kitab sebelum ujian.",
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Wali Kelas',
  },
  {
    id: 'ALM-GANJIL-32',
    judul: 'Rapat Bersama Pimpinan & Yayasan',
    tanggalMulai: '2027-07-01',
    tanggalHijriyah: '26 Muharram',
    semester: 'Semester Ganjil',
    waktu: '19.30 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Yayasan Al Maliki',
    deskripsi: 'Rapat koordinasi antara pengurus harian dengan pimpinan pondok dan Yayasan.',
    isUrgentNotif: true,
    sasaran: 'Pimpinan, Yayasan & Pengurus Inti',
  },
  {
    id: 'ALM-GANJIL-33',
    judul: 'Muhafadzoh Semester Ganjil',
    tanggalMulai: '2027-07-08',
    tanggalHijriyah: '3 Safar',
    semester: 'Semester Ganjil',
    waktu: '18.30 - 22.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Pelaksanaan ujian hafalan nadzhom Semester Ganjil.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Penguji',
  },
  {
    id: 'ALM-GANJIL-34',
    judul: 'Rapat Pengurus',
    tanggalMulai: '2027-07-09',
    tanggalHijriyah: '4 Safar',
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Pengurus Pondok',
    deskripsi: 'Rapat koordinasi pengurus di sela pekan ujian Semester Ganjil.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Pengurus Pondok',
  },
  {
    id: 'ALM-GANJIL-35',
    judul: 'Her Muhafadzoh',
    tanggalMulai: '2027-07-10',
    tanggalHijriyah: '7 Safar',
    semester: 'Semester Ganjil',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Ujian perbaikan (Her) Muhafadzoh Semester Ganjil.',
    isUrgentNotif: false,
    sasaran: 'Santri Peserta Her Muhafadzoh',
  },
  {
    id: 'ALM-GANJIL-36',
    judul: 'Koreksian Kitab',
    tanggalMulai: '2027-07-22',
    tanggalHijriyah: '17 Safar',
    semester: 'Semester Ganjil',
    waktu: '19.00 - 22.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Penilaian kelengkapan makna dan catatan kitab kuning Semester Ganjil.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Wali Kelas',
  },
  {
    id: 'ALM-GANJIL-37',
    judul: 'Her Koreksian Kitab',
    tanggalMulai: '2027-07-26',
    tanggalHijriyah: '21 Safar',
    semester: 'Semester Ganjil',
    waktu: '19.00 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Pemeriksaan ulang (Her) koreksian kitab santri Semester Ganjil.',
    isUrgentNotif: false,
    sasaran: 'Santri Peserta Her Koreksian',
  },
  {
    id: 'ALM-GANJIL-38',
    judul: 'Haul Al Maghfurllah KH. Amirin',
    tanggalMulai: '2027-08-04',
    tanggalHijriyah: '1 Rabiul Awal',
    semester: 'Semester Ganjil',
    waktu: '07.00 WIB - Selesai',
    kategori: 'Peringatan',
    lokasi: 'Halaman Utama Ponpes Salaf Al Maliki',
    deskripsi: 'Peringatan Haul Al Maghfurllah KH. Amirin beserta tahlil dan pengajian akbar.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri, Wali Santri, Alumni & Masyarakat',
  },
  {
    id: 'ALM-GANJIL-39',
    judul: 'Rapat Pengurus',
    tanggalMulai: '2027-08-13',
    tanggalHijriyah: '10 Rabiul Awal',
    semester: 'Semester Ganjil',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Pengurus Pondok',
    deskripsi: 'Rapat pengurus persiapan Ujian Semester Ganjil & Peringatan Hari Kemerdekaan.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Pengurus Pondok',
  },
  {
    id: 'ALM-GANJIL-40',
    judul: 'Ujian Semester Ganjil',
    tanggalMulai: '2027-08-14',
    tanggalHijriyah: '11 Rabiul Awal',
    semester: 'Semester Ganjil',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Seluruh Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Hari pertama pelaksanaan Ujian Tulis Semester Ganjil Madrasah Diniyah.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Dewan Pengawas',
  },
  {
    id: 'ALM-GANJIL-41',
    judul: 'Upacara Kemerdekaan',
    tanggalMulai: '2027-08-17',
    tanggalHijriyah: '14 Rabiul Awal',
    semester: 'Semester Ganjil',
    waktu: '07.00 - 09.00 WIB',
    kategori: 'Peringatan',
    lokasi: 'Lapangan Utama Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Upacara peringatan HUT Kemerdekaan RI oleh santri, asatidz, dan pengurus.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri, Asatidz & Pengurus',
  },
  {
    id: 'ALM-GANJIL-42',
    judul: 'Ujian Terakhir & Libur Maulud',
    tanggalMulai: '2027-08-25',
    tanggalHijriyah: '18 Rabiul Awal',
    semester: 'Semester Ganjil',
    waktu: '21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Madrasah Diniyah Ponpes Salaf Al Maliki',
    deskripsi: 'Hari terakhir Ujian Tulis Semester Ganjil dan awal rangkaian libur Maulud Nabi.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Panitia Ujian',
  },
  {
    id: 'ALM-GANJIL-43',
    judul: 'Ujian Baca Kitab',
    tanggalMulai: '2027-09-03',
    tanggalHijriyah: '2 Rabiul Akhir',
    semester: 'Semester Ganjil',
    waktu: '08.00 - 16.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Ujian Madrasah Diniyah',
    deskripsi: 'Pelaksanaan ujian lisan baca kitab kuning Semester Ganjil.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Dewan Penguji',
  },
  {
    id: 'ALM-GANJIL-44',
    judul: 'Libur Maulud',
    tanggalMulai: '2027-09-04',
    tanggalHijriyah: '3 Rabiul Akhir',
    semester: 'Semester Ganjil',
    waktu: 'Seharian',
    kategori: 'Libur',
    lokasi: 'Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Libur peringatan Maulud Nabi Muhammad SAW sebelum memasuki Semester Genap.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Asatidz',
  },

  // ======================== SEMESTER GENAP ========================
  {
    id: 'ALM-GENAP-01',
    judul: 'Mulai Sekolah',
    tanggalMulai: '2027-09-07',
    tanggalHijriyah: '6 Rabiul Akhir',
    semester: 'Semester Genap',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Kegiatan',
    lokasi: 'Gedung Madrasah Diniyah Al Maliki',
    deskripsi: 'Hari pertama masuk sekolah / KBM aktif Semester Genap Madrasah Diniyah.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Asatidz',
  },
  {
    id: 'ALM-GENAP-02',
    judul: 'Rapat Pengurus',
    tanggalMulai: '2027-09-10',
    tanggalHijriyah: '9 Rabiul Akhir',
    semester: 'Semester Genap',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Pengurus Pondok',
    deskripsi: 'Rapat koordinasi pengurus mengawali program kerja Semester Genap.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Pengurus Pondok',
  },
  {
    id: 'ALM-GENAP-03',
    judul: 'Rapat Pengajar Madrasah Silabus & Target Maknai',
    tanggalMulai: '2027-09-16',
    tanggalHijriyah: '15 Rabiul Akhir',
    semester: 'Semester Genap',
    waktu: '19.30 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Ruang Guru Madrasah Diniyah',
    deskripsi: 'Penyelarasan silabus kitab Semester Genap dan penetapan target maknai tiap jenjang.',
    isUrgentNotif: true,
    sasaran: 'Dewan Asatidz & Pengurus Madin',
  },
  {
    id: 'ALM-GENAP-04',
    judul: 'Persiapan Lomba',
    tanggalMulai: '2027-10-02',
    tanggalHijriyah: '1 Jumadil Awal',
    semester: 'Semester Genap',
    waktu: '16.00 WIB - Selesai',
    kategori: 'Kegiatan',
    lokasi: 'Halaman & Aula Pondok',
    deskripsi: 'Persiapan dan latihan lomba-lomba keilmuan serta festival santri.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Panitia Lomba',
  },
  {
    id: 'ALM-GENAP-05',
    judul: 'Rapat Pengurus',
    tanggalMulai: '2027-10-15',
    tanggalHijriyah: '14 Jumadil Awal',
    semester: 'Semester Genap',
    waktu: '20.00 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Kantor Pengurus Pondok',
    deskripsi: 'Rapat teknis pengurus menjelang pembukaan festival hafalan kitab.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Pengurus Pondok',
  },
  {
    id: 'ALM-GENAP-06',
    judul: 'Pembukaan Festival Hafalan Kitab',
    tanggalMulai: '2027-10-16',
    tanggalHijriyah: '15 Jumadil Awal',
    semester: 'Semester Genap',
    waktu: '19.30 WIB - Selesai',
    kategori: 'Kegiatan',
    lokasi: 'Panggung Utama Ponpes Salaf Al Maliki',
    deskripsi: 'Acara pembukaan resmi Festival Hafalan Kitab Kuning dan Nadzhom antar kelas.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri, Asatidz & Tamu Undangan',
  },
  {
    id: 'ALM-GENAP-07',
    judul: 'Ujian Praktek',
    tanggalMulai: '2027-11-25',
    tanggalHijriyah: '26 Jumadil Akhir',
    semester: 'Semester Genap',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas & Masjid Pondok',
    deskripsi: 'Pelaksanaan ujian praktek ibadah, qiroatul kutub, dan amaliyah santri.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Penguji Praktek',
  },
  {
    id: 'ALM-GENAP-08',
    judul: 'Muhafadzoh Akhirusannah',
    tanggalMulai: '2027-12-02',
    tanggalHijriyah: '3 Rajab',
    semester: 'Semester Genap',
    waktu: '18.30 - 22.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Ujian Muhafadzoh Akhirusannah Semester Genap seluruh kelas.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Dewan Penguji',
  },
  {
    id: 'ALM-GENAP-09',
    judul: 'Her Muhafadzoh',
    tanggalMulai: '2027-12-06',
    tanggalHijriyah: '7 Rajab',
    semester: 'Semester Genap',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Ujian perbaikan (Her) Muhafadzoh Semester Genap.',
    isUrgentNotif: false,
    sasaran: 'Santri Peserta Her Muhafadzoh',
  },
  {
    id: 'ALM-GENAP-10',
    judul: 'Koreksian Kitab',
    tanggalMulai: '2027-12-09',
    tanggalHijriyah: '10 Rajab',
    semester: 'Semester Genap',
    waktu: '19.00 - 22.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Pemeriksaan dan penilaian koreksian makna kitab kuning akhir tahun.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Wali Kelas',
  },
  {
    id: 'ALM-GENAP-11',
    judul: 'Her Koreksian',
    tanggalMulai: '2027-12-13',
    tanggalHijriyah: '14 Rajab',
    semester: 'Semester Genap',
    waktu: '19.00 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Perbaikan koreksian kitab bagi santri yang belum memenuhi standar ketuntasan.',
    isUrgentNotif: false,
    sasaran: 'Santri Peserta Her Koreksian',
  },
  {
    id: 'ALM-GENAP-12',
    judul: 'Ujian Semester Genap',
    tanggalMulai: '2027-12-16',
    tanggalHijriyah: '17 Rajab',
    semester: 'Semester Genap',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Seluruh Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Pembukaan Ujian Tulis Semester Genap Akhirusannah.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Dewan Pengawas',
  },
  {
    id: 'ALM-GENAP-13',
    judul: 'Selesai Ujian Semester Genap',
    tanggalMulai: '2027-12-27',
    tanggalHijriyah: '28 Rajab',
    semester: 'Semester Genap',
    waktu: '21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Madrasah Diniyah Ponpes Salaf Al Maliki',
    deskripsi: 'Selesainya seluruh mata ujian tulis Semester Genap.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Panitia Ujian',
  },
  {
    id: 'ALM-GENAP-14',
    judul: 'Ujian Baca Kitab dengan Romo Yai',
    tanggalMulai: '2028-01-01',
    tanggalHijriyah: "4 Sya'ban",
    semester: 'Semester Genap',
    waktu: '08.00 - 16.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ndalem Pengasuh / Aula Utama',
    deskripsi: 'Ujian baca kitab langsung bersama Romo Kyai untuk penilaian akhir kenaikan.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Penguji',
  },
  {
    id: 'ALM-GENAP-15',
    judul: 'Ziarah',
    tanggalMulai: '2028-01-05',
    tanggalHijriyah: "8 Sya'ban",
    semester: 'Semester Genap',
    waktu: '06.00 WIB - Selesai',
    kategori: 'Kegiatan',
    lokasi: 'Makam Masyayikh',
    deskripsi: 'Ziarah bersama keluarga besar Pondok Pesantren Salaf Al Maliki.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Pengurus',
  },
  {
    id: 'ALM-GENAP-16',
    judul: 'Ujian Semester Genap',
    tanggalMulai: '2028-01-07',
    tanggalHijriyah: "10 Sya'ban",
    semester: 'Semester Genap',
    waktu: '18.30 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Lanjutan ujian semester genap sesuai jadwal kalender akademik pondok.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri',
  },
  {
    id: 'ALM-GENAP-17',
    judul: 'Balik ke Pondok & Wajib Pasaran',
    tanggalMulai: '2028-01-08',
    tanggalHijriyah: "30 Sya'ban",
    semester: 'Semester Genap',
    waktu: 'Maksimal 17.00 WIB',
    kategori: 'Kegiatan',
    lokasi: 'Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Santri wajib berada di pondok mengikuti program ngaji kitab pasaran.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri',
  },
  {
    id: 'ALM-GENAP-18',
    judul: 'Rapat Kenaikan Kelas & Kelulusan',
    tanggalMulai: '2028-01-09',
    tanggalHijriyah: "12 Sya'ban",
    semester: 'Semester Genap',
    waktu: '19.30 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Aula / Ruang Rapat Madrasah',
    deskripsi: 'Rapat evaluasi nilai 5 barometer untuk menentukan kenaikan kelas dan kelulusan.',
    isUrgentNotif: true,
    sasaran: 'Wali Kelas, Dewan Asatidz & Pengurus',
  },
  {
    id: 'ALM-GENAP-19',
    judul: 'Koreksian Kitab Semester Genap',
    tanggalMulai: '2028-01-10',
    tanggalHijriyah: "2 Sya'ban",
    semester: 'Semester Genap',
    waktu: '19.00 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Koreksian kelengkapan makna kitab akhir semester genap.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Wali Kelas',
  },
  {
    id: 'ALM-GENAP-20',
    judul: 'Her Koreksian & Selesai Ujian',
    tanggalMulai: '2028-01-12',
    tanggalHijriyah: "4/15 Sya'ban",
    semester: 'Semester Genap',
    waktu: '19.00 - 21.30 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Kelas Madrasah Diniyah',
    deskripsi: 'Her koreksian kitab sekaligus penutupan seluruh agenda ujian.',
    isUrgentNotif: false,
    sasaran: 'Santri Peserta Her & Panitia Ujian',
  },
  {
    id: 'ALM-GENAP-21',
    judul: 'Ujian Baca Kitab',
    tanggalMulai: '2028-01-16',
    tanggalHijriyah: "8 Sya'ban",
    semester: 'Semester Genap',
    waktu: '08.00 - 16.00 WIB',
    kategori: 'Ujian',
    lokasi: 'Ruang Ujian Madrasah Diniyah',
    deskripsi: 'Pelaksanaan ujian baca kitab lisan akhir Semester Genap.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri & Dewan Penguji',
  },
  {
    id: 'ALM-GENAP-22',
    judul: 'Sekolah Terakhir',
    tanggalMulai: '2028-01-19',
    tanggalHijriyah: "11 Sya'ban",
    semester: 'Semester Genap',
    waktu: '18.30 - 21.00 WIB',
    kategori: 'Kegiatan',
    lokasi: 'Gedung Madrasah Diniyah',
    deskripsi: 'Hari efektif pembelajaran terakhir Madrasah Diniyah pada tahun ajaran berjalan.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri & Asatidz',
  },
  {
    id: 'ALM-GENAP-23',
    judul: 'Sidang Kenaikan Kelas',
    tanggalMulai: '2028-01-20',
    tanggalHijriyah: "12 Sya'ban",
    semester: 'Semester Genap',
    waktu: '19.30 WIB - Selesai',
    kategori: 'Rapat',
    lokasi: 'Aula Utama Pondok',
    deskripsi: 'Sidang pleno penetapan keputusan resmi kenaikan kelas santri 1 Tsanawiyah - 3 Aliyah.',
    isUrgentNotif: true,
    sasaran: 'Pengasuh, Pengurus & Wali Kelas',
  },
  {
    id: 'ALM-GENAP-24',
    judul: 'Pembagian Raport',
    tanggalMulai: '2028-01-21',
    tanggalHijriyah: "13 Sya'ban",
    semester: 'Semester Genap',
    waktu: '08.00 - 13.00 WIB',
    kategori: 'Kegiatan',
    lokasi: 'Ruang Kelas Masing-Masing',
    deskripsi: 'Penyerahan Raport Bahasa Arab resmi Madrasah Diniyah kepada santri dan wali santri.',
    isUrgentNotif: true,
    sasaran: 'Seluruh Santri, Wali Kelas & Wali Santri',
  },
  {
    id: 'ALM-GENAP-25',
    judul: 'Libur',
    tanggalMulai: '2028-01-23',
    tanggalHijriyah: "15 Sya'ban",
    semester: 'Semester Genap',
    waktu: 'Seharian',
    kategori: 'Libur',
    lokasi: 'Pondok Pesantren Salaf Al Maliki',
    deskripsi: 'Awal masa libur akhirusannah Pondok Pesantren Salaf Al Maliki.',
    isUrgentNotif: false,
    sasaran: 'Seluruh Santri',
  },
];

// ============================================================================
// MERGE & SORT HELPER
// ============================================================================
export function sortKalenderEvents(events: KalenderAkademikEvent[]): KalenderAkademikEvent[] {
  return [...events].sort((a, b) => {
    const da = (a.tanggalMulai || '').localeCompare(b.tanggalMulai || '');
    if (da !== 0) return da;
    return (a.judul || '').localeCompare(b.judul || '');
  });
}

export function mergeWithOfficialAlMalikiEvents(
  existing: KalenderAkademikEvent[]
): KalenderAkademikEvent[] {
  const map = new Map<string, KalenderAkademikEvent>();
  existing.forEach((ev) => {
    if (ev && ev.id) map.set(ev.id, ev);
  });
  OFFICIAL_ALMALIKI_KALENDER_EVENTS.forEach((official) => {
    if (!map.has(official.id)) {
      map.set(official.id, official);
    }
  });
  return sortKalenderEvents(Array.from(map.values()));
}

export function inferSemesterFromEvent(evt: KalenderAkademikEvent): 'Semester Ganjil' | 'Semester Genap' {
  if (evt.semester) return evt.semester;
  if (evt.id?.startsWith('ALM-GENAP-')) return 'Semester Genap';
  if (evt.id?.startsWith('ALM-GANJIL-')) return 'Semester Ganjil';
  const month = Number((evt.tanggalMulai || '').slice(5, 7));
  if (month >= 9 && month <= 11) return 'Semester Genap';
  return 'Semester Ganjil';
}

export function eventMatchesIsoDate(evt: KalenderAkademikEvent, isoDate: string): boolean {
  if (!evt.tanggalMulai || !isoDate) return false;
  const start = evt.tanggalMulai.slice(0, 10);
  const end = (evt.tanggalSelesai || evt.tanggalMulai).slice(0, 10);
  return isoDate >= start && isoDate <= end;
}

// ============================================================================
// SUPABASE SYNC (madin_kalender_akademik opsional + madin_jadwal key 'kalender')
// ============================================================================
function mapDirectRowToEvent(row: any): KalenderAkademikEvent | null {
  if (!row || typeof row !== 'object') return null;
  if (Array.isArray(row.payload)) return null;
  const id = String(row.id || '').trim();
  const judul = String(row.judul || row.nama_kegiatan || '').trim();
  const tanggalMulai = String(row.tanggal_mulai || row.tanggalMulai || '').trim();
  if (!id || !judul || !tanggalMulai) return null;
  return {
    id,
    judul,
    tanggalMulai,
    tanggalSelesai: row.tanggal_selesai || row.tanggalSelesai || undefined,
    tanggalHijriyah: row.tanggal_hijriyah || row.tanggalHijriyah || undefined,
    semester: row.semester || undefined,
    waktu: row.waktu || undefined,
    kategori: row.kategori || 'Kegiatan',
    lokasi: row.lokasi || 'Pondok Pesantren Salaf Al Maliki',
    deskripsi: row.deskripsi || '',
    isUrgentNotif: Boolean(row.is_urgent_notif ?? row.isUrgentNotif ?? false),
    sasaran: row.sasaran || undefined,
  };
}

export async function saveKalenderToAllSupabaseStores(
  events: KalenderAkademikEvent[]
): Promise<{ success: boolean; syncedDirectTable: boolean }> {
  const sorted = sortKalenderEvents(events);
  try {
    localStorage.setItem(KALENDER_LOCAL_STORAGE_KEY, JSON.stringify(sorted));
  } catch {}

  let syncedDirectTable = false;
  if (supabase && isSupabaseConfigured()) {
    try {
      const rows = sorted.map((ev) => ({
        id: ev.id,
        judul: ev.judul,
        tanggal_mulai: ev.tanggalMulai,
        tanggal_selesai: ev.tanggalSelesai || null,
        tanggal_hijriyah: ev.tanggalHijriyah || formatHijriDayMonth(ev.tanggalMulai),
        semester: inferSemesterFromEvent(ev),
        waktu: ev.waktu || '',
        kategori: ev.kategori,
        lokasi: ev.lokasi,
        deskripsi: ev.deskripsi,
        is_urgent_notif: Boolean(ev.isUrgentNotif),
        sasaran: ev.sasaran || '',
        updated_at: new Date().toISOString(),
      }));
      const { error } = await supabase
        .from(MADIN_KALENDER_TABLE)
        .upsert(rows, { onConflict: 'id' });
      if (!error) {
        syncedDirectTable = true;
      } else {
        const { error: errJsonb } = await supabase.from(MADIN_KALENDER_TABLE).upsert(
          [
            {
              id: 'kalender',
              collection_key: 'kalender',
              payload: sorted,
              total_records: sorted.length,
              updated_at: new Date().toISOString(),
            },
          ],
          { onConflict: 'id' }
        );
        if (!errJsonb) {
          syncedDirectTable = true;
        }
      }
    } catch {
      // Tabel madin_kalender_akademik opsional; fallback penuh ke madin_jadwal ('kalender')
    }
  }

  const masterSaved = await saveMasterDataToSupabase('kalender', sorted);
  return {
    success: masterSaved || syncedDirectTable || !isSupabaseConfigured(),
    syncedDirectTable,
  };
}

export async function deleteKalenderRowFromDirectTable(id: string): Promise<void> {
  if (!supabase || !isSupabaseConfigured() || !id) return;
  try {
    await supabase.from(MADIN_KALENDER_TABLE).delete().eq('id', id);
  } catch {}
}

export async function loadKalenderFromAllSupabaseStores(): Promise<KalenderAkademikEvent[] | null> {
  if (supabase && isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.from(MADIN_KALENDER_TABLE).select('*');
      if (!error && Array.isArray(data) && data.length > 0) {
        const jsonbRow = data.find((r: any) => Array.isArray(r?.payload));
        if (jsonbRow && jsonbRow.payload.length > 0) {
          return sortKalenderEvents(jsonbRow.payload);
        }
        const directRows = data
          .map(mapDirectRowToEvent)
          .filter((x): x is KalenderAkademikEvent => Boolean(x));
        if (directRows.length > 0) {
          return sortKalenderEvents(directRows);
        }
      }
    } catch {}
  }

  const master = await loadMasterDataFromSupabase<KalenderAkademikEvent[]>('kalender');
  if (Array.isArray(master) && master.length > 0) {
    return sortKalenderEvents(master);
  }
  return null;
}

export function subscribeKalenderFromAllSupabaseStores(
  onUpdate: (events: KalenderAkademikEvent[]) => void
): () => void {
  const unsubMaster = subscribeMasterDataFromSupabase<KalenderAkademikEvent[]>(
    'kalender',
    (data) => {
      if (Array.isArray(data)) {
        onUpdate(sortKalenderEvents(data));
      }
    }
  );

  let directChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
  if (supabase && isSupabaseConfigured()) {
    try {
      directChannel = supabase
        .channel(`madin_kalender_akademik_${Date.now()}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: MADIN_KALENDER_TABLE },
          async () => {
            const latest = await loadKalenderFromAllSupabaseStores();
            if (latest) onUpdate(latest);
          }
        )
        .subscribe();
    } catch {
      directChannel = null;
    }
  }

  return () => {
    unsubMaster();
    if (directChannel && supabase) {
      supabase.removeChannel(directChannel).catch(() => {});
    }
  };
}

// ============================================================================
// SYSTEM / MOBILE WINDOW NOTIFICATION ENGINE (BERLOGO RESMI AL MALIKI)
// ============================================================================
export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermissionStatus(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export function getKalenderNotifEnabled(): boolean {
  try {
    const raw = localStorage.getItem(KALENDER_NOTIF_ENABLED_KEY);
    if (raw === null) {
      return getNotificationPermissionStatus() === 'granted';
    }
    return raw === 'true';
  } catch {
    return false;
  }
}

export function setKalenderNotifEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(KALENDER_NOTIF_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {}
}

export async function requestKalenderNotificationPermission(): Promise<{
  permission: NotificationPermission | 'unsupported';
  granted: boolean;
}> {
  if (!isNotificationSupported()) {
    return { permission: 'unsupported', granted: false };
  }
  try {
    const permission = await Notification.requestPermission();
    const granted = permission === 'granted';
    setKalenderNotifEnabled(granted);
    return { permission, granted };
  } catch {
    return { permission: Notification.permission, granted: Notification.permission === 'granted' };
  }
}

async function getActiveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    let regs = await navigator.serviceWorker.getRegistrations();
    if (!regs || regs.length === 0) {
      try {
        const created = await navigator.serviceWorker.register('/notif-sw.js', { scope: '/' });
        regs = [created];
      } catch {
        return null;
      }
    }
    const readyPromise = navigator.serviceWorker.ready;
    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500));
    const reg = await Promise.race([readyPromise, timeoutPromise]);
    return reg || regs[0] || null;
  } catch {
    return null;
  }
}

export async function sendKalenderSystemNotification(params: {
  title: string;
  body: string;
  tag?: string;
}): Promise<{ delivered: boolean; via: 'service-worker' | 'window-notification' | 'blocked'; reason?: string }> {
  if (!isNotificationSupported()) {
    return { delivered: false, via: 'blocked', reason: 'Browser tidak mendukung System Notification.' };
  }
  if (Notification.permission !== 'granted') {
    return {
      delivered: false,
      via: 'blocked',
      reason: 'Izin notifikasi belum diberikan. Klik "Aktifkan Notifikasi HP" terlebih dahulu.',
    };
  }

  const notifOptions: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body: params.body,
    icon: OFFICIAL_NOTIF_LOGO_URL,
    badge: OFFICIAL_NOTIF_LOGO_URL,
    tag: params.tag || `almaliki-kalender-${Date.now()}`,
    renotify: true,
    vibrate: [200, 100, 200],
    requireInteraction: false,
  };

  try {
    const swReg = await getActiveServiceWorkerRegistration();
    if (swReg && typeof swReg.showNotification === 'function') {
      await swReg.showNotification(params.title, notifOptions);
      return { delivered: true, via: 'service-worker' };
    }
  } catch {
    // Fallback langsung ke constructor Notification standar
  }

  try {
    new Notification(params.title, notifOptions);
    return { delivered: true, via: 'window-notification' };
  } catch (err: any) {
    return {
      delivered: false,
      via: 'blocked',
      reason: err?.message || 'Gagal menampilkan notifikasi sistem.',
    };
  }
}

export async function checkAndTriggerUpcomingAgendaNotifications(
  events: KalenderAkademikEvent[]
): Promise<number> {
  if (!isNotificationSupported()) return 0;
  if (Notification.permission !== 'granted') return 0;
  if (!getKalenderNotifEnabled()) return 0;
  if (!Array.isArray(events) || events.length === 0) return 0;

  const now = new Date();
  const todayIso = toLocalIsoDate(now);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0);
  const tomorrowIso = toLocalIsoDate(tomorrow);

  let sentLog: Record<string, string> = {};
  try {
    const raw = localStorage.getItem(KALENDER_NOTIF_SENT_LOG_KEY);
    if (raw) sentLog = JSON.parse(raw);
  } catch {
    sentLog = {};
  }

  const upcomingMatches: Array<{ evt: KalenderAkademikEvent; dayLabel: 'HARI INI' | 'BESOK (H-1)'; key: string }> = [];

  for (const evt of events) {
    if (!evt.tanggalMulai) continue;
    const isToday = eventMatchesIsoDate(evt, todayIso);
    const isTomorrow = !isToday && evt.tanggalMulai.slice(0, 10) === tomorrowIso;
    if (isToday || isTomorrow) {
      const key = `${todayIso}__${evt.id}__${isToday ? 'H0' : 'H1'}`;
      if (!sentLog[key]) {
        upcomingMatches.push({
          evt,
          dayLabel: isToday ? 'HARI INI' : 'BESOK (H-1)',
          key,
        });
      }
    }
  }

  if (upcomingMatches.length === 0) return 0;

  let deliveredCount = 0;
  for (const item of upcomingMatches.slice(0, 3)) {
    const hijri = item.evt.tanggalHijriyah || formatHijriDayMonth(item.evt.tanggalMulai);
    const masehi = formatMasehiShort(item.evt.tanggalMulai);
    const res = await sendKalenderSystemNotification({
      title: `Agenda Ponpes Al Maliki • ${item.dayLabel}`,
      body: `${item.evt.judul}\n${masehi} (${hijri})${item.evt.waktu ? ` • ${item.evt.waktu}` : ''}`,
      tag: `almaliki-${item.key}`,
    });
    if (res.delivered) {
      sentLog[item.key] = new Date().toISOString();
      deliveredCount += 1;
    }
  }

  try {
    localStorage.setItem(KALENDER_NOTIF_SENT_LOG_KEY, JSON.stringify(sentLog));
  } catch {}

  return deliveredCount;
}
