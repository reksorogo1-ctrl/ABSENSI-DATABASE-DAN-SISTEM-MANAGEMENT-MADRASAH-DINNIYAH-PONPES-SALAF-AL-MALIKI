import { createClient, SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';

// ============================================================================
// DAFTAR KUNCI KOLEKSI MASTER SUPABASE (DIDEKLARASIKAN PALING ATAS UNTUK MENCEGAH TDZ)
// ============================================================================
export const SUPABASE_COLLECTION_KEYS: string[] = [
  'santri',
  'guru',
  'pengurus',
  'jadwal',
  'kurikulum',
  'silabus',
  'kalender',
  'absensi_santri',
  'absensi_guru',
  'rekap_santri_history',
  'rekap_guru_history',
  'nilai',
  'nadzhom',
  'ujian_kitab',
  'ujian_config',
  'ujian_muhafadzoh_records',
  'ujian_baca_kitab_records',
  'ujian_koreksian_records',
  'ujian_takziran_records',
  'ujian_takziran_counter',
  'syahriyah',
  'uang_saku',
  'pelanggaran_santri',
  'pelanggaran_template',
  'pelanggaran_counter',
  'pelanggaran_audit',
  'peringatan_guru_records',
  'peringatan_guru_template',
  'peringatan_guru_counter',
  'peringatan_guru_audit',
  'izin_mengajar',
  'wali_kelas',
  'sync_meta',
];

// ============================================================================
// KONFIGURASI SUPABASE PERMANEN (FALLBACK AMAN TANPA ERROR ENV SAAT DEPLOY)
// Ganti placeholder di bawah dengan Project URL & Anon Key Supabase Anda,
// atau setel melalui environment variable VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY.
// ============================================================================
export const FALLBACK_SUPABASE_URL = '[TEMPEL_PROJECT_URL_SUPABASE]';
export const FALLBACK_SUPABASE_ANON_KEY = '[TEMPEL_ANON_KEY_SUPABASE]';

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.includes('[TEMPEL_')) return trimmed;
  return trimmed.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

const envUrl =
  typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_URL
    ? String((import.meta as any).env.VITE_SUPABASE_URL).trim()
    : '';

const envAnonKey =
  typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_ANON_KEY
    ? String((import.meta as any).env.VITE_SUPABASE_ANON_KEY).trim()
    : '';

export const supabaseUrl: string = normalizeSupabaseUrl(envUrl || FALLBACK_SUPABASE_URL);
export const supabaseAnonKey: string = envAnonKey || FALLBACK_SUPABASE_ANON_KEY;

export function isSupabaseConfigured(): boolean {
  const url = (supabaseUrl || '').trim();
  const key = (supabaseAnonKey || '').trim();
  return (
    /^https?:\/\/.+/.test(url) &&
    !url.includes('[TEMPEL_') &&
    key.length > 20 &&
    !key.includes('[TEMPEL_')
  );
}

