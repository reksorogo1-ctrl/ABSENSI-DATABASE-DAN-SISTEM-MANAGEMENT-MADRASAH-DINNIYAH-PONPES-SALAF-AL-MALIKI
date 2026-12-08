export type StatusSantri = 'Aktif' | 'Naik Kelas' | 'Tetap di Kelas' | 'Lulus' | 'Mutasi / Keluar';

export interface RiwayatKelasItem {
  tahunAjaran: string; // contoh: "2025/2026", "2026/2027"
  kelas: string; // contoh: "1 TSANAWIYAH", "2 TSANAWIYAH"
  status: StatusSantri | string; // "Naik Kelas", "Tetap di Kelas", "Lulus", "Mutasi / Keluar", "Aktif"
  tanggalProses: string; // Tanggal pemrosesan sistem
  keterangan?: string; // Deskripsi kenaikan / kelulusan
  catatanManual?: string; // Catatan khusus dari admin
}

export interface Santri {
  id: string; // NIS / ID Santri - UNIK & TETAP SAMA SEPANJANG PENDIDIKAN
  nama: string;
  kelas: string;
  kamar: string;
  alamat: string;
  foto: string;
  fotoThumbnail?: string; // Lightweight WebP/JPEG thumbnail (~10KB) untuk rendering super cepat
  fotoStoragePath?: string; // Path referensi di Cloud / Object Storage 5 TB
  fotoSizeBytes?: number; // Ukuran file asli dalam byte
  password?: string; // Password login wali santri (default: NIS / id)
  pin?: string; // PIN 6 digit unik untuk login cepat Walisantri
  namaOrangTua?: string; // Nama Orang Tua / Wali
  namaWaliKelas?: string; // Nama Wali Kelas
  noWaWaliKelas?: string; // No WA Wali Kelas (contoh: 628123456789)
  saldoUangSaku?: number; // Saldo terkini tabungan uang saku santri
  statusSantri?: StatusSantri; // Status akademik santri
  jenisKelamin?: 'Putra' | 'Putri'; // Putra atau Putri
  angkatan?: string; // e.g. "Angkatan 2024", "Angkatan 2025", "Angkatan 2026"
  tahunAjaran?: string; // Tahun ajaran santri
  kategoriMhf?: 'JAYYID' | 'MUTAWASIT' | 'RODI'; // Kategori penilaian muhafadzoh
  tahunMasuk?: string; // Tahun pertama masuk (misal: "2024/2025")
  tahunAjaranAktif?: string; // Tahun ajaran saat ini
  riwayatKelas?: RiwayatKelasItem[]; // RIWAYAT LENGKAP: TAHUN AJARAN → KELAS → STATUS SANTRI

  // Kolom Nilai Ujian Terkoneksi ke Wali Santri
  nilaiKoreksianKitab?: number | string; // Nilai koreksian kitab (contoh: 90)
  predikatKoreksianKitab?: string; // contoh: Mumtaz (Makna Gandul Sah & Lengkap)
  nilaiMuhafadzoh?: number | string; // Nilai ujian muhafadzoh nadzhom (contoh: 95)
  predikatMuhafadzoh?: string; // contoh: Mumtaz (Lancar 250 Bait Nadzhom)
  nilaiBacaKitab?: number | string; // Nilai ujian baca kitab (contoh: 88)
  predikatBacaKitab?: string; // contoh: Jayyid Jiddan (Fashih & Paham Tarkib)
  catatanUjianKitab?: string; // Catatan evaluasi ustadz penguji
  ustadzPengujiKitab?: string; // Nama ustadz penguji
  tanggalUjianKitab?: string; // Tanggal pelaksanaan ujian
  kitabMuhafadzoh?: string;
  catatanMuhafadzoh?: string;
  kitabBaca?: string;
  kitabKoreksian?: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  ttl?: string;
  nomorPesertaUjian?: string;
}

// Skema Objek Metadata Cloud Storage Skala Besar (Hingga ±5 TB)
export interface StorageObjectMetadata {
  id: string;
  name: string;
  storagePath: string; // e.g. "photos/santri/S-1001.webp" atau "videos/intro.mp4"
  downloadUrl: string;
  thumbnailUrl?: string; // Versi kompresi ringan untuk list view
  sizeBytes: number;
  mimeType: string;
  category: 'foto' | 'video' | 'dokumen' | 'backup' | 'sistem';
  uploadedAt: string;
  uploader?: string;
  checksum?: string;
  isCloudSynced: boolean;
  metadata?: Record<string, any>;
}

// Metrik Monitoring Kapasitas Penyimpanan Cloud Storage 5 TB
export interface StorageMetrics {
  totalCapacityBytes: number; // 5 TB = 5,497,558,138,880 bytes
  usedBytes: number;
  availableBytes: number;
  totalFiles: number;
  categoryBreakdown: {
    foto: number;
    video: number;
    dokumen: number;
    backup: number;
    sistem: number;
  };
  lastUpdated: string;
  compressionSavedBytes: number;
  bandwidthServedBytes: number;
}

