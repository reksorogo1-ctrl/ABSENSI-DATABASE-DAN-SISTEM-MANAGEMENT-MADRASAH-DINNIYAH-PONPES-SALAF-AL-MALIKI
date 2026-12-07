import {
  AppSettings,
  GuruPengajar,
  KelasMadrasah,
  MasterWaliKelasRecord,
  Pengurus,
  RaportArabWaliKelasConfig,
} from '../types';
import { INITIAL_WALI_KELAS } from '../data';
import { ALL_6_CLASSES, normalizeKelasLabel } from './qrAttendanceService';
import {
  DEFAULT_RAPORT_ARAB_CONFIG,
  mergeRaportArabConfig,
} from './arabicRaportService';
import {
  isSupabaseConfigured,
  loadMasterDataFromSupabase,
  saveMasterDataToSupabase,
  subscribeMasterDataFromSupabase,
  supabase,
} from '../services/supabase';
import { formatWhatsAppNumber } from './whatsappHelper';
import { isTeacherNameMatch } from '../serverTime';

export const WALI_KELAS_LOCAL_STORAGE_KEY = 'sim_wali_kelas';
const MADIN_WALI_KELAS_TABLE = 'madin_wali_kelas';

const DEFAULT_PHONE_BY_CLASS: Record<KelasMadrasah, string> = {
  '1 TSANAWIYAH': '6281234567801',
  '2 TSANAWIYAH': '6281234567817',
  '3 TSANAWIYAH': '6281234567814',
  '1 ALIYAH': '6281234567821',
  '2 ALIYAH': '6281234567822',
  '3 ALIYAH': '6281234567806',
};

export function lookupTeacherWaNumber(
  teacherName: string,
  guruList: GuruPengajar[] = [],
  pengurusList: Pengurus[] = []
): string {
  const cleanName = (teacherName || '').trim();
  if (!cleanName) return '';

  const matchedPengurus = pengurusList.find((p) => isTeacherNameMatch(p.nama, cleanName) && (p.noWa || p.noHp));
  if (matchedPengurus) {
    return formatWhatsAppNumber(matchedPengurus.noWa || matchedPengurus.noHp);
  }

  const matchedGuru = guruList.find((g) => isTeacherNameMatch(g.nama, cleanName) && g.noWa);
  if (matchedGuru) {
    return formatWhatsAppNumber(matchedGuru.noWa);
  }

  return '';
}

export function normalizeWaliKelasList(
  rawList: Partial<MasterWaliKelasRecord>[] | null | undefined,
  options?: {
    guruList?: GuruPengajar[];
    pengurusList?: Pengurus[];
    settings?: AppSettings;
  }
): MasterWaliKelasRecord[] {
  const guruList = options?.guruList || [];
  const pengurusList = options?.pengurusList || [];
  const raportConfig = options?.settings
    ? mergeRaportArabConfig(options.settings)
    : DEFAULT_RAPORT_ARAB_CONFIG;

  return ALL_6_CLASSES.map((kelas) => {
    const fromRaw = (rawList || []).find((item) => normalizeKelasLabel(String(item?.kelas || '')) === kelas);
    const fromRaport = raportConfig.waliKelasMap?.[kelas];
    const fromInitial = INITIAL_WALI_KELAS.find((w) => normalizeKelasLabel(w.kelas) === kelas);

    const namaWaliKelas = (
      fromRaw?.namaWaliKelas ||
      fromRaport?.nama ||
      fromInitial?.waliKelas ||
      DEFAULT_RAPORT_ARAB_CONFIG.waliKelasMap[kelas]?.nama ||
      ''
    ).trim();

    const lookedUpWa = lookupTeacherWaNumber(namaWaliKelas, guruList, pengurusList);
    const rawWa = fromRaw?.noWa || lookedUpWa || DEFAULT_PHONE_BY_CLASS[kelas] || '';
    const cleanedWa = formatWhatsAppNumber(rawWa);

    const ttdUrl = (fromRaw?.ttdUrl ?? fromRaport?.ttdUrl ?? '').trim();

    return {
      kelas,
      namaWaliKelas,
      noWa: cleanedWa,
      ttdUrl,
      updatedAt: fromRaw?.updatedAt || new Date().toISOString(),
    };
  });
}