export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(supabaseUrl.trim(), supabaseAnonKey.trim(), {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

// ============================================================================
// PEMETAAN TABEL SUPABASE MADRASAH DINIYAH (9 TABEL DOMAIN TERSTRUKTUR)
// ============================================================================
export type MadinSupabaseTable =
  | 'madin_santri'
  | 'madin_ustadzah'
  | 'madin_jadwal'
  | 'madin_absensi'
  | 'madin_akademik'
  | 'madin_keuangan'
  | 'madin_kedisiplinan'
  | 'madin_pesan'
  | 'madin_pengaturan';

export const ALL_MADIN_TABLES: MadinSupabaseTable[] = [
  'madin_santri',
  'madin_ustadzah',
  'madin_jadwal',
  'madin_absensi',
  'madin_akademik',
  'madin_keuangan',
  'madin_kedisiplinan',
  'madin_pesan',
  'madin_pengaturan',
];

const LEGACY_KEY_ALIASES: Record<string, string> = {
  absensiSantri: 'absensi_santri',
  absensiGuru: 'absensi_guru',
  uangSaku: 'uang_saku',
  izinMengajar: 'izin_mengajar',
  settings: 'main_config',
};

export function normalizeCollectionKey(rawKey: string): string {
  const trimmed = (rawKey || '').trim();
  return LEGACY_KEY_ALIASES[trimmed] || trimmed;
}

export function resolveSupabaseTable(collectionKey: string): MadinSupabaseTable {
  const key = normalizeCollectionKey(collectionKey);
  switch (key) {
    case 'santri':
      return 'madin_santri';

    case 'guru':
    case 'pengurus':
      return 'madin_ustadzah';

    case 'jadwal':
    case 'kurikulum':
    case 'silabus':
    case 'kalender':
      return 'madin_jadwal';

    case 'absensi_santri':
    case 'absensi_guru':
    case 'rekap_santri_history':
    case 'rekap_guru_history':
    case 'rekap_guru_reset_keys':
      return 'madin_absensi';

    case 'nilai':
    case 'nadzhom':
    case 'ujian_kitab':
    case 'ujian_config':
    case 'ujian_muhafadzoh_records':
    case 'ujian_baca_kitab_records':
    case 'ujian_koreksian_records':
    case 'ujian_takziran_records':
    case 'ujian_takziran_counter':
      return 'madin_akademik';

    case 'syahriyah':
    case 'uang_saku':
      return 'madin_keuangan';

    case 'pelanggaran_santri':
    case 'pelanggaran_template':
    case 'pelanggaran_counter':
    case 'pelanggaran_audit':
    case 'peringatan_guru_records':
    case 'peringatan_guru_template':
    case 'peringatan_guru_counter':
    case 'peringatan_guru_audit':
      return 'madin_kedisiplinan';

    case 'izin_mengajar':
    case 'pengumuman':
    case 'pesan':
      return 'madin_pesan';

    case 'main_config':
    case 'wali_kelas':
    case 'sync_meta':
    default:
      return 'madin_pengaturan';
  }
}

const COLLECTION_LABEL_MAP: Record<string, string> = {
  main_config: 'Pengaturan Utama Madrasah',
  santri: 'Data Santri & Akun Walisantri',
  guru: 'Data Ustadz / Ustadzah',
  pengurus: 'Akun & Data Pengurus',
  jadwal: 'Jadwal Pelajaran',
  kurikulum: 'Kurikulum Kitab',
  silabus: 'Silabus Memaknai Kitab',
  kalender: 'Kalender Akademik',
  absensi_santri: 'Absensi Santri Aktif',
  absensi_guru: 'Absensi Ustadz / Guru Aktif',
  rekap_santri_history: 'Arsip Rekap Absensi Santri',
  rekap_guru_history: 'Arsip Rekap Absensi Guru',
  nilai: 'Nilai Ujian / Raport',
  nadzhom: 'Setoran Nadzhom',
  ujian_kitab: 'Rekap Ujian Kitab',
  ujian_config: 'Pengaturan Ujian & Nadzhom',
  ujian_muhafadzoh_records: 'Data Ujian Muhafadzoh',
  ujian_baca_kitab_records: 'Data Ujian Baca Kitab',
  ujian_koreksian_records: 'Data Ujian Koreksian Kitab',
  ujian_takziran_records: 'Data Takziran Ujian',
  ujian_takziran_counter: 'Counter Nomor Takziran Ujian',
  syahriyah: 'Pembayaran Syahriyah',
  uang_saku: 'Catatan Uang Saku',
  pelanggaran_santri: 'Data Pelanggaran & Takziran Santri',
  pelanggaran_template: 'Template Surat Takziran Santri',
  pelanggaran_counter: 'Counter Nomor Surat Takziran',
  pelanggaran_audit: 'Log Audit Pelanggaran Santri',
  peringatan_guru_records: 'Data Surat Peringatan Guru',
  peringatan_guru_template: 'Template Surat Peringatan Guru',
  peringatan_guru_counter: 'Counter Nomor SP Guru',
  peringatan_guru_audit: 'Log Audit Peringatan Guru',
  izin_mengajar: 'Pesan & Pengajuan Izin Mengajar',
  wali_kelas: 'Master Wali Kelas (6 Kelas)',
  sync_meta: 'Metadata Sinkronisasi',
};

const LOCAL_STORAGE_KEY_MAP: Record<string, string> = {
  main_config: 'sim_settings',
  santri: 'sim_santri',
  guru: 'sim_guru',
  pengurus: 'sim_pengurus',
  jadwal: 'sim_jadwal',
  kurikulum: 'sim_kurikulum',
  silabus: 'sim_silabus',
  kalender: 'sim_kalender',
  absensi_santri: 'sim_absensi_santri',
  absensi_guru: 'sim_absensi_guru',
  rekap_santri_history: 'sim_rekap_santri_harian_history',
  rekap_guru_history: 'sim_rekap_guru_harian_history',
  nilai: 'sim_nilai',
  nadzhom: 'sim_nadzhom',
  ujian_kitab: 'sim_ujian_kitab',
  syahriyah: 'sim_syahriyah',
  uang_saku: 'sim_uang_saku',
  izin_mengajar: 'sim_izin_mengajar',
  wali_kelas: 'sim_wali_kelas',
};

function countPayloadItems(data: any): number {
  if (data === null || data === undefined) return 0;
  if (Array.isArray(data)) return data.length;
  if (typeof data === 'object') return Object.keys(data).length > 0 ? 1 : 0;
  return 1;
}

/**
 * Konversi rekursif payload agar 100% valid untuk kolom JSONB PostgreSQL/Supabase:
 * - Menangani Firestore Timestamp (.toDate() / { seconds, nanoseconds })
 * - Menangani Date, Set, Map, BigInt, NaN, Infinity, undefined, & circular reference
 */
function sanitizePayloadForJsonb(value: any, seen = new WeakSet<object>()): any {
  if (value === null || value === undefined) return null;
  const t = typeof value;
  if (t === 'string' || t === 'boolean') return value;
  if (t === 'number') return Number.isFinite(value) ? value : null;
  if (t === 'bigint') return value.toString();
  if (t === 'function' || t === 'symbol') return undefined;

  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value.toISOString();
  }

  // Firestore Timestamp atau objek serupa dengan toDate()
  if (typeof value?.toDate === 'function') {
    try {
      const d = value.toDate();
      return d instanceof Date && !isNaN(d.getTime()) ? d.toISOString() : null;
    } catch {
      return null;
    }
  }
  if (
    t === 'object' &&
    typeof value.seconds === 'number' &&
    typeof value.nanoseconds === 'number' &&
    Object.keys(value).length <= 3
  ) {
    return new Date(value.seconds * 1000).toISOString();
  }

  if (seen.has(value)) return null;
  seen.add(value);

  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizePayloadForJsonb(item, seen))
      .filter((item) => item !== undefined && item !== null);
  }

  if (value instanceof Set) {
    return Array.from(value)
      .map((item) => sanitizePayloadForJsonb(item, seen))
      .filter((item) => item !== undefined);
  }

  if (value instanceof Map) {
    const obj: Record<string, any> = {};
    value.forEach((v, k) => {
      const cleaned = sanitizePayloadForJsonb(v, seen);
      if (cleaned !== undefined) obj[String(k)] = cleaned;
    });
    return obj;
  }

  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(value)) {
    const cleaned = sanitizePayloadForJsonb(v, seen);
    if (cleaned !== undefined) {
      out[String(k)] = cleaned;
    }
  }
  return out;
}