// Tipe Hasil Query Terpaginasi (Hanya memuat data yang sedang dibutuhkan)
export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// Task Antrean Background Processing (Upload besar, Export chunked, Backup)
export interface BackgroundTask {
  id: string;
  title: string;
  type: 'upload' | 'export' | 'backup' | 'compression' | 'cleanup';
  status: 'idle' | 'running' | 'completed' | 'failed' | 'paused';
  progress: number; // 0 - 100
  bytesTransferred?: number;
  totalBytes?: number;
  speedKBps?: number;
  errorMessage?: string;
  startedAt: string;
  completedAt?: string;
}

export interface Pengurus {
  id: string; // e.g. "PNG-001"
  nama: string; // Nama pengurus (digunakan untuk login)
  password: string; // Password login pengurus (dapat diedit via Option Panel)
  pin?: string; // PIN 6 digit pengurus untuk login cepat
  jabatan: string; // contoh: "Ketua Pengurus / Lurah Pondok", "Kamtib & Keamanan", "Kasi Pendidikan Madrasah", "Bendahara Pondok"
  kelasBimbingan?: string; // contoh: "1 TSANAWIYAH"
  mapel?: string; // contoh: "Nahwu & Shorof"
  noWa: string;
  noHp?: string;
  foto?: string;
  foto_url?: string;
  avatar_url?: string;
  email?: string;
  divisi?: string;
  alamat?: string;
  masaKhidmah?: string;
  catatan?: string;
  tugasUtama?: string;
}

export interface KalenderAkademikEvent {
  id: string;
  judul: string;
  tanggalMulai: string; // YYYY-MM-DD
  tanggalSelesai?: string;
  tanggalHijriyah?: string; // contoh: "2 Rajab" atau "2 Rajab 1448 H"
  semester?: 'Semester Ganjil' | 'Semester Genap';
  waktu?: string; // contoh: "19.30 WIB - Selesai"
  kategori: 'Rapat' | 'Ujian' | 'Libur' | 'Pengajian' | 'Kegiatan' | 'Peringatan';
  lokasi: string;
  deskripsi: string;
  isUrgentNotif?: boolean; // Memicu notifikasi penting langsung di Dashboard Utama Pengurus
  sasaran?: string; // contoh: "Seluruh Pengurus & Asatidz", "Santri Tsanawiyah"
}

export interface UjianSantriRecord {
  id: string;
  idSantri: string;
  namaSantri?: string;
  kelas: string;
  semester: string; // contoh: "Semester Ganjil 2026/2027"
  tanggal: string;

  // 1. Nilai Koreksian Kitab
  nilaiKoreksianKitab: number;
  predikatKoreksianKitab: string;
  kitabKoreksian?: string;
  catatanKoreksianKitab?: string;

  // 2. Nilai Muhafadzoh
  nilaiMuhafadzoh: number;
  predikatMuhafadzoh: string;
  kitabMuhafadzoh?: string;
  catatanMuhafadzoh?: string;

  // 3. Nilai Baca Kitab
  nilaiBacaKitab: number;
  predikatBacaKitab: string;
  kitabBaca?: string;
  catatanBacaKitab?: string;

  ustadzPenguji: string;
}

export interface SyahriyahRecord {
  id: string;
  idSantri: string;
  namaSantri?: string;
  bulan: string; // e.g. "Juli 2026", "Agustus 2026", "September 2026"
  nominal: number;
  tanggalBayar: string;
  status: 'Lunas' | 'Menunggak' | 'Belum Bayar';
  keterangan?: string;
}

export interface UangSakuRecord {
  id: string;
  idSantri: string;
  namaSantri?: string;
  tanggal: string;
  tipe: 'Masuk' | 'Keluar';
  nominal: number;
  keterangan: string;
  saldoSetelah: number;
}

export interface KurikulumKitabRecord {
  id: string;
  kelas: string; // Angkatan / Kelas
  mapel: string; // Fan Ilmu
  kitab: string; // Kitab yang digunakan
  muallif: string; // Pengarang / Muallif
  targetSemester: string; // Target materi semester
  ustadzPengampu?: string;
}

export interface AbsensiSantriRecord {
  recordId?: string;
  tanggal: string;
  idSantri: string;
  nama: string;
  kelas: string;
  status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpha';
  keterangan: string;
  waktu?: string;
  waktuPencatatan?: string;
  waktuRevisi?: string;
  revisiBy?: string;
  sumber?: string;
}

export interface AbsensiGuruRecord {
  id?: string;
  recordId?: string;
  absensiId?: string;
  jadwalId?: string;
  ustadzTerjadwalId?: string;
  ustadzTerjadwalNama?: string;
  ustadzAktualId?: string;
  ustadzAktualNama?: string;
  tipeAbsensi?: 'Normal' | 'Pengganti' | 'Izin';
  tanggal: string;
  nama: string; // compatibility with ustadzAktualNama or ustadzTerjadwalNama
  mapel: string;
  kelas: string;
  status: 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit' | 'Alpha' | 'Alfa' | 'Badal';
  catatan: string;
  hari: string;
  jamKe: number | string;
  jamJadwal?: string;
  jamAbsen?: string;
  waktu: string;
  latitude?: number;
  longitude?: number;
  akurasiGps?: number;
  jarak?: number;
  zona?: string;
  alasanPenggantian?: string;
  statusPersetujuan?: 'Disetujui' | 'Menunggu' | 'Ditolak' | 'Langsung';
  timestampServer?: string;
  ustadzPengganti?: string;
  badalUntukNama?: string;
  alasanIzin?: string;
  waktuPencatatan?: string;
  waktuRevisi?: string;
  revisiBy?: string;
  sumber?: string;
}