export function buildInitialWaliKelasList(
  guruList: GuruPengajar[] = [],
  pengurusList: Pengurus[] = [],
  settings?: AppSettings
): MasterWaliKelasRecord[] {
  try {
    const saved = localStorage.getItem(WALI_KELAS_LOCAL_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return normalizeWaliKelasList(parsed, { guruList, pengurusList, settings });
      }
    }
  } catch {
    // Abaikan parse error
  }
  return normalizeWaliKelasList([], { guruList, pengurusList, settings });
}

export function resolveWaliKelasForClass(params: {
  kelas?: string | null;
  waliKelasList?: MasterWaliKelasRecord[];
  settings?: AppSettings;
  guruList?: GuruPengajar[];
  pengurusList?: Pengurus[];
  fallbackNama?: string;
  fallbackNoWa?: string;
}): MasterWaliKelasRecord {
  const {
    kelas,
    waliKelasList = [],
    settings,
    guruList = [],
    pengurusList = [],
    fallbackNama,
    fallbackNoWa,
  } = params;

  const normalizedKelas = normalizeKelasLabel(String(kelas || '')) || '1 TSANAWIYAH';
  const masterMatch = waliKelasList.find(
    (w) => normalizeKelasLabel(w.kelas) === normalizedKelas
  );
  const raportConfig = settings
    ? mergeRaportArabConfig(settings)
    : DEFAULT_RAPORT_ARAB_CONFIG;
  const raportMatch = raportConfig.waliKelasMap?.[normalizedKelas];
  const initialMatch = INITIAL_WALI_KELAS.find(
    (w) => normalizeKelasLabel(w.kelas) === normalizedKelas
  );

  const namaWaliKelas = (
    masterMatch?.namaWaliKelas ||
    raportMatch?.nama ||
    fallbackNama ||
    initialMatch?.waliKelas ||
    'Wali Kelas'
  ).trim();

  const noWa = formatWhatsAppNumber(
    masterMatch?.noWa ||
      lookupTeacherWaNumber(namaWaliKelas, guruList, pengurusList) ||
      fallbackNoWa ||
      DEFAULT_PHONE_BY_CLASS[normalizedKelas] ||
      ''
  );

  const ttdUrl = (masterMatch?.ttdUrl || raportMatch?.ttdUrl || '').trim();

  return {
    kelas: normalizedKelas,
    namaWaliKelas,
    noWa,
    ttdUrl,
    updatedAt: masterMatch?.updatedAt,
  };
}

export function syncWaliKelasListIntoSettings(
  settings: AppSettings,
  waliKelasList: MasterWaliKelasRecord[]
): AppSettings {
  const currentConfig = mergeRaportArabConfig(settings);
  const nextWaliMap: Record<string, RaportArabWaliKelasConfig> = {
    ...currentConfig.waliKelasMap,
  };

  ALL_6_CLASSES.forEach((kelas) => {
    const match = waliKelasList.find((w) => normalizeKelasLabel(w.kelas) === kelas);
    if (match) {
      nextWaliMap[kelas] = {
        nama: match.namaWaliKelas,
        ttdUrl: match.ttdUrl || '',
      };
    }
  });

  return {
    ...settings,
    raport_arab_config: {
      ...currentConfig,
      waliKelasMap: nextWaliMap,
    },
  };
}

export function syncSettingsRaportMapIntoWaliKelasList(
  currentList: MasterWaliKelasRecord[],
  waliKelasMap?: Record<string, RaportArabWaliKelasConfig>,
  guruList: GuruPengajar[] = [],
  pengurusList: Pengurus[] = []
): MasterWaliKelasRecord[] {
  if (!waliKelasMap) return currentList;
  return ALL_6_CLASSES.map((kelas) => {
    const existing = currentList.find((w) => normalizeKelasLabel(w.kelas) === kelas);
    const fromMap = waliKelasMap[kelas];
    const nextNama = (fromMap?.nama ?? existing?.namaWaliKelas ?? '').trim();
    const nextTtd = (fromMap?.ttdUrl ?? existing?.ttdUrl ?? '').trim();
    const existingWa = formatWhatsAppNumber(existing?.noWa);
    const nextWa =
      existingWa ||
      lookupTeacherWaNumber(nextNama, guruList, pengurusList) ||
      DEFAULT_PHONE_BY_CLASS[kelas];

    return {
      kelas,
      namaWaliKelas: nextNama,
      noWa: nextWa,
      ttdUrl: nextTtd,
      updatedAt: new Date().toISOString(),
    };
  });
}