/**
 * Membangun objek baris yang 100% cocok dengan skema 5 kolom SQL Supabase:
 * (id TEXT PRIMARY KEY, collection_key TEXT, payload JSONB, total_records INTEGER, updated_at TIMESTAMPTZ)
 * Tidak pernah mengirim field asing di luar skema tabel SQL.
 */
function buildSupabaseRecordRow(collectionKey: string, rawPayload: any) {
  const safeId = String(normalizeCollectionKey(collectionKey) || '').trim();
  const sanitized = sanitizePayloadForJsonb(rawPayload);
  const safePayload =
    sanitized === null || sanitized === undefined
      ? safeId === 'main_config'
        ? {}
        : []
      : sanitized;

  return {
    id: safeId,
    collection_key: safeId,
    payload: safePayload,
    total_records: Math.max(0, Math.floor(Number(countPayloadItems(safePayload)) || 0)),
    updated_at: new Date().toISOString(),
  };
}

function extractSupabaseErrorInfo(err: any): {
  errorCode: string;
  errorMessage: string;
  errorDetails: string;
  errorHint: string;
} {
  if (!err) {
    return {
      errorCode: 'UNKNOWN',
      errorMessage: 'Error tidak diketahui dari Supabase.',
      errorDetails: '',
      errorHint: '',
    };
  }
  const errorCode = err.code ? String(err.code) : err.status ? `HTTP_${err.status}` : '';
  const errorMessage = err.message
    ? String(err.message)
    : typeof err === 'string'
    ? err
    : JSON.stringify(err);
  const errorDetails = err.details ? String(err.details) : '';
  const errorHint = err.hint ? String(err.hint) : '';
  return { errorCode, errorMessage, errorDetails, errorHint };
}

// ============================================================================
// CRUD OPERASI UTAMA SUPABASE (UPSERT & SELECT)
// ============================================================================
export async function saveMasterDataToSupabase(collectionKey: string, data: any): Promise<boolean> {
  if (!supabase) return false;
  const key = normalizeCollectionKey(collectionKey);
  const table = resolveSupabaseTable(key);
  try {
    const row = buildSupabaseRecordRow(key, data);
    const { error } = await supabase.from(table).upsert(row, { onConflict: 'id' });
    if (error) {
      const info = extractSupabaseErrorInfo(error);
      console.warn(
        `[Supabase] Gagal simpan ${key} ke ${table}:`,
        info.errorCode,
        info.errorMessage,
        info.errorDetails,
        info.errorHint
      );
      return false;
    }
    return true;
  } catch (err) {
    console.warn(`[Supabase] Exception saat simpan ${key}:`, err);
    return false;
  }
}

export async function loadMasterDataFromSupabase<T = any>(collectionKey: string): Promise<T | null> {
  if (!supabase) return null;
  const key = normalizeCollectionKey(collectionKey);
  const table = resolveSupabaseTable(key);
  try {
    const { data, error } = await supabase
      .from(table)
      .select('payload')
      .eq('id', key)
      .maybeSingle();

    if (error) {
      console.warn(`[Supabase] Gagal memuat ${key} dari ${table}:`, error.message);
      return null;
    }
    if (data && data.payload !== undefined && data.payload !== null) {
      if (Array.isArray(data.payload)) {
        return data.payload.filter((item: any) => item !== null && item !== undefined) as unknown as T;
      }
      return data.payload as T;
    }
  } catch (err) {
    console.warn(`[Supabase] Exception saat memuat ${key}:`, err);
  }
  return null;
}

export async function saveSettingsToSupabase(settings: any): Promise<boolean> {
  return saveMasterDataToSupabase('main_config', settings);
}

export async function loadSettingsFromSupabase(): Promise<any | null> {
  return loadMasterDataFromSupabase<any>('main_config');
}

// ============================================================================
// PEMBERSIHAN AMAN LOG & REKAPAN ABSENSI YANG SUDAH DIEKSPOR KE WORD
// PROTEKSI DATA MASTER: HANYA menyentuh tabel 'madin_absensi' (absensi & arsip rekap).
// SAMA SEKALI TIDAK menyentuh madin_santri, madin_ustadzah, atau madin_jadwal.
// ============================================================================
const PROTECTED_CONTAINER_IDS = new Set([
  'absensi_santri',
  'absensi_guru',
  'rekap_santri_history',
  'rekap_guru_history',
]);