export interface PenggantiUstadzRequest {
  id: string;
  jadwalId: string;
  tanggal: string;
  hari: string;
  jamKe: number | string;
  jamJadwal: string;
  kelas: string;
  mapel: string;
  ustadzTerjadwal: string;
  ustadzPengganti: string;
  alasan: string;
  status: 'Menunggu' | 'Disetujui' | 'Ditolak';
  diajukanOleh: string;
  disetujuiOleh?: string;
  catatanAdmin?: string;
  createdAt: string;
}

export interface IzinMengajarRequest {
  id: string;
  idPengurus?: string;
  namaUstadz: string;
  tanggal: string; // YYYY-MM-DD
  hari?: string;
  mapel: string;
  kelas: string;
  jamKe?: number | string;
  jamJadwal?: string;
  jadwalId?: string;
  alasan: string;
  jenisIzin?: 'Izin' | 'Sakit';
  ustadzPengganti?: string;
  status: 'Menunggu' | 'Disetujui' | 'Ditolak';
  catatanAdmin?: string;
  createdAt: string;
}

export interface JadwalPelajaran {
  id?: string;
  kelas: string;
  hari: string;
  jamKe: number;
  waktu: string;
  mapel: string;
  nama: string;
  tingkatan?: string;
  ustadz?: string; // alias for nama ustadz
  ustadzId?: string;
  status?: string;
  keterangan?: string;
}

export interface GuruPengajar {
  id?: string;
  kelas: string;
  nama: string;
  mapel: string;
  foto?: string;
  foto_url?: string;
  avatar_url?: string;
  kitab?: string;
  noWa?: string;
  keterangan?: string;
  jabatan?: string;
  tugasUtama?: string;
}

export interface SilabusMemaknaiRecord {
  id: string;
  namaKitab: string;
  kelas: string; // 1 TSANAWIYAH, 2 TSANAWIYAH, 3 TSANAWIYAH, 1 ALIYAH, 2 ALIYAH, 3 ALIYAH
  tingkatan: 'Tsanawiyah' | 'Aliyah';
  semester?: 'Semester 1' | 'Semester 2' | string;
  mulai: string; // Materi Awal Memaknai (Bukan tanggal, misal: "Fasal 1: Bab Muqaddimah & Kalam", "Hal. 1 - 15")
  batasAkhir: string; // Batas Akhir Target Khatam (Bukan tanggal, misal: "Bab Tawabi' & I'rab Asma'", "Hal. 120 (Khatam)")
  materiSaatIni?: string; // Materi / Halaman / Bab yang sedang dimaknai saat ini
  ustadzPengampu: string;
  targetMateri?: string;
  status?: 'Sesuai Target' | 'Belum Tercapai / Tertinggal' | 'Khatam / Tercapai' | 'Sedang Berjalan' | string; // Status target & pencocokan sesuai materi
  keterangan?: string;
  jadwalId?: string;
  hariJadwal?: string;
  jamJadwal?: string;
}

export interface WaliKelas {
  kelas: string;
  waliKelas: string;
  namaWaliKelas?: string;
  noWa?: string;
  ttdUrl?: string;
  updatedAt?: string;
}

export interface MasterWaliKelasRecord {
  kelas: KelasMadrasah;
  namaWaliKelas: string;
  noWa: string;
  ttdUrl: string;
  updatedAt?: string;
}

export interface NadzhomRecord {
  idRow?: number;
  idSantri: string;
  nama: string;
  kitab: string;
  bait: number;
  tanggal: string;
  nilai: string;
  kelas?: string;
  catatan?: string;
  targetBait?: number;
}

export interface NilaiUjianRecord {
  idRow?: number;
  idSantri: string;
  nama: string;
  kelas: string;
  pelajaran: string;
  nilai: number;
  semester: string;
}

export interface AppSettings {
  nama_pondok: string;
  nama_madrasah: string;
  nama_pesantren?: string;
  judul_aplikasi: string;
  login_subtitle: string;
  logo_pondok: string;
  logo_madrasah: string;
  background_url?: string;
  password_admin?: string;
  pin_admin?: string; // PIN 6 digit untuk login Admin
  email_admin?: string;
  email_pesantren?: string;
  password_option_panel?: string;
  tahun_ajaran?: string; // Tahun ajaran aktif, contoh: "2026/2027" atau "1447/1448 H"
  daftar_tahun_ajaran?: string[]; // Daftar tahun ajaran yang dapat diedit di Option Panel
  daftar_nadzhom?: string[]; // Daftar nama kitab nadzhom yang dapat diedit di Option Panel
  semester_aktif?: string; // Semester aktif, contoh: "Semester Ganjil" / "Semester Genap"
  intro_video_url?: string; // URL video intro opening yang dapat diedit di Option Panel
  intro_video_name?: string; // Nama judul berkas video intro
  intro_video_type?: 'file' | 'url' | 'default' | 'indexeddb'; // Tipe sumber video intro
  intro_duration_seconds?: number; // Durasi putar otomatis intro (detik, 0 = loop tak terbatas)
  intro_ambient_audio?: boolean; // Aktifkan audio ambient islami syahdu