function parseDirectTableRows(rows: any[]): Partial<MasterWaliKelasRecord>[] {
  const parsed: Partial<MasterWaliKelasRecord>[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    if (Array.isArray(row.payload)) {
      return row.payload;
    }
    const rawKelas = row.kelas || row.id || row.collection_key;
    const norm = normalizeKelasLabel(String(rawKelas || ''));
    if (norm) {
      parsed.push({
        kelas: norm,
        namaWaliKelas: String(row.nama_wali_kelas ?? row.namaWaliKelas ?? row.waliKelas ?? '').trim(),
        noWa: String(row.no_wa ?? row.noWa ?? '').trim(),
        ttdUrl: String(row.ttd_url ?? row.ttdUrl ?? '').trim(),
        updatedAt: row.updated_at || row.updatedAt,
      });
    }
  }
  return parsed;
}

export async function loadWaliKelasFromSupabase(options?: {
  guruList?: GuruPengajar[];
  pengurusList?: Pengurus[];
  settings?: AppSettings;
}): Promise<MasterWaliKelasRecord[] | null> {
  // 1. Coba baca tabel khusus madin_wali_kelas jika tersedia di Supabase
  if (supabase && isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.from(MADIN_WALI_KELAS_TABLE).select('*');
      if (!error && Array.isArray(data) && data.length > 0) {
        const directParsed = parseDirectTableRows(data);
        if (directParsed.length > 0) {
          return normalizeWaliKelasList(directParsed, options);
        }
      }
    } catch {
      // Tabel madin_wali_kelas opsional jika user memakai arsitektur 9 tabel utama
    }
  }

  // 2. Fallback & sumber utama terstruktur: koleksi wali_kelas (madin_pengaturan)
  const remote = await loadMasterDataFromSupabase<Partial<MasterWaliKelasRecord>[]>('wali_kelas');
  if (Array.isArray(remote) && remote.length > 0) {
    return normalizeWaliKelasList(remote, options);
  }

  return null;
}

export async function saveWaliKelasToSupabase(
  list: MasterWaliKelasRecord[]
): Promise<{ success: boolean; syncedDirectTable: boolean }> {
  const normalized = normalizeWaliKelasList(list);
  try {
    localStorage.setItem(WALI_KELAS_LOCAL_STORAGE_KEY, JSON.stringify(normalized));
  } catch {}

  let syncedDirectTable = false;
  if (supabase && isSupabaseConfigured()) {
    try {
      const rows = normalized.map((item) => ({
        id: item.kelas,
        kelas: item.kelas,
        nama_wali_kelas: item.namaWaliKelas,
        no_wa: item.noWa,
        ttd_url: item.ttdUrl,
        updated_at: new Date().toISOString(),
      }));
      const { error } = await supabase
        .from(MADIN_WALI_KELAS_TABLE)
        .upsert(rows, { onConflict: 'id' });
      if (!error) {
        syncedDirectTable = true;
      } else {
        // Coba format 5 kolom JSONB apabila user membuat madin_wali_kelas dengan skema standar madin_*
        const { error: errJsonb } = await supabase.from(MADIN_WALI_KELAS_TABLE).upsert(
          [
            {
              id: 'wali_kelas',
              collection_key: 'wali_kelas',
              payload: normalized,
              total_records: normalized.length,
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
      // Tidak menggagalkan penyimpanan utama jika tabel SQL terpisah belum dibuat
    }
  }

  const masterSaved = await saveMasterDataToSupabase('wali_kelas', normalized);
  return {
    success: masterSaved || syncedDirectTable || !isSupabaseConfigured(),
    syncedDirectTable,
  };
}

export function subscribeWaliKelasFromSupabase(
  onUpdate: (list: MasterWaliKelasRecord[]) => void,
  options?: {
    guruList?: GuruPengajar[];
    pengurusList?: Pengurus[];
    settings?: AppSettings;
  }
): () => void {
  const unsubMaster = subscribeMasterDataFromSupabase<Partial<MasterWaliKelasRecord>[]>(
    'wali_kelas',
    (data) => {
      if (Array.isArray(data) && data.length > 0) {
        onUpdate(normalizeWaliKelasList(data, options));
      }
    }
  );

  let directChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
  if (supabase && isSupabaseConfigured()) {
    try {
      directChannel = supabase
        .channel(`madin_wali_kelas_${Date.now()}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: MADIN_WALI_KELAS_TABLE },
          async () => {
            const latest = await loadWaliKelasFromSupabase(options);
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
