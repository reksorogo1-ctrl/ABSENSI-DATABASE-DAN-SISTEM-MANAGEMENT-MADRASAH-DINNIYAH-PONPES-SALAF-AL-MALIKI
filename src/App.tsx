import React, { useState, useEffect } from 'react';
import { 
  Santri, AbsensiSantriRecord, AbsensiGuruRecord, JadwalPelajaran, 
  GuruPengajar, NadzhomRecord, NilaiUjianRecord, AppSettings, DashboardStats, AuthSession,
  SyahriyahRecord, UangSakuRecord, KurikulumKitabRecord,
  Pengurus, KalenderAkademikEvent, UjianSantriRecord, IzinMengajarRequest,
  SilabusMemaknaiRecord, MasterWaliKelasRecord
} from './types';
import {
  WALI_KELAS_LOCAL_STORAGE_KEY,
  buildInitialWaliKelasList,
  loadWaliKelasFromSupabase,
  saveWaliKelasToSupabase,
  subscribeWaliKelasFromSupabase,
  syncSettingsRaportMapIntoWaliKelasList,
  syncWaliKelasListIntoSettings
} from './lib/waliKelasService';
import {
  KALENDER_LOCAL_STORAGE_KEY,
  KALENDER_SEEDED_FLAG_KEY,
  OFFICIAL_ALMALIKI_KALENDER_EVENTS,
  checkAndTriggerUpcomingAgendaNotifications,
  deleteKalenderRowFromDirectTable,
  loadKalenderFromAllSupabaseStores,
  mergeWithOfficialAlMalikiEvents,
  saveKalenderToAllSupabaseStores,
  sortKalenderEvents,
  subscribeKalenderFromAllSupabaseStores
} from './lib/kalenderAkademikService';
import { calculateGuruAttendanceScore } from './lib/guruAttendanceScoring';
import { 
  DEFAULT_SPREADSHEET_ID, DEFAULT_SETTINGS, INITIAL_SANTRI_LIST, 
  INITIAL_GURU_LIST, INITIAL_JADWAL_LIST, INITIAL_NADZHOM_LIST, 
  INITIAL_NILAI_LIST, INITIAL_ABSENSI_SANTRI, INITIAL_ABSENSI_GURU,
  INITIAL_SYAHRIYAH_LIST, INITIAL_UANG_SAKU_LIST, INITIAL_KURIKULUM_LIST,
  INITIAL_PENGURUS_LIST, INITIAL_UJIAN_SANTRI_LIST,
  INITIAL_IZIN_MENGAJAR_LIST, INITIAL_SILABUS_MEMAKNAI
} from './data';
import {
  loadSettingsFromSupabase,
  saveSettingsToSupabase,
  subscribeSettingsFromSupabase,
  saveMasterDataToSupabase,
  loadMasterDataFromSupabase,
  subscribeMasterDataFromSupabase,
  deleteExportedAttendanceFromSupabase,
  resetGuruRekap30HariOnlyInSupabase,
  clearGuruLogAktivitasOnlyInSupabase,
  resolveProfileFotoUrl,
  updatePengurusProfileInSupabase,
  isSupabaseConfigured
} from './services/supabase';
import {
  broadcastAttendanceUpdate,
  subscribeAttendanceUpdates,
  broadcastScheduleUpdate,
  subscribeScheduleUpdates,
  broadcastIzinMengajarUpdate,
  subscribeIzinMengajarUpdates,
  broadcastNadzhomUpdate,
  subscribeNadzhomUpdates,
  getServerTime,
  checkPresensiSchedule,
  isTeacherNameMatch,
  parseScheduleTimeWindowSeconds,
  toWibDate
} from './serverTime';
import { AdminDashboard } from './components/AdminDashboard';
import { WaliSantriPortal } from './components/WaliSantriPortal';
import { PengurusDashboard } from './components/PengurusDashboard';
import { DoorTransition } from './components/DoorTransition';
import { LoginScreen } from './components/LoginScreen';
import { PublicQrAttendanceFlow } from './components/PublicQrAttendanceFlow';
import { motion, AnimatePresence } from 'motion/react';

function deduplicateSantriList(list: Santri[]): Santri[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  return list.filter((s, idx) => {
    const rawId = s?.id ? String(s.id).trim() : `temp-${idx}`;
    if (!rawId || seen.has(rawId)) {
      return false;
    }
    seen.add(rawId);
    return true;
  });
}

function deduplicateGuruList(list: GuruPengajar[]): GuruPengajar[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  return list.filter((g, idx) => {
    const rawId = g?.id ? String(g.id).trim() : `${g?.nama || ''}-${g?.kelas || ''}-${g?.mapel || ''}-${idx}`;
    if (!rawId || seen.has(rawId)) {
      return false;
    }
    seen.add(rawId);
    return true;
  });
}

// Sinkronisasi data login pengurus dengan data guru pengajar secara real-time (1:1)
export function syncPengurusWithGuru(currentPengurus: Pengurus[], currentGuruList: GuruPengajar[]): Pengurus[] {
  if (!currentGuruList || currentGuruList.length === 0) return currentPengurus || [];

  const usedIds = new Set<string>();

  return currentGuruList.map((guru, index) => {
    let guruId = (guru.id && String(guru.id).trim()) || `GP-${index + 1}`;
    if (usedIds.has(guruId)) {
      guruId = `${guruId}-${index + 1}`;
    }
    usedIds.add(guruId);

    const cleanGuruName = (guru.nama || '').trim().toLowerCase();

    // Cari apakah sudah ada data pengurus yang cocok berdasarkan ID atau nama
    const existing = currentPengurus?.find(p => 
      (p.id && guru.id && p.id === guru.id) ||
      (p.nama && p.nama.trim().toLowerCase() === cleanGuruName) ||
      (p.id === guruId)
    );

    const defaultJabatan = guru.jabatan || (guru.kelas ? `Dewan Pengajar / Asatidz (${guru.kelas})` : 'Dewan Pengajar / Asatidz');

    const existingFoto = resolveProfileFotoUrl(existing);
    const guruFoto = resolveProfileFotoUrl(guru);
    const resolvedFoto = existingFoto || guruFoto || '';

    if (existing) {
      return {
        ...existing,
        id: guruId, // Selalu gunakan ID slot unik guru agar tidak bentrok key di React
        nama: guru.nama, // Selalu tersinkron dengan nama guru
        password: existing.password || 'pengurus123',
        jabatan: existing.jabatan || defaultJabatan,
        kelasBimbingan: guru.kelas || existing.kelasBimbingan || 'Semua Kelas',
        mapel: guru.mapel || existing.mapel || 'Kitab Kuning',
        noWa: existing.noWa || guru.noWa || '081234567801',
        foto: resolvedFoto,
        foto_url: resolvedFoto,
        avatar_url: resolvedFoto,
        pin: existing.pin || '',
        tugasUtama: existing.tugasUtama || guru.tugasUtama || `Pengajar Fan ${guru.mapel || 'Kitab'} & Pembina Santri`
      };
    }

    return {
      id: guruId,
      nama: guru.nama,
      password: 'pengurus123',
      pin: '',
      jabatan: defaultJabatan,
      kelasBimbingan: guru.kelas || 'Semua Kelas',
      mapel: guru.mapel || 'Kitab Kuning',
      noWa: guru.noWa || '081234567801',
      foto: resolvedFoto,
      foto_url: resolvedFoto,
      avatar_url: resolvedFoto,
      email: `${cleanGuruName.replace(/[^a-z0-9]/g, '')}@almaliki.ac.id`,
      tugasUtama: `Pengajar Fan ${guru.mapel || 'Kitab'} & Pembina Santri`
    };
  });
}

export function isAuthorizedAdminEmail(candidateEmail: string | undefined | null, currentSettings: AppSettings): boolean {
  if (!candidateEmail) return false;
  const cleanCandidate = candidateEmail.trim().toLowerCase();

  const allowedSet = new Set<string>();
  const rawList = [
    currentSettings.email_admin,
    currentSettings.email_pesantren,
    'reksorogo1@gmail.com'
  ];

  rawList.forEach(item => {
    if (typeof item === 'string') {
      item.split(/[,;\s]+/).forEach(part => {
        const c = part.trim().toLowerCase();
        if (c && c.includes('@')) {
          allowedSet.add(c);
        }
      });
    }
  });

  return allowedSet.has(cleanCandidate);
}