  // Pengaturan Teks Website Menyeluruh (Bisa diatur semua di Option Panel)
  header_title?: string;
  header_subtitle?: string;
  portal_title?: string;
  portal_subtitle?: string;
  announcement_text?: string;
  text_absensi_santri_title?: string;
  text_absensi_guru_title?: string;
  text_jadwal_title?: string;
  text_santri_title?: string;
  text_guru_title?: string;

  // Slot Berita Terkini & Running Text Caption Bergerak Sendiri
  berita_id?: string;
  berita_updated_at?: string;
  berita_image_url?: string;
  berita_title?: string;
  berita_deskripsi?: string;
  running_text_caption?: string;

  // Notifikasi Keterlambatan Pembayaran Syahriyah (Diatur via Option Panel)
  notif_keterlambatan_syahriyah?: string;

  // Kustomisasi teks tombol & warna tombol terpusat di Option Panel
  btn_hadir_semua_text?: string;
  btn_hadir_semua_color?: string; // hex atau class color
  btn_simpan_absensi_santri_text?: string;
  btn_simpan_absensi_santri_color?: string;
  btn_simpan_guru_text?: string;
  btn_simpan_guru_color?: string;
  btn_sync_sheets_text?: string;
  btn_sync_sheets_color?: string;
  btn_reset_dashboard_text?: string;
  btn_reset_dashboard_color?: string;
  btn_reset_harian_text?: string;
  btn_reset_harian_color?: string;

  // Pengaturan Jam Presensi Otomatis Ustadz/Ustadzah (Tsanawiyah & Aliyah)
  jam_tsanawiyah_1_mulai?: string; // Default: '08:00'
  jam_tsanawiyah_1_batas_hadir?: string; // Default: '08:30' (setelah ini otomatis Terlambat)
  jam_tsanawiyah_1_selesai?: string; // Default: '09:30' (setelah ini tombol non-aktif)
  jam_tsanawiyah_2_mulai?: string; // Default: '09:45'
  jam_tsanawiyah_2_batas_hadir?: string; // Default: '10:15' (setelah ini otomatis Terlambat)
  jam_tsanawiyah_2_selesai?: string; // Default: '11:45' (setelah ini tombol non-aktif)

  jam_aliyah_1_mulai?: string; // Default: '19:00'
  jam_aliyah_1_batas_hadir?: string; // Default: '19:30' (setelah ini otomatis Terlambat)
  jam_aliyah_1_selesai?: string; // Default: '20:45' (setelah ini tombol/barcode non-aktif)
  jam_aliyah_2_mulai?: string; // Default: '21:00'
  jam_aliyah_2_batas_hadir?: string; // Default: '21:30' (setelah ini otomatis Terlambat)
  jam_aliyah_2_selesai?: string; // Default: '22:30' (setelah ini tombol/barcode non-aktif)
  bypass_jam_presensi_testing?: boolean; // Mode pengujian jam presensi bebas

  // Pengaturan Rentang Jam Pelajaran 1 & 2 Terpadu untuk Scan QR Kelas (Legacy fallback)
  qr_jam_1_mulai?: string;
  qr_jam_1_selesai?: string;
  qr_jam_2_mulai?: string;
  qr_jam_2_selesai?: string;

  // Konfigurasi Jam Mengajar & Batas Scan QR Terpisah Tsanawiyah vs Aliyah (Sync Real-Time Supabase)
  qr_tsanawiyah_1_scan_mulai?: string; // Default: '08:00'
  qr_tsanawiyah_1_tepat_akhir?: string; // Default: '08:15'
  qr_tsanawiyah_1_kbm_mulai?: string; // Default: '08:30'
  qr_tsanawiyah_1_kbm_selesai?: string; // Default: '09:45'
  qr_tsanawiyah_2_scan_mulai?: string; // Default: '09:45'
  qr_tsanawiyah_2_tepat_akhir?: string; // Default: '10:15'
  qr_tsanawiyah_2_kbm_mulai?: string; // Default: '10:15'
  qr_tsanawiyah_2_kbm_selesai?: string; // Default: '11:30'

  qr_aliyah_1_scan_mulai?: string; // Default: '19:00'
  qr_aliyah_1_tepat_akhir?: string; // Default: '19:15'
  qr_aliyah_1_kbm_mulai?: string; // Default: '19:30'
  qr_aliyah_1_kbm_selesai?: string; // Default: '21:00'
  qr_aliyah_2_scan_mulai?: string; // Default: '21:00'
  qr_aliyah_2_tepat_akhir?: string; // Default: '21:30'
  qr_aliyah_2_kbm_mulai?: string; // Default: '21:30'
  qr_aliyah_2_kbm_selesai?: string; // Default: '23:00'