export function getSantriAttendanceMatchKey(rec: any): string {
  if (!rec || typeof rec !== 'object') return '';
  const tgl = String(rec.tanggal || '').trim();
  const idOrName = String(rec.idSantri || rec.nama || '').trim().toLowerCase();
  return `${tgl}__${idOrName}`;
}

export function getGuruAttendanceMatchKey(rec: any): string {
  if (!rec || typeof rec !== 'object') return '';
  const tgl = String(rec.tanggal || '').trim();
  const nama = String(rec.nama || '').trim().toLowerCase();
  const kelas = String(rec.kelas || '').trim().toLowerCase();
  const jamKe = String(rec.jamKe ?? '').trim();
  return `${tgl}__${nama}__${kelas}__${jamKe}`;
}

export function extractAttendanceRecordIds(records: any[], targetType: 'santri' | 'guru'): string[] {
  const ids = new Set<string>();
  (Array.isArray(records) ? records : []).forEach((rec) => {
    if (!rec || typeof rec !== 'object') return;
    if (rec.id) ids.add(String(rec.id));
    if (rec.recordId) ids.add(String(rec.recordId));
    if (rec.absensiId) ids.add(String(rec.absensiId));
    const composite =
      targetType === 'santri'
        ? getSantriAttendanceMatchKey(rec)
        : getGuruAttendanceMatchKey(rec);
    if (composite) ids.add(composite);
  });
  return Array.from(ids);
}

export async function deleteExportedAttendanceFromSupabase(params: {
  targetType: 'santri' | 'guru';
  exportedRecords: any[];
  fallbackActiveList?: any[];
  fallbackHistoryList?: any[];
}): Promise<{
  supabaseSuccess: boolean;
  deletedCount: number;
  remainingActive: any[];
  remainingHistory: any[];
}> {
  const { targetType, exportedRecords, fallbackActiveList = [], fallbackHistoryList = [] } = params;

  // Guard ketat: hanya izinkan target log absensi ('santri' | 'guru'), tidak pernah data master
  if (targetType !== 'santri' && targetType !== 'guru') {
    throw new Error('Operasi pembersihan dibatalkan: target bukan tabel log absensi.');
  }

  const activeKey = targetType === 'santri' ? 'absensi_santri' : 'absensi_guru';
  const historyKey = targetType === 'santri' ? 'rekap_santri_history' : 'rekap_guru_history';
  const getMatchKey =
    targetType === 'santri' ? getSantriAttendanceMatchKey : getGuruAttendanceMatchKey;

  const daftarIdYangDiexport = extractAttendanceRecordIds(exportedRecords, targetType);
  const exportedIdSet = new Set(daftarIdYangDiexport);

  const isMatchedAsExported = (item: any): boolean => {
    if (!item || typeof item !== 'object') return false;
    if (item.id && exportedIdSet.has(String(item.id))) return true;
    if (item.recordId && exportedIdSet.has(String(item.recordId))) return true;
    if (item.absensiId && exportedIdSet.has(String(item.absensiId))) return true;
    const composite = getMatchKey(item);
    return Boolean(composite && exportedIdSet.has(composite));
  };

  // Muat data terkini dari madin_absensi agar penghapusan konsisten antar perangkat
  const remoteActive = await loadMasterDataFromSupabase<any[]>(activeKey);
  const remoteHistory = await loadMasterDataFromSupabase<any[]>(historyKey);

  const baseActive = Array.isArray(remoteActive) ? remoteActive : fallbackActiveList;
  const baseHistory = Array.isArray(remoteHistory) ? remoteHistory : fallbackHistoryList;

  const remainingActive = (Array.isArray(baseActive) ? baseActive : []).filter(
    (item) => !isMatchedAsExported(item)
  );
  const remainingHistory = (Array.isArray(baseHistory) ? baseHistory : []).filter(
    (item) => !isMatchedAsExported(item)
  );

  const deletedActiveCount = Math.max(0, (baseActive?.length || 0) - remainingActive.length);
  const deletedHistoryCount = Math.max(0, (baseHistory?.length || 0) - remainingHistory.length);
  const deletedCount = Math.max(deletedActiveCount + deletedHistoryCount, exportedRecords.length);

  let supabaseSuccess = false;
  if (supabase && isSupabaseConfigured()) {
    try {
      // 1. Jika ada baris terpisah di tabel madin_absensi ber-id spesifik record yang diekspor, hapus via .delete().in('id', ...)
      const standaloneRowIds = daftarIdYangDiexport.filter(
        (id) => id && !PROTECTED_CONTAINER_IDS.has(id)
      );
      if (standaloneRowIds.length > 0) {
        const { error: delErr } = await supabase
          .from('madin_absensi')
          .delete()
          .in('id', standaloneRowIds);
        if (delErr) {
          console.warn('[Supabase] Peringatan saat .delete().in(id) di madin_absensi:', delErr.message);
        }
      }

      // 2. Perbarui payload JSONB hanya pada koleksi absensi & riwayat absensi di madin_absensi
      const savedActive = await saveMasterDataToSupabase(activeKey, remainingActive);
      const savedHistory = await saveMasterDataToSupabase(historyKey, remainingHistory);
      supabaseSuccess = Boolean(savedActive && savedHistory);
    } catch (err) {
      console.warn('[Supabase] Gagal membersihkan log absensi:', err);
      supabaseSuccess = false;
    }
  }

  return {
    supabaseSuccess,
    deletedCount,
    remainingActive,
    remainingHistory,
  };
}