export default function App() {
  // Cinematic sliding-door transition played right after a successful login
  const [showDoors, setShowDoors] = useState<boolean>(false);
  const [showPublicQrScanner, setShowPublicQrScanner] = useState<boolean>(false);

  // Session State - dipersistensikan di localStorage agar sesi tidak restart / logout di HP
  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const saved = localStorage.getItem('sim_auth_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Otomatis simpan sesi ke localStorage
  useEffect(() => {
    if (session) {
      localStorage.setItem('sim_auth_session', JSON.stringify(session));
    } else {
      localStorage.removeItem('sim_auth_session');
    }
  }, [session]);

  // Menjaga sesi login di HP agar tidak restart saat berpindah aplikasi atau tab background
  useEffect(() => {
    const handleRestoreOnResume = () => {
      try {
        const saved = localStorage.getItem('sim_auth_session');
        if (saved && !session) {
          console.info('Memulihkan sesi login HP dari penyimpanan persisten');
          setSession(JSON.parse(saved));
        }
      } catch {}
    };

    window.addEventListener('pageshow', handleRestoreOnResume);
    window.addEventListener('focus', handleRestoreOnResume);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') handleRestoreOnResume();
    });

    return () => {
      window.removeEventListener('pageshow', handleRestoreOnResume);
      window.removeEventListener('focus', handleRestoreOnResume);
    };
  }, [session]);
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Remember Me & Forgot Password State
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState<boolean>(false);

  const safeReadArray = <T,>(storageKey: string, fallback: T[]): T[] => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return fallback;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return fallback;
      return parsed.filter((item): item is T => item !== null && item !== undefined && typeof item === 'object');
    } catch {
      return fallback;
    }
  };

  // App Data (Supabase Realtime + Cache Lokal)
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('sim_settings');
      const parsed = saved ? JSON.parse(saved) : null;
      return parsed && typeof parsed === 'object' ? parsed : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [santriList, setSantriList] = useState<Santri[]>(() => {
    return deduplicateSantriList(safeReadArray<Santri>('sim_santri', INITIAL_SANTRI_LIST));
  });
  const [guruList, setGuruList] = useState<GuruPengajar[]>(() => {
    return deduplicateGuruList(safeReadArray<GuruPengajar>('sim_guru', INITIAL_GURU_LIST));
  });
  const [jadwalList, setJadwalList] = useState<JadwalPelajaran[]>(() => {
    return safeReadArray<JadwalPelajaran>('sim_jadwal', INITIAL_JADWAL_LIST);
  });
  const [nadzhomList, setNadzhomList] = useState<NadzhomRecord[]>(() => {
    return safeReadArray<NadzhomRecord>('sim_nadzhom', INITIAL_NADZHOM_LIST);
  });
  const [nilaiList, setNilaiList] = useState<NilaiUjianRecord[]>(() => {
    return safeReadArray<NilaiUjianRecord>('sim_nilai', INITIAL_NILAI_LIST);
  });
  const [absensiSantriList, setAbsensiSantriList] = useState<AbsensiSantriRecord[]>(() => {
    return safeReadArray<AbsensiSantriRecord>('sim_absensi_santri', []);
  });
  const [absensiGuruList, setAbsensiGuruList] = useState<AbsensiGuruRecord[]>(() => {
    return safeReadArray<AbsensiGuruRecord>('sim_absensi_guru', []);
  });
  const [rekapSantriHistoryList, setRekapSantriHistoryList] = useState<AbsensiSantriRecord[]>(() => {
    return safeReadArray<AbsensiSantriRecord>('sim_rekap_santri_harian_history', []);
  });
  const [rekapGuruHistoryList, setRekapGuruHistoryList] = useState<AbsensiGuruRecord[]>(() => {
    return safeReadArray<AbsensiGuruRecord>('sim_rekap_guru_harian_history', []);
  });
  const [rekapGuruResetKeys, setRekapGuruResetKeys] = useState<string[]>(() => {
    return safeReadArray<string>('sim_rekap_guru_reset_keys', []);
  });


  // New features data states (Syahriyah, Uang Saku, Kurikulum)
  const [syahriyahList, setSyahriyahList] = useState<SyahriyahRecord[]>(() => {
    return safeReadArray<SyahriyahRecord>('sim_syahriyah', INITIAL_SYAHRIYAH_LIST);
  });
  const [uangSakuList, setUangSakuList] = useState<UangSakuRecord[]>(() => {
    return safeReadArray<UangSakuRecord>('sim_uang_saku', INITIAL_UANG_SAKU_LIST);
  });
  const [kurikulumList, setKurikulumList] = useState<KurikulumKitabRecord[]>(() => {
    const saved = localStorage.getItem('sim_kurikulum');
    if (saved) {
      try {
        const parsed: KurikulumKitabRecord[] = JSON.parse(saved);
        const existingKeys = new Set(parsed.map(k => `${k.kelas}__${k.mapel.trim().toLowerCase()}`));
        const missing = INITIAL_KURIKULUM_LIST.filter(k => !existingKeys.has(`${k.kelas}__${k.mapel.trim().toLowerCase()}`));
        if (missing.length > 0) {
          const merged = [...parsed, ...missing];
          localStorage.setItem('sim_kurikulum', JSON.stringify(merged));
          return merged;
        }
        return parsed;
      } catch (e) {
        console.error('Error parsing sim_kurikulum:', e);
      }
    }
    return INITIAL_KURIKULUM_LIST;
  });
  const [silabusList, setSilabusList] = useState<SilabusMemaknaiRecord[]>(() => {
    const saved = localStorage.getItem('sim_silabus');
    return saved ? JSON.parse(saved) : INITIAL_SILABUS_MEMAKNAI;
  });

  // Pengurus, Kalender Akademik, & Ujian Santri Data States
  const [pengurusList, setPengurusList] = useState<Pengurus[]>(() => {
    const saved = localStorage.getItem('sim_pengurus');
    const raw = saved ? JSON.parse(saved) : INITIAL_PENGURUS_LIST;
    const initialGurus = (localStorage.getItem('sim_guru') ? JSON.parse(localStorage.getItem('sim_guru')!) : INITIAL_GURU_LIST);
    return syncPengurusWithGuru(raw, initialGurus);
  });

  const [waliKelasList, setWaliKelasList] = useState<MasterWaliKelasRecord[]>(() => {
    return buildInitialWaliKelasList(guruList, pengurusList, settings);
  });

  const pengurusHydratedRef = React.useRef<boolean>(false);

  // Menjaga jumlah login pengurus sama dengan data guru pengajar secara real-time (tanpa menimpa Supabase saat hidrasi awal)
  useEffect(() => {
    setPengurusList(prev => {
      const synced = syncPengurusWithGuru(prev, guruList);
      if (synced.length !== prev.length || JSON.stringify(synced) !== JSON.stringify(prev)) {
        localStorage.setItem('sim_pengurus', JSON.stringify(synced));
        if (pengurusHydratedRef.current) {
          saveMasterDataToSupabase('pengurus', synced);
        }
        return synced;
      }
      return prev;
    });
  }, [guruList]);

  // Sinkronkan otomatis data session Pengurus (termasuk foto_url/avatar_url) di localStorage setiap kali pengurusList diperbarui
  useEffect(() => {
    if (session?.role !== 'pengurus' || !pengurusList.length) return;
    const matched =
      pengurusList.find(p => p.id === (session.pengurusData?.id || session.identifier)) ||
      pengurusList.find(p => session.pengurusData?.nama && isTeacherNameMatch(p.nama, session.pengurusData.nama));
    if (!matched) return;

    const currentFoto = resolveProfileFotoUrl(session.pengurusData);
    const nextFoto = resolveProfileFotoUrl(matched);
    if (
      currentFoto !== nextFoto ||
      session.pengurusData?.nama !== matched.nama ||
      session.pengurusData?.jabatan !== matched.jabatan ||
      session.pengurusData?.kelasBimbingan !== matched.kelasBimbingan ||
      session.pengurusData?.noWa !== matched.noWa
    ) {
      const nextSession: AuthSession = {
        ...session,
        identifier: matched.id,
        pengurusData: {
          ...matched,
          foto: nextFoto,
          foto_url: nextFoto,
          avatar_url: nextFoto
        }
      };
      localStorage.setItem('sim_auth_session', JSON.stringify(nextSession));
      setSession(nextSession);
    }
  }, [pengurusList, session]);
  const [kalenderList, setKalenderList] = useState<KalenderAkademikEvent[]>(() => {
    const saved = localStorage.getItem(KALENDER_LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as KalenderAkademikEvent[];
        const filtered = parsed.filter(e =>
          e.id !== 'EVT-001' &&
          e.id !== 'EVT-002' &&
          !e.judul.toLowerCase().includes('rapat pleno dewan pengurus') &&
          !e.judul.toLowerCase().includes('pekan ujian muhafadzoh')
        );
        const hasSeededFlag = Boolean(localStorage.getItem(KALENDER_SEEDED_FLAG_KEY));
        if (filtered.length === 0 || (!hasSeededFlag && !filtered.some(e => e.id?.startsWith('ALM-')))) {
          const seeded = mergeWithOfficialAlMalikiEvents(filtered);
          localStorage.setItem(KALENDER_LOCAL_STORAGE_KEY, JSON.stringify(seeded));
          localStorage.setItem(KALENDER_SEEDED_FLAG_KEY, 'true');
          return seeded;
        }
        const sorted = sortKalenderEvents(filtered);
        localStorage.setItem(KALENDER_LOCAL_STORAGE_KEY, JSON.stringify(sorted));
        return sorted;
      } catch {
        return sortKalenderEvents(OFFICIAL_ALMALIKI_KALENDER_EVENTS);
      }
    }
    const seeded = sortKalenderEvents(OFFICIAL_ALMALIKI_KALENDER_EVENTS);
    try {
      localStorage.setItem(KALENDER_LOCAL_STORAGE_KEY, JSON.stringify(seeded));
      localStorage.setItem(KALENDER_SEEDED_FLAG_KEY, 'true');
    } catch {}
    return seeded;
  });
  const [ujianList, setUjianList] = useState<UjianSantriRecord[]>(() => {
    return safeReadArray<UjianSantriRecord>('sim_ujian_kitab', INITIAL_UJIAN_SANTRI_LIST);
  });
  const [izinMengajarList, setIzinMengajarList] = useState<IzinMengajarRequest[]>(() => {
    return safeReadArray<IzinMengajarRequest>('sim_izin_mengajar', INITIAL_IZIN_MENGAJAR_LIST);
  });

  // Otomatis simpan rekap saat berganti hari / bulan dan pemeliharaan arsip harian
  useEffect(() => {
    const checkDayAndMonthChange = () => {
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const currentMonthStr = todayStr.slice(0, 7); // Format: YYYY-MM
      const lastActiveDate = localStorage.getItem('sim_active_dashboard_date');
      const lastActiveMonth = localStorage.getItem('sim_active_dashboard_month');

      // 1. Cek Ganti Bulan: Rekapan bulanan otomatis reset ke nol saat ganti bulan baru, dan arsip tersimpan aman
      if (!lastActiveMonth) {
        localStorage.setItem('sim_active_dashboard_month', currentMonthStr);
      } else if (lastActiveMonth !== currentMonthStr) {
        try {
          const currentGuru = JSON.parse(localStorage.getItem('sim_absensi_guru') || '[]');
          const currentSantri = JSON.parse(localStorage.getItem('sim_absensi_santri') || '[]');
          if (currentGuru.length > 0) {
            const prevHistory = JSON.parse(localStorage.getItem('sim_rekap_guru_harian_history') || '[]');
            localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify([...currentGuru, ...prevHistory]));
          }
          if (currentSantri.length > 0) {
            const prevHistoryS = JSON.parse(localStorage.getItem('sim_rekap_santri_harian_history') || '[]');
            localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify([...currentSantri, ...prevHistoryS]));
          }
        } catch {}

        // Reset sesi absensi harian ke nol (0) untuk bulan baru
        setAbsensiSantriList([]);
        setAbsensiGuruList([]);
        localStorage.setItem('sim_absensi_santri', JSON.stringify([]));
        localStorage.setItem('sim_absensi_guru', JSON.stringify([]));
        localStorage.setItem('sim_active_dashboard_month', currentMonthStr);
        localStorage.setItem('sim_active_dashboard_date', todayStr);
        return;
      }

      // 2. Cek Ganti Hari dalam bulan yang sama
      if (!lastActiveDate) {
        localStorage.setItem('sim_active_dashboard_date', todayStr);
      } else if (lastActiveDate !== todayStr) {
        // Hari telah berganti: simpan cadangan arsip ke riwayat lokal tanpa menghapus data aktif
        try {
          const currentGuru = JSON.parse(localStorage.getItem('sim_absensi_guru') || '[]');
          const currentSantri = JSON.parse(localStorage.getItem('sim_absensi_santri') || '[]');
          if (currentGuru.length > 0) {
            const prevHistory = JSON.parse(localStorage.getItem('sim_rekap_guru_harian_history') || '[]');
            localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify([...currentGuru, ...prevHistory]));
          }
          if (currentSantri.length > 0) {
            const prevHistoryS = JSON.parse(localStorage.getItem('sim_rekap_santri_harian_history') || '[]');
            localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify([...currentSantri, ...prevHistoryS]));
          }
        } catch {}

        localStorage.setItem('sim_active_dashboard_date', todayStr);
        localStorage.setItem('sim_last_active_date', todayStr);
      }
    };

    checkDayAndMonthChange();
    const timer = setInterval(checkDayAndMonthChange, 30000);
    return () => clearInterval(timer);
  }, []);

  // Login Form State
  const [loginMode, setLoginMode] = useState<'wali' | 'pengurus' | 'admin'>('wali');
  
  // Wali Santri login uses NAMA SANTRI as identifier, and NIS as password (editable in Option Panel)
  const [santriNamaInput, setSantriNamaInput] = useState<string>('');
  const [santriPasswordInput, setSantriPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Pengurus login uses NAMA PENGURUS and PASSWORD (editable in Option Panel)
  const [pengurusNamaInput, setPengurusNamaInput] = useState<string>('');
  const [pengurusPasswordInput, setPengurusPasswordInput] = useState<string>('');

  // Admin login uses username 'admin' and fixed/editable password (diisi mandiri oleh admin)
  const [adminUsername, setAdminUsername] = useState<string>('');
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');

  const refreshAllDataFromSupabase = async () => {
    await Promise.all([
      loadSettingsFromSupabase().then((remoteSettings) => {
        if (remoteSettings && typeof remoteSettings === 'object') {
          setSettings((prev) => {
            const merged = { ...prev, ...remoteSettings };
            localStorage.setItem('sim_settings', JSON.stringify(merged));
            return merged;
          });
        }
      }),
      loadMasterDataFromSupabase<Santri[]>('santri').then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          const cleaned = deduplicateSantriList(data);
          setSantriList(cleaned);
          localStorage.setItem('sim_santri', JSON.stringify(cleaned));
        }
      }),
      loadMasterDataFromSupabase<GuruPengajar[]>('guru').then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          const cleaned = deduplicateGuruList(data);
          setGuruList(cleaned);
          localStorage.setItem('sim_guru', JSON.stringify(cleaned));
        }
      }),
      loadMasterDataFromSupabase<JadwalPelajaran[]>('jadwal').then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setJadwalList(data);
          localStorage.setItem('sim_jadwal', JSON.stringify(data));
          broadcastScheduleUpdate(data, 'Supabase');
        }
      }),
      loadMasterDataFromSupabase<AbsensiSantriRecord[]>('absensi_santri').then((data) => {
        if (data && Array.isArray(data)) {
          setAbsensiSantriList(data);
          localStorage.setItem('sim_absensi_santri', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<AbsensiGuruRecord[]>('absensi_guru').then((data) => {
        if (data && Array.isArray(data)) {
          setAbsensiGuruList(data);
          localStorage.setItem('sim_absensi_guru', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<NilaiUjianRecord[]>('nilai').then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setNilaiList(data);
          localStorage.setItem('sim_nilai', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<NadzhomRecord[]>('nadzhom').then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setNadzhomList(data);
          localStorage.setItem('sim_nadzhom', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<SyahriyahRecord[]>('syahriyah').then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setSyahriyahList(data);
          localStorage.setItem('sim_syahriyah', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<UangSakuRecord[]>('uang_saku').then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setUangSakuList(data);
          localStorage.setItem('sim_uang_saku', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<KurikulumKitabRecord[]>('kurikulum').then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setKurikulumList(data);
          localStorage.setItem('sim_kurikulum', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<SilabusMemaknaiRecord[]>('silabus').then((data) => {
        if (data && Array.isArray(data)) {
          setSilabusList(data);
          localStorage.setItem('sim_silabus', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<Pengurus[]>('pengurus').then((data) => {
        pengurusHydratedRef.current = true;
        if (data && Array.isArray(data) && data.length > 0) {
          const normalized = data.map(p => {
            const resolvedFoto = resolveProfileFotoUrl(p);
            return {
              ...p,
              foto: resolvedFoto,
              foto_url: resolvedFoto,
              avatar_url: resolvedFoto
            };
          });
          setPengurusList(normalized);
          localStorage.setItem('sim_pengurus', JSON.stringify(normalized));
        }
      }),
      loadKalenderFromAllSupabaseStores().then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          const hasOfficial = data.some(e => e.id?.startsWith('ALM-'));
          const alreadySeeded = Boolean(localStorage.getItem(KALENDER_SEEDED_FLAG_KEY));
          if (!hasOfficial && !alreadySeeded) {
            const merged = mergeWithOfficialAlMalikiEvents(data);
            setKalenderList(merged);
            localStorage.setItem(KALENDER_SEEDED_FLAG_KEY, 'true');
            saveKalenderToAllSupabaseStores(merged);
          } else {
            const sorted = sortKalenderEvents(data);
            setKalenderList(sorted);
            localStorage.setItem(KALENDER_LOCAL_STORAGE_KEY, JSON.stringify(sorted));
          }
        } else {
          // Tabel kalender masih kosong di Supabase: otomatis isi jadwal resmi Al Maliki
          const seeded = sortKalenderEvents(OFFICIAL_ALMALIKI_KALENDER_EVENTS);
          setKalenderList(seeded);
          localStorage.setItem(KALENDER_SEEDED_FLAG_KEY, 'true');
          saveKalenderToAllSupabaseStores(seeded);
        }
      }),
      loadMasterDataFromSupabase<UjianSantriRecord[]>('ujian_kitab').then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setUjianList(data);
          localStorage.setItem('sim_ujian_kitab', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<IzinMengajarRequest[]>('izin_mengajar').then((data) => {
        if (data && Array.isArray(data)) {
          setIzinMengajarList(data);
          localStorage.setItem('sim_izin_mengajar', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<AbsensiSantriRecord[]>('rekap_santri_history').then((data) => {
        if (data && Array.isArray(data)) {
          setRekapSantriHistoryList(data);
          localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<AbsensiGuruRecord[]>('rekap_guru_history').then((data) => {
        if (data && Array.isArray(data)) {
          setRekapGuruHistoryList(data);
          localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(data));
        }
      }),
      loadMasterDataFromSupabase<string[]>('rekap_guru_reset_keys').then((data) => {
        if (data && Array.isArray(data)) {
          setRekapGuruResetKeys(data);
          localStorage.setItem('sim_rekap_guru_reset_keys', JSON.stringify(data));
        }
      }),
      loadWaliKelasFromSupabase({ guruList, pengurusList, settings }).then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setWaliKelasList(data);
          try {
            localStorage.setItem(WALI_KELAS_LOCAL_STORAGE_KEY, JSON.stringify(data));
          } catch {}
        }
      }),
    ]);
  };

  useEffect(() => {
    // 100% Murni Supabase Realtime (postgres_changes) untuk seluruh role RBAC (Admin, Pengurus, Walisantri).
    // 1. Muat seluruh data & pengaturan dari Supabase
    refreshAllDataFromSupabase();

    const unsubscribeSettings = subscribeSettingsFromSupabase((remoteSettings) => {
      if (remoteSettings && typeof remoteSettings === 'object') {
        setSettings((prev) => {
          const merged = { ...prev, ...remoteSettings };
          localStorage.setItem('sim_settings', JSON.stringify(merged));
          return merged;
        });
      }
    });

    // 2. Subscriptions Supabase Realtime (postgres_changes) untuk seluruh modul utama
    const unsubSantri = subscribeMasterDataFromSupabase<Santri[]>('santri', (data) => {
      if (data && Array.isArray(data)) {
        const cleaned = deduplicateSantriList(data);
        setSantriList(cleaned);
        localStorage.setItem('sim_santri', JSON.stringify(cleaned));
      }
    });
    const unsubGuru = subscribeMasterDataFromSupabase<GuruPengajar[]>('guru', (data) => {
      if (data && Array.isArray(data)) {
        const cleaned = deduplicateGuruList(data);
        setGuruList(cleaned);
        localStorage.setItem('sim_guru', JSON.stringify(cleaned));
      }
    });
    const unsubAbsSantri = subscribeMasterDataFromSupabase<AbsensiSantriRecord[]>('absensi_santri', (data) => {
      if (data && Array.isArray(data)) {
        setAbsensiSantriList(data);
        localStorage.setItem('sim_absensi_santri', JSON.stringify(data));
      }
    });
    const unsubAbsGuru = subscribeMasterDataFromSupabase<AbsensiGuruRecord[]>('absensi_guru', (data) => {
      if (data && Array.isArray(data)) {
        setAbsensiGuruList(data);
        localStorage.setItem('sim_absensi_guru', JSON.stringify(data));
      }
    });
    const unsubRekapSantri = subscribeMasterDataFromSupabase<AbsensiSantriRecord[]>('rekap_santri_history', (data) => {
      if (data && Array.isArray(data)) {
        setRekapSantriHistoryList(data);
        localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify(data));
      }
    });
    const unsubRekapGuru = subscribeMasterDataFromSupabase<AbsensiGuruRecord[]>('rekap_guru_history', (data) => {
      if (data && Array.isArray(data)) {
        setRekapGuruHistoryList(data);
        localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(data));
      }
    });
    const unsubRekapGuruResetKeys = subscribeMasterDataFromSupabase<string[]>('rekap_guru_reset_keys', (data) => {
      if (data && Array.isArray(data)) {
        setRekapGuruResetKeys(data);
        localStorage.setItem('sim_rekap_guru_reset_keys', JSON.stringify(data));
      }
    });
    const unsubPengurus = subscribeMasterDataFromSupabase<Pengurus[]>('pengurus', (data) => {
      if (data && Array.isArray(data)) {
        const normalized = data.map(p => {
          const resolvedFoto = resolveProfileFotoUrl(p);
          return {
            ...p,
            foto: resolvedFoto,
            foto_url: resolvedFoto,
            avatar_url: resolvedFoto
          };
        });
        setPengurusList(normalized);
        localStorage.setItem('sim_pengurus', JSON.stringify(normalized));
      }
    });
    const unsubJadwal = subscribeMasterDataFromSupabase<JadwalPelajaran[]>('jadwal', (data) => {
      if (data && Array.isArray(data)) {
        setJadwalList(data);
        localStorage.setItem('sim_jadwal', JSON.stringify(data));
        broadcastScheduleUpdate(data, 'Supabase');
      }
    });
    const unsubIzinMengajar = subscribeMasterDataFromSupabase<IzinMengajarRequest[]>('izin_mengajar', (data) => {
      if (data && Array.isArray(data)) {
        setIzinMengajarList(data);
        localStorage.setItem('sim_izin_mengajar', JSON.stringify(data));
      }
    });
    const unsubNadzhom = subscribeMasterDataFromSupabase<NadzhomRecord[]>('nadzhom', (data) => {
      if (data && Array.isArray(data)) {
        setNadzhomList(data);
        localStorage.setItem('sim_nadzhom', JSON.stringify(data));
      }
    });
    const unsubNilai = subscribeMasterDataFromSupabase<NilaiUjianRecord[]>('nilai', (data) => {
      if (data && Array.isArray(data)) {
        setNilaiList(data);
        localStorage.setItem('sim_nilai', JSON.stringify(data));
      }
    });
    const unsubSilabus = subscribeMasterDataFromSupabase<SilabusMemaknaiRecord[]>('silabus', (data) => {
      if (data && Array.isArray(data)) {
        setSilabusList(data);
        localStorage.setItem('sim_silabus', JSON.stringify(data));
      }
    });
    const unsubKurikulum = subscribeMasterDataFromSupabase<KurikulumKitabRecord[]>('kurikulum', (data) => {
      if (data && Array.isArray(data)) {
        setKurikulumList(data);
        localStorage.setItem('sim_kurikulum', JSON.stringify(data));
      }
    });
    const unsubKalender = subscribeKalenderFromAllSupabaseStores((data) => {
      if (data && Array.isArray(data)) {
        const sorted = sortKalenderEvents(data);
        setKalenderList(sorted);
        localStorage.setItem(KALENDER_LOCAL_STORAGE_KEY, JSON.stringify(sorted));
      }
    });
    const unsubUjian = subscribeMasterDataFromSupabase<UjianSantriRecord[]>('ujian_kitab', (data) => {
      if (data && Array.isArray(data)) {
        setUjianList(data);
        localStorage.setItem('sim_ujian_kitab', JSON.stringify(data));
      }
    });
    const unsubSyahriyah = subscribeMasterDataFromSupabase<SyahriyahRecord[]>('syahriyah', (data) => {
      if (data && Array.isArray(data)) {
        setSyahriyahList(data);
        localStorage.setItem('sim_syahriyah', JSON.stringify(data));
      }
    });
    const unsubUangSaku = subscribeMasterDataFromSupabase<UangSakuRecord[]>('uang_saku', (data) => {
      if (data && Array.isArray(data)) {
        setUangSakuList(data);
        localStorage.setItem('sim_uang_saku', JSON.stringify(data));
      }
    });
    const unsubWaliKelas = subscribeWaliKelasFromSupabase(
      (data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          setWaliKelasList(data);
          try {
            localStorage.setItem(WALI_KELAS_LOCAL_STORAGE_KEY, JSON.stringify(data));
          } catch {}
        }
      },
      { guruList, pengurusList, settings }
    );

    return () => {
      unsubscribeSettings();
      unsubSantri();
      unsubGuru();
      unsubAbsSantri();
      unsubAbsGuru();
      unsubRekapSantri();
      unsubRekapGuru();
      unsubRekapGuruResetKeys();
      unsubPengurus();
      unsubJadwal();
      unsubIzinMengajar();
      unsubNadzhom();
      unsubNilai();
      unsubSilabus();
      unsubKurikulum();
      unsubKalender();
      unsubUjian();
      unsubSyahriyah();
      unsubUangSaku();
      unsubWaliKelas();
    };
  }, []);

  // Compute Dashboard Stats dynamically
  const stats: DashboardStats = React.useMemo(() => {
    const validGuruList = (guruList || []).filter((g): g is GuruPengajar => Boolean(g && typeof g === 'object'));
    const validAbsSantri = (absensiSantriList || []).filter((a): a is AbsensiSantriRecord => Boolean(a && typeof a === 'object'));
    const validAbsGuru = (absensiGuruList || []).filter((a): a is AbsensiGuruRecord => Boolean(a && typeof a === 'object'));

    const totalSantri = (santriList || []).filter(Boolean).length;
    // Kolom data ustadz: menghitung ketika ada nama yang sama dihitung satu orang!
    const uniqueGuruNames = new Set(validGuruList.map(g => (g.nama || '').trim().toLowerCase()).filter(Boolean));
    const totalGuru = uniqueGuruNames.size;

    const hadirSantri = validAbsSantri.filter(a => a.status === 'Hadir').length;
    const izinSantri = validAbsSantri.filter(a => a.status === 'Izin').length;
    const sakitSantri = validAbsSantri.filter(a => a.status === 'Sakit').length;
    const alphaSantri = validAbsSantri.filter(a => a.status === 'Alpha').length;

    const hadirGuru = validAbsGuru.filter(a => a.status === 'Hadir').length;
    const terlambatGuru = validAbsGuru.filter(a => a.status === 'Terlambat').length;
    const badalGuru = validAbsGuru.filter(a => a.status === 'Badal').length;
    const izinGuru = validAbsGuru.filter(a => a.status === 'Izin' || a.status === 'Sakit').length;
    const alphaGuru = validAbsGuru.filter(a => a.status === 'Alpha' || a.status === 'Alfa').length;

    const totalAbsensiSantri = validAbsSantri.length;
    const totalAbsensiGuru = validAbsGuru.length;

    const percentSantri = totalAbsensiSantri ? Math.round((hadirSantri / totalAbsensiSantri) * 100) : 0;
    const guruScoreSummary = calculateGuruAttendanceScore(hadirGuru, terlambatGuru, izinGuru, alphaGuru, 50, badalGuru);
    const percentGuru = totalAbsensiGuru ? guruScoreSummary.persentasePenilaian : 0;
    const percentKeterlambatanGuru = totalAbsensiGuru ? Math.round((terlambatGuru / totalAbsensiGuru) * 100) : 0;
    const percentIzinGuru = totalAbsensiGuru ? Math.round((izinGuru / totalAbsensiGuru) * 100) : 0;

    return {
      totalSantri,
      totalGuru,
      totalAbsensiSantri,
      totalAbsensiGuru,
      percentSantri,
      percentGuru,
      percentKeterlambatanGuru,
      percentIzinGuru,
      percentAlphaGuru: totalAbsensiGuru ? Math.round((alphaGuru / totalAbsensiGuru) * 100) : 0,
      hadirSantri,
      izinSantri,
      sakitSantri,
      alphaSantri,
      hadirGuru: hadirGuru + badalGuru,
      terlambatGuru,
      izinGuru,
      alphaGuru,
      kehadiranSantriHariIni: percentSantri,
      kehadiranGuruHariIni: percentGuru,
      keterlambatanGuru: percentKeterlambatanGuru,
      rekapSantri: {
        hadir: hadirSantri,
        izin: izinSantri,
        sakit: sakitSantri,
        alpha: alphaSantri
      },
      rekapGuru: {
        hadir: hadirGuru + badalGuru,
        terlambat: terlambatGuru,
        izin: izinGuru,
        alpha: alphaGuru
      },
      history: [
        { tanggal: '16/09', hadirSantri: 86, hadirGuru: 24, percentSantri: 94, percentGuru: 92 },
        { tanggal: '17/09', hadirSantri: 85, hadirGuru: 23, percentSantri: 93, percentGuru: 90 },
        { tanggal: '18/09', hadirSantri: 87, hadirGuru: 25, percentSantri: 96, percentGuru: 95 },
        { tanggal: '19/09', hadirSantri: 84, hadirGuru: 24, percentSantri: 92, percentGuru: 92 },
        { tanggal: '20/09', hadirSantri: 88, hadirGuru: 25, percentSantri: 97, percentGuru: 96 },
        { tanggal: '21/09', hadirSantri: 85, hadirGuru: 24, percentSantri: 93, percentGuru: 92 },
        { tanggal: '22/09', hadirSantri: 86, hadirGuru: 25, percentSantri: 95, percentGuru: 96 }
      ]
    };
  }, [santriList, guruList, absensiSantriList, absensiGuruList]);

  const handleDataImported = (imported: {
    santriList?: Santri[];
    guruList?: GuruPengajar[];
    jadwalList?: JadwalPelajaran[];
    nadzhomList?: NadzhomRecord[];
    nilaiList?: NilaiUjianRecord[];
    absensiSantriList?: AbsensiSantriRecord[];
    absensiGuruList?: AbsensiGuruRecord[];
    syahriyahList?: SyahriyahRecord[];
    settings?: Partial<AppSettings>;
  }) => {
    if (imported.santriList && imported.santriList.length > 0) {
      const cleaned = deduplicateSantriList(imported.santriList);
      setSantriList(cleaned);
      localStorage.setItem('sim_santri', JSON.stringify(cleaned));
      saveMasterDataToSupabase('santri', cleaned);
    }
    if (imported.guruList && imported.guruList.length > 0) {
      const cleaned = deduplicateGuruList(imported.guruList);
      setGuruList(cleaned);
      localStorage.setItem('sim_guru', JSON.stringify(cleaned));
      saveMasterDataToSupabase('guru', cleaned);
    }
    if (imported.jadwalList && imported.jadwalList.length > 0) {
      setJadwalList(imported.jadwalList);
      localStorage.setItem('sim_jadwal', JSON.stringify(imported.jadwalList));
      saveMasterDataToSupabase('jadwal', imported.jadwalList);
      broadcastScheduleUpdate(imported.jadwalList, 'Import');
    }
    if (imported.nadzhomList && imported.nadzhomList.length > 0) {
      setNadzhomList(imported.nadzhomList);
      localStorage.setItem('sim_nadzhom', JSON.stringify(imported.nadzhomList));
      saveMasterDataToSupabase('nadzhom', imported.nadzhomList);
    }
    if (imported.nilaiList && imported.nilaiList.length > 0) {
      setNilaiList(imported.nilaiList);
      localStorage.setItem('sim_nilai', JSON.stringify(imported.nilaiList));
      saveMasterDataToSupabase('nilai', imported.nilaiList);
    }
    if (imported.absensiSantriList && imported.absensiSantriList.length > 0) {
      setAbsensiSantriList(imported.absensiSantriList);
      localStorage.setItem('sim_absensi_santri', JSON.stringify(imported.absensiSantriList));
      saveMasterDataToSupabase('absensi_santri', imported.absensiSantriList);
    }
    if (imported.absensiGuruList && imported.absensiGuruList.length > 0) {
      setAbsensiGuruList(imported.absensiGuruList);
      localStorage.setItem('sim_absensi_guru', JSON.stringify(imported.absensiGuruList));
      saveMasterDataToSupabase('absensi_guru', imported.absensiGuruList);
    }
    if (imported.syahriyahList && imported.syahriyahList.length > 0) {
      setSyahriyahList(imported.syahriyahList);
      localStorage.setItem('sim_syahriyah', JSON.stringify(imported.syahriyahList));
      saveMasterDataToSupabase('syahriyah', imported.syahriyahList);
    }
    if (imported.settings) {
      setSettings(prev => {
        const updated = { ...prev, ...imported.settings };
        localStorage.setItem('sim_settings', JSON.stringify(updated));
        saveSettingsToSupabase(updated);
        return updated;
      });
    }
  };

  // LOGIN VIA PIN 6 DIGIT (RBAC: Auto-deteksi Admin, Pengurus, atau Walisantri)
  const handlePinLogin = (pin: string, _mode?: 'wali' | 'pengurus' | 'admin'): { ok: boolean; error?: string } => {
    const cleanPin = pin.replace(/\D/g, '').slice(0, 6);
    if (cleanPin.length !== 6) {
      return { ok: false, error: 'Masukkan tepat 6 digit angka PIN.' };
    }

    const validAdminPin = (settings.pin_admin || '123456').trim();
    if (cleanPin === validAdminPin) {
      setLoginError('');
      setShowDoors(true);
      setSession({
        role: 'admin',
        identifier: 'admin'
      });
      return { ok: true };
    }

    const foundPengurus = pengurusList.find(p => (p.pin || '').trim() === cleanPin);
    if (foundPengurus) {
      setLoginError('');
      setShowDoors(true);
      setSession({
        role: 'pengurus',
        identifier: foundPengurus.id,
        pengurusData: foundPengurus
      });
      return { ok: true };
    }

    const foundSantri = santriList.find(s => (s.pin || '').trim() === cleanPin);
    if (foundSantri) {
      setLoginError('');
      setShowDoors(true);
      setSession({
        role: 'wali_santri',
        identifier: foundSantri.id,
        santriData: foundSantri
      });
      return { ok: true };
    }

    return { ok: false, error: 'PIN 6 digit tidak valid atau belum terdaftar.' };
  };

  // LOGIN LOGIC (Auto-deteksi Admin, Pengurus, dan Wali Santri):
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const rawUser =
      (loginMode === 'admin'
        ? adminUsername
        : loginMode === 'pengurus'
        ? pengurusNamaInput
        : santriNamaInput) ||
      santriNamaInput ||
      pengurusNamaInput ||
      adminUsername;
    const rawPass =
      (loginMode === 'admin'
        ? adminPassword
        : loginMode === 'pengurus'
        ? pengurusPasswordInput
        : santriPasswordInput) ||
      santriPasswordInput ||
      pengurusPasswordInput ||
      adminPassword;

    const cleanUser = rawUser.trim();
    const cleanUserLower = cleanUser.toLowerCase();
    const cleanPass = rawPass.trim();

    if (!cleanUser || !cleanPass) {
      setLoginError('Masukkan username/nama/NIS dan kata sandi Anda.');
      return;
    }

    // 1. Cek Administrator
    if (cleanUserLower === 'admin') {
      const validAdminPass = settings.password_admin || 'salaf123';
      if (cleanPass === validAdminPass) {
        setShowDoors(true);
        setSession({
          role: 'admin',
          identifier: 'admin'
        });
      } else {
        setLoginError('Kata sandi administrator tidak sesuai.');
      }
      return;
    }

    // 2. Cek Pengurus / Ustadz (cocokkan tepat dulu, lalu partial)
    const matchedPengurus =
      pengurusList.find(
        p => p.nama.toLowerCase().trim() === cleanUserLower || p.id.toLowerCase().trim() === cleanUserLower
      ) ||
      pengurusList.find(p => p.nama.toLowerCase().includes(cleanUserLower));

    if (matchedPengurus) {
      const expectedPengurusPass = (matchedPengurus.password || 'pengurus123').trim();
      if (cleanPass === expectedPengurusPass) {
        setShowDoors(true);
        setSession({
          role: 'pengurus',
          identifier: matchedPengurus.id,
          pengurusData: matchedPengurus
        });
        return;
      }
    }

    // 3. Cek Wali Santri (Nama Lengkap atau NIS Santri)
    const matchedSantri = santriList.find(
      s => s.nama.toLowerCase().trim() === cleanUserLower || s.id.toLowerCase().trim() === cleanUserLower
    );

    if (matchedSantri) {
      const expectedPassword = (matchedSantri.password || matchedSantri.id).trim();
      const cleanExpected = expectedPassword.toLowerCase();
      const cleanInput = cleanPass.toLowerCase();

      const isPasswordMatch =
        cleanInput === cleanExpected ||
        cleanInput === matchedSantri.id.toLowerCase() ||
        cleanInput === cleanExpected.replace(/^s-/, '') ||
        cleanInput === matchedSantri.id.toLowerCase().replace(/^s-/, '');

      if (isPasswordMatch) {
        setShowDoors(true);
        setSession({
          role: 'wali_santri',
          identifier: matchedSantri.id,
          santriData: matchedSantri
        });
        return;
      }
    }

    if (matchedPengurus || matchedSantri) {
      setLoginError('Kata sandi tidak sesuai. Periksa kembali atau hubungi Admin jika lupa sandi.');
    } else {
      setLoginError('Username, Nama, atau NIS tidak ditemukan. Pastikan penulisan sudah benar.');
    }
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem('sim_auth_session');
    setActiveTab('dashboard');
  };

  // Mutator actions (100% Supabase Realtime)
  const handleSaveAbsensiSantri = async (records: AbsensiSantriRecord[]) => {
    setAbsensiSantriList(prev => {
      const keys = new Set(records.map(r => `${r.tanggal}_${r.idSantri || r.nama}`));
      const filtered = prev.filter(p => !keys.has(`${p.tanggal}_${p.idSantri || p.nama}`));
      const updated = [...records, ...filtered];
      try {
        localStorage.setItem('sim_absensi_santri', JSON.stringify(updated));
        saveMasterDataToSupabase('absensi_santri', updated);
      } catch {}
      return updated;
    });

    // Broadcast update secara real-time ke Dashboard Admin
    broadcastAttendanceUpdate('santri', records, session?.pengurusData?.nama || 'Pengurus');
  };

  const handleSaveAbsensiGuru = async (records: AbsensiGuruRecord[]) => {
    const isQrFlowRecord = records.some(
      (r) => r.sumber === 'QR_KELAS' || r.sumber === 'QR_KELAS_BADAL' || r.sumber === 'QR_KELAS_IZIN_SYNC'
    );

    // Validasi Pembatasan Jam Presensi Waktu Server Asia/Jakarta (WIB) untuk Pengurus (kecuali QR flow yg sudah validasi ketat)
    if (session?.role === 'pengurus' && !settings.bypass_jam_presensi_testing && !isQrFlowRecord) {
      const serverNow = getServerTime();
      const firstKelas = (records[0]?.kelas || '').toUpperCase();
      const targetTingkat = firstKelas.includes('ALIYAH')
        ? 'ALIYAH'
        : firstKelas.includes('TSANAWIYAH')
        ? 'TSANAWIYAH'
        : undefined;
      const currentCheck = checkPresensiSchedule(serverNow, { settings, tingkat: targetTingkat });
      if (!currentCheck.isActive) {
        alert(`Presensi Ditolak: Saat ini berada di luar rentang jam absensi resmi (${currentCheck.wibTimeStr}). Presensi hanya dapat dilakukan pada jam yang ditentukan oleh Admin.`);
        return;
      }
      // Validasi ketat kesesuaian jam mengajar: Jam ke-1 hanya boleh absen di Jam ke-1, Jam ke-2 di Jam ke-2, dan Jam ke-3+ mengikuti jendela waktunya
      const wibNow = toWibDate(serverNow);
      const secNow = wibNow.getUTCHours() * 3600 + wibNow.getUTCMinutes() * 60 + wibNow.getUTCSeconds();
      for (const rec of records) {
        if (rec.tipeAbsensi === 'Normal' && rec.jamKe) {
          const jamNum = Number(rec.jamKe);
          if (jamNum >= 3) {
            const parsedWin = parseScheduleTimeWindowSeconds(rec.jamJadwal);
            const inCustomWindow = parsedWin
              ? (secNow >= parsedWin.startSec && secNow <= parsedWin.endSec)
              : (Number(currentCheck.jamKe) >= 2);
            if (!inCustomWindow) {
              alert(`Presensi Ditolak: Anda terjadwal pada Jam Ke-${rec.jamKe} (${rec.jamJadwal || '-'}). Saat ini berada di luar waktu sesi tersebut (${currentCheck.wibTimeStr}).`);
              return;
            }
          } else if (jamNum !== Number(currentCheck.jamKe)) {
            alert(`Presensi Ditolak: Anda terjadwal pada Jam Ke-${rec.jamKe}. Sesi presensi aktif saat ini adalah Jam Ke-${currentCheck.jamKe} (${currentCheck.sesi}). Guru yang terjadwal jam ke-${rec.jamKe} hanya dapat melakukan presensi pada jam ke-${rec.jamKe}.`);
            return;
          }
        }
      }
    }

    setAbsensiGuruList(prev => {
      const getRecKey = (r: AbsensiGuruRecord) =>
        r.jadwalId
          ? `${r.tanggal}_${r.jadwalId}_${r.nama.toLowerCase().trim()}`
          : `${r.tanggal}_${r.nama.toLowerCase().trim()}_${r.kelas}_${r.jamKe}_${(r.mapel || '').toLowerCase().trim()}`;
      const keys = new Set(records.map(getRecKey));
      const filtered = prev.filter(p => !keys.has(getRecKey(p)));
      const updated = [...records, ...filtered];
      try {
        localStorage.setItem('sim_absensi_guru', JSON.stringify(updated));
        saveMasterDataToSupabase('absensi_guru', updated);
      } catch {}
      return updated;
    });

    // Broadcast update secara real-time ke Dashboard Admin
    broadcastAttendanceUpdate('guru', records, session?.pengurusData?.nama || 'Ustadz / Pengurus');
  };

  const handleDeleteAbsensiSantri = (target: AbsensiSantriRecord) => {
    setAbsensiSantriList(prev => {
      const updated = prev.filter(p => !(p.tanggal === target.tanggal && (p.idSantri === target.idSantri || p.nama === target.nama)));
      try {
        localStorage.setItem('sim_absensi_santri', JSON.stringify(updated));
        saveMasterDataToSupabase('absensi_santri', updated);
      } catch {}
      return updated;
    });

    setRekapSantriHistoryList(prev => {
      const updatedH = prev.filter(p => !(p.tanggal === target.tanggal && (p.idSantri === target.idSantri || p.nama === target.nama)));
      try {
        localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify(updatedH));
        saveMasterDataToSupabase('rekap_santri_history', updatedH);
      } catch {}
      return updatedH;
    });
  };

  const handleDeleteAbsensiGuru = (target: AbsensiGuruRecord) => {
    setAbsensiGuruList(prev => {
      const updated = prev.filter(p => !(p.tanggal === target.tanggal && p.nama === target.nama && p.kelas === target.kelas && String(p.jamKe) === String(target.jamKe)));
      try {
        localStorage.setItem('sim_absensi_guru', JSON.stringify(updated));
        saveMasterDataToSupabase('absensi_guru', updated);
      } catch {}
      return updated;
    });

    setRekapGuruHistoryList(prev => {
      const updatedH = prev.filter(p => !(p.tanggal === target.tanggal && p.nama === target.nama && p.kelas === target.kelas && String(p.jamKe) === String(target.jamKe)));
      try {
        localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(updatedH));
        saveMasterDataToSupabase('rekap_guru_history', updatedH);
      } catch {}
      return updatedH;
    });
  };

  // Pembersihan otomatis log & rekapan absensi yang baru diekspor ke Word (.doc)
  // HANYA menyentuh log/rekapan absensi, TIDAK menyentuh master Santri, Ustadz, atau Jadwal.
  const handleBatchDeleteExportedAbsensiSantri = async (exportedRecords: AbsensiSantriRecord[]) => {
    const result = await deleteExportedAttendanceFromSupabase({
      targetType: 'santri',
      exportedRecords,
      fallbackActiveList: absensiSantriList,
      fallbackHistoryList: rekapSantriHistoryList,
    });

    setAbsensiSantriList(result.remainingActive as AbsensiSantriRecord[]);
    setRekapSantriHistoryList(result.remainingHistory as AbsensiSantriRecord[]);
    try {
      localStorage.setItem('sim_absensi_santri', JSON.stringify(result.remainingActive));
      localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify(result.remainingHistory));
    } catch {}
    broadcastAttendanceUpdate('santri', result.remainingActive, 'Admin');
    window.dispatchEvent(new Event('storage'));

    return {
      deletedCount: result.deletedCount,
      supabaseSuccess: result.supabaseSuccess,
    };
  };

  const handleBatchDeleteExportedAbsensiGuru = async (exportedRecords: AbsensiGuruRecord[]) => {
    const result = await deleteExportedAttendanceFromSupabase({
      targetType: 'guru',
      exportedRecords,
      fallbackActiveList: absensiGuruList,
      fallbackHistoryList: rekapGuruHistoryList,
    });

    setAbsensiGuruList(result.remainingActive as AbsensiGuruRecord[]);
    setRekapGuruHistoryList(result.remainingHistory as AbsensiGuruRecord[]);
    try {
      localStorage.setItem('sim_absensi_guru', JSON.stringify(result.remainingActive));
      localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(result.remainingHistory));
    } catch {}
    broadcastAttendanceUpdate('guru', result.remainingActive, 'Admin');
    window.dispatchEvent(new Event('storage'));

    return {
      deletedCount: result.deletedCount,
      supabaseSuccess: result.supabaseSuccess,
    };
  };

  // ISOLASI 1: HANYA me-reset Rekapan Kehadiran 30 Hari Ustadz/Ustadzah di Supabase.
  // DILARANG KERAS menghapus atau mengosongkan absensi_guru (Log Aktivitas Absensi Terkini).
  const handleResetGuruRekap30HariOnly = async (
    targetRecordsToReset: AbsensiGuruRecord[],
    liveLogsToExcludeFrom30Day: AbsensiGuruRecord[]
  ) => {
    const result = await resetGuruRekap30HariOnlyInSupabase({
      targetRecordsToReset,
      liveLogsToExcludeFrom30Day,
      existingResetKeys: rekapGuruResetKeys,
      fallbackHistoryList: rekapGuruHistoryList,
    });

    setRekapGuruHistoryList(result.remainingHistory as AbsensiGuruRecord[]);
    setRekapGuruResetKeys(result.updatedResetKeys);
    try {
      localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(result.remainingHistory));
      localStorage.setItem('sim_rekap_guru_reset_keys', JSON.stringify(result.updatedResetKeys));
    } catch {}
    window.dispatchEvent(new Event('storage'));

    return {
      resetCount: result.resetCount,
      supabaseSuccess: result.supabaseSuccess,
    };
  };

  // ISOLASI 2: HANYA menghapus baris data pada tabel Log Aktivitas Absensi Terkini Ustadz/Ustadzah
  // di Supabase tanpa menghapus/me-reset Rekapan Kehadiran 30 Hari.
  const handleClearGuruLogAktivitasOnly = async (exportedLogs: AbsensiGuruRecord[]) => {
    const result = await clearGuruLogAktivitasOnlyInSupabase({
      exportedLogs,
      existingResetKeys: rekapGuruResetKeys,
      fallbackActiveList: absensiGuruList,
      fallbackHistoryList: rekapGuruHistoryList,
    });

    setAbsensiGuruList(result.remainingActive as AbsensiGuruRecord[]);
    setRekapGuruHistoryList(result.preservedHistory as AbsensiGuruRecord[]);
    try {
      localStorage.setItem('sim_absensi_guru', JSON.stringify(result.remainingActive));
      localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(result.preservedHistory));
    } catch {}
    broadcastAttendanceUpdate('guru', result.remainingActive, 'Admin');
    window.dispatchEvent(new Event('storage'));

    return {
      deletedCount: result.deletedCount,
      supabaseSuccess: result.supabaseSuccess,
    };
  };

  // Sinkronisasi data presensi, izin mengajar, dan nadzhom real-time lintas tab & komponen
  useEffect(() => {
    const unsubAtt = subscribeAttendanceUpdates((payload) => {
      if (payload.type === 'guru' && payload.records?.length) {
        setAbsensiGuruList(prev => {
          const keys = new Set(payload.records.map((r: any) => `${r.tanggal}_${r.nama}_${r.kelas}_${r.jamKe}`));
          const filtered = prev.filter(p => !keys.has(`${p.tanggal}_${p.nama}_${p.kelas}_${p.jamKe}`));
          return [...payload.records, ...filtered];
        });
      } else if (payload.type === 'santri' && payload.records?.length) {
        setAbsensiSantriList(prev => {
          const keys = new Set(payload.records.map((r: any) => `${r.tanggal}_${r.idSantri || r.nama}`));
          const filtered = prev.filter(p => !keys.has(`${p.tanggal}_${p.idSantri || p.nama}`));
          return [...payload.records, ...filtered];
        });
      }
    });

    const unsubIzin = subscribeIzinMengajarUpdates((items) => {
      if (Array.isArray(items)) {
        setIzinMengajarList(items);
      }
    });

    const unsubNadz = subscribeNadzhomUpdates((records) => {
      if (Array.isArray(records)) {
        setNadzhomList(records);
      }
    });

    return () => {
      unsubAtt();
      unsubIzin();
      unsubNadz();
    };
  }, []);

  const handleSaveNewSantri = (newSantri: Santri) => {
    const updated = [newSantri, ...santriList];
    setSantriList(updated);
    localStorage.setItem('sim_santri', JSON.stringify(updated));
    saveMasterDataToSupabase('santri', updated);
  };

  const handleBatchUpdateSantri = (updatedList: Santri[], updatedSettings?: Partial<AppSettings>) => {
    const cleaned = deduplicateSantriList(updatedList);
    setSantriList(cleaned);
    localStorage.setItem('sim_santri', JSON.stringify(cleaned));
    saveMasterDataToSupabase('santri', cleaned);

    if (updatedSettings) {
      const mergedSettings = { ...settings, ...updatedSettings };
      setSettings(mergedSettings);
      localStorage.setItem('sim_settings', JSON.stringify(mergedSettings));
      saveSettingsToSupabase(mergedSettings);
    }
  };

  const handleUpdateSantriProfile = (updatedSantri: Santri, oldId?: string) => {
    const targetId = oldId || updatedSantri.id;
    const updated = santriList.map(s => s.id === targetId ? updatedSantri : s);
    const cleaned = deduplicateSantriList(updated);
    setSantriList(cleaned);
    localStorage.setItem('sim_santri', JSON.stringify(cleaned));
    saveMasterDataToSupabase('santri', cleaned);

    // Jika NIS berubah, perbarui referensi relasi data santri agar tidak terputus
    if (oldId && oldId !== updatedSantri.id) {
      setAbsensiSantriList(prev => {
        const u = prev.map(a => a.idSantri === oldId ? { ...a, idSantri: updatedSantri.id, namaSantri: updatedSantri.nama } : a);
        localStorage.setItem('sim_absensi_santri', JSON.stringify(u));
        saveMasterDataToSupabase('absensi_santri', u);
        return u;
      });
      setNilaiList(prev => {
        const u = prev.map(n => n.idSantri === oldId ? { ...n, idSantri: updatedSantri.id, nama: updatedSantri.nama } : n);
        localStorage.setItem('sim_nilai', JSON.stringify(u));
        saveMasterDataToSupabase('nilai', u);
        return u;
      });
      setNadzhomList(prev => {
        const u = prev.map(n => n.idSantri === oldId ? { ...n, idSantri: updatedSantri.id, nama: updatedSantri.nama } : n);
        localStorage.setItem('sim_nadzhom', JSON.stringify(u));
        saveMasterDataToSupabase('nadzhom', u);
        return u;
      });
      setSyahriyahList(prev => {
        const u = prev.map(s => s.idSantri === oldId ? { ...s, idSantri: updatedSantri.id, namaSantri: updatedSantri.nama } : s);
        localStorage.setItem('sim_syahriyah', JSON.stringify(u));
        saveMasterDataToSupabase('syahriyah', u);
        return u;
      });
      setUangSakuList(prev => {
        const u = prev.map(s => s.idSantri === oldId ? { ...s, idSantri: updatedSantri.id, namaSantri: updatedSantri.nama } : s);
        localStorage.setItem('sim_uang_saku', JSON.stringify(u));
        saveMasterDataToSupabase('uang_saku', u);
        return u;
      });
    }

    if (session?.role === 'wali_santri' && (session.identifier === targetId || session.identifier === updatedSantri.id)) {
      setSession({
        ...session,
        identifier: updatedSantri.id,
        santriData: updatedSantri
      });
    }
  };

  const handleDeleteSantri = (id: string) => {
    const target = santriList.find(s => s.id === id);
    const updated = santriList.filter(s => s.id !== id);
    setSantriList(updated);
    localStorage.setItem('sim_santri', JSON.stringify(updated));
    saveMasterDataToSupabase('santri', updated);

    // Also remove from active session if logged in as that santri
    if (session?.role === 'wali_santri' && session.identifier === id) {
      setSession(null);
    }
    alert(`Data santri "${target?.nama || id}" telah berhasil dihapus dari database pondok pesantren.`);
  };

  const handleSaveNewGuru = (newGuru: GuruPengajar) => {
    const withId: GuruPengajar = {
      ...newGuru,
      id: newGuru.id || `GP-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    };
    const updated = deduplicateGuruList([withId, ...guruList]);
    setGuruList(updated);
    localStorage.setItem('sim_guru', JSON.stringify(updated));
    saveMasterDataToSupabase('guru', updated);
  };

  const handleDeleteGuru = (idOrName: string) => {
    const target = guruList.find(g => (g.id && g.id === idOrName) || g.nama === idOrName);
    const updated = guruList.filter(g => (g.id ? g.id !== idOrName : true) && g.nama !== idOrName);
    setGuruList(updated);
    localStorage.setItem('sim_guru', JSON.stringify(updated));
    saveMasterDataToSupabase('guru', updated);
    alert(`Data ustadz / guru pengajar "${target?.nama || idOrName}" telah berhasil dihapus secara manual.`);
  };

  const handleSaveSilabus = (rec: SilabusMemaknaiRecord) => {
    const existingIdx = silabusList.findIndex(
      (s) =>
        s.id === rec.id ||
        (rec.jadwalId && s.jadwalId === rec.jadwalId) ||
        (!rec.jadwalId &&
          !s.jadwalId &&
          s.namaKitab.toLowerCase() === rec.namaKitab.toLowerCase() &&
          s.kelas === rec.kelas &&
          s.semester === rec.semester)
    );
    let updated: SilabusMemaknaiRecord[];
    if (existingIdx >= 0) {
      updated = [...silabusList];
      updated[existingIdx] = rec;
    } else {
      updated = [rec, ...silabusList];
    }
    setSilabusList(updated);
    localStorage.setItem('sim_silabus', JSON.stringify(updated));
    saveMasterDataToSupabase('silabus', updated);

    // Update ustadz / guru mapping if needed
    if (rec.ustadzPengampu) {
      const guruIdx = guruList.findIndex(g => g.nama.toLowerCase().trim() === rec.ustadzPengampu.toLowerCase().trim() && g.kelas === rec.kelas);
      if (guruIdx >= 0) {
        const upGuru = [...guruList];
        upGuru[guruIdx] = { ...upGuru[guruIdx], kitab: rec.namaKitab };
        setGuruList(upGuru);
        localStorage.setItem('sim_guru', JSON.stringify(upGuru));
        saveMasterDataToSupabase('guru', upGuru);
      }
    }
  };

  const handleDeleteSilabus = (id: string) => {
    const updated = silabusList.filter(s => s.id !== id);
    setSilabusList(updated);
    localStorage.setItem('sim_silabus', JSON.stringify(updated));
    saveMasterDataToSupabase('silabus', updated);
  };

  const handleSaveNewJadwal = (newJadwal: JadwalPelajaran, oldJadwal?: JadwalPelajaran) => {
    let updated: JadwalPelajaran[];
    let existingIdx = -1;

    if (oldJadwal) {
      existingIdx = jadwalList.findIndex(j => 
        (oldJadwal.id && j.id && j.id === oldJadwal.id) ||
        (j.kelas === oldJadwal.kelas && j.hari === oldJadwal.hari && j.jamKe === oldJadwal.jamKe && j.mapel === oldJadwal.mapel) ||
        (j.kelas === oldJadwal.kelas && j.hari === oldJadwal.hari && j.jamKe === oldJadwal.jamKe)
      );
    }
    if (existingIdx === -1 && newJadwal.id) {
      existingIdx = jadwalList.findIndex(j => j.id === newJadwal.id);
    }
    if (existingIdx === -1) {
      existingIdx = jadwalList.findIndex(
        j =>
          j.kelas === newJadwal.kelas &&
          j.hari === newJadwal.hari &&
          Number(j.jamKe) === Number(newJadwal.jamKe) &&
          (j.mapel || '').toLowerCase().trim() === (newJadwal.mapel || '').toLowerCase().trim()
      );
    }

    if (existingIdx >= 0) {
      updated = [...jadwalList];
      updated[existingIdx] = newJadwal;
    } else {
      updated = [...jadwalList, newJadwal];
    }
    setJadwalList(updated);
    localStorage.setItem('sim_jadwal', JSON.stringify(updated));
    saveMasterDataToSupabase('jadwal', updated);
    broadcastScheduleUpdate(updated, 'Admin');
  };

  const handleDeleteJadwal = (targetJadwal: JadwalPelajaran) => {
    const updated = jadwalList.filter(j => {
      if (targetJadwal.id && j.id) return j.id !== targetJadwal.id;
      return !(j.kelas === targetJadwal.kelas && j.hari === targetJadwal.hari && j.jamKe === targetJadwal.jamKe && j.mapel === targetJadwal.mapel);
    });
    setJadwalList(updated);
    localStorage.setItem('sim_jadwal', JSON.stringify(updated));
    saveMasterDataToSupabase('jadwal', updated);
    broadcastScheduleUpdate(updated, 'Admin');
  };

  const handleSaveNadzhom = (rec: NadzhomRecord) => {
    const existingIdx = nadzhomList.findIndex(n => 
      (rec.idRow !== undefined && n.idRow === rec.idRow) ||
      (n.idSantri === rec.idSantri && n.kitab.trim().toLowerCase() === rec.kitab.trim().toLowerCase())
    );
    let updated: NadzhomRecord[];
    if (existingIdx >= 0) {
      updated = [...nadzhomList];
      updated[existingIdx] = { ...updated[existingIdx], ...rec };
    } else {
      updated = [rec, ...nadzhomList];
    }
    setNadzhomList(updated);
    localStorage.setItem('sim_nadzhom', JSON.stringify(updated));
    saveMasterDataToSupabase('nadzhom', updated);
    broadcastNadzhomUpdate(updated, 'Pengurus');

    // Sinkronisasi langsung ke profil santri agar wali santri melihat perubahan di dashboard secara real-time
    const target = santriList.find(s => s.id === rec.idSantri);
    if (target) {
      handleUpdateSantriProfile({
        ...target,
        kitabMuhafadzoh: rec.kitab,
        nilaiMuhafadzoh: rec.bait,
        predikatMuhafadzoh: rec.nilai,
        catatanMuhafadzoh: rec.catatan
      });
    }
  };

  const handleSaveBatchNadzhom = (records: NadzhomRecord[]) => {
    const map = new Map<string, NadzhomRecord>();
    nadzhomList.forEach(n => {
      const key = `${n.idSantri}__${n.kitab.trim().toLowerCase()}`;
      map.set(key, n);
    });
    records.forEach(r => {
      const key = `${r.idSantri}__${r.kitab.trim().toLowerCase()}`;
      map.set(key, { ...(map.get(key) || {}), ...r });
    });
    const updated = Array.from(map.values());
    setNadzhomList(updated);
    localStorage.setItem('sim_nadzhom', JSON.stringify(updated));
    saveMasterDataToSupabase('nadzhom', updated);
    broadcastNadzhomUpdate(updated, 'Admin');

    // Sinkronisasi ke profil santri agar wali santri melihat nilai muhafadzoh terbaru secara real-time
    records.forEach(r => {
      const target = santriList.find(s => s.id === r.idSantri);
      if (target) {
        handleUpdateSantriProfile({
          ...target,
          kitabMuhafadzoh: r.kitab,
          nilaiMuhafadzoh: r.bait,
          predikatMuhafadzoh: r.nilai,
          catatanMuhafadzoh: r.catatan
        });
      }
    });
  };

  const handleDeleteNadzhom = (rec: NadzhomRecord) => {
    const updated = nadzhomList.filter(n => !(n.idSantri === rec.idSantri && n.kitab === rec.kitab && n.tanggal === rec.tanggal));
    setNadzhomList(updated);
    localStorage.setItem('sim_nadzhom', JSON.stringify(updated));
    saveMasterDataToSupabase('nadzhom', updated);
    broadcastNadzhomUpdate(updated, 'Admin');
  };

  const handleSaveNilai = (rec: NilaiUjianRecord) => {
    const existingIdx = nilaiList.findIndex(
      n => n.idSantri === rec.idSantri &&
           n.pelajaran.trim().toLowerCase() === rec.pelajaran.trim().toLowerCase() &&
           n.semester === rec.semester
    );
    let updated: NilaiUjianRecord[];
    if (existingIdx >= 0) {
      updated = [...nilaiList];
      updated[existingIdx] = { ...updated[existingIdx], ...rec };
    } else {
      updated = [rec, ...nilaiList];
    }
    setNilaiList(updated);
    localStorage.setItem('sim_nilai', JSON.stringify(updated));
    saveMasterDataToSupabase('nilai', updated);
  };

  const handleSaveBatchNilai = (records: NilaiUjianRecord[]) => {
    const map = new Map<string, NilaiUjianRecord>();
    nilaiList.forEach(n => {
      const key = `${n.idSantri}__${n.pelajaran.trim().toLowerCase()}__${n.semester}`;
      map.set(key, n);
    });
    records.forEach(r => {
      const key = `${r.idSantri}__${r.pelajaran.trim().toLowerCase()}__${r.semester}`;
      map.set(key, { ...(map.get(key) || {}), ...r });
    });
    const updated = Array.from(map.values());
    setNilaiList(updated);
    localStorage.setItem('sim_nilai', JSON.stringify(updated));
    saveMasterDataToSupabase('nilai', updated);
  };

  const handleSaveSyahriyah = (rec: SyahriyahRecord) => {
    const existingIdx = syahriyahList.findIndex(s => s.id === rec.id);
    let updated: SyahriyahRecord[];
    if (existingIdx >= 0) {
      updated = [...syahriyahList];
      updated[existingIdx] = rec;
    } else {
      updated = [rec, ...syahriyahList];
    }
    setSyahriyahList(updated);
    localStorage.setItem('sim_syahriyah', JSON.stringify(updated));
    saveMasterDataToSupabase('syahriyah', updated);
  };

  const handleSaveUangSaku = (rec: UangSakuRecord) => {
    const updated = [rec, ...uangSakuList];
    setUangSakuList(updated);
    localStorage.setItem('sim_uang_saku', JSON.stringify(updated));
    saveMasterDataToSupabase('uang_saku', updated);
    // Update santri's live balance
    const target = santriList.find(s => s.id === rec.idSantri);
    if (target) {
      handleUpdateSantriProfile({ ...target, saldoUangSaku: rec.saldoSetelah });
    }
  };

  const handleSaveKurikulum = (rec: KurikulumKitabRecord) => {
    const existingIdx = kurikulumList.findIndex(k => k.id === rec.id);
    let updated: KurikulumKitabRecord[];
    if (existingIdx >= 0) {
      updated = [...kurikulumList];
      updated[existingIdx] = rec;
    } else {
      updated = [...kurikulumList, rec];
    }
    setKurikulumList(updated);
    localStorage.setItem('sim_kurikulum', JSON.stringify(updated));
    saveMasterDataToSupabase('kurikulum', updated);
  };

  const handleDeleteKurikulum = (id: string) => {
    const updated = kurikulumList.filter(k => k.id !== id);
    setKurikulumList(updated);
    localStorage.setItem('sim_kurikulum', JSON.stringify(updated));
    saveMasterDataToSupabase('kurikulum', updated);
  };

  // Pengurus Handlers
  const handleSavePengurus = (newP: Pengurus) => {
    const updated = [newP, ...pengurusList];
    setPengurusList(updated);
    localStorage.setItem('sim_pengurus', JSON.stringify(updated));
    saveMasterDataToSupabase('pengurus', updated);
  };

  const handleUpdatePengurus = async (upP: Pengurus): Promise<boolean> => {
    const cleanFoto = resolveProfileFotoUrl(upP);
    const previousPengurus = pengurusList.find(
      p => p.id === upP.id || isTeacherNameMatch(p.nama, upP.nama)
    );
    const normalizedUpP: Pengurus = {
      ...upP,
      foto: cleanFoto,
      foto_url: cleanFoto,
      avatar_url: cleanFoto
    };

    const nextPengurusList = pengurusList.some(p => p.id === normalizedUpP.id)
      ? pengurusList.map(p => (p.id === normalizedUpP.id ? normalizedUpP : p))
      : pengurusList.map(p => (isTeacherNameMatch(p.nama, previousPengurus?.nama || normalizedUpP.nama) ? normalizedUpP : p));

    setPengurusList(nextPengurusList);
    localStorage.setItem('sim_pengurus', JSON.stringify(nextPengurusList));

    // Sinkronisasi real-time ke data guru pengajar (termasuk foto, foto_url, avatar_url)
    const nextGuruList = guruList.map(g => {
      const matchById = g.id && g.id === normalizedUpP.id;
      const matchByPrevName = previousPengurus?.nama && isTeacherNameMatch(g.nama, previousPengurus.nama);
      const matchByCurrName = isTeacherNameMatch(g.nama, normalizedUpP.nama);
      if (matchById || matchByPrevName || matchByCurrName) {
        return {
          ...g,
          nama: normalizedUpP.nama,
          kelas: normalizedUpP.kelasBimbingan || g.kelas,
          mapel: normalizedUpP.mapel || g.mapel,
          noWa: normalizedUpP.noWa || g.noWa,
          jabatan: normalizedUpP.jabatan || g.jabatan,
          foto: cleanFoto,
          foto_url: cleanFoto,
          avatar_url: cleanFoto
        };
      }
      return g;
    });
    setGuruList(nextGuruList);
    localStorage.setItem('sim_guru', JSON.stringify(nextGuruList));

    // Perbarui session login aktif & localStorage secara sinkron agar anti-reset saat reload/logout/login ulang
    if (
      session?.role === 'pengurus' &&
      (session.identifier === normalizedUpP.id ||
        session.pengurusData?.id === normalizedUpP.id ||
        isTeacherNameMatch(session.pengurusData?.nama, previousPengurus?.nama || normalizedUpP.nama) ||
        isTeacherNameMatch(session.identifier, previousPengurus?.nama || normalizedUpP.nama))
    ) {
      const updatedSession: AuthSession = {
        ...session,
        identifier: normalizedUpP.id,
        pengurusData: normalizedUpP
      };
      localStorage.setItem('sim_auth_session', JSON.stringify(updatedSession));
      setSession(updatedSession);
    }

    const result = await updatePengurusProfileInSupabase(
      normalizedUpP,
      nextPengurusList,
      nextGuruList,
      previousPengurus?.nama
    );

    if (result.updatedPengurusList.length > 0) {
      setPengurusList(result.updatedPengurusList);
      localStorage.setItem('sim_pengurus', JSON.stringify(result.updatedPengurusList));
    }
    if (result.updatedGuruList.length > 0) {
      setGuruList(result.updatedGuruList);
      localStorage.setItem('sim_guru', JSON.stringify(result.updatedGuruList));
    }

    if (isSupabaseConfigured()) {
      return result.success;
    }
    return true;
  };

  const handleBatchUpdatePengurus = (updatedList: Pengurus[]) => {
    setPengurusList(updatedList);
    localStorage.setItem('sim_pengurus', JSON.stringify(updatedList));
    saveMasterDataToSupabase('pengurus', updatedList);
  };

  // Otomatis cek pengingat agenda H-1 & Hari-H untuk System Notification berlogo resmi
  useEffect(() => {
    if (kalenderList.length > 0) {
      checkAndTriggerUpcomingAgendaNotifications(kalenderList).catch(() => {});
    }
  }, [kalenderList]);

  // Kalender Akademik Handlers
  const handleSaveKalender = (evt: KalenderAkademikEvent) => {
    const existingIdx = kalenderList.findIndex(e => e.id === evt.id);
    let updated: KalenderAkademikEvent[];
    if (existingIdx >= 0) {
      updated = [...kalenderList];
      updated[existingIdx] = evt;
    } else {
      updated = [evt, ...kalenderList];
    }
    const sorted = sortKalenderEvents(updated);
    setKalenderList(sorted);
    saveKalenderToAllSupabaseStores(sorted);
  };

  const handleBatchSaveKalender = async (events: KalenderAkademikEvent[]) => {
    const sorted = sortKalenderEvents(events);
    setKalenderList(sorted);
    localStorage.setItem(KALENDER_SEEDED_FLAG_KEY, 'true');
    await saveKalenderToAllSupabaseStores(sorted);
  };

  const handleDeleteKalender = (id: string) => {
    const updated = sortKalenderEvents(kalenderList.filter(e => e.id !== id));
    setKalenderList(updated);
    deleteKalenderRowFromDirectTable(id);
    saveKalenderToAllSupabaseStores(updated);
  };

  // Ujian Santri Handlers
  const handleSaveUjianSantri = (rec: UjianSantriRecord) => {
    const existingIdx = ujianList.findIndex(u => u.id === rec.id || (u.idSantri === rec.idSantri && u.semester === rec.semester));
    let updated: UjianSantriRecord[];
    if (existingIdx >= 0) {
      updated = [...ujianList];
      updated[existingIdx] = rec;
    } else {
      updated = [rec, ...ujianList];
    }
    setUjianList(updated);
    localStorage.setItem('sim_ujian_kitab', JSON.stringify(updated));
    saveMasterDataToSupabase('ujian_kitab', updated);

    // Also sync directly into santriList so it immediately reflects in Wali Santri profile column
    const target = santriList.find(s => s.id === rec.idSantri);
    if (target) {
      handleUpdateSantriProfile({
        ...target,
        nilaiKoreksianKitab: rec.nilaiKoreksianKitab ?? target.nilaiKoreksianKitab,
        nilaiMuhafadzoh: rec.nilaiMuhafadzoh ?? target.nilaiMuhafadzoh,
        nilaiBacaKitab: rec.nilaiBacaKitab ?? target.nilaiBacaKitab,
        predikatKoreksianKitab: rec.predikatKoreksianKitab || target.predikatKoreksianKitab,
        predikatMuhafadzoh: rec.predikatMuhafadzoh || target.predikatMuhafadzoh,
        predikatBacaKitab: rec.predikatBacaKitab || target.predikatBacaKitab,
        ustadzPengujiKitab: rec.ustadzPenguji || target.ustadzPengujiKitab,
        tanggalUjianKitab: rec.tanggal || target.tanggalUjianKitab
      });
    }
  };

  const handleSaveSettings = async (st: AppSettings) => {
    setSettings(st);
    localStorage.setItem('sim_settings', JSON.stringify(st));
    saveSettingsToSupabase(st).catch((err) => {
      console.warn('Could not save settings directly to Supabase:', err);
    });

    if (st.raport_arab_config?.waliKelasMap) {
      const syncedWali = syncSettingsRaportMapIntoWaliKelasList(
        waliKelasList,
        st.raport_arab_config.waliKelasMap,
        guruList,
        pengurusList
      );
      if (JSON.stringify(syncedWali) !== JSON.stringify(waliKelasList)) {
        setWaliKelasList(syncedWali);
        saveWaliKelasToSupabase(syncedWali).catch(() => {});
      }
    }
  };

  const handleSaveWaliKelasList = async (nextList: MasterWaliKelasRecord[]) => {
    const res = await saveWaliKelasToSupabase(nextList);
    setWaliKelasList(nextList);

    const nextSettings = syncWaliKelasListIntoSettings(settings, nextList);
    setSettings(nextSettings);
    try {
      localStorage.setItem('sim_settings', JSON.stringify(nextSettings));
    } catch {}
    saveSettingsToSupabase(nextSettings).catch((err) => {
      console.warn('Could not sync waliKelasMap into settings:', err);
    });

    return res;
  };

  const handleSaveRekapSantriHistory = async (records: AbsensiSantriRecord[]) => {
    setRekapSantriHistoryList(records);
    localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify(records));
    await saveMasterDataToSupabase('rekap_santri_history', records);
  };

  const handleSaveRekapGuruHistory = async (records: AbsensiGuruRecord[]) => {
    setRekapGuruHistoryList(records);
    localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(records));
    await saveMasterDataToSupabase('rekap_guru_history', records);
  };

  const handleSaveDashboardAndReset = async (resetAllLogs: boolean = false) => {
    try {
      if (resetAllLogs) {
        // Reset Total: Bersihkan riwayat Supabase & lokal
        await saveMasterDataToSupabase('rekap_santri_history', []);
        await saveMasterDataToSupabase('rekap_guru_history', []);
        await saveMasterDataToSupabase('absensi_santri', []);
        await saveMasterDataToSupabase('absensi_guru', []);

        setRekapSantriHistoryList([]);
        setRekapGuruHistoryList([]);
        setAbsensiSantriList([]);
        setAbsensiGuruList([]);

        localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify([]));
        localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify([]));
        localStorage.setItem('sim_absensi_santri', JSON.stringify([]));
        localStorage.setItem('sim_absensi_guru', JSON.stringify([]));

        broadcastAttendanceUpdate('santri', [], 'Admin');
        broadcastAttendanceUpdate('guru', [], 'Admin');
        window.dispatchEvent(new Event('storage'));
        return { success: true, message: 'Seluruh riwayat dan data aktif berhasil dibersihkan ke nol.' };
      }

      // Step 1: Ambil data absensi aktif yang akan diarsipkan
      const activeSantri = [...absensiSantriList];
      const activeGuru = [...absensiGuruList];

      // Step 2: Ambil riwayat arsip yang sudah ada di Supabase
      const existingSantriHistory = (await loadMasterDataFromSupabase<AbsensiSantriRecord[]>('rekap_santri_history')) || rekapSantriHistoryList || [];
      const existingGuruHistory = (await loadMasterDataFromSupabase<AbsensiGuruRecord[]>('rekap_guru_history')) || rekapGuruHistoryList || [];

      // Step 3: Gabungkan secara idempotent
      const mapSantri = new Map<string, AbsensiSantriRecord>();
      existingSantriHistory.forEach(item => {
        const key = `${item.tanggal}_${item.idSantri || item.nama}`;
        mapSantri.set(key, item);
      });
      activeSantri.forEach(item => {
        const key = `${item.tanggal}_${item.idSantri || item.nama}`;
        mapSantri.set(key, item);
      });
      const mergedSantri = Array.from(mapSantri.values());

      const mapGuru = new Map<string, AbsensiGuruRecord>();
      existingGuruHistory.forEach(item => {
        const key = `${item.tanggal}_${item.nama.toLowerCase().trim()}_${item.kelas}_${item.jamKe}`;
        mapGuru.set(key, item);
      });
      activeGuru.forEach(item => {
        const key = `${item.tanggal}_${item.nama.toLowerCase().trim()}_${item.kelas}_${item.jamKe}`;
        mapGuru.set(key, item);
      });
      const mergedGuru = Array.from(mapGuru.values());

      // Step 4: Tulis arsip permanen ke Supabase
      await saveMasterDataToSupabase('rekap_santri_history', mergedSantri);
      await saveMasterDataToSupabase('rekap_guru_history', mergedGuru);

      // Step 5 & 6: Verifikasi server berhasil sebelum mengosongkan aktif
      const checkSantri = await loadMasterDataFromSupabase<AbsensiSantriRecord[]>('rekap_santri_history');
      const checkGuru = await loadMasterDataFromSupabase<AbsensiGuruRecord[]>('rekap_guru_history');

      if (checkSantri && checkSantri.length < mergedSantri.length) {
        throw new Error('Verifikasi penyimpanan arsip santri di Supabase gagal. Pembatalan reset dilakukan untuk mencegah kehilangan data.');
      }
      if (checkGuru && checkGuru.length < mergedGuru.length) {
        throw new Error('Verifikasi penyimpanan arsip guru di Supabase gagal. Pembatalan reset dilakukan untuk mencegah kehilangan data.');
      }

      // Step 7: Setelah terverifikasi, kosongkan data berjalan di Supabase & state
      setRekapSantriHistoryList(mergedSantri);
      setRekapGuruHistoryList(mergedGuru);
      setAbsensiSantriList([]);
      setAbsensiGuruList([]);

      localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify(mergedSantri));
      localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(mergedGuru));
      localStorage.setItem('sim_absensi_santri', JSON.stringify([]));
      localStorage.setItem('sim_absensi_guru', JSON.stringify([]));

      await saveMasterDataToSupabase('absensi_santri', []);
      await saveMasterDataToSupabase('absensi_guru', []);

      broadcastAttendanceUpdate('santri', [], 'Admin');
      broadcastAttendanceUpdate('guru', [], 'Admin');
      window.dispatchEvent(new Event('storage'));

      return {
        success: true,
        archivedSantri: activeSantri.length,
        archivedGuru: activeGuru.length,
        totalSantriHistory: mergedSantri.length,
        totalGuruHistory: mergedGuru.length
      };
    } catch (err: any) {
      console.error('Gagal mengarsipkan dan reset:', err);
      throw err;
    }
  };

  // Handler Hapus Izin Tidak Mengajar Ustadz yang telah disetujui / diproses
  const handleDeleteIzinMengajar = (requestId: string) => {
    const target = izinMengajarList.find(i => i.id === requestId);
    const updated = izinMengajarList.filter(i => i.id !== requestId);
    setIzinMengajarList(updated);
    localStorage.setItem('sim_izin_mengajar', JSON.stringify(updated));
    saveMasterDataToSupabase('izin_mengajar', updated);
    broadcastIzinMengajarUpdate(updated, 'Admin');

    // Hapus juga catatan absensi otomatis izin & pengganti jika ada
    if (target) {
      setAbsensiGuruList(prev => {
        const filtered = prev.filter(
          a => a.id !== `ABS-G-IZIN-${target.id}` && 
               a.absensiId !== `ABS-G-IZIN-${target.id}` &&
               a.id !== `ABS-G-SUB-${target.id}` &&
               a.absensiId !== `ABS-G-SUB-${target.id}` &&
               !(a.tanggal === target.tanggal && a.nama.trim().toLowerCase() === target.namaUstadz.trim().toLowerCase() && a.status === 'Izin')
        );
        localStorage.setItem('sim_absensi_guru', JSON.stringify(filtered));
        saveMasterDataToSupabase('absensi_guru', filtered);
        broadcastAttendanceUpdate('guru', filtered, 'Admin');
        return filtered;
      });
    }
  };

  // Handlers Izin Tidak Mengajar Ustadz & Pengganti
  const handleAddIzinMengajar = (newReq: IzinMengajarRequest) => {
    const updated = [newReq, ...izinMengajarList.filter(i => i.id !== newReq.id)];
    setIzinMengajarList(updated);
    localStorage.setItem('sim_izin_mengajar', JSON.stringify(updated));
    saveMasterDataToSupabase('izin_mengajar', updated);
    broadcastIzinMengajarUpdate(updated, 'Pengurus');
  };

  const handleApproveIzinMengajar = (
    requestId: string,
    ustadzPengganti: string,
    status: 'Disetujui' | 'Ditolak',
    catatanAdmin?: string
  ) => {
    const target = izinMengajarList.find(i => i.id === requestId);
    if (!target) return;

    const finalPengganti = (ustadzPengganti || target.ustadzPengganti || '').trim();

    const updatedIzinList = izinMengajarList.map(item => {
      if (item.id === requestId) {
        return {
          ...item,
          status,
          ustadzPengganti: finalPengganti || undefined,
          catatanAdmin: catatanAdmin || (status === 'Disetujui' ? `Disetujui Admin. Pengganti: ${finalPengganti || 'Tidak ada'}` : 'Permohonan ditolak oleh Admin.')
        };
      }
      return item;
    });

    setIzinMengajarList(updatedIzinList);
    localStorage.setItem('sim_izin_mengajar', JSON.stringify(updatedIzinList));
    saveMasterDataToSupabase('izin_mengajar', updatedIzinList);
    broadcastIzinMengajarUpdate(updatedIzinList, 'Admin');

    // OTOMATISASI IZIN DAN PENGURUS PENGGANTI:
    // 1. Pengurus/Ustadz yang izin otomatis tercatat IZIN
    // 2. Pengurus yang menggantikan otomatis tercatat HADIR
    // 3. Masuk ke rekapan absensi guru dashboard Admin secara instan tanpa duplikasi
    if (status === 'Disetujui') {
      const recordsToSave: AbsensiGuruRecord[] = [];
      const hariName = target.hari || (target.tanggal ? new Date(target.tanggal).toLocaleDateString('id-ID', { weekday: 'long' }).toUpperCase() : 'HARI INI');

      const isSakitIzin =
        target.jenisIzin === 'Sakit' ||
        /\b(sakit|demam|rawat|opname|kesehatan|udzur sakit|meriang)\b/i.test(target.alasan || '');
      const resolvedIzinStatus: 'Izin' | 'Sakit' = isSakitIzin ? 'Sakit' : 'Izin';

      // 1. Catat Pengurus/Ustadz Izin atau Sakit
      const izinRecord: AbsensiGuruRecord = {
        id: `ABS-G-IZIN-${target.id}`,
        absensiId: `ABS-G-IZIN-${target.id}`,
        jadwalId: target.jadwalId || `${target.kelas}_${target.mapel}_${target.jamKe || 1}`,
        ustadzTerjadwalNama: target.namaUstadz,
        ustadzAktualNama: finalPengganti || target.namaUstadz,
        ustadzPengganti: finalPengganti || undefined,
        tipeAbsensi: 'Izin',
        tanggal: target.tanggal,
        nama: target.namaUstadz,
        mapel: target.mapel,
        kelas: target.kelas,
        status: resolvedIzinStatus,
        alasanIzin: target.alasan,
        catatan: `${resolvedIzinStatus} resmi disetujui Admin: ${target.alasan}${finalPengganti ? `. Digantikan oleh: ${finalPengganti}` : ''}`,
        hari: hariName,
        jamKe: target.jamKe || 1,
        jamJadwal: target.jamJadwal || '08:00 WIB',
        waktu: target.jamJadwal || '08:00 WIB',
        statusPersetujuan: 'Disetujui'
      };
      recordsToSave.push(izinRecord);

      // 2. Catat Pengurus Pengganti HADIR
      const hasValidPengganti = Boolean(
        finalPengganti && 
        !['-', 'tidak ada', 'belum ada', 'none', 'nihil', 'tidak'].includes(finalPengganti.toLowerCase())
      );

      if (hasValidPengganti) {
        const penggantiRecord: AbsensiGuruRecord = {
          id: `ABS-G-SUB-${target.id}`,
          absensiId: `ABS-G-SUB-${target.id}`,
          jadwalId: target.jadwalId || `${target.kelas}_${target.mapel}_${target.jamKe || 1}`,
          ustadzTerjadwalNama: target.namaUstadz,
          ustadzAktualNama: finalPengganti,
          ustadzPengganti: finalPengganti,
          tipeAbsensi: 'Pengganti',
          tanggal: target.tanggal,
          nama: finalPengganti,
          mapel: target.mapel,
          kelas: target.kelas,
          status: 'Hadir',
          alasanPenggantian: target.alasan,
          catatan: `Hadir Sebagai Pengganti Resmi: ${target.namaUstadz} (Mapel: ${target.mapel} - ${target.kelas})`,
          hari: hariName,
          jamKe: target.jamKe || 1,
          jamJadwal: target.jamJadwal || '08:00 WIB',
          waktu: target.jamJadwal || '08:00 WIB',
          statusPersetujuan: 'Disetujui'
        };
        recordsToSave.push(penggantiRecord);
      }

      setAbsensiGuruList(prev => {
        const keysToReplace = new Set(recordsToSave.map(r => `${r.tanggal}_${r.nama.toLowerCase().trim()}_${r.kelas}_${r.jamKe}`));
        const filtered = prev.filter(p => !keysToReplace.has(`${p.tanggal}_${p.nama.toLowerCase().trim()}_${p.kelas}_${p.jamKe}`));
        const merged = [...recordsToSave, ...filtered];
        try {
          localStorage.setItem('sim_absensi_guru', JSON.stringify(merged));
          saveMasterDataToSupabase('absensi_guru', merged);
        } catch (e) {
          console.warn('Gagal simpan absensi guru Supabase:', e);
        }
        return merged;
      });

      // Broadcast update secara real-time ke Dashboard Admin & Tab Jadwal
      broadcastAttendanceUpdate('guru', recordsToSave, 'Admin');
    }
  };

  // Unified View Resolution with Smooth 0.35s Framer Motion Slide & Fade Transition
  let viewKey = 'login';
  let viewContent: React.ReactNode = null;

  // 1. If logged in as Wali Santri -> render WaliSantriPortal with Row-Level Security
  if (session?.role === 'wali_santri') {
    const targetId = session.santriData?.id || session.identifier;
    const liveSantri = santriList.find(s => s.id === targetId) || session.santriData || santriList[0];
    if (liveSantri) {
      viewKey = `wali-${liveSantri.id}`;
      viewContent = (
        <WaliSantriPortal
          santri={liveSantri}
          nadzhomList={nadzhomList}
          nilaiList={nilaiList}
          absensiList={absensiSantriList}
          syahriyahList={syahriyahList}
          uangSakuList={uangSakuList}
          ujianList={ujianList}
          kurikulumList={kurikulumList}
          onLogout={handleLogout}
          spreadsheetId=""
          settings={settings}
          waliKelasList={waliKelasList}
          guruList={guruList}
          pengurusList={pengurusList}
        />
      );
    }
  }

  // 2. If logged in as Pengurus -> render PengurusDashboard
  if (!viewContent && session?.role === 'pengurus') {
    const livePengurus =
      pengurusList.find(p => p.id === (session.pengurusData?.id || session.identifier)) ||
      pengurusList.find(p => session.pengurusData?.nama && isTeacherNameMatch(p.nama, session.pengurusData.nama)) ||
      session.pengurusData ||
      pengurusList[0];
    if (livePengurus) {
      viewKey = `pengurus-${livePengurus.id}`;
      viewContent = (
        <PengurusDashboard
          pengurus={livePengurus}
          settings={settings}
          stats={stats}
          santriList={santriList}
          guruList={guruList}
          jadwalList={jadwalList}
          nadzhomList={nadzhomList}
          nilaiList={nilaiList}
          absensiSantriList={absensiSantriList}
          absensiGuruList={absensiGuruList}
          syahriyahList={syahriyahList}
          uangSakuList={uangSakuList}
          kurikulumList={kurikulumList}
          silabusList={silabusList}
          kalenderList={kalenderList}
          ujianList={ujianList}
          izinList={izinMengajarList}
          rekapGuruHistoryList={rekapGuruHistoryList}
          waliKelasList={waliKelasList}
          onLogout={handleLogout}
          onUpdatePengurusProfile={handleUpdatePengurus}
          onSaveAbsensiSantri={handleSaveAbsensiSantri}
          onSaveAbsensiGuru={handleSaveAbsensiGuru}
          onSubmitIzinMengajar={handleAddIzinMengajar}
          onSaveSilabus={handleSaveSilabus}
          onSaveNadzhom={handleSaveNadzhom}
          onDeleteNadzhom={handleDeleteNadzhom}
          onSaveNilai={handleSaveNilai}
          onSaveBatchNilai={handleSaveBatchNilai}
          onUpdateSantriProfile={handleUpdateSantriProfile}
        />
      );
    }
  }

  // 3. If logged in as Admin -> render AdminDashboard
  if (!viewContent && session?.role === 'admin') {
    viewKey = 'admin';
    viewContent = (
      <AdminDashboard
        settings={settings}
        stats={stats}
        santriList={santriList}
        guruList={guruList}
        jadwalList={jadwalList}
        nadzhomList={nadzhomList}
        nilaiList={nilaiList}
        absensiSantriList={absensiSantriList}
        absensiGuruList={absensiGuruList}
        rekapSantriHistoryList={rekapSantriHistoryList}
        rekapGuruHistoryList={rekapGuruHistoryList}
        rekapGuruResetKeys={rekapGuruResetKeys}
        onSaveRekapSantriHistory={handleSaveRekapSantriHistory}
        onSaveRekapGuruHistory={handleSaveRekapGuruHistory}
        syahriyahList={syahriyahList}
        uangSakuList={uangSakuList}
        kurikulumList={kurikulumList}
        silabusList={silabusList}
        pengurusList={pengurusList}
        waliKelasList={waliKelasList}
        onSaveWaliKelasList={handleSaveWaliKelasList}
        kalenderList={kalenderList}
        ujianList={ujianList}
        izinList={izinMengajarList}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        onDataImported={handleDataImported}
        onSaveAbsensiSantri={handleSaveAbsensiSantri}
        onSaveAbsensiGuru={handleSaveAbsensiGuru}
        onDeleteAbsensiSantri={handleDeleteAbsensiSantri}
        onDeleteAbsensiGuru={handleDeleteAbsensiGuru}
        onBatchDeleteExportedAbsensiSantri={handleBatchDeleteExportedAbsensiSantri}
        onBatchDeleteExportedAbsensiGuru={handleBatchDeleteExportedAbsensiGuru}
        onResetGuruRekap30HariOnly={handleResetGuruRekap30HariOnly}
        onClearGuruLogAktivitasOnly={handleClearGuruLogAktivitasOnly}
        onSaveNewSantri={handleSaveNewSantri}
        onSaveNewGuru={handleSaveNewGuru}
        onDeleteGuru={handleDeleteGuru}
        onSaveNewJadwal={handleSaveNewJadwal}
        onDeleteJadwal={handleDeleteJadwal}
        onSaveNadzhom={handleSaveNadzhom}
        onSaveBatchNadzhom={handleSaveBatchNadzhom}
        onDeleteNadzhom={handleDeleteNadzhom}
        onSaveNilai={handleSaveNilai}
        onSaveBatchNilai={handleSaveBatchNilai}
        onSaveSettings={handleSaveSettings}
        onSaveDashboardAndReset={handleSaveDashboardAndReset}
        onUpdateSantriProfile={handleUpdateSantriProfile}
        onBatchUpdateSantri={handleBatchUpdateSantri}
        onSaveSyahriyah={handleSaveSyahriyah}
        onSaveUangSaku={handleSaveUangSaku}
        onSaveKurikulum={handleSaveKurikulum}
        onDeleteKurikulum={handleDeleteKurikulum}
        onSaveSilabus={handleSaveSilabus}
        onDeleteSilabus={handleDeleteSilabus}
        onSavePengurus={handleSavePengurus}
        onUpdatePengurus={handleUpdatePengurus}
        onBatchUpdatePengurus={handleBatchUpdatePengurus}
        onSaveKalender={handleSaveKalender}
        onDeleteKalender={handleDeleteKalender}
        onBatchSaveKalender={handleBatchSaveKalender}
        onSaveUjianSantri={handleSaveUjianSantri}
        onApproveIzinMengajar={handleApproveIzinMengajar}
        onSubmitIzinMengajar={handleAddIzinMengajar}
        onDeleteIzinMengajar={handleDeleteIzinMengajar}
        onDeleteSantri={handleDeleteSantri}
      />
    );
  }

  // 3B. Public Smart QR Scanner Flow (Tanpa Login: Kelas, Kartu Ujian & Amplop Soal)
  if (!viewContent && showPublicQrScanner) {
    viewKey = 'public-qr-scanner';
    viewContent = (
      <PublicQrAttendanceFlow
        settings={settings}
        santriList={santriList}
        jadwalList={jadwalList}
        guruList={guruList}
        kurikulumList={kurikulumList}
        nilaiList={nilaiList}
        izinList={izinMengajarList}
        onSaveAbsensiGuru={handleSaveAbsensiGuru}
        onSaveAbsensiSantri={handleSaveAbsensiSantri}
        onSaveNilai={handleSaveNilai}
        onSaveBatchNilai={handleSaveBatchNilai}
        onUpdateSantriProfile={handleUpdateSantriProfile}
        onClose={() => setShowPublicQrScanner(false)}
      />
    );
  }

  // 4. Default -> Login Landing View
  if (!viewContent) {
    viewKey = 'login';
    viewContent = (
      <LoginScreen
        settings={settings}
        loginMode={loginMode}
        setLoginMode={setLoginMode}
        loginError={loginError}
        setLoginError={setLoginError}
        santriNamaInput={santriNamaInput} setSantriNamaInput={setSantriNamaInput}
        santriPasswordInput={santriPasswordInput} setSantriPasswordInput={setSantriPasswordInput}
        pengurusNamaInput={pengurusNamaInput} setPengurusNamaInput={setPengurusNamaInput}
        pengurusPasswordInput={pengurusPasswordInput} setPengurusPasswordInput={setPengurusPasswordInput}
        adminUsername={adminUsername} setAdminUsername={setAdminUsername}
        adminPassword={adminPassword} setAdminPassword={setAdminPassword}
        showPassword={showPassword} setShowPassword={setShowPassword}
        rememberMe={rememberMe} setRememberMe={setRememberMe}
        showForgotPasswordModal={showForgotPasswordModal} setShowForgotPasswordModal={setShowForgotPasswordModal}
        onSubmit={handleLoginSubmit}
        onPinLogin={handlePinLogin}
        onOpenQrScanner={() => setShowPublicQrScanner(true)}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] h-auto bg-[#03150F] text-[#D1FAE5] overflow-x-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={viewKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {viewContent}
        </motion.div>
      </AnimatePresence>
      {showDoors && <DoorTransition onComplete={() => setShowDoors(false)} settings={settings} />}
    </div>
  );
}