  // Pengaturan Media Sosial & Kontak Pesantren (Dapat diinput manual di Option Panel)
  link_instagram?: string; // Link URL Instagram resmi (misal: https://instagram.com/pesantrensalafalmaliki)
  link_tiktok?: string; // Link URL TikTok resmi (misal: https://tiktok.com/@pesantrensalafalmaliki)
  link_youtube?: string; // Link URL YouTube resmi (misal: https://youtube.com/@salafalmaliki)
  link_wa?: string; // Link URL WhatsApp atau nomor WhatsApp resmi

  // Pengaturan Geofencing & Google Maps Terintegrasi
  geofencing_enabled?: boolean; // Status Geofencing Aktif / Nonaktif
  geofencing_locked?: boolean; // Status Kunci Koordinat Lokasi Geofencing
  geofencing_zone_name?: string; // Nama Zona (misal: "Kompleks Pondok Pesantren & Madrasah Diniyah")
  geofencing_latitude?: number; // Koordinat Latitude Pusat Zona
  geofencing_longitude?: number; // Koordinat Longitude Pusat Zona
  geofencing_radius_meters?: number; // Radius Absensi (meter, default: 100)
  geofencing_max_gps_accuracy?: number; // Batas Akurasi GPS (meter, default: 50)
  geofencing_allow_mock_simulation?: boolean; // Simulasi koordinat untuk pengujian

  // Pengaturan Toleransi & Jam Absensi
  toleransi_keterlambatan_menit?: number; // Toleransi Keterlambatan (menit, default: 15)

  // Pengaturan Absensi Ustadz Pengganti
  pengganti_enabled?: boolean; // Aktifkan Fitur Absensi Ustadz Pengganti
  pengganti_require_admin_approval?: boolean; // Apakah butuh persetujuan admin atau langsung aktif disetujui pengurus
  pengganti_max_submission_lead_minutes?: number; // Batas waktu pengajuan pengganti sebelum/saat jam jadwal (menit)

  // Pengaturan visibilitas / hapus / aktifkan tombol
  show_quick_sync_button?: boolean;
  show_export_csv_button?: boolean;
  show_reset_dashboard_button?: boolean;

  // Konfigurasi Format Kop Surat, Pemetaan Fan/Kitab & TTD Raport Bahasa Arab Resmi
  raport_arab_config?: RaportArabConfig;

  // Sakelar Status Masa Ujian Tahunan (ON / OFF) & Tahun Pelajaran Kartu Ujian
  mode_ujian_aktif?: boolean;
  tahun_pelajaran_ujian?: string;
}

export interface RaportArabMapelMapping {
  fanArab: string;
  kitabArab: string;
}

export interface RaportArabWaliKelasConfig {
  nama: string;
  ttdUrl?: string;
}

export interface RaportKenaikanThresholds {
  minSkorNaikKelas: number;
  minSkorNaikBersyarat: number;
  minKeaktifanPersen: number;
}

export interface RaportArabConfig {
  namaLembagaArab: string;
  namaLembagaLatin: string;
  alamatKop: string;
  websiteEmailKop?: string;
  logoMadrasahUrl?: string;
  logoPondokUrl?: string;
  judulRaportArab: string;
  subjudulSemester1Arab: string;
  subjudulSemester2Arab: string;
  tahunAjaranArab?: string;
  kotaTanggalTtdArab?: string;
  pengasuhNama: string;
  pengasuhTtdUrl?: string;
  waliKelasMap: Record<string, RaportArabWaliKelasConfig>;
  mapelArabMap: Record<string, RaportArabMapelMapping>;
  mapelArabByClass?: Record<string, Record<string, RaportArabMapelMapping>>;
  kenaikanThresholds?: RaportKenaikanThresholds;
}

export interface DashboardStats {
  totalSantri: number;
  totalGuru: number;
  totalAbsensiSantri?: number;
  totalAbsensiGuru?: number;
  percentSantri?: number;
  percentGuru?: number;
  percentKeterlambatanGuru?: number;
  percentIzinGuru?: number;
  percentAlphaGuru?: number;
  hadirSantri?: number;
  izinSantri?: number;
  sakitSantri?: number;
  alphaSantri?: number;
  hadirGuru?: number;
  terlambatGuru?: number;
  izinGuru?: number;
  alphaGuru?: number;
  kehadiranSantriHariIni?: number;
  kehadiranGuruHariIni?: number;
  keterlambatanGuru?: number;
  rekapSantri?: {
    hadir: number;
    izin: number;
    sakit: number;
    alpha: number;
  };
  rekapGuru?: {
    hadir: number;
    terlambat: number;
    izin: number;
    alpha: number;
  };
  history: Array<{
    tanggal: string;
    percentSantri?: number;
    percentGuru?: number;
    hadirSantri: number;
    hadirGuru: number;
  }>;
}

export type UserRole = 'admin' | 'pengurus' | 'wali_santri' | null;

export interface AuthSession {
  role: UserRole;
  identifier: string; // 'admin', nama pengurus, or santri ID/nama
  santriData?: Santri;
  pengurusData?: Pengurus;
}

export type StatusTakziran =
  | 'Belum Diterbitkan'
  | 'Surat Diterbitkan'
  | 'Menunggu Pengumpulan'
  | 'Sudah Dikumpulkan'
  | 'Terlambat'
  | 'Pelanggaran Berat';