// ============================================================================
// ISOLASI PENUH PEMBERSIHAN USTADZ/USTADZAH:
// 1. resetGuruRekap30HariOnlyInSupabase -> HANYA reset Rekapan 30 Hari (rekap_guru_history
//    + penanda reset bulan), DILARANG KERAS menghapus absensi_guru (Log Aktivitas Terkini).
// 2. clearGuruLogAktivitasOnlyInSupabase -> HANYA hapus Log Aktivitas Terkini (absensi_guru),
//    DILARANG KERAS menghapus/me-reset Rekapan 30 Hari (rekap_guru_history).
// ============================================================================
export function getGuruResetEntryKey(rec: any): string {
  if (!rec || typeof rec !== 'object') return '';
  const base = getGuruAttendanceMatchKey(rec);
  const stamp = String(rec.timestampServer || rec.waktuPencatatan || rec.jamAbsen || rec.waktu || '').trim();
  return `${base}__${stamp}`;
}

export async function resetGuruRekap30HariOnlyInSupabase(params: {
  targetRecordsToReset: any[];
  liveLogsToExcludeFrom30Day?: any[];
  existingResetKeys?: string[];
  fallbackHistoryList?: any[];
}): Promise<{
  supabaseSuccess: boolean;
  resetCount: number;
  remainingHistory: any[];
  updatedResetKeys: string[];
}> {
  const {
    targetRecordsToReset,
    liveLogsToExcludeFrom30Day = [],
    existingResetKeys = [],
    fallbackHistoryList = [],
  } = params;

  const targetMatchKeys = new Set(
    (Array.isArray(targetRecordsToReset) ? targetRecordsToReset : [])
      .map(getGuruAttendanceMatchKey)
      .filter(Boolean)
  );

  // Muat hanya rekap_guru_history (TIDAK PERNAH menghapus absensi_guru)
  const remoteHistory = await loadMasterDataFromSupabase<any[]>('rekap_guru_history');
  const baseHistory = Array.isArray(remoteHistory) ? remoteHistory : fallbackHistoryList;

  const remainingHistory = (Array.isArray(baseHistory) ? baseHistory : []).filter((item) => {
    const k = getGuruAttendanceMatchKey(item);
    return !k || !targetMatchKeys.has(k);
  });

  // Catat kunci entri live (absensi_guru) untuk bulan yang direset agar perhitungan 30 hari
  // kembali ke 0 tanpa menghapus satu pun baris di tabel Log Aktivitas Absensi Terkini
  const remoteResetKeys = await loadMasterDataFromSupabase<string[]>('rekap_guru_reset_keys');
  const resetKeySet = new Set<string>(
    Array.isArray(remoteResetKeys) ? remoteResetKeys : existingResetKeys
  );
  (Array.isArray(liveLogsToExcludeFrom30Day) ? liveLogsToExcludeFrom30Day : []).forEach((item) => {
    const entryKey = getGuruResetEntryKey(item);
    if (entryKey) resetKeySet.add(entryKey);
  });
  const updatedResetKeys = Array.from(resetKeySet).slice(-500);

  let supabaseSuccess = false;
  if (supabase && isSupabaseConfigured()) {
    try {
      const savedHist = await saveMasterDataToSupabase('rekap_guru_history', remainingHistory);
      const savedKeys = await saveMasterDataToSupabase('rekap_guru_reset_keys', updatedResetKeys);
      supabaseSuccess = Boolean(savedHist && savedKeys);
    } catch (err) {
      console.warn('[Supabase] Gagal reset Rekapan 30 Hari Ustadz:', err);
      supabaseSuccess = false;
    }
  }

  return {
    supabaseSuccess,
    resetCount: Math.max(
      (baseHistory?.length || 0) - remainingHistory.length,
      targetRecordsToReset.length
    ),
    remainingHistory,
    updatedResetKeys,
  };
}