export type KategoriPelanggaran = 'Pelanggaran Ringan' | 'Pelanggaran Berat';

export interface TemplateSuratTakziran {
  // Pengaturan Kriteria & Batas Waktu (Bagian C)
  batasMinimalKehadiran: number; // default 60 (%)
  durasiPengumpulanHari: number; // default 3 (hari)
  jamBatasAkhir: string; // default "16:00"
  ketentuanKeterlambatan: string;
  sertakanSantriTanpaSesi?: boolean; // default false (ditandai untuk pemeriksaan admin)

  // Pengaturan Jenis Pelanggaran (Bagian C.3)
  labelPelanggaranRingan: string;
  keteranganPelanggaranRingan: string;
  ketentuanTakziranRingan: string;
  labelPelanggaranBerat: string;
  keteranganPelanggaranBerat: string;
  ketentuanTakziranBerat: string;

  // Editor Template Surat Takziran (Bagian D & E)
  namaLembaga: string;
  namaMadrasah: string;
  subKopSurat: string;
  alamatLembaga: string;
  logoUrl: string;
  gunakanLogoUtama: boolean;
  formatNomorSurat: string; // e.g. "{NO}/TAKZIRAN/MD-ALMALIKI/{ROMAWI}/{TAHUN}"
  lampiranSurat: string;
  perihalSurat: string;
  judulSurat: string;
  isiPembukaan: string;
  isiPemberitahuan: string;
  isiKetentuanTakziran: string;
  isiPeringatanBerat: string;
  isiPenutup: string;
  kotaTanggalSurat: string;
  kalimatTandaTangan: string;
  jabatanPenandatangan1: string; // Wali Kelas
  namaPenandatangan1: string; // Otomatis Wali Kelas atau custom
  gunakanWaliKelasOtomatis: boolean;
  jabatanPenandatangan2: string; // Keamanan
  namaPenandatangan2: string;
  jabatanPenandatangan3: string; // Ketua Madrasah
  namaPenandatangan3: string;
  ukuranKertas: 'A4' | 'F4';
  marginAtasMm: number;
  marginBawahMm: number;
  marginKiriMm: number;
  marginKananMm: number;
  updatedAt?: string;
  updatedBy?: string;
}

export interface PelanggaranSantriRecord {
  id: string; // `${idSantri}_${periodeBulan.replace(/\s+/g, '_')}`
  idSantri: string;
  namaSantri: string;
  nis: string;
  kelas: string;
  namaWaliKelas?: string;
  periodeBulan: string; // e.g. "November 2026"
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
  totalSesi: number;
  persentaseKehadiran: number;
  batasMinimalSaatItu: number;
  jenisPelanggaran: KategoriPelanggaran;
  keteranganPelanggaran: string;
  statusTakziran: StatusTakziran;
  nomorSurat?: string;
  urutanNomorSurat?: number;
  tanggalTerbitSurat?: string; // ISO string
  batasPengumpulan?: string; // ISO string
  tanggalDikumpulkan?: string; // ISO string
  dikonfirmasiOleh?: string;
  catatanKonfirmasi?: string;
  tanggalNaikPelanggaranBerat?: string; // ISO string
  customIsiSurat?: Partial<TemplateSuratTakziran>;
  riwayatStatus: Array<{
    tanggal: string;
    status: StatusTakziran;
    jenisPelanggaran: KategoriPelanggaran;
    oleh: string;
    keterangan: string;
  }>;
  updatedAt: string;
}

export interface PelanggaranAuditLog {
  id: string;
  timestamp: string;
  aksi:
    | 'UBAH_PERSENTASE'
    | 'UBAH_TEMPLATE'
    | 'TERBITKAN_SURAT'
    | 'EDIT_SURAT'
    | 'KONFIRMASI_PENGUMPULAN'
    | 'NAIK_PELANGGARAN_BERAT';
  aktor: string;
  idSantri?: string;
  namaSantri?: string;
  periodeBulan?: string;
  nomorSurat?: string;
  detail: string;
}


// ==========================================
// MODUL PELANGGARAN SANTRI & SURAT TAKZIRAN
// ==========================================

export interface RiwayatStatusTakziran {
  waktu: string;
  aksi: string;
  oleh: string;
  keterangan: string;
}

// ==========================================
// MODUL INDIKATOR KEHADIRAN & PERINGATAN GURU (SP)
// ==========================================

export interface RekapBulananGuruItem {
  nama: string;
  mapel: string;
  kelas: string;
  totalSesi: number;
  hadir: number; // Total Hadir (termasuk Telat)
  hadirTepatWaktu: number;
  telat: number;
  sakitTelat: number; // Alias kompatibilitas untuk nilai telat
  izin: number;
  alpha: number;
  persentase: number;
  predikat: string;
}

export type StatusPeringatanGuru =
  | 'Belum Diterbitkan'
  | 'SP Diterbitkan'
  | 'Pembinaan Selesai';

export interface TemplateSuratPeringatanGuru {
  batasMinimalKehadiranGuru: number; // default 75 (%)
  bobotNilaiTelatPersen: number; // default 50 (% nilai dari hadir tepat waktu)
  sertakanGuruTanpaSesi?: boolean; // default false
  namaLembaga: string;
  namaMadrasah: string;
  subKopSurat: string;
  alamatLembaga: string;
  logoUrl: string;
  gunakanLogoUtama: boolean;
  formatNomorSurat: string; // e.g. "{NO}/SP-GURU/MD-ALMALIKI/{ROMAWI}/{TAHUN}"
  lampiranSurat: string;
  perihalSurat: string;
  judulSurat: string;
  isiPembukaan: string;
  isiTeguranDisiplin: string;
  isiTindakLanjut: string;
  isiPenutup: string;
  kotaTanggalSurat: string;
  kalimatTandaTangan: string;
  jabatanPenandatangan1: string;
  namaPenandatangan1: string;
  jabatanPenandatangan2: string;
  namaPenandatangan2: string;
  jabatanPenandatangan3: string;
  namaPenandatangan3: string;
  ukuranKertas: 'A4' | 'F4';
  marginAtasMm: number;
  marginBawahMm: number;
  marginKiriMm: number;
  marginKananMm: number;
  updatedAt?: string;
  updatedBy?: string;
}

export interface PeringatanGuruRecord {
  id: string; // `${namaGuruSlug}_${periodeBulan.replace(/\s+/g, '_')}`
  namaGuru: string;
  mapel: string;
  kelas: string;
  periodeBulan: string;
  hadir: number; // Total Hadir (termasuk Telat)
  hadirTepatWaktu: number;
  telat: number;
  izin: number;
  alpha: number;
  totalSesi: number;
  persentaseKehadiran: number;
  batasMinimalSaatItu: number;
  statusPeringatan: StatusPeringatanGuru;
  nomorSurat?: string;
  urutanNomorSurat?: number;
  tanggalTerbitSurat?: string;
  tanggalPembinaanSelesai?: string;
  dikonfirmasiOleh?: string;
  catatanPembinaan?: string;
  customIsiSurat?: Partial<TemplateSuratPeringatanGuru>;
  riwayatStatus: Array<{
    tanggal: string;
    status: StatusPeringatanGuru;
    oleh: string;
    keterangan: string;
  }>;
  updatedAt: string;
}

export interface PeringatanGuruAuditLog {
  id: string;
  timestamp: string;
  aksi:
    | 'UBAH_BATAS_GURU'
    | 'UBAH_TEMPLATE_SP'
    | 'TERBITKAN_SP'
    | 'EDIT_SP'
    | 'KONFIRMASI_PEMBINAAN';
  aktor: string;
  namaGuru?: string;
  periodeBulan?: string;
  nomorSurat?: string;
  detail: string;
}

// ==========================================
// MODUL UJIAN TERPISAH: MUHAFADZOH, BACA KITAB, KOREKSIAN KITAB & TAKZIRAN
// ==========================================

export type KelasMadrasah =
  | '1 TSANAWIYAH'
  | '2 TSANAWIYAH'
  | '3 TSANAWIYAH'
  | '1 ALIYAH'
  | '2 ALIYAH'
  | '3 ALIYAH';

export interface MuhafadzohClassTargetConfig {
  kelas: string;
  namaNadzhomGanjil: string;
  targetGanjil: number; // jumlah bait target Semester Ganjil
  namaNadzhomGenap: string;
  targetGenap: number; // jumlah bait target Semester Genap
  catatan?: string;
}

export interface MuhafadzohRekapRowConfig {
  id: string;
  tahunAjaran: string;
  kelas: string;
  namaNadzhom: string;
  targetBait: number;
  totalSantri: number;
  putra: number;
  putri: number;
  jayyid: number;
  mutawasit: number;
  rodi: number;
  persentaseLulus: number;
  keterangan?: string;
  isManualOverride?: boolean;
}

export interface MuhafadzohAngkatanRankingRow {
  id: string;
  angkatan: string;
  kelas: string;
  tahunAjaran: string;
  namaNadzhom: string;
  totalSantri: number;
  putra: number;
  putri: number;
  jayyid: number;
  mutawasit: number;
  rodi: number;
  rataRataHafalan: number;
  persentaseCapaian: number;
  gelarPrestasi: string;
  catatan?: string;
  isManualOverride?: boolean;
}

export interface KoreksianBatasMateriRow {
  id: string;
  kelas: string;
  no: number;
  pelajaran: string; // Terkoneksi ke mapel & kitab Kurikulum
  kitab?: string;
  mulaiMateri: string;
  batasAkhir: string;
  kurikulumId?: string;
}

export interface BacaKitabClassConfig {
  kelas: string;
  kitabStandar: string;
  nilaiRataRataMinimal: number;
}