export async function clearGuruLogAktivitasOnlyInSupabase(params: {
  exportedLogs: any[];
  existingResetKeys?: string[];
  fallbackActiveList?: any[];
  fallbackHistoryList?: any[];
}): Promise<{
  supabaseSuccess: boolean;
  deletedCount: number;
  remainingActive: any[];
  preservedHistory: any[];
}> {
  const {
    exportedLogs,
    existingResetKeys = [],
    fallbackActiveList = [],
    fallbackHistoryList = [],
  } = params;

  const exportedIdSet = new Set(extractAttendanceRecordIds(exportedLogs, 'guru'));
  const isMatchedExported = (item: any): boolean => {
    if (!item || typeof item !== 'object') return false;
    if (item.id && exportedIdSet.has(String(item.id))) return true;
    if (item.recordId && exportedIdSet.has(String(item.recordId))) return true;
    if (item.absensiId && exportedIdSet.has(String(item.absensiId))) return true;
    const composite = getGuruAttendanceMatchKey(item);
    return Boolean(composite && exportedIdSet.has(composite));
  };

  // Muat absensi_guru & rekap_guru_history
  const remoteActive = await loadMasterDataFromSupabase<any[]>('absensi_guru');
  const remoteHistory = await loadMasterDataFromSupabase<any[]>('rekap_guru_history');
  const remoteResetKeys = await loadMasterDataFromSupabase<string[]>('rekap_guru_reset_keys');

  const baseActive = Array.isArray(remoteActive) ? remoteActive : fallbackActiveList;
  const baseHistory = Array.isArray(remoteHistory) ? remoteHistory : fallbackHistoryList;
  const resetKeySet = new Set<string>(
    Array.isArray(remoteResetKeys) ? remoteResetKeys : existingResetKeys
  );

  // Pastikan data log terkini yang belum diarsipkan (dan tidak masuk daftar reset 30 hari)
  // tetap aman di rekap_guru_history agar tabel Rekapan 30 Hari TIDAK ikut terhapus/berubah!
  const historyMap = new Map<string, any>();
  (Array.isArray(baseHistory) ? baseHistory : []).forEach((item) => {
    const k = getGuruAttendanceMatchKey(item);
    if (k) historyMap.set(k, item);
  });
  (Array.isArray(exportedLogs) ? exportedLogs : []).forEach((item) => {
    const entryKey = getGuruResetEntryKey(item);
    if (entryKey && resetKeySet.has(entryKey)) return; // sudah pernah direset dari Rekap 30 Hari
    const k = getGuruAttendanceMatchKey(item);
    if (k && !historyMap.has(k)) {
      historyMap.set(k, item);
    }
  });
  const preservedHistory = Array.from(historyMap.values());

  // Hapus HANYA baris yang diekspor dari absensi_guru (Log Aktivitas Absensi Terkini)
  const remainingActive = (Array.isArray(baseActive) ? baseActive : []).filter(
    (item) => !isMatchedExported(item)
  );
  const deletedCount = Math.max(
    (baseActive?.length || 0) - remainingActive.length,
    exportedLogs.length
  );

  let supabaseSuccess = false;
  if (supabase && isSupabaseConfigured()) {
    try {
      const standaloneRowIds = Array.from(exportedIdSet).filter(
        (id) => id && !PROTECTED_CONTAINER_IDS.has(id)
      );
      if (standaloneRowIds.length > 0) {
        await supabase.from('madin_absensi').delete().in('id', standaloneRowIds);
      }
      const savedHist = await saveMasterDataToSupabase('rekap_guru_history', preservedHistory);
      const savedActive = await saveMasterDataToSupabase('absensi_guru', remainingActive);
      supabaseSuccess = Boolean(savedHist && savedActive);
    } catch (err) {
      console.warn('[Supabase] Gagal membersihkan Log Aktivitas Terkini Ustadz:', err);
      supabaseSuccess = false;
    }
  }

  return {
    supabaseSuccess,
    deletedCount,
    remainingActive,
    preservedHistory,
  };
}

// ============================================================================
// SUPABASE REALTIME MULTIPLEXER (supabase.channel().on('postgres_changes', ...))
// 100% Sinkron Otomatis di Laptop, PC, Android, iPhone (iOS), dan Preview AI Studio
// ============================================================================
type RealtimeListener = (data: any) => void;

const tableChannels = new Map<MadinSupabaseTable, RealtimeChannel>();
const keyListeners = new Map<string, Set<RealtimeListener>>();