export interface UjianTakziranSettings {
  durasiPengumpulanHari: number;
  tanggalBatasDefault?: string; // Opsional tanggal spesifik YYYY-MM-DD
  tingkatAwal: 'Ringan' | 'Sedang' | 'Berat';
  tingkatJikaTerlambat: 'Sedang' | 'Berat';
  namaLembaga: string;
  namaMadrasah: string;
  subKopSurat: string;
  alamatLembaga: string;
  logoUrl?: string;
  formatNomorSurat: string;
  judulSurat: string;
  ketentuanTakziranMuhafadzoh: string;
  ketentuanTakziranBacaKitab: string;
  ketentuanTakziranKoreksian: string;
  isiPeringatanBatasAkhir: string;
  jabatanPenandatangan1: string;
  namaPenandatangan1: string;
  jabatanPenandatangan2: string;
  namaPenandatangan2: string;
  jabatanPenandatangan3: string;
  namaPenandatangan3: string;
  kotaSurat: string;
  ukuranKertas: 'A4' | 'F4';
}

export type HariUjian = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | "Jum'at" | 'Sabtu';

export interface JadwalUjianTulisItem {
  hari: HariUjian;
  jam1Waktu: string;
  jam1Mapel: string;
  jam2Waktu: string;
  jam2Mapel: string;
}

export interface JadwalUjianKelasConfig {
  kelas: string;
  jadwalTulis: JadwalUjianTulisItem[];
  tanggalMuhafadzoh: string;
  tanggalKoreksian: string;
  tanggalBacaKitab: string;
  catatanUjian?: string;
}

export interface UjianExamGlobalConfig {
  modeUjianAktif?: boolean;
  tahunPelajaranUjian?: string;
  pengasuhKartuUjianNama?: string;
  pengasuhKartuUjianJabatan?: string;
  jadwalUjianPerKelas?: Record<string, JadwalUjianKelasConfig>;
  muhafadzohTargets: MuhafadzohClassTargetConfig[];
  muhafadzohRekapRows: MuhafadzohRekapRowConfig[];
  muhafadzohAngkatanRanking: MuhafadzohAngkatanRankingRow[];
  bacaKitabRataRataGlobal: number;
  bacaKitabPerKelas: BacaKitabClassConfig[];
  koreksianBatasMateri: KoreksianBatasMateriRow[];
  takziranSettings: UjianTakziranSettings;
  updatedAt?: string;
  updatedBy?: string;
}

export interface MuhafadzohSemesterRecord {
  id: string; // `${idSantri}__${tahunAjaran}`
  idSantri: string;
  namaSantri: string;
  kelas: string;
  tahunAjaran: string;
  hafalanGanjil: number;
  hafalanGenap: number;
  statusGanjil?: 'JAYYID' | 'RODI';
  statusGenap?: 'JAYYID' | 'RODI';
  nilaiKelancaran?: number;
  statusHerGanjil?: 'Belum Her' | 'Sedang Her' | 'Lulus Her';
  statusHerGenap?: 'Belum Her' | 'Sedang Her' | 'Lulus Her';
  catatan?: string;
  updatedAt: string;
}

export interface BacaKitabRecord {
  id: string; // `${idSantri}__${tahunAjaran}`
  idSantri: string;
  namaSantri: string;
  kelas: string;
  tahunAjaran: string;
  kitab: string;
  nilai: number;
  predikat?: string;
  penguji?: string;
  tanggal?: string;
  catatan?: string;
  updatedAt: string;
}

export type KoreksianStatus = 'Tam' | 'Naqish';

export interface KoreksianKitabRecord {
  id: string; // `${idSantri}__${tahunAjaran}`
  idSantri: string;
  namaSantri: string;
  kelas: string;
  tahunAjaran: string;
  kitab: string;
  statusKoreksian: KoreksianStatus; // 'Tam' (Makna Komplit) | 'Naqish' (Makna Kurang)
  nilaiAngka?: number;
  catatanKekurangan?: string;
  pengoreksi?: string;
  tanggal?: string;
  statusHer?: 'Belum Her' | 'Sedang Her' | 'Lulus Her';
  updatedAt: string;
}

export type KategoriUjianTakziran = 'muhafadzoh' | 'baca_kitab' | 'koreksian';

export type StatusUjianTakziran =
  | 'Belum Diterbitkan'
  | 'Sedang Dikerjakan'
  | 'Selesai'
  | 'Tidak Mengumpulkan (Terlambat)';

export type TingkatTakziranUjian = 'Ringan' | 'Sedang' | 'Berat';

export interface UjianTakziranRecord {
  id: string; // `${kategori}__${idSantri}__${periodeTag}`
  kategori: KategoriUjianTakziran;
  idSantri: string;
  namaSantri: string;
  nis: string;
  kelas: string;
  namaWaliKelas?: string;
  periodeTag: string; // e.g. '2026/2027' or 'Ganjil 2026/2027'
  alasanTakziran: string; // e.g. 'Nilai Rodi (Hafalan 80/125 Bait)', 'Naqish (Makna Kurang)', 'Nilai Baca Kitab 68 < Rata-rata 75'
  detailNilai: string;
  statusTakziran: StatusUjianTakziran;
  tingkatTakziran: TingkatTakziranUjian;
  kartuBerlaku: boolean;
  nomorSurat?: string;
  urutanNomorSurat?: number;
  tanggalDicetak?: string; // ISO
  batasAkhirPengumpulan?: string; // YYYY-MM-DD or ISO
  tanggalDikumpulkan?: string; // ISO
  dikonfirmasiOleh?: string;
  tanggalNaikTingkat?: string; // ISO
  catatan?: string;
  updatedAt: string;
}