function ensureTableChannel(table: MadinSupabaseTable) {
  if (!supabase || tableChannels.has(table)) return;

  const channel = supabase
    .channel(`madin-realtime-${table}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table,
      },
      async (change: any) => {
        const record = change?.new || change?.old;
        const rowId = normalizeCollectionKey(String(record?.id || record?.collection_key || ''));
        if (!rowId) return;

        const listeners = keyListeners.get(rowId);
        if (!listeners || listeners.size === 0) return;

        let nextPayload = change?.eventType === 'DELETE' ? null : change?.new?.payload;

        // Fallback aman jika payload besar tidak ikut di WAL broadcast realtime
        if (change?.eventType !== 'DELETE' && (nextPayload === undefined || nextPayload === null)) {
          nextPayload = await loadMasterDataFromSupabase(rowId);
        }

        const safePayload = Array.isArray(nextPayload)
          ? nextPayload.filter((item: any) => item !== null && item !== undefined)
          : nextPayload;

        listeners.forEach((cb) => {
          try {
            cb(safePayload);
          } catch (err) {
            console.warn(`[Supabase Realtime] Callback error (${rowId}):`, err);
          }
        });
      }
    )
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR') {
        console.warn(`[Supabase Realtime] Channel ${table} mengalami gangguan koneksi.`);
      }
    });

  tableChannels.set(table, channel);
}

function cleanupUnusedChannel(table: MadinSupabaseTable) {
  if (!supabase) return;
  let stillUsed = false;
  keyListeners.forEach((set, key) => {
    if (set.size > 0 && resolveSupabaseTable(key) === table) {
      stillUsed = true;
    }
  });
  if (!stillUsed) {
    const ch = tableChannels.get(table);
    if (ch) {
      try {
        supabase.removeChannel(ch);
      } catch {}
      tableChannels.delete(table);
    }
  }
}

export function subscribeMasterDataFromSupabase<T = any>(
  collectionKey: string,
  callback: (data: T | null) => void
): () => void {
  if (!supabase) return () => {};
  const key = normalizeCollectionKey(collectionKey);
  const table = resolveSupabaseTable(key);

  if (!keyListeners.has(key)) {
    keyListeners.set(key, new Set());
  }
  const set = keyListeners.get(key)!;
  set.add(callback as RealtimeListener);

  ensureTableChannel(table);

  return () => {
    set.delete(callback as RealtimeListener);
    if (set.size === 0) {
      keyListeners.delete(key);
      cleanupUnusedChannel(table);
    }
  };
}

export function subscribeSettingsFromSupabase(callback: (settings: any | null) => void): () => void {
  return subscribeMasterDataFromSupabase('main_config', callback);
}

// ============================================================================
// PENOMORAN SURAT BERURUTAN VIA SUPABASE (PENGGANTI TRANSAKSI FIRESTORE)
// ============================================================================
export async function incrementSupabaseSequenceCounter(
  counterKey: string,
  localStorageKey: string,
  existingMaxUrutan: number = 0
): Promise<number> {
  let currentSeq = 0;
  try {
    const remote = await loadMasterDataFromSupabase<{ lastSeq?: number }>(counterKey);
    if (remote && typeof remote.lastSeq === 'number') {
      currentSeq = remote.lastSeq;
    }
  } catch {}

  try {
    const localSeq = parseInt(localStorage.getItem(localStorageKey) || '0', 10) || 0;
    currentSeq = Math.max(currentSeq, localSeq);
  } catch {}

  const nextSeq = Math.max(currentSeq, existingMaxUrutan) + 1;

  try {
    localStorage.setItem(localStorageKey, String(nextSeq));
  } catch {}

  await saveMasterDataToSupabase(counterKey, {
    lastSeq: nextSeq,
    updatedAt: new Date().toISOString(),
  });

  return nextSeq;
}

// ============================================================================
// EKSPOR & PULIHKAN BACKUP JSON VIA SUPABASE
// ============================================================================
export async function exportSupabaseBackup() {
  const collections: Record<string, any> = {};
  const summary: Record<string, number> = {};

  for (const key of SUPABASE_COLLECTION_KEYS) {
    try {
      const data = await loadMasterDataFromSupabase(key);
      if (data !== null && data !== undefined) {
        collections[key] = data;
        summary[key] = countPayloadItems(data);
      } else {
        collections[key] = [];
        summary[key] = 0;
      }
    } catch {
      collections[key] = [];
      summary[key] = 0;
    }
  }

  const settings = await loadSettingsFromSupabase();

  return {
    version: '2.0.0-supabase',
    exportedAt: new Date().toISOString(),
    projectId: supabaseUrl,
    databaseId: 'supabase-postgres',
    appName: 'SIM Pondok Pesantren Salaf Al-Maliki',
    settings: settings || null,
    collections,
    summary,
  };
}

export async function restoreSupabaseBackup(backup: any): Promise<{
  success: boolean;
  restoredKeys: string[];
  summary: Record<string, number>;
  message: string;
}> {
  if (!backup || typeof backup !== 'object') {
    throw new Error('Format file backup tidak valid. Harus berupa JSON.');
  }

  const targetCollections = backup.collections || (backup.santri ? backup : null);
  if (!targetCollections || typeof targetCollections !== 'object') {
    throw new Error('Data backup tidak memiliki struktur koleksi yang dapat dibaca.');
  }

  const restoredKeys: string[] = [];
  const summary: Record<string, number> = {};

  if (backup.settings) {
    await saveSettingsToSupabase(backup.settings);
    restoredKeys.push('main_config');
  }

  for (const key of SUPABASE_COLLECTION_KEYS) {
    if (key in targetCollections) {
      const itemData = targetCollections[key];
      if (itemData !== undefined && itemData !== null) {
        await saveMasterDataToSupabase(key, itemData);
        restoredKeys.push(key);
        summary[key] = countPayloadItems(itemData);
      }
    }
  }

  return {
    success: true,
    restoredKeys,
    summary,
    message: `Berhasil memulihkan ${restoredKeys.length} modul data ke database Supabase.`,
  };
}

// ============================================================================
// SUPABASE STORAGE (UPLOAD, PUBLIC URL & DELETE UNTUK FOTO, VIDEO, DOKUMEN, BACKUP)
// 100% Murni Supabase — Tanpa Firebase Storage / Google Drive
// ============================================================================
export const SUPABASE_STORAGE_BUCKET = 'madin-storage';

export async function uploadFileToSupabaseStorage(
  storagePath: string,
  file: File | Blob,
  contentType?: string
): Promise<{ publicUrl: string; path: string } | null> {
  if (!supabase || !isSupabaseConfigured()) return null;
  const cleanPath = storagePath.replace(/^\/+/, '');
  try {
    const { data, error } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(cleanPath, file, {
        contentType: contentType || file.type || 'application/octet-stream',
        upsert: true,
        cacheControl: '3600',
      });

    if (error) {
      console.warn(`[Supabase Storage] Gagal upload ${cleanPath}:`, error.message);
      return null;
    }

    const finalPath = data?.path || cleanPath;
    const { data: pubData } = supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(finalPath);

    return {
      path: finalPath,
      publicUrl: pubData?.publicUrl || '',
    };
  } catch (err) {
    console.warn(`[Supabase Storage] Exception saat upload ${cleanPath}:`, err);
    return null;
  }
}

export async function deleteFileFromSupabaseStorage(storagePath: string): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured() || !storagePath) return false;
  const cleanPath = storagePath.replace(/^\/+/, '');
  try {
    const { error } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .remove([cleanPath]);
    if (error) {
      console.warn(`[Supabase Storage] Gagal hapus ${cleanPath}:`, error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn(`[Supabase Storage] Exception saat hapus ${cleanPath}:`, err);
    return false;
  }
}

export function resolveProfileFotoUrl(
  record?: { foto?: string | null; foto_url?: string | null; avatar_url?: string | null } | null
): string {
  if (!record || typeof record !== 'object') return '';
  const candidates = [record.foto_url, record.avatar_url, record.foto];
  for (const raw of candidates) {
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed.length > 0 && trimmed !== 'null' && trimmed !== 'undefined') {
        return trimmed;
      }
    }
  }
  return '';
}

export async function updatePengurusProfileInSupabase<
  P extends {
    id: string;
    nama: string;
    jabatan?: string;
    kelasBimbingan?: string;
    mapel?: string;
    noWa?: string;
    noHp?: string;
    foto?: string;
    foto_url?: string;
    avatar_url?: string;
  },
  G extends {
    id?: string;
    nama: string;
    kelas?: string;
    mapel?: string;
    noWa?: string;
    jabatan?: string;
    foto?: string;
    foto_url?: string;
    avatar_url?: string;
  }
>(
  updatedPengurus: P,
  fallbackPengurusList: P[] = [],
  fallbackGuruList: G[] = [],
  previousNama?: string
): Promise<{
  success: boolean;
  updatedPengurusList: P[];
  updatedGuruList: G[];
}> {
  const cleanFoto = resolveProfileFotoUrl(updatedPengurus);
  const cleanId = String(updatedPengurus.id || '').trim();
  const cleanName = String(updatedPengurus.nama || '').trim().toLowerCase();
  const cleanPrevName = String(previousNama || '').trim().toLowerCase();

  const normalizedProfile: P = {
    ...updatedPengurus,
    foto: cleanFoto,
    foto_url: cleanFoto,
    avatar_url: cleanFoto,
  };

  let remotePengurus: P[] | null = null;
  let remoteGuru: G[] | null = null;
  try {
    [remotePengurus, remoteGuru] = await Promise.all([
      loadMasterDataFromSupabase<P[]>('pengurus'),
      loadMasterDataFromSupabase<G[]>('guru'),
    ]);
  } catch {}

  const basePengurus =
    Array.isArray(remotePengurus) && remotePengurus.length > 0
      ? remotePengurus
      : Array.isArray(fallbackPengurusList)
      ? fallbackPengurusList
      : [];

  const baseGuru =
    Array.isArray(remoteGuru) && remoteGuru.length > 0
      ? remoteGuru
      : Array.isArray(fallbackGuruList)
      ? fallbackGuruList
      : [];

  let matchedPengurus = false;
  const nextPengurusList = basePengurus.map((p) => {
    const pId = String(p?.id || '').trim();
    const pName = String(p?.nama || '').trim().toLowerCase();
    const isMatch =
      (cleanId && pId === cleanId) ||
      (cleanPrevName && pName === cleanPrevName) ||
      (cleanName && pName === cleanName);

    if (isMatch) {
      matchedPengurus = true;
      return {
        ...p,
        ...normalizedProfile,
        id: p.id || normalizedProfile.id,
        foto: cleanFoto,
        foto_url: cleanFoto,
        avatar_url: cleanFoto,
      };
    }
    return p;
  });

  if (!matchedPengurus) {
    nextPengurusList.unshift(normalizedProfile);
  }

  const nextGuruList = baseGuru.map((g) => {
    const gId = String(g?.id || '').trim();
    const gName = String(g?.nama || '').trim().toLowerCase();
    const isMatch =
      (cleanId && gId === cleanId) ||
      (cleanPrevName && gName === cleanPrevName) ||
      (cleanName && gName === cleanName);

    if (isMatch) {
      return {
        ...g,
        nama: normalizedProfile.nama,
        kelas: normalizedProfile.kelasBimbingan || g.kelas,
        mapel: normalizedProfile.mapel || g.mapel,
        noWa: normalizedProfile.noWa || g.noWa,
        jabatan: normalizedProfile.jabatan || g.jabatan,
        foto: cleanFoto,
        foto_url: cleanFoto,
        avatar_url: cleanFoto,
      };
    }
    return g;
  });

  const [savedPengurus, savedGuru] = await Promise.all([
    saveMasterDataToSupabase('pengurus', nextPengurusList),
    saveMasterDataToSupabase('guru', nextGuruList),
  ]);

  return {
    success: savedPengurus || savedGuru,
    updatedPengurusList: nextPengurusList,
    updatedGuruList: nextGuruList,
  };
}

