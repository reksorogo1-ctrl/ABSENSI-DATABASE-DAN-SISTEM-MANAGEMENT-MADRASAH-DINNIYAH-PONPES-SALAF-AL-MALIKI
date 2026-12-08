import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Users, UserCheck, Calendar, BookOpen, Award, Sliders, LogOut, RefreshCw, 
  Clock, Database, Save, CheckCircle2, ChevronRight, BarChart3, TrendingUp, Filter,
  Lock, KeyRound, ShieldAlert, PlusCircle, Image, Palette, Eye, ArrowRight,
  Settings, Settings2, ToggleLeft, ToggleRight, Sparkles, Check, PieChart as PieChartIcon,
  Type, Megaphone, Copy, FileSpreadsheet, Newspaper, CheckCheck, RotateCcw,
  CreditCard, Wallet, AlertTriangle, Phone, MessageCircle, ArrowDownLeft, ArrowUpRight, Trash2, GraduationCap,
  Download, Printer, FileText, Send, ShieldCheck, X, Upload,
  ExternalLink, Plus, FolderOpen, ArrowDownToLine, ArrowUpFromLine, MapPin, Compass, Crosshair, Shield, Navigation,
  Instagram, Youtube, Music2, Globe, Unlock, Menu, Mail,
  Folder, FolderPlus, FolderCheck, CheckSquare, Square, Layers, FileUp, Camera,
  HardDrive, Search, ChevronLeft, History, Cloud, CloudOff, Home, QrCode
} from 'lucide-react';
import { compressImageFile, parseFileNameForSantri } from '../lib/imageCompression';
import { Storage5TBManager } from './Storage5TBManager';
import { KenaikanKelasModal } from './KenaikanKelasModal';
import { EditSantriModal } from './EditSantriModal';
import { TabUjianMuhafadzoh } from './TabUjianMuhafadzoh';
import { TabUjianBacaKitab } from './TabUjianBacaKitab';
import { TabUjianKoreksianKitab } from './TabUjianKoreksianKitab';
import { OptionPanelUjianKitab } from './OptionPanelUjianKitab';
import { ModalInputNilaiUjian } from './ModalInputNilaiUjian';
import { TabPelanggaranSantri, OptionPanelPelanggaranTakziran } from './TabPelanggaranSantri';
import { OptionPanelPinManager } from './OptionPanelPinManager';
import { OptionPanelQrGeofencingCard } from './OptionPanelQrGeofencingCard';
import { TabQrKelasAdmin } from './TabQrKelasAdmin';
import { TabJadwalUjianAdmin } from './TabJadwalUjianAdmin';
import { KartuPesertaUjianPrintModal } from './KartuPesertaUjianPrintModal';
import { QrAmplopSoalModal } from './QrAmplopSoalModal';
import { ExamQrScannerModal } from './ExamQrScannerModal';
import { ArabicRaportPrintModal } from './ArabicRaportPrintModal';
import { OptionPanelRaportArabEditor } from './OptionPanelRaportArabEditor';
import { NilaiKenaikanBarometerSection } from './NilaiKenaikanBarometerSection';
import { computeSantri5Barometer, Santri5BarometerEvaluation } from '../lib/kenaikanBarometerService';
import { DEFAULT_KENAIKAN_THRESHOLDS, mergeRaportArabConfig } from '../lib/arabicRaportService';
import { getOrCreateSantriHistory } from '../lib/kenaikanKelasService';
import { queryPaginatedData } from '../lib/scalableDatabase';
import { formatBytes, TOTAL_CAPACITY_5TB } from '../lib/scalableStorage';
import { PWAInstallButton } from './PWAInstallButton';
import {
  Kpi3DCard,
  Pie3DChart,
  Line3DChart,
  Bar3DIsometricChart,
} from './Analytics3DSuite';
import { BrandLogos, LogoFrame } from './BrandLogos';
import { resolveLogos } from '../brand';
import { GoogleMapsGeofence } from './GoogleMapsGeofence';
import { DEFAULT_GEOFENCE_ZONE } from '../lib/geofencing';
import { 
  Santri, AbsensiSantriRecord, AbsensiGuruRecord, JadwalPelajaran, 
  GuruPengajar, NadzhomRecord, NilaiUjianRecord, AppSettings, DashboardStats,
  SyahriyahRecord, UangSakuRecord, KurikulumKitabRecord,
  Pengurus, KalenderAkademikEvent, UjianSantriRecord, IzinMengajarRequest,
  SilabusMemaknaiRecord, PenggantiUstadzRequest, TemplateSuratPeringatanGuru,
  UjianExamGlobalConfig, MuhafadzohSemesterRecord, BacaKitabRecord, KoreksianKitabRecord,
  MasterWaliKelasRecord
} from '../types';
import { OptionPanelWaliKelasManager, WaliKelasMonitoringTable } from './OptionPanelWaliKelasManager';
import { WaliKelasClassHeaderBadge } from './WaliKelasClassHeaderBadge';
import { WhatsAppDirectButton } from './WhatsAppDirectButton';
import { KalenderAkademikPanel } from './KalenderAkademikPanel';
import { formatHijriDayMonth } from '../lib/kalenderAkademikService';
import { buildPengurusGreeting, formatWhatsAppDisplay } from '../lib/whatsappHelper';
import { lookupTeacherWaNumber } from '../lib/waliKelasService';
import {
  createDefaultUjianConfig,
  mergeUjianConfigWithDefaults
} from '../lib/ujianExamHelpers';
import { calculateGuruAttendanceScore } from '../lib/guruAttendanceScoring';
import {
  ALL_6_CLASSES,
  getLevelQrConfig,
  isAliyahClass,
  normalizeKelasLabel,
  resolveApprovedIzinForSchedule,
} from '../lib/qrAttendanceService';
import { 
  checkPresensiSchedule, getServerTime, subscribeAttendanceUpdates, 
  RealtimeAttendancePayload, OFFICIAL_SCHEDULES,
  getMalamDaySubtitle, getPesantrenDayInfo,
  subscribeIzinMengajarUpdates, isTeacherNameMatch
} from '../serverTime';
import { INITIAL_KURIKULUM_LIST } from '../data';
import {
  loadMasterDataFromSupabase,
  saveMasterDataToSupabase,
  subscribeMasterDataFromSupabase,
  deleteExportedAttendanceFromSupabase,
  getSantriAttendanceMatchKey,
  getGuruAttendanceMatchKey,
  getGuruResetEntryKey,
  resetGuruRekap30HariOnlyInSupabase,
  clearGuruLogAktivitasOnlyInSupabase
} from '../services/supabase';
import {
  ExportWordCleanupButton,
  ExportWordCleanupModal,
  ExportCleanupToast,
  GuruRekap30HariWordButton,
  GuruRekap30HariWordModal,
  GuruLogAktivitasWordButton,
  GuruLogAktivitasWordModal,
  downloadGuruRekap30HariWordDoc,
  downloadGuruLogAktivitasWordDoc
} from './ExportWordCleanupModal';
import { AttendanceExportScope, GuruRekap30HariRow } from '../lib/wordExportService';


interface AdminDashboardProps {
  settings: AppSettings;
  stats: DashboardStats;
  santriList: Santri[];
  guruList: GuruPengajar[];
  jadwalList: JadwalPelajaran[];
  nadzhomList: NadzhomRecord[];
  nilaiList: NilaiUjianRecord[];
  absensiSantriList?: AbsensiSantriRecord[];
  absensiGuruList?: AbsensiGuruRecord[];
  syahriyahList?: SyahriyahRecord[];
  uangSakuList?: UangSakuRecord[];
  kurikulumList?: KurikulumKitabRecord[];
  silabusList?: SilabusMemaknaiRecord[];
  pengurusList?: Pengurus[];
  kalenderList?: KalenderAkademikEvent[];
  ujianList?: UjianSantriRecord[];
  izinList?: IzinMengajarRequest[];
  waliKelasList?: MasterWaliKelasRecord[];
  onSaveWaliKelasList?: (nextList: MasterWaliKelasRecord[]) => Promise<{ success: boolean; syncedDirectTable: boolean }> | void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  // Mutations
  onSaveAbsensiSantri: (records: AbsensiSantriRecord[]) => void;
  onSaveAbsensiGuru: (records: AbsensiGuruRecord[]) => void;
  onDeleteAbsensiSantri?: (record: AbsensiSantriRecord) => void;
  onDeleteAbsensiGuru?: (record: AbsensiGuruRecord) => void;
  onBatchDeleteExportedAbsensiSantri?: (exportedRecords: AbsensiSantriRecord[]) => Promise<{ deletedCount: number; supabaseSuccess: boolean }>;
  onBatchDeleteExportedAbsensiGuru?: (exportedRecords: AbsensiGuruRecord[]) => Promise<{ deletedCount: number; supabaseSuccess: boolean }>;
  onSaveNewSantri: (newSantri: Santri) => void;
  onSaveNewGuru: (newGuru: GuruPengajar) => void;
  onDeleteGuru?: (idOrName: string) => void;
  onSaveNewJadwal: (newJadwal: JadwalPelajaran, oldJadwal?: JadwalPelajaran) => void;
  onDeleteJadwal?: (targetJadwal: JadwalPelajaran) => void;
  onSaveNadzhom: (nadzhom: NadzhomRecord) => void;
  onSaveBatchNadzhom?: (records: NadzhomRecord[]) => void;
  onDeleteNadzhom?: (rec: NadzhomRecord) => void;
  onSaveNilai: (nilai: NilaiUjianRecord) => void;
  onSaveBatchNilai?: (records: NilaiUjianRecord[]) => void;
  onSaveSettings: (settings: AppSettings) => void;
  onSaveDashboardAndReset: (resetAllLogs?: boolean) => void;
  onUpdateSantriProfile?: (updatedSantri: Santri, oldId?: string) => void;
  onBatchUpdateSantri?: (updatedList: Santri[], updatedSettings?: Partial<AppSettings>) => void;
  onSaveSyahriyah?: (record: SyahriyahRecord) => void;
  onSaveUangSaku?: (record: UangSakuRecord) => void;
  onSaveKurikulum?: (record: KurikulumKitabRecord) => void;
  onDeleteKurikulum?: (id: string) => void;
  onSaveSilabus?: (record: SilabusMemaknaiRecord) => void;
  onDeleteSilabus?: (id: string) => void;
  onSavePengurus?: (pengurus: Pengurus) => void;
  onUpdatePengurus?: (pengurus: Pengurus) => void;
  onBatchUpdatePengurus?: (updatedList: Pengurus[]) => void;
  onSaveKalender?: (event: KalenderAkademikEvent) => void;
  onDeleteKalender?: (id: string) => void;
  onBatchSaveKalender?: (events: KalenderAkademikEvent[]) => Promise<void> | void;
  onSaveUjianSantri?: (record: UjianSantriRecord) => void;
  onApproveIzinMengajar?: (id: string, ustadzPengganti: string, status: 'Disetujui' | 'Ditolak', catatan?: string) => void;
  onSubmitIzinMengajar?: (req: IzinMengajarRequest) => void;
  onDeleteIzinMengajar?: (id: string) => void;
  onDeleteSantri?: (id: string) => void;
  rekapSantriHistoryList?: AbsensiSantriRecord[];
  rekapGuruHistoryList?: AbsensiGuruRecord[];
  rekapGuruResetKeys?: string[];
  onSaveRekapSantriHistory?: (records: AbsensiSantriRecord[]) => Promise<void> | void;
  onSaveRekapGuruHistory?: (records: AbsensiGuruRecord[]) => Promise<void> | void;
  onResetGuruRekap30HariOnly?: (
    targetRecordsToReset: AbsensiGuruRecord[],
    liveLogsToExcludeFrom30Day: AbsensiGuruRecord[]
  ) => Promise<{ resetCount: number; supabaseSuccess: boolean }>;
  onClearGuruLogAktivitasOnly?: (
    exportedLogs: AbsensiGuruRecord[]
  ) => Promise<{ deletedCount: number; supabaseSuccess: boolean }>;
  onDataImported?: (data: any) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  settings,
  stats,
  santriList,
  guruList,
  jadwalList,
  nadzhomList,
  nilaiList,
  absensiSantriList = [],
  absensiGuruList = [],
  rekapSantriHistoryList = [],
  rekapGuruHistoryList = [],
  rekapGuruResetKeys = [],
  onSaveRekapSantriHistory,
  onSaveRekapGuruHistory,
  onResetGuruRekap30HariOnly,
  onClearGuruLogAktivitasOnly,
  syahriyahList = [],
  uangSakuList = [],
  kurikulumList = [],
  silabusList = [],
  pengurusList = [],
  kalenderList = [],
  ujianList = [],
  izinList = [],
  waliKelasList = [],
  onSaveWaliKelasList,
  activeTab,
  setActiveTab,
  onLogout,
  onDataImported,
  onSaveAbsensiSantri,
  onSaveAbsensiGuru,
  onDeleteAbsensiSantri,
  onDeleteAbsensiGuru,
  onBatchDeleteExportedAbsensiSantri,
  onBatchDeleteExportedAbsensiGuru,
  onSaveNewSantri,
  onSaveNewGuru,
  onDeleteGuru,
  onSaveNewJadwal,
  onDeleteJadwal,
  onSaveNadzhom,
  onSaveBatchNadzhom,
  onDeleteNadzhom,
  onSaveNilai,
  onSaveBatchNilai,
  onSaveSettings,
  onSaveDashboardAndReset,
  onUpdateSantriProfile,
  onBatchUpdateSantri,
  onSaveSyahriyah,
  onSaveUangSaku,
  onSaveKurikulum,
  onDeleteKurikulum,
  onSaveSilabus,
  onDeleteSilabus,
  onSavePengurus,
  onUpdatePengurus,
  onBatchUpdatePengurus,
  onSaveKalender,
  onDeleteKalender,
  onBatchSaveKalender,
  onSaveUjianSantri,
  onApproveIzinMengajar,
  onSubmitIzinMengajar,
  onDeleteIzinMengajar,
  onDeleteSantri
}) => {
  const [showMoreMenuSheet, setShowMoreMenuSheet] = useState<boolean>(false);
  const [showRadialMenu, setShowRadialMenu] = useState<boolean>(false);
  const [isMobileBarVisible, setIsMobileBarVisible] = useState<boolean>(true);
  const hideBarTimerRef = useRef<number | null>(null);
  const [isCloudOnline, setIsCloudOnline] = useState<boolean>(() => typeof navigator !== 'undefined' ? navigator.onLine : true);
  useEffect(() => {
    const handleOnline = () => setIsCloudOnline(true);
    const handleOffline = () => setIsCloudOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const scheduleHide = () => {
      if (hideBarTimerRef.current !== null) {
        window.clearTimeout(hideBarTimerRef.current);
      }
      hideBarTimerRef.current = window.setTimeout(() => {
        setIsMobileBarVisible(false);
      }, 2000);
    };

    const handleScrollActivity = () => {
      setIsMobileBarVisible(true);
      scheduleHide();
    };

    scheduleHide();
    window.addEventListener('scroll', handleScrollActivity, { passive: true, capture: true });
    window.addEventListener('touchmove', handleScrollActivity, { passive: true });

    return () => {
      if (hideBarTimerRef.current !== null) {
        window.clearTimeout(hideBarTimerRef.current);
      }
      window.removeEventListener('scroll', handleScrollActivity, true);
      window.removeEventListener('touchmove', handleScrollActivity);
    };
  }, []);

  useEffect(() => {
    setIsMobileBarVisible(true);
    if (!showRadialMenu && !showMoreMenuSheet) {
      if (hideBarTimerRef.current !== null) {
        window.clearTimeout(hideBarTimerRef.current);
      }
      hideBarTimerRef.current = window.setTimeout(() => {
        setIsMobileBarVisible(false);
      }, 2000);
    } else {
      if (hideBarTimerRef.current !== null) {
        window.clearTimeout(hideBarTimerRef.current);
      }
    }
  }, [showRadialMenu, showMoreMenuSheet, activeTab]);
  const classList = ['1 TSANAWIYAH', '2 TSANAWIYAH', '3 TSANAWIYAH', '1 ALIYAH', '2 ALIYAH', '3 ALIYAH'];

  // State filter untuk Absensi Guru
  const [guruSelectedClass, setGuruSelectedClass] = useState<string>('1 TSANAWIYAH');
  const isSelectedAliyah = guruSelectedClass.includes('ALIYAH');
  const availableDays = isSelectedAliyah
    ? ['MALAM SABTU', 'MALAM AHAD', 'MALAM SENIN', 'MALAM SELASA', 'MALAM RABU', 'MALAM KAMIS']
    : ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS'];

  const [guruSelectedDay, setGuruSelectedDay] = useState<string>('SABTU');

  // Bila berpindah ke Aliyah atau sebaliknya, sesuaikan hari default
  const handleSelectGuruClass = (cls: string) => {
    setGuruSelectedClass(cls);
    if (cls.includes('ALIYAH')) {
      if (!guruSelectedDay.startsWith('MALAM')) {
        setGuruSelectedDay('MALAM SABTU');
      }
    } else {
      if (guruSelectedDay.startsWith('MALAM')) {
        setGuruSelectedDay('SABTU');
      }
    }
  };

  // State Status Absensi Guru per item
  const [guruAbsensiState, setGuruAbsensiState] = useState<Record<string, { status: 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit' | 'Alpha' | 'Alfa' | 'Badal', catatan: string }>>({});

  // Filter untuk Tabel Terstruktur Absensi Ustadz/Ustadzah (Jam Ke-1 & Jam Ke-2)
  const [structuredTableDate, setStructuredTableDate] = useState<string>(() => getPesantrenDayInfo(getServerTime()).todayIso);
  const [structuredTableKelas, setStructuredTableKelas] = useState<string>('SEMUA');

  // Form Input Absensi Manual Guru di Option Panel (simpan_absensi)
  const [manualGuruForm, setManualGuruForm] = useState<{
    nama: string;
    tanggal: string;
    kelas: string;
    jamKe: 1 | 2;
    jamPelajaranCustom: string;
    status: 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit' | 'Alfa' | 'Badal';
    namaBadal: string;
    mapel: string;
    catatan: string;
  }>(() => {
    const todayWib = getPesantrenDayInfo(getServerTime()).todayIso;
    const cfg = getLevelQrConfig(settings, 'TSANAWIYAH');
    return {
      nama: guruList[0]?.nama || '',
      tanggal: todayWib,
      kelas: '1 TSANAWIYAH',
      jamKe: 1,
      jamPelajaranCustom: `${cfg.jam1KbmMulai} - ${cfg.jam1KbmSelesai}`,
      status: 'Hadir',
      namaBadal: '',
      mapel: guruList[0]?.mapel || '',
      catatan: '',
    };
  });
  const [manualGuruNotice, setManualGuruNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!manualGuruForm.nama && guruList.length > 0) {
      setManualGuruForm((prev) => ({
        ...prev,
        nama: guruList[0]?.nama || '',
        mapel: prev.mapel || guruList[0]?.mapel || '',
      }));
    }
  }, [guruList, manualGuruForm.nama]);

  // Jam Server Real-Time Ticker untuk Admin Dashboard
  const [adminServerClock, setAdminServerClock] = useState<Date>(getServerTime());
  useEffect(() => {
    const timer = setInterval(() => setAdminServerClock(getServerTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  const adminPresensiStatus = useMemo(() => {
    return checkPresensiSchedule(adminServerClock, {
      bypassActive: settings.bypass_jam_presensi_testing,
      settings
    });
  }, [adminServerClock, settings]);

  // Alert Notifikasi Masuk Real-Time dari Pengurus
  const [realtimeAlert, setRealtimeAlert] = useState<{
    type: 'guru' | 'santri';
    title: string;
    detail: string;
    time: string;
  } | null>(null);

  // Subscribe ke siaran presensi real-time dari Pengurus Dashboard
  useEffect(() => {
    const unsub = subscribeAttendanceUpdates((payload) => {
      const timeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (payload.type === 'guru' && payload.records?.length) {
        const first = payload.records[0];
        setRealtimeAlert({
          type: 'guru',
          title: `Presensi Ustadz Baru Masuk: ${first.nama}`,
          detail: `Status: ${first.status.toUpperCase()} (${first.catatan || first.waktu}) • Kelas: ${first.kelas}`,
          time: `${timeStr} WIB`
        });
        setRekapGuruLog(prev => {
          const keys = new Set(payload.records.map((r: any) => `${r.tanggal}_${r.nama}_${r.kelas}_${r.jamKe}`));
          const filtered = prev.filter(p => !keys.has(`${p.tanggal}_${p.nama}_${p.kelas}_${p.jamKe}`));
          return [...payload.records, ...filtered];
        });
      } else if (payload.type === 'santri' && payload.records?.length) {
        setRealtimeAlert({
          type: 'santri',
          title: `Presensi Santri Diperbarui (${payload.records.length} Santri)`,
          detail: `Diinput manual oleh Pengurus (${payload.sender || 'Wali Kelas'}). Data langsung terupdate ke Fitur Absensi Santri.`,
          time: `${timeStr} WIB`
        });
      }
    });
    return () => unsub();
  }, []);

  // Rekapan Absensi Guru & Santri (Firestore Single Source of Truth, dengan fallback local)
  const [rekapGuruLog, setRekapGuruLog] = useState<AbsensiGuruRecord[]>(() => {
    const cleanArr = (arr: any[]) => (Array.isArray(arr) ? arr.filter((x): x is AbsensiGuruRecord => Boolean(x && typeof x === 'object')) : []);
    if (rekapGuruHistoryList && rekapGuruHistoryList.length > 0) return cleanArr(rekapGuruHistoryList);
    try {
      const saved = localStorage.getItem('sim_rekap_guru_harian_history');
      return saved ? cleanArr(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });
  const [rekapSantriLog, setRekapSantriLog] = useState<AbsensiSantriRecord[]>(() => {
    const cleanArr = (arr: any[]) => (Array.isArray(arr) ? arr.filter((x): x is AbsensiSantriRecord => Boolean(x && typeof x === 'object')) : []);
    if (rekapSantriHistoryList && rekapSantriHistoryList.length > 0) return cleanArr(rekapSantriHistoryList);
    try {
      const saved = localStorage.getItem('sim_rekap_santri_harian_history');
      return saved ? cleanArr(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });

  // Sinkronisasi realtime saat rekapSantriHistoryList atau rekapGuruHistoryList dari Firestore diupdate
  useEffect(() => {
    if (Array.isArray(rekapGuruHistoryList)) {
      setRekapGuruLog(rekapGuruHistoryList.filter((x): x is AbsensiGuruRecord => Boolean(x && typeof x === 'object')));
    }
  }, [rekapGuruHistoryList]);

  useEffect(() => {
    if (rekapSantriHistoryList && rekapSantriHistoryList.length > 0) {
      setRekapSantriLog(rekapSantriHistoryList.filter((x): x is AbsensiSantriRecord => Boolean(x && typeof x === 'object')));
    }
  }, [rekapSantriHistoryList]);

  // Sinkronisasi realtime riwayat rekapan antar-tab (jika Firestore belum terisi)
  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const savedG = localStorage.getItem('sim_rekap_guru_harian_history');
        if (savedG && (!rekapGuruHistoryList || rekapGuruHistoryList.length === 0)) {
          const parsedG = JSON.parse(savedG);
          if (Array.isArray(parsedG)) {
            setRekapGuruLog(parsedG.filter((x): x is AbsensiGuruRecord => Boolean(x && typeof x === 'object')));
          }
        }
        const savedS = localStorage.getItem('sim_rekap_santri_harian_history');
        if (savedS && (!rekapSantriHistoryList || rekapSantriHistoryList.length === 0)) {
          const parsedS = JSON.parse(savedS);
          if (Array.isArray(parsedS)) {
            setRekapSantriLog(parsedS.filter((x): x is AbsensiSantriRecord => Boolean(x && typeof x === 'object')));
          }
        }
      } catch {}
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [rekapGuruHistoryList, rekapSantriHistoryList]);

  // Sinkronisasi bobot nilai Telat Ustadz / Guru dari Option Panel (Supabase Realtime)
  const [bobotNilaiTelatGuru, setBobotNilaiTelatGuru] = useState<number>(50);
  useEffect(() => {
    let mounted = true;
    loadMasterDataFromSupabase<TemplateSuratPeringatanGuru>('peringatan_guru_template').then((tpl) => {
      if (mounted && tpl && typeof tpl.bobotNilaiTelatPersen === 'number') {
        setBobotNilaiTelatGuru(tpl.bobotNilaiTelatPersen);
      }
    });
    const unsub = subscribeMasterDataFromSupabase<TemplateSuratPeringatanGuru>('peringatan_guru_template', (tpl) => {
      if (mounted && tpl && typeof tpl.bobotNilaiTelatPersen === 'number') {
        setBobotNilaiTelatGuru(tpl.bobotNilaiTelatPersen);
      }
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  // Gabungkan absensiGuruList (live real-time dari props/pengurus) dengan rekapGuruLog (arsip Firestore Single Source of Truth)
  const combinedGuruLog = useMemo(() => {
    const map = new Map<string, AbsensiGuruRecord>();
    // Tambahkan absensiGuruList live real-time
    (Array.isArray(absensiGuruList) ? absensiGuruList : []).forEach(item => {
      if (!item || typeof item !== 'object') return;
      const key = `${item.tanggal || ''}_${item.nama || ''}_${item.kelas || ''}_${item.jamKe ?? ''}`;
      map.set(key, item);
    });
    // Tambahkan riwayat arsip (prioritaskan rekapGuruHistoryList dari Firestore)
    const rawHistory = (rekapGuruHistoryList && rekapGuruHistoryList.length > 0) ? rekapGuruHistoryList : rekapGuruLog;
    (Array.isArray(rawHistory) ? rawHistory : []).forEach(item => {
      if (!item || typeof item !== 'object') return;
      const key = `${item.tanggal || ''}_${item.nama || ''}_${item.kelas || ''}_${item.jamKe ?? ''}`;
      if (!map.has(key)) {
        map.set(key, item);
      }
    });
    return Array.from(map.values()).sort((a, b) => {
      return String(b?.tanggal || '').localeCompare(String(a?.tanggal || ''));
    });
  }, [absensiGuruList, rekapGuruHistoryList, rekapGuruLog]);

  const rekapGuruResetKeysSet = useMemo(() => {
    return new Set<string>(Array.isArray(rekapGuruResetKeys) ? rekapGuruResetKeys : []);
  }, [rekapGuruResetKeys]);

  // Sumber data terisolasi KHUSUS Log Aktivitas Absensi Ustadz/Ustadzah Terkini (absensi_guru)
  // Agar pembersihan Log Aktivitas Terkini tidak memengaruhi Rekapan 30 Hari & sebaliknya
  const liveGuruActivityLogs = useMemo(() => {
    return (Array.isArray(absensiGuruList) ? absensiGuruList : [])
      .filter((item): item is AbsensiGuruRecord => Boolean(item && typeof item === 'object'))
      .sort((a, b) => {
        const dateCmp = String(b?.tanggal || '').localeCompare(String(a?.tanggal || ''));
        if (dateCmp !== 0) return dateCmp;
        const timeA = String(a?.waktuPencatatan || a?.jamAbsen || a?.waktu || '');
        const timeB = String(b?.waktuPencatatan || b?.jamAbsen || b?.waktu || '');
        return timeB.localeCompare(timeA);
      });
  }, [absensiGuruList]);

  // Gabungkan absensiSantriList (live real-time dari props/pengurus) dengan rekapSantriLog (arsip riwayat Firestore Single Source of Truth)
  const combinedSantriLog = useMemo(() => {
    const map = new Map<string, AbsensiSantriRecord>();
    // Tambahkan absensiSantriList live real-time
    (Array.isArray(absensiSantriList) ? absensiSantriList : []).forEach(item => {
      if (!item || typeof item !== 'object') return;
      const key = `${item.tanggal || ''}_${item.idSantri || item.nama || ''}`;
      map.set(key, item);
    });
    // Tambahkan riwayat arsip (prioritaskan rekapSantriHistoryList dari Firestore)
    const rawHistory = (rekapSantriHistoryList && rekapSantriHistoryList.length > 0) ? rekapSantriHistoryList : rekapSantriLog;
    (Array.isArray(rawHistory) ? rawHistory : []).forEach(item => {
      if (!item || typeof item !== 'object') return;
      const key = `${item.tanggal || ''}_${item.idSantri || item.nama || ''}`;
      if (!map.has(key)) {
        map.set(key, item);
      }
    });
    return Array.from(map.values()).sort((a, b) => {
      return String(b?.tanggal || '').localeCompare(String(a?.tanggal || ''));
    });
  }, [absensiSantriList, rekapSantriHistoryList, rekapSantriLog]);

  // Daftar 12 Bulan Kalender Resmi
  const DAFTAR_BULAN_REKAP = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  // Daftar Pilihan Tahun
  const DAFTAR_TAHUN_REKAP = ['2024', '2025', '2026', '2027', '2028'];

  // State Pilihan Bulan untuk Rekapitulasi Bulanan (Otomatis dinamis ke bulan & tahun aktif saat ini)
  const [selectedBulanSantri, setSelectedBulanSantri] = useState<string>(() => {
    const d = new Date();
    const m = DAFTAR_BULAN_REKAP[d.getMonth()] || 'Oktober';
    return `${m} ${d.getFullYear()}`;
  });
  const [selectedBulanGuru, setSelectedBulanGuru] = useState<string>(() => {
    const d = new Date();
    const m = DAFTAR_BULAN_REKAP[d.getMonth()] || 'Oktober';
    return `${m} ${d.getFullYear()}`;
  });

  // Modal untuk Kelola & Edit Log Presensi Bulan Terpilih Secara Real-Time
  const [showManageMonthLogsModal, setShowManageMonthLogsModal] = useState<boolean>(false);
  const [manageMonthLogsTab, setManageMonthLogsTab] = useState<'santri' | 'guru'>('santri');

  // Helper fungsi untuk mencocokkan tanggal dengan bulan & tahun yang dipilih
  const isDateInSelectedMonth = (tanggalStr: string | undefined, selectedMonthYearStr: string): boolean => {
    if (!tanggalStr) return false;
    const str = String(tanggalStr).trim();
    const parts = selectedMonthYearStr.trim().split(/\s+/);
    if (parts.length < 2) return false;
    const targetMonthName = parts[0].toLowerCase();
    const targetYear = parseInt(parts[1], 10);

    const monthNames = [
      'januari', 'februari', 'maret', 'april', 'mei', 'juni',
      'juli', 'agustus', 'september', 'oktober', 'november', 'desember'
    ];
    const targetMonthIdx = monthNames.findIndex(m => targetMonthName.startsWith(m.slice(0, 3)));
    if (targetMonthIdx === -1 || isNaN(targetYear)) return false;
    const targetMonth = targetMonthIdx + 1; // 1-12

    // Check ISO format: YYYY-MM-DD
    const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (isoMatch) {
      const y = parseInt(isoMatch[1], 10);
      const m = parseInt(isoMatch[2], 10);
      return y === targetYear && m === targetMonth;
    }
    // Check DMY format: DD-MM-YYYY or DD/MM/YYYY
    const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (dmyMatch) {
      const y = parseInt(dmyMatch[3], 10);
      const m = parseInt(dmyMatch[2], 10);
      return y === targetYear && m === targetMonth;
    }
    // Check text month presence
    if (str.toLowerCase().includes(targetMonthName) && str.includes(String(targetYear))) {
      return true;
    }
    // Fallback standard Date parsing
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return d.getFullYear() === targetYear && (d.getMonth() + 1) === targetMonth;
    }
    return false;
  };

  // Handler Perubahan Status & Hapus Absensi Santri secara Real-Time (Firestore Single Source of Truth)
  const handleUpdateSantriStatus = (record: AbsensiSantriRecord, newStatus: 'Hadir' | 'Izin' | 'Sakit' | 'Alpha') => {
    const updatedRecord: AbsensiSantriRecord = { 
      ...record, 
      status: newStatus,
      waktuRevisi: new Date().toISOString(),
      revisiBy: 'Admin'
    };
    onSaveAbsensiSantri([updatedRecord]);
    setRekapSantriLog(prev => {
      const filtered = prev.filter(p => !(p.tanggal === record.tanggal && (p.idSantri === record.idSantri || p.nama === record.nama)));
      const updated = [updatedRecord, ...filtered];
      if (onSaveRekapSantriHistory) {
        onSaveRekapSantriHistory(updated);
      }
      try {
        localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleDeleteSantriAttendance = (record: AbsensiSantriRecord) => {
    if (!window.confirm(`Hapus catatan absensi santri ${record.nama} tanggal ${record.tanggal}?`)) return;
    if (onDeleteAbsensiSantri) {
      onDeleteAbsensiSantri(record);
    }
    setRekapSantriLog(prev => {
      const updated = prev.filter(p => !(p.tanggal === record.tanggal && (p.idSantri === record.idSantri || p.nama === record.nama)));
      if (onSaveRekapSantriHistory) {
        onSaveRekapSantriHistory(updated);
      }
      try {
        localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Handler Perubahan Status & Hapus Absensi Guru secara Real-Time (Firestore Single Source of Truth)
  const handleUpdateGuruStatus = (record: AbsensiGuruRecord, newStatus: 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit' | 'Alpha' | 'Alfa' | 'Badal') => {
    const updatedRecord: AbsensiGuruRecord = { 
      ...record, 
      status: newStatus,
      waktuRevisi: new Date().toISOString(),
      revisiBy: 'Admin'
    };
    onSaveAbsensiGuru([updatedRecord]);
    setRekapGuruLog(prev => {
      const filtered = prev.filter(p => !(p.tanggal === record.tanggal && p.nama === record.nama && p.kelas === record.kelas && String(p.jamKe) === String(record.jamKe)));
      const updated = [updatedRecord, ...filtered];
      if (onSaveRekapGuruHistory) {
        onSaveRekapGuruHistory(updated);
      }
      try {
        localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleDeleteGuruAttendance = (record: AbsensiGuruRecord) => {
    if (!window.confirm(`Hapus catatan absensi ustadz/ustadzah ${record.nama} tanggal ${record.tanggal}?`)) return;
    if (onDeleteAbsensiGuru) {
      onDeleteAbsensiGuru(record);
    }
    setRekapGuruLog(prev => {
      const updated = prev.filter(p => !(p.tanggal === record.tanggal && p.nama === record.nama && p.kelas === record.kelas && String(p.jamKe) === String(record.jamKe)));
      if (onSaveRekapGuruHistory) {
        onSaveRekapGuruHistory(updated);
      }
      try {
        localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // State Dialog Konfirmasi Reset Rekapan ke Nol (0)
  const [showResetConfirmModal, setShowResetConfirmModal] = useState<boolean>(false);

  // State Export ke Word (.doc) & Otomatis Bersihkan Database Supabase
  const [wordCleanupModalState, setWordCleanupModalState] = useState<{
    isOpen: boolean;
    targetType: 'santri' | 'guru';
    initialScope: AttendanceExportScope;
    defaultClassFilter?: string;
  }>({
    isOpen: false,
    targetType: 'santri',
    initialScope: 'all',
  });
  const [exportCleanupToast, setExportCleanupToast] = useState<{
    exportedCount: number;
    deletedCount: number;
    fileName: string;
    targetType: 'santri' | 'guru' | 'guru_rekap_30' | 'guru_log_aktivitas';
    supabaseSuccess: boolean;
  } | null>(null);

  // State terisolasi untuk Export Word Rekap 30 Hari Ustadz/Ustadzah & Reset
  const [showGuruRekap30Modal, setShowGuruRekap30Modal] = useState<boolean>(false);

  // State terisolasi untuk Export Word Log Aktivitas Terkini Ustadz/Ustadzah & Bersihkan
  const [guruLogAktivitasModalState, setGuruLogAktivitasModalState] = useState<{
    isOpen: boolean;
    logs: AbsensiGuruRecord[];
    filterLabel: string;
  }>({
    isOpen: false,
    logs: [],
    filterLabel: 'SEMUA',
  });

  const openWordCleanupModal = (
    targetType: 'santri' | 'guru',
    initialScope: AttendanceExportScope = 'all',
    defaultClassFilter: string = 'SEMUA'
  ) => {
    setWordCleanupModalState({
      isOpen: true,
      targetType,
      initialScope,
      defaultClassFilter,
    });
  };

  const handleExecuteWordExportCleanup = async (
    exportedRecords: (AbsensiSantriRecord | AbsensiGuruRecord)[]
  ) => {
    if (wordCleanupModalState.targetType === 'santri') {
      const santriExported = exportedRecords as AbsensiSantriRecord[];
      const exportedKeySet = new Set(santriExported.map(getSantriAttendanceMatchKey));
      let res: { deletedCount: number; supabaseSuccess: boolean };
      if (onBatchDeleteExportedAbsensiSantri) {
        res = await onBatchDeleteExportedAbsensiSantri(santriExported);
      } else {
        const fallback = await deleteExportedAttendanceFromSupabase({
          targetType: 'santri',
          exportedRecords: santriExported,
          fallbackActiveList: absensiSantriList,
          fallbackHistoryList: rekapSantriLog,
        });
        res = { deletedCount: fallback.deletedCount, supabaseSuccess: fallback.supabaseSuccess };
      }
      setRekapSantriLog((prev) =>
        prev.filter((item) => !exportedKeySet.has(getSantriAttendanceMatchKey(item)))
      );
      return res;
    } else {
      const guruExported = exportedRecords as AbsensiGuruRecord[];
      const exportedKeySet = new Set(guruExported.map(getGuruAttendanceMatchKey));
      let res: { deletedCount: number; supabaseSuccess: boolean };
      if (onBatchDeleteExportedAbsensiGuru) {
        res = await onBatchDeleteExportedAbsensiGuru(guruExported);
      } else {
        const fallback = await deleteExportedAttendanceFromSupabase({
          targetType: 'guru',
          exportedRecords: guruExported,
          fallbackActiveList: absensiGuruList,
          fallbackHistoryList: rekapGuruLog,
        });
        res = { deletedCount: fallback.deletedCount, supabaseSuccess: fallback.supabaseSuccess };
      }
      setRekapGuruLog((prev) =>
        prev.filter((item) => !exportedKeySet.has(getGuruAttendanceMatchKey(item)))
      );
      return res;
    }
  };

  // State Migration LocalStorage ke Firestore Single Source of Truth
  const [localMigrationInfo, setLocalMigrationInfo] = useState<{
    santriLocalCount: number;
    guruLocalCount: number;
    hasLocalData: boolean;
  }>(() => {
    let sCount = 0;
    let gCount = 0;
    try {
      const s = localStorage.getItem('sim_rekap_santri_harian_history');
      if (s) sCount = (JSON.parse(s) || []).length;
      const g = localStorage.getItem('sim_rekap_guru_harian_history');
      if (g) gCount = (JSON.parse(g) || []).length;
    } catch {}
    return {
      santriLocalCount: sCount,
      guruLocalCount: gCount,
      hasLocalData: sCount > 0 || gCount > 0
    };
  });
  const [showMigrationModal, setShowMigrationModal] = useState<boolean>(false);
  const [isMigratingData, setIsMigratingData] = useState<boolean>(false);
  const [migrationFeedback, setMigrationFeedback] = useState<string | null>(null);

  // Download Backup JSON LocalStorage sebelum migrasi (Sesuai Syarat C.3)
  const handleDownloadLocalStorageBackup = () => {
    try {
      const sStr = localStorage.getItem('sim_rekap_santri_harian_history') || '[]';
      const gStr = localStorage.getItem('sim_rekap_guru_harian_history') || '[]';
      const backupObj = {
        app: 'SIM Pondok Pesantren Salaf Al-Maliki',
        kategori: 'Backup Riwayat Rekap LocalStorage',
        exportedAt: new Date().toISOString(),
        totalSantri: JSON.parse(sStr).length,
        totalGuru: JSON.parse(gStr).length,
        santriHistory: JSON.parse(sStr),
        guruHistory: JSON.parse(gStr)
      };
      const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-localstorage-rekap-absensi-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Gagal mengunduh berkas backup: ' + (e as Error).message);
    }
  };

  // Eksekusi Migrasi Aman ke Firestore (Idempotent, Zero Data Loss, Deduplikasi C.4-C.6)
  const handleExecuteLocalStorageMigration = async () => {
    setIsMigratingData(true);
    setMigrationFeedback('Memvalidasi format data dan mencegah duplikasi...');
    try {
      const sStr = localStorage.getItem('sim_rekap_santri_harian_history') || '[]';
      const gStr = localStorage.getItem('sim_rekap_guru_harian_history') || '[]';
      const localSantri: AbsensiSantriRecord[] = JSON.parse(sStr);
      const localGuru: AbsensiGuruRecord[] = JSON.parse(gStr);

      const nowIso = new Date().toISOString();

      // Deduplikasi Santri
      const existingSantriMap = new Map<string, AbsensiSantriRecord>();
      (rekapSantriHistoryList || []).forEach(item => {
        if (!item || typeof item !== 'object') return;
        existingSantriMap.set(`${item.tanggal || ''}_${item.idSantri || item.nama || ''}`, item);
      });

      let santriAdded = 0;
      (Array.isArray(localSantri) ? localSantri : []).forEach((item, idx) => {
        if (!item || typeof item !== 'object') return;
        const key = `${item.tanggal || ''}_${item.idSantri || item.nama || ''}`;
        if (!existingSantriMap.has(key)) {
          existingSantriMap.set(key, {
            ...item,
            recordId: item.recordId || `MIG-S-${item.tanggal || 'NA'}-${idx + 1}`,
            waktuPencatatan: item.waktuPencatatan || nowIso,
            sumber: item.sumber || 'Migrasi LocalStorage ke Firestore Single Source of Truth'
          });
          santriAdded++;
        }
      });

      // Deduplikasi Guru
      const existingGuruMap = new Map<string, AbsensiGuruRecord>();
      (rekapGuruHistoryList || []).forEach(item => {
        if (!item || typeof item !== 'object') return;
        existingGuruMap.set(`${item.tanggal || ''}_${item.nama || ''}_${item.kelas || ''}_${item.jamKe ?? ''}`, item);
      });

      let guruAdded = 0;
      (Array.isArray(localGuru) ? localGuru : []).forEach((item, idx) => {
        if (!item || typeof item !== 'object') return;
        const key = `${item.tanggal || ''}_${item.nama || ''}_${item.kelas || ''}_${item.jamKe ?? ''}`;
        if (!existingGuruMap.has(key)) {
          existingGuruMap.set(key, {
            ...item,
            id: item.id || `MIG-G-${item.tanggal || 'NA'}-${idx + 1}`,
            waktuPencatatan: item.waktuPencatatan || nowIso,
            sumber: item.sumber || 'Migrasi LocalStorage ke Firestore Single Source of Truth'
          });
          guruAdded++;
        }
      });

      const mergedSantri = Array.from(existingSantriMap.values());
      const mergedGuru = Array.from(existingGuruMap.values());

      if (onSaveRekapSantriHistory) {
        await onSaveRekapSantriHistory(mergedSantri);
      }
      if (onSaveRekapGuruHistory) {
        await onSaveRekapGuruHistory(mergedGuru);
      }

      setRekapSantriLog(mergedSantri);
      setRekapGuruLog(mergedGuru);

      setLocalMigrationInfo({
        santriLocalCount: localSantri.length,
        guruLocalCount: localGuru.length,
        hasLocalData: false
      });

      const successMsg = `Alhamdulillah! Migrasi berhasil. ${santriAdded} catatan santri dan ${guruAdded} catatan ustadz berhasil disimpan permanen ke Firestore. Seluruh perangkat (PC, Laptop, HP) kini membaca data yang sama persis secara real-time. Data lokal tetap aman sebagai backup.`;
      setMigrationFeedback(successMsg);
      alert(successMsg);
      setShowMigrationModal(false);
    } catch (e) {
      const errMsg = 'Gagal migrasi ke Firestore: ' + (e as Error).message;
      setMigrationFeedback(errMsg);
      alert(errMsg);
    } finally {
      setIsMigratingData(false);
    }
  };

  // State Modal Revisi Rekap Bulanan (Santri & Guru)
  const [editingRevisiSantri, setEditingRevisiSantri] = useState<{
    id: string;
    nama: string;
    kelas: string;
    bulan: string;
    hadir: number;
    izin: number;
    sakit: number;
    alpha: number;
  } | null>(null);

  const [editingRevisiGuru, setEditingRevisiGuru] = useState<{
    nama: string;
    mapel: string;
    kelas: string;
    bulan: string;
    hadir: number;
    izin: number;
    sakitTelat: number;
    alpha: number;
  } | null>(null);

  // Handler Reset Rekapan ke Nol (Firestore Single Source of Truth)
  const handleExecuteReset = (resetAllLogs: boolean = false) => {
    if (resetAllLogs) {
      setRekapSantriLog([]);
      setRekapGuruLog([]);
      if (onSaveRekapSantriHistory) {
        onSaveRekapSantriHistory([]);
      }
      if (onSaveRekapGuruHistory) {
        onSaveRekapGuruHistory([]);
      }
      try {
        localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify([]));
        localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify([]));
      } catch {}
    }
    if (onSaveDashboardAndReset) {
      onSaveDashboardAndReset(resetAllLogs);
    }
    setShowResetConfirmModal(false);
  };

  // Handler Revisi Rekap Santri (Simpan jumlah Hadir, Izin, Sakit, Alpha ke Firestore Single Source of Truth)
  const handleSaveRevisiSantri = (rev: {
    id: string;
    nama: string;
    kelas: string;
    bulan: string;
    hadir: number;
    izin: number;
    sakit: number;
    alpha: number;
  }) => {
    const parts = rev.bulan.trim().split(/\s+/);
    const monthNames = [
      'januari', 'februari', 'maret', 'april', 'mei', 'juni',
      'juli', 'agustus', 'september', 'oktober', 'november', 'desember'
    ];
    const monthIdx = monthNames.findIndex(m => parts[0].toLowerCase().startsWith(m.slice(0, 3)));
    const targetYear = parseInt(parts[1], 10) || new Date().getFullYear();
    const targetMonth = monthIdx !== -1 ? monthIdx + 1 : (new Date().getMonth() + 1);
    const mm = String(targetMonth).padStart(2, '0');

    const newRecords: AbsensiSantriRecord[] = [];
    let day = 1;
    const makeDate = (d: number) => `${targetYear}-${mm}-${String(Math.min(28, d)).padStart(2, '0')}`;
    const nowIso = new Date().toISOString();

    for (let i = 0; i < rev.hadir; i++) {
      newRecords.push({
        recordId: `REV-S-${rev.id}-${targetYear}${mm}-H${i + 1}`,
        tanggal: makeDate(day++),
        idSantri: rev.id,
        nama: rev.nama,
        kelas: rev.kelas,
        status: 'Hadir',
        keterangan: 'Revisi Rekap Kehadiran (Admin)',
        waktuPencatatan: nowIso,
        waktuRevisi: nowIso,
        revisiBy: 'Admin',
        sumber: 'Revisi Rekap Bulanan'
      });
    }
    for (let i = 0; i < rev.izin; i++) {
      newRecords.push({
        recordId: `REV-S-${rev.id}-${targetYear}${mm}-I${i + 1}`,
        tanggal: makeDate(day++),
        idSantri: rev.id,
        nama: rev.nama,
        kelas: rev.kelas,
        status: 'Izin',
        keterangan: 'Revisi Rekap Izin (Admin)',
        waktuPencatatan: nowIso,
        waktuRevisi: nowIso,
        revisiBy: 'Admin',
        sumber: 'Revisi Rekap Bulanan'
      });
    }
    for (let i = 0; i < rev.sakit; i++) {
      newRecords.push({
        recordId: `REV-S-${rev.id}-${targetYear}${mm}-S${i + 1}`,
        tanggal: makeDate(day++),
        idSantri: rev.id,
        nama: rev.nama,
        kelas: rev.kelas,
        status: 'Sakit',
        keterangan: 'Revisi Rekap Sakit (Admin)',
        waktuPencatatan: nowIso,
        waktuRevisi: nowIso,
        revisiBy: 'Admin',
        sumber: 'Revisi Rekap Bulanan'
      });
    }
    for (let i = 0; i < rev.alpha; i++) {
      newRecords.push({
        recordId: `REV-S-${rev.id}-${targetYear}${mm}-A${i + 1}`,
        tanggal: makeDate(day++),
        idSantri: rev.id,
        nama: rev.nama,
        kelas: rev.kelas,
        status: 'Alpha',
        keterangan: 'Revisi Rekap Alpha (Admin)',
        waktuPencatatan: nowIso,
        waktuRevisi: nowIso,
        revisiBy: 'Admin',
        sumber: 'Revisi Rekap Bulanan'
      });
    }

    const currentBase = (rekapSantriHistoryList && rekapSantriHistoryList.length > 0) ? rekapSantriHistoryList : rekapSantriLog;
    const updatedRekap = currentBase.filter(r => {
      const isThisSantri = (r.idSantri && r.idSantri === rev.id) || r.nama.trim().toLowerCase() === rev.nama.trim().toLowerCase();
      const inMonth = isDateInSelectedMonth(r.tanggal, rev.bulan);
      return !(isThisSantri && inMonth);
    });

    const finalRekap = [...newRecords, ...updatedRekap];
    setRekapSantriLog(finalRekap);

    // Simpan permanen ke Firestore (Single Source of Truth)
    if (onSaveRekapSantriHistory) {
      onSaveRekapSantriHistory(finalRekap);
    }
    try {
      localStorage.setItem('sim_rekap_santri_harian_history', JSON.stringify(finalRekap));
    } catch {}

    if (onSaveAbsensiSantri) {
      const updatedLive = absensiSantriList.filter(r => {
        const isThisSantri = (r.idSantri && r.idSantri === rev.id) || r.nama.trim().toLowerCase() === rev.nama.trim().toLowerCase();
        const inMonth = isDateInSelectedMonth(r.tanggal, rev.bulan);
        return !(isThisSantri && inMonth);
      });
      onSaveAbsensiSantri(updatedLive);
    }

    setEditingRevisiSantri(null);
    alert(`Alhamdulillah! Revisi rekap kehadiran santri ${rev.nama} (${rev.bulan}) berhasil disimpan permanen ke Firebase Firestore. Sinkronisasi realtime ke semua perangkat (PC, Laptop, HP) aktif.`);
  };

  // Handler Revisi Rekap Guru (Simpan jumlah Hadir, Izin, SakitTelat, Alpha ke Firestore Single Source of Truth)
  const handleSaveRevisiGuru = (rev: {
    nama: string;
    mapel: string;
    kelas: string;
    bulan: string;
    hadir: number;
    izin: number;
    sakitTelat: number;
    alpha: number;
  }) => {
    const parts = rev.bulan.trim().split(/\s+/);
    const monthNames = [
      'januari', 'februari', 'maret', 'april', 'mei', 'juni',
      'juli', 'agustus', 'september', 'oktober', 'november', 'desember'
    ];
    const monthIdx = monthNames.findIndex(m => parts[0].toLowerCase().startsWith(m.slice(0, 3)));
    const targetYear = parseInt(parts[1], 10) || new Date().getFullYear();
    const targetMonth = monthIdx !== -1 ? monthIdx + 1 : (new Date().getMonth() + 1);
    const mm = String(targetMonth).padStart(2, '0');

    const newRecords: AbsensiGuruRecord[] = [];
    let day = 1;
    const makeDate = (d: number) => `${targetYear}-${mm}-${String(Math.min(28, d)).padStart(2, '0')}`;
    const nowIso = new Date().toISOString();

    for (let i = 0; i < rev.hadir; i++) {
      newRecords.push({
        id: `REV-G-${rev.nama.replace(/\s+/g, '_')}-${targetYear}${mm}-H${i + 1}`,
        tanggal: makeDate(day++),
        nama: rev.nama,
        mapel: rev.mapel,
        kelas: rev.kelas,
        status: 'Hadir',
        catatan: 'Revisi Rekap Mengajar (Admin)',
        hari: 'SENIN',
        jamKe: 1,
        waktu: '08:00 - 09:00',
        waktuPencatatan: nowIso,
        waktuRevisi: nowIso,
        revisiBy: 'Admin',
        sumber: 'Revisi Rekap Bulanan'
      });
    }
    for (let i = 0; i < rev.izin; i++) {
      newRecords.push({
        id: `REV-G-${rev.nama.replace(/\s+/g, '_')}-${targetYear}${mm}-I${i + 1}`,
        tanggal: makeDate(day++),
        nama: rev.nama,
        mapel: rev.mapel,
        kelas: rev.kelas,
        status: 'Izin',
        catatan: 'Revisi Rekap Izin (Admin)',
        hari: 'SENIN',
        jamKe: 1,
        waktu: '08:00 - 09:00',
        waktuPencatatan: nowIso,
        waktuRevisi: nowIso,
        revisiBy: 'Admin',
        sumber: 'Revisi Rekap Bulanan'
      });
    }
    for (let i = 0; i < rev.sakitTelat; i++) {
      newRecords.push({
        id: `REV-G-${rev.nama.replace(/\s+/g, '_')}-${targetYear}${mm}-T${i + 1}`,
        tanggal: makeDate(day++),
        nama: rev.nama,
        mapel: rev.mapel,
        kelas: rev.kelas,
        status: 'Terlambat',
        catatan: 'Revisi Rekap Telat (Admin)',
        hari: 'SENIN',
        jamKe: 1,
        waktu: '08:00 - 09:00',
        waktuPencatatan: nowIso,
        waktuRevisi: nowIso,
        revisiBy: 'Admin',
        sumber: 'Revisi Rekap Bulanan'
      });
    }
    for (let i = 0; i < rev.alpha; i++) {
      newRecords.push({
        id: `REV-G-${rev.nama.replace(/\s+/g, '_')}-${targetYear}${mm}-A${i + 1}`,
        tanggal: makeDate(day++),
        nama: rev.nama,
        mapel: rev.mapel,
        kelas: rev.kelas,
        status: 'Alpha',
        catatan: 'Revisi Rekap Alpha (Admin)',
        hari: 'SENIN',
        jamKe: 1,
        waktu: '08:00 - 09:00',
        waktuPencatatan: nowIso,
        waktuRevisi: nowIso,
        revisiBy: 'Admin',
        sumber: 'Revisi Rekap Bulanan'
      });
    }

    const currentBase = (rekapGuruHistoryList && rekapGuruHistoryList.length > 0) ? rekapGuruHistoryList : rekapGuruLog;
    const updatedRekap = currentBase.filter(r => {
      const isThisGuru = r.nama.trim().toLowerCase() === rev.nama.trim().toLowerCase();
      const inMonth = isDateInSelectedMonth(r.tanggal, rev.bulan);
      return !(isThisGuru && inMonth);
    });

    const finalRekap = [...newRecords, ...updatedRekap];
    setRekapGuruLog(finalRekap);

    // Simpan permanen ke Firestore (Single Source of Truth)
    if (onSaveRekapGuruHistory) {
      onSaveRekapGuruHistory(finalRekap);
    }
    try {
      localStorage.setItem('sim_rekap_guru_harian_history', JSON.stringify(finalRekap));
    } catch {}

    if (onSaveAbsensiGuru) {
      const updatedLive = absensiGuruList.filter(r => {
        const isThisGuru = r.nama.trim().toLowerCase() === rev.nama.trim().toLowerCase();
        const inMonth = isDateInSelectedMonth(r.tanggal, rev.bulan);
        return !(isThisGuru && inMonth);
      });
      onSaveAbsensiGuru(updatedLive);
    }

    setEditingRevisiGuru(null);
    alert(`Alhamdulillah! Revisi rekap mengajar ustadz ${rev.nama} (${rev.bulan}) berhasil disimpan permanen ke Firebase Firestore. Sinkronisasi realtime ke semua perangkat (PC, Laptop, HP) aktif.`);
  };

  // Filter Tipe Kehadiran Ustadz: SEMUA | NORMAL | PENGGANTI | TERLAMBAT | BELUM HADIR | BERHALANGAN
  const [filterGuruAbsensiTipe, setFilterGuruAbsensiTipe] = useState<'SEMUA' | 'NORMAL' | 'PENGGANTI' | 'TERLAMBAT' | 'BELUM HADIR' | 'BERHALANGAN'>('SEMUA');

  // Daftar Permohonan Ustadz Pengganti (Tersinkronisasi Real-Time)
  const [penggantiRequestsList, setPenggantiRequestsList] = useState<PenggantiUstadzRequest[]>(() => {
    try {
      const saved = localStorage.getItem('sim_pengganti_requests');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sinkronisasi realtime request pengganti ustadz
  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const saved = localStorage.getItem('sim_pengganti_requests');
        if (saved) setPenggantiRequestsList(JSON.parse(saved));
      } catch {}
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Handler Persetujuan Pengganti Ustadz oleh Admin
  const handleApprovePengganti = (reqId: string, status: 'Disetujui' | 'Ditolak', catatan?: string) => {
    const updated = penggantiRequestsList.map(item => {
      if (item.id === reqId) {
        return {
          ...item,
          status,
          disetujuiOleh: 'Admin Utama',
          catatanAdmin: catatan || (status === 'Disetujui' ? 'Disetujui Admin. Ustadz pengganti resmi aktif mengajar.' : 'Permohonan pengganti ditolak Admin.')
        };
      }
      return item;
    });
    setPenggantiRequestsList(updated);
    try {
      localStorage.setItem('sim_pengganti_requests', JSON.stringify(updated));
    } catch {}
    alert(`Status permohonan pengganti ustadz telah diubah menjadi: ${status.toUpperCase()}`);
  };

  // Filter untuk Jadwal tab - Terpisah per Tingkatan Tsanawiyah & Aliyah
  const [jadwalTsAngkatan, setJadwalTsAngkatan] = useState<string>('SEMUA');
  const [jadwalTsDay, setJadwalTsDay] = useState<string>('SEMUA');
  const [jadwalAlAngkatan, setJadwalAlAngkatan] = useState<string>('SEMUA');
  const [jadwalAlDay, setJadwalAlDay] = useState<string>('SEMUA');
  const [silabusAngkatanFilter, setSilabusAngkatanFilter] = useState<string>('SEMUA');
  const [jadwalActiveAngkatan, setJadwalActiveAngkatan] = useState<string>('SEMUA');
  const [jadwalSelectedDay, setJadwalSelectedDay] = useState<string>('SEMUA');

  // State untuk Jadwal Pelajaran (Tambah / Edit Jadwal)
  const [showAddJadwalModal, setShowAddJadwalModal] = useState<boolean>(false);
  const [editingJadwal, setEditingJadwal] = useState<JadwalPelajaran | null>(null);
  const [jadwalForm, setJadwalForm] = useState<{
    id?: string;
    hari: string;
    jamKe: number;
    waktu: string;
    kelas: string;
    mapel: string;
    nama: string;
    tingkatan: 'Tsanawiyah' | 'Aliyah';
  }>({
    hari: 'SABTU',
    jamKe: 1,
    waktu: '13.30 - 14.15 WIB',
    kelas: '1 TSANAWIYAH',
    mapel: '',
    nama: guruList[0]?.nama || '',
    tingkatan: 'Tsanawiyah'
  });

  // State untuk Silabus Memaknai
  const [silabusSemesterTab, setSilabusSemesterTab] = useState<'Semester 1' | 'Semester 2'>('Semester 1');
  const [showAddSilabusModal, setShowAddSilabusModal] = useState<boolean>(false);
  const [editingSilabus, setEditingSilabus] = useState<SilabusMemaknaiRecord | null>(null);
  const [silabusForm, setSilabusForm] = useState<{
    id: string;
    namaKitab: string;
    kelas: string;
    tingkatan: 'Tsanawiyah' | 'Aliyah';
    semester: 'Semester 1' | 'Semester 2';
    mulai: string;
    batasAkhir: string;
    materiSaatIni: string;
    ustadzPengampu: string;
    targetMateri: string;
    status: string;
    keterangan: string;
    jadwalId?: string;
    hariJadwal?: string;
    jamJadwal?: string;
  }>({
    id: '',
    namaKitab: '',
    kelas: '1 TSANAWIYAH',
    tingkatan: 'Tsanawiyah',
    semester: 'Semester 1',
    mulai: '',
    batasAkhir: '',
    materiSaatIni: '',
    ustadzPengampu: guruList[0]?.nama || 'Ustazah Fina Nikmatul Kamelia',
    targetMateri: '',
    status: 'Sesuai Target',
    keterangan: '',
    jadwalId: '',
    hariJadwal: '',
    jamJadwal: ''
  });

  // Filter untuk Data Guru & Santri tab (PER ANGKATAN)
  const [selectedAngkatanGuru, setSelectedAngkatanGuru] = useState<string>('1 TSANAWIYAH');
  const [selectedAngkatanSantri, setSelectedAngkatanSantri] = useState<string>('1 TSANAWIYAH');

  // Form states for absensi santri in memory
  const [santriAbsensiState, setSantriAbsensiState] = useState<Record<string, { status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpha', ket: string }>>({});

  const handleMarkAllSantriHadir = () => {
    const updated: Record<string, { status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpha', ket: string }> = {};
    santriList.forEach(s => {
      updated[s.id] = { status: 'Hadir', ket: 'Tepat waktu' };
    });
    setSantriAbsensiState(updated);
  };

  const handleSaveSantriAbsensiSubmit = () => {
    const records: AbsensiSantriRecord[] = santriList.map(s => {
      const entry = santriAbsensiState[s.id] || { status: 'Hadir', ket: '' };
      return {
        tanggal: new Date().toISOString().split('T')[0],
        idSantri: s.id,
        nama: s.nama,
        kelas: s.kelas,
        status: entry.status,
        keterangan: entry.ket
      };
    });
    onSaveAbsensiSantri(records);
    alert('Absensi seluruh santri berhasil disimpan dan direkap!');
  };

  // Kalkulasi Rekapan Bulanan Santri berdasarkan Bulan + Tahun terpilih (Otomatis dari 0 untuk bulan baru)
  const rekapBulananSantri = useMemo(() => {
    // Saring data absensi santri yang hanya sesuai dengan Bulan + Tahun yang dipilih
    const monthFilteredRecords = combinedSantriLog.filter(a => a && isDateInSelectedMonth(a.tanggal, selectedBulanSantri));

    return (santriList || []).filter(Boolean).map((santri) => {
      // Hitung dari rekaman absensi santri yang cocok HANYA pada bulan terpilih
      const records = monthFilteredRecords.filter(a => a.idSantri === santri.id || (a.nama || '').trim().toLowerCase() === (santri.nama || '').trim().toLowerCase());
      const actualHadir = records.filter(r => r.status === 'Hadir').length;
      const actualIzin = records.filter(r => r.status === 'Izin').length;
      const actualSakit = records.filter(r => r.status === 'Sakit').length;
      const actualAlpha = records.filter(r => r.status === 'Alpha').length;

      const totalSesi = actualHadir + actualIzin + actualSakit + actualAlpha;
      // Perhitungan otomatis dimulai dari 0 untuk bulan baru tanpa membawa data bulan sebelumnya!
      const persentase = totalSesi > 0 ? Math.min(100, Math.round((actualHadir / totalSesi) * 100)) : 0;

      let keterangan = 'Belum Ada Absensi';
      if (totalSesi > 0) {
        keterangan = persentase >= 95 ? 'Sangat Rajin' : persentase >= 85 ? 'Disiplin' : 'Perlu Pembinaan';
      }

      return {
        id: santri.id,
        nama: santri.nama,
        kelas: santri.kelas,
        hadir: actualHadir,
        izin: actualIzin,
        sakit: actualSakit,
        alpha: actualAlpha,
        totalSesi,
        persentase,
        keterangan
      };
    });
  }, [santriList, combinedSantriLog, selectedBulanSantri]);

  // Kalkulasi Rekapan Bulanan Guru berdasarkan Bulan + Tahun terpilih (Otomatis dari 0 untuk bulan baru)
  // Ketentuan: Guru yang Telat tetap dihitung Hadir, namun Telat memengaruhi persentase penilaian.
  // Mengecualikan entri yang sudah di-reset melalui tombol "Export Word Rekap 30 Hari & Reset"
  // sehingga reset Rekap 30 Hari tidak menghapus Log Aktivitas Absensi Terkini.
  const rekapBulananGuru = useMemo(() => {
    const monthFilteredLogs = combinedGuruLog.filter(
      (l) =>
        l &&
        isDateInSelectedMonth(l.tanggal, selectedBulanGuru) &&
        !rekapGuruResetKeysSet.has(getGuruResetEntryKey(l))
    );

    return (guruList || []).filter(Boolean).map((guru) => {
      const logs = monthFilteredLogs.filter((l) => (l.nama || '').trim().toLowerCase() === (guru.nama || '').trim().toLowerCase());
      const actualHadir = logs.filter((l) => l.status === 'Hadir').length;
      const actualTerlambat = logs.filter((l) => l.status === 'Terlambat').length;
      const actualIzin = logs.filter((l) => l.status === 'Izin').length;
      const actualSakit = logs.filter((l) => l.status === 'Sakit').length;
      const actualAlpha = logs.filter((l) => l.status === 'Alpha' || l.status === 'Alfa').length;
      const actualBadal = logs.filter((l) => l.status === 'Badal' || l.tipeAbsensi === 'Pengganti').length;

      const score = calculateGuruAttendanceScore(
        actualHadir,
        actualTerlambat,
        actualIzin,
        actualAlpha,
        bobotNilaiTelatGuru,
        actualBadal
      );

      let predikat = 'Belum Ada Sesi';
      const totalSesiCombined = score.totalSesi + actualSakit;
      if (totalSesiCombined > 0) {
        predikat = score.persentasePenilaian >= 95 ? 'Sangat Teladan' : score.persentasePenilaian >= 85 ? 'Tertib' : 'Evaluasi Disiplin';
      }

      return {
        nama: guru.nama,
        mapel: guru.mapel,
        kelas: guru.kelas,
        totalSesi: totalSesiCombined,
        hadir: score.totalHadir,
        hadirTepatWaktu: score.hadirTepatWaktu,
        izin: score.izin,
        sakit: actualSakit,
        badal: actualBadal,
        telat: score.telat,
        sakitTelat: score.telat,
        alpha: score.alpha,
        persentase: score.persentasePenilaian,
        predikat
      };
    });
  }, [guruList, combinedGuruLog, selectedBulanGuru, bobotNilaiTelatGuru, rekapGuruResetKeysSet]);

  const guruRekap30HariRows = useMemo<GuruRekap30HariRow[]>(() => {
    return rekapBulananGuru.map((g) => ({
      nama: g.nama,
      totalHadir: g.hadir,
      izin: g.izin,
      sakit: g.sakit || 0,
      alfa: g.alpha,
      totalSesi: g.totalSesi,
      persentase: g.persentase,
    }));
  }, [rekapBulananGuru]);

  const filteredLiveGuruLogs = useMemo(() => {
    return liveGuruActivityLogs.filter((rec) => {
      if (filterGuruAbsensiTipe === 'SEMUA') return true;
      if (filterGuruAbsensiTipe === 'NORMAL') return rec.tipeAbsensi !== 'Pengganti' && rec.status !== 'Badal';
      if (filterGuruAbsensiTipe === 'PENGGANTI') return rec.tipeAbsensi === 'Pengganti' || rec.status === 'Badal' || Boolean(rec.ustadzPengganti);
      if (filterGuruAbsensiTipe === 'TERLAMBAT') return rec.status === 'Terlambat';
      if (filterGuruAbsensiTipe === 'BERHALANGAN') return rec.status === 'Izin' || rec.status === 'Sakit' || rec.status === 'Alpha' || rec.status === 'Alfa';
      if (filterGuruAbsensiTipe === 'BELUM HADIR') return rec.status === 'Alpha' || rec.status === 'Alfa';
      return true;
    });
  }, [liveGuruActivityLogs, filterGuruAbsensiTipe]);

  const handleExecuteGuruRekap30HariReset = async () => {
    const exportResult = downloadGuruRekap30HariWordDoc({
      periodeBulan: selectedBulanGuru,
      rows: guruRekap30HariRows,
    });
    if (!exportResult.success) {
      throw new Error('Unduhan file Word Rekapan 30 Hari gagal dipicu.');
    }

    const targetRecordsToReset = combinedGuruLog.filter(
      (l) => l && isDateInSelectedMonth(l.tanggal, selectedBulanGuru)
    );
    const liveLogsToExcludeFrom30Day = liveGuruActivityLogs.filter(
      (l) => l && isDateInSelectedMonth(l.tanggal, selectedBulanGuru)
    );

    let resetRes: { resetCount: number; supabaseSuccess: boolean };
    if (onResetGuruRekap30HariOnly) {
      resetRes = await onResetGuruRekap30HariOnly(
        targetRecordsToReset,
        liveLogsToExcludeFrom30Day
      );
    } else {
      const fallback = await resetGuruRekap30HariOnlyInSupabase({
        targetRecordsToReset,
        liveLogsToExcludeFrom30Day,
        existingResetKeys: rekapGuruResetKeys,
        fallbackHistoryList: rekapGuruLog,
      });
      resetRes = { resetCount: fallback.resetCount, supabaseSuccess: fallback.supabaseSuccess };
    }

    const targetMatchKeys = new Set(
      targetRecordsToReset.map(getGuruAttendanceMatchKey).filter(Boolean)
    );
    setRekapGuruLog((prev) =>
      prev.filter((item) => !targetMatchKeys.has(getGuruAttendanceMatchKey(item)))
    );

    setExportCleanupToast({
      exportedCount: exportResult.exportedCount,
      deletedCount: resetRes.resetCount,
      fileName: exportResult.fileName,
      targetType: 'guru_rekap_30',
      supabaseSuccess: resetRes.supabaseSuccess,
    });
    setTimeout(() => {
      setExportCleanupToast((curr) =>
        curr && curr.fileName === exportResult.fileName ? null : curr
      );
    }, 9000);

    return {
      resetCount: resetRes.resetCount,
      supabaseSuccess: resetRes.supabaseSuccess,
      fileName: exportResult.fileName,
      exportedCount: exportResult.exportedCount,
    };
  };

  const handleExecuteGuruLogAktivitasClear = async () => {
    const logsToExport = guruLogAktivitasModalState.logs;
    const exportResult = downloadGuruLogAktivitasWordDoc({
      logs: logsToExport,
      filterLabel: guruLogAktivitasModalState.filterLabel,
    });
    if (!exportResult.success) {
      throw new Error('Unduhan file Word Log Aktivitas gagal dipicu.');
    }

    let clearRes: { deletedCount: number; supabaseSuccess: boolean };
    if (onClearGuruLogAktivitasOnly) {
      clearRes = await onClearGuruLogAktivitasOnly(logsToExport);
    } else {
      const fallback = await clearGuruLogAktivitasOnlyInSupabase({
        exportedLogs: logsToExport,
        existingResetKeys: rekapGuruResetKeys,
        fallbackActiveList: absensiGuruList,
        fallbackHistoryList: rekapGuruLog,
      });
      setRekapGuruLog(fallback.preservedHistory as AbsensiGuruRecord[]);
      clearRes = { deletedCount: fallback.deletedCount, supabaseSuccess: fallback.supabaseSuccess };
    }

    setExportCleanupToast({
      exportedCount: exportResult.exportedCount,
      deletedCount: clearRes.deletedCount,
      fileName: exportResult.fileName,
      targetType: 'guru_log_aktivitas',
      supabaseSuccess: clearRes.supabaseSuccess,
    });
    setTimeout(() => {
      setExportCleanupToast((curr) =>
        curr && curr.fileName === exportResult.fileName ? null : curr
      );
    }, 9000);

    return {
      deletedCount: clearRes.deletedCount,
      supabaseSuccess: clearRes.supabaseSuccess,
      fileName: exportResult.fileName,
      exportedCount: exportResult.exportedCount,
    };
  };

  // Helper Ekspor Data (Google Sheets / CSV, Microsoft Word, dan Print / PDF)
  const downloadCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(','), ...rows.map(e => e.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadWord = (filename: string, title: string, headers: string[], rows: (string | number)[][]) => {
    const tableRows = rows.map(r => `<tr>${r.map(c => `<td style="border:1px solid #333;padding:6px;">${c}</td>`).join('')}</tr>`).join('');
    const tableHeaders = headers.map(h => `<th style="border:1px solid #333;background:#e2e8f0;padding:8px;">${h}</th>`).join('');
    const content = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><title>${title}</title><meta charset='utf-8'></head>
      <body style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="text-align:center; color: #0f172a;">${title}</h2>
        <p style="text-align:center;font-size:12px;color:#475569;">Pondok Pesantren Salaf Al-Maliki • Madrasah Diniyah Salafiyah</p>
        <hr style="border: 1px solid #cbd5e1; margin: 15px 0;" />
        <table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:12px;">
          <thead><tr>${tableHeaders}</tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
      </body>
      </html>
    `;
    const blob = new Blob(['\ufeff', content], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const printTable = () => {
    window.print();
  };

  // Bulan & Tahun Aktif Kalender Real-Time Saat Ini
  const currentRealTimeMonth = useMemo(() => {
    const d = new Date();
    const m = DAFTAR_BULAN_REKAP[d.getMonth()] || 'Oktober';
    return `${m} ${d.getFullYear()}`;
  }, []);

  // State Pilihan Bulan untuk Grafik Tren (Secara Real-Time terkoneksi langsung ke presensi santri & guru)
  const [trendMonth, setTrendMonth] = useState<string>(() => {
    const d = new Date();
    const m = DAFTAR_BULAN_REKAP[d.getMonth()] || 'Oktober';
    return `${m} ${d.getFullYear()}`;
  });

  // State untuk Persetujuan Izin Mengajar Ustadz & Modal Input Baru
  const [penggantiSelected, setPenggantiSelected] = useState<{ [id: string]: string }>({});
  const [filterIzinStatus, setFilterIzinStatus] = useState<string>('SEMUA');
  const [searchIzinQuery, setSearchIzinQuery] = useState<string>('');
  const [showAddIzinModal, setShowAddIzinModal] = useState<boolean>(false);
  const [newIzinAdminForm, setNewIzinAdminForm] = useState({
    namaUstadz: '',
    tanggal: new Date().toISOString().split('T')[0],
    jamKe: 1,
    mapel: '',
    kelas: '1 TSANAWIYAH',
    jenisIzin: 'Izin' as 'Izin' | 'Sakit',
    alasan: '',
    ustadzPengganti: '',
    status: 'Disetujui' as 'Disetujui' | 'Menunggu'
  });

  const [localIzinList, setLocalIzinList] = useState<IzinMengajarRequest[]>(() => {
    try {
      const saved = localStorage.getItem('sim_izin_mengajar');
      return saved ? JSON.parse(saved) : (izinList || []);
    } catch {
      return izinList || [];
    }
  });

  useEffect(() => {
    if (izinList) {
      setLocalIzinList(izinList);
    }
  }, [izinList]);

  useEffect(() => {
    const unsub = subscribeIzinMengajarUpdates((items) => {
      if (Array.isArray(items)) {
        setLocalIzinList(items);
      }
    });
    return () => unsub();
  }, []);

  // Gabungkan izin dari izinList dengan semua data guru yang berstatus Izin di absensi guru
  const allGuruIzinList = useMemo(() => {
    const map = new Map<string, IzinMengajarRequest>();
    (Array.isArray(localIzinList) ? localIzinList : []).forEach(item => {
      if (!item || typeof item !== 'object') return;
      const key = `${(item.namaUstadz || '').trim().toLowerCase()}_${item.tanggal || ''}_${item.jamKe || 1}`;
      map.set(key, item);
    });

    // Masukkan data guru yang berstatus Izin di combinedGuruLog
    combinedGuruLog.forEach(g => {
      if (!g || typeof g !== 'object') return;
      if (g.status === 'Izin') {
        const key = `${(g.nama || '').trim().toLowerCase()}_${g.tanggal || ''}_${g.jamKe || 1}`;
        if (!map.has(key)) {
          map.set(key, {
            id: `IZN-ABS-${g.tanggal || ''}-${(g.nama || '').replace(/\s+/g, '')}-${g.jamKe || 1}`,
            idPengurus: 'GURU',
            namaUstadz: g.nama,
            tanggal: g.tanggal,
            mapel: g.mapel || 'Pengajar',
            kelas: g.kelas || 'Semua Kelas',
            jamKe: g.jamKe || 1,
            alasan: g.alasanIzin || g.catatan || 'Izin Mengajar (Tercatat di Presensi Guru)',
            ustadzPengganti: g.ustadzPengganti || '-',
            status: 'Disetujui',
            catatanAdmin: g.catatan || 'Tercatat otomatis dari Absensi Ustadz',
            createdAt: g.tanggal
          });
        }
      }
    });

    return Array.from(map.values()).sort((a, b) => String(b?.tanggal || '').localeCompare(String(a?.tanggal || '')));
  }, [localIzinList, combinedGuruLog]);

  // State untuk Ujian Muhafadzoh
  const [muhafadzohAngkatan, setMuhafadzohAngkatan] = useState<string>('SEMUA');
  const [muhafadzohTab, setMuhafadzohTab] = useState<'semua' | 'jayyid' | 'mutawasit' | 'rodi'>('semua');

  // Filter & Pengelompokan Muhafadzoh Santri
  const filteredSantriMuhafadzoh = useMemo(() => {
    const list = muhafadzohAngkatan === 'SEMUA' 
      ? [...santriList] 
      : santriList.filter(s => s.kelas === muhafadzohAngkatan);

    const withPredikat = list.map(s => {
      const val = Number(s.nilaiMuhafadzoh ?? 88);
      let predikat = 'Jayyid (Baik Sekali)';
      let kategori: 'JAYYID' | 'MUTAWASIT' | 'RODI' = 'JAYYID';
      if (val >= 85) {
        predikat = 'Jayyid (Baik Sekali)';
        kategori = 'JAYYID';
      } else if (val >= 75) {
        predikat = 'Mutawasit (Sedang)';
        kategori = 'MUTAWASIT';
      } else {
        predikat = 'Rodi (Belum Baik)';
        kategori = 'RODI';
      }
      return { ...s, nilaiMhf: val, predikatMhf: predikat, kategoriMhf: kategori };
    });

    // Urutkan peringkat dari nilai tertinggi
    withPredikat.sort((a, b) => b.nilaiMhf - a.nilaiMhf);
    return withPredikat;
  }, [santriList, muhafadzohAngkatan]);

  const countJayyid = useMemo(() => {
    return santriList.filter(s => Number(s.nilaiMuhafadzoh ?? 88) >= 85).length;
  }, [santriList]);

  const countMutawasit = useMemo(() => {
    return santriList.filter(s => {
      const v = Number(s.nilaiMuhafadzoh ?? 88);
      return v >= 75 && v < 85;
    }).length;
  }, [santriList]);

  const countRodi = useMemo(() => {
    return santriList.filter(s => Number(s.nilaiMuhafadzoh ?? 88) < 75).length;
  }, [santriList]);

  const [dashboardRekapTab, setDashboardRekapTab] = useState<'santri' | 'guru'>('santri');
  const [muhafadzohYear, setMuhafadzohYear] = useState<string>('2026/2027');

  // =========================================================================
  // TAB NILAI UJIAN: REAL-TIME SANTRI, KURIKULUM 9-10 MAPEL & EDITABLE MATRIX
  // =========================================================================
  const [selectedNilaiKelas, setSelectedNilaiKelas] = useState<string>('1 TSANAWIYAH');
  const [selectedNilaiSemester, setSelectedNilaiSemester] = useState<string>('Semester 1');
  const [nilaiSearchQuery, setNilaiSearchQuery] = useState<string>('');
  const [isKurikulumSettingOpen, setIsKurikulumSettingOpen] = useState<boolean>(false);
  const [editedScores, setEditedScores] = useState<{ [key: string]: number }>({});
  const [isSavingNilai, setIsSavingNilai] = useState<boolean>(false);
  const [nilaiSaveSuccess, setNilaiSaveSuccess] = useState<boolean>(false);
  const [highlightedNilaiMapel, setHighlightedNilaiMapel] = useState<string>('');
  const [raportModalSantri, setRaportModalSantri] = useState<Santri | null>(null);
  const [newMapelForm, setNewMapelForm] = useState({
    mapel: '',
    kitab: '',
    muallif: '',
    targetSemester: 'Semester 1 s/d Semester 2',
    ustadzPengampu: ''
  });
  const [editingMapelId, setEditingMapelId] = useState<string | null>(null);
  const [editingMapelData, setEditingMapelData] = useState<{ mapel: string; kitab: string; muallif: string; ustadzPengampu?: string }>({
    mapel: '',
    kitab: '',
    muallif: '',
    ustadzPengampu: ''
  });

  // Mata Pelajaran dari Kurikulum / Silabus Per Angkatan (Koneksi Real-time)
  const kurikulumForSelectedKelas = useMemo(() => {
    return kurikulumList.filter(k => k.kelas === selectedNilaiKelas);
  }, [kurikulumList, selectedNilaiKelas]);

  // Data Santri untuk Kelas Terpilih (Koneksi Real-time dari Props santriList)
  const santriForSelectedKelas = useMemo(() => {
    const list = santriList.filter(s => s.kelas === selectedNilaiKelas);
    if (!nilaiSearchQuery.trim()) return list;
    const q = nilaiSearchQuery.toLowerCase();
    return list.filter(s => 
      s.nama.toLowerCase().includes(q) || 
      s.id.toLowerCase().includes(q)
    );
  }, [santriList, selectedNilaiKelas, nilaiSearchQuery]);

  // Helper untuk membaca nilai santri terkini (dari edited state atau nilaiList asli)
  const getStudentScore = (santriId: string, mapelName: string) => {
    const key = `${santriId}__${mapelName.trim().toLowerCase()}__${selectedNilaiSemester}`;
    if (editedScores[key] !== undefined) {
      return editedScores[key];
    }
    const cleanMapel = mapelName.trim().toLowerCase();
    const match = nilaiList.find(n => 
      n.idSantri === santriId && 
      n.semester === selectedNilaiSemester &&
      (n.pelajaran.trim().toLowerCase() === cleanMapel || 
       cleanMapel.includes(n.pelajaran.trim().toLowerCase()) ||
       n.pelajaran.trim().toLowerCase().includes(cleanMapel))
    );
    if (match) return match.nilai;
    // Default nilai awal
    return 85;
  };

  // Helper saat user mengedit angka nilai pada tabel
  const handleScoreChange = (santriId: string, mapelName: string, val: number) => {
    const key = `${santriId}__${mapelName.trim().toLowerCase()}__${selectedNilaiSemester}`;
    const clamped = Math.max(0, Math.min(100, isNaN(val) ? 0 : val));
    setEditedScores(prev => ({
      ...prev,
      [key]: clamped
    }));
    setNilaiSaveSuccess(false);
  };

  // Hitung total nilai, rata-rata, predikat, dan peringkat kelas secara real-time
  const studentMetrics = useMemo(() => {
    const allStudentsInClass = santriList.filter(s => s.kelas === selectedNilaiKelas);
    const metricsMap = new Map<string, { total: number; avg: number; predikat: string; count: number }>();

    allStudentsInClass.forEach(s => {
      let sum = 0;
      let count = 0;
      kurikulumForSelectedKelas.forEach(m => {
        const val = getStudentScore(s.id, m.mapel);
        sum += val;
        count++;
      });
      const avg = count > 0 ? Number((sum / count).toFixed(1)) : 0;
      let predikat = 'Mumtaz (A+)';
      if (avg < 60) predikat = 'Rasib (D)';
      else if (avg < 70) predikat = 'Maqbul (C)';
      else if (avg < 80) predikat = 'Jayyid (B)';
      else if (avg < 90) predikat = 'Jayyid Jiddan (A)';

      metricsMap.set(s.id, { total: sum, avg, predikat, count });
    });

    const sorted = [...allStudentsInClass].sort((a, b) => {
      const avgA = metricsMap.get(a.id)?.avg ?? 0;
      const avgB = metricsMap.get(b.id)?.avg ?? 0;
      return avgB - avgA;
    });

    const rankMap = new Map<string, number>();
    sorted.forEach((s, idx) => {
      rankMap.set(s.id, idx + 1);
    });

    return { metricsMap, rankMap };
  }, [santriList, selectedNilaiKelas, kurikulumForSelectedKelas, editedScores, nilaiList, selectedNilaiSemester]);

  // Handler Simpan Semua Nilai Ujian ke database & localStorage secara real-time
  const handleSaveAllNilai = () => {
    setIsSavingNilai(true);
    const allClassStudents = santriList.filter(s => s.kelas === selectedNilaiKelas);
    const recordsToSave: NilaiUjianRecord[] = [];

    allClassStudents.forEach(santri => {
      kurikulumForSelectedKelas.forEach(mapel => {
        const score = getStudentScore(santri.id, mapel.mapel);
        recordsToSave.push({
          idSantri: santri.id,
          nama: santri.nama,
          kelas: santri.kelas,
          pelajaran: mapel.mapel,
          nilai: score,
          semester: selectedNilaiSemester
        });
      });
    });

    if (onSaveBatchNilai) {
      onSaveBatchNilai(recordsToSave);
    } else {
      recordsToSave.forEach(r => onSaveNilai(r));
    }

    setTimeout(() => {
      setIsSavingNilai(false);
      setNilaiSaveSuccess(true);
      setTimeout(() => setNilaiSaveSuccess(false), 3000);
    }, 350);
  };

  // Tambah Mata Pelajaran baru ke Kurikulum kelas ini (Real-Time update kolom tabel)
  const handleAddMapelToKelas = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMapelForm.mapel.trim()) return;
    const newRecord: KurikulumKitabRecord = {
      id: `KUR-${Date.now().toString().slice(-6)}`,
      kelas: selectedNilaiKelas,
      mapel: newMapelForm.mapel.trim(),
      kitab: newMapelForm.kitab.trim() || 'Kitab Salaf Pilihan',
      muallif: newMapelForm.muallif.trim() || 'Ulama Salaf',
      targetSemester: newMapelForm.targetSemester || `${selectedNilaiSemester}`,
      ustadzPengampu: newMapelForm.ustadzPengampu.trim() || 'Dewan Asatidz'
    };
    if (onSaveKurikulum) {
      onSaveKurikulum(newRecord);
    }
    setNewMapelForm({
      mapel: '',
      kitab: '',
      muallif: '',
      targetSemester: 'Semester 1 s/d Semester 2',
      ustadzPengampu: ''
    });
  };

  // Update Mata Pelajaran Kurikulum (Real-time update kolom tabel)
  const handleUpdateMapelInKelas = (id: string) => {
    const existing = kurikulumList.find(k => k.id === id);
    if (!existing) return;
    const updated: KurikulumKitabRecord = {
      ...existing,
      mapel: editingMapelData.mapel.trim() || existing.mapel,
      kitab: editingMapelData.kitab.trim() || existing.kitab,
      muallif: editingMapelData.muallif.trim() || existing.muallif,
      ustadzPengampu: editingMapelData.ustadzPengampu || existing.ustadzPengampu
    };
    if (onSaveKurikulum) {
      onSaveKurikulum(updated);
    }
    setEditingMapelId(null);
  };

  // Hapus Mata Pelajaran dari Kurikulum kelas ini
  const handleDeleteMapelFromKelas = (id: string, mapelName: string) => {
    if (!window.confirm(`Hapus mata pelajaran "${mapelName}" dari kurikulum ${selectedNilaiKelas}? Kolom nilai pada tabel nilai akan disesuaikan secara real-time.`)) return;
    if (onDeleteKurikulum) {
      onDeleteKurikulum(id);
    }
  };

  // Muat ulang atau lengkapi 10 Mapel Standar Pesantren untuk kelas terpilih
  const handleResetDefault10Mapel = () => {
    if (!window.confirm(`Lengkapi / Sinkronkan kurikulum kelas ${selectedNilaiKelas} dengan standar 10 mata pelajaran pesantren salaf?`)) return;
    const defaults = INITIAL_KURIKULUM_LIST.filter(k => k.kelas === selectedNilaiKelas);
    const existingMapels = new Set(kurikulumForSelectedKelas.map(k => k.mapel.trim().toLowerCase()));
    const missing = defaults.filter(d => !existingMapels.has(d.mapel.trim().toLowerCase()));
    
    if (missing.length === 0) {
      alert(`Semua 10 mata pelajaran standar untuk ${selectedNilaiKelas} sudah lengkap!`);
      return;
    }

    missing.forEach(m => {
      if (onSaveKurikulum) onSaveKurikulum(m);
    });
    alert(`Berhasil menambahkan ${missing.length} mata pelajaran standar ke kurikulum ${selectedNilaiKelas}.`);
  };

  // Set nilai cepat (misal 85 untuk semua santri di kelas ini)
  const handleQuickFillNilai = (defaultScore: number = 85) => {
    if (!window.confirm(`Isi nilai standar ${defaultScore} untuk semua nilai mata pelajaran santri kelas ${selectedNilaiKelas} yang belum terisi?`)) return;
    const newEdited: { [key: string]: number } = { ...editedScores };
    santriForSelectedKelas.forEach(s => {
      kurikulumForSelectedKelas.forEach(m => {
        const key = `${s.id}__${m.mapel.trim().toLowerCase()}__${selectedNilaiSemester}`;
        if (newEdited[key] === undefined) {
          newEdited[key] = defaultScore;
        }
      });
    });
    setEditedScores(newEdited);
  };

  // Ekspor Leger Nilai ke CSV
  const handleExportNilaiCSV = () => {
    const headers = ['NO', 'NIS', 'NAMA SANTRI', 'KELAS', 'SEMESTER', ...kurikulumForSelectedKelas.map(m => `"${m.mapel} (${m.kitab})"`), 'TOTAL', 'RATA-RATA', 'PREDIKAT', 'PERINGKAT'];
    const rows = santriForSelectedKelas.map((s, idx) => {
      const metric = studentMetrics.metricsMap.get(s.id);
      const rank = studentMetrics.rankMap.get(s.id) ?? idx + 1;
      const scores = kurikulumForSelectedKelas.map(m => getStudentScore(s.id, m.mapel));
      return [
        idx + 1,
        `"${s.id}"`,
        `"${s.nama}"`,
        `"${s.kelas}"`,
        `"${selectedNilaiSemester}"`,
        ...scores,
        metric?.total ?? 0,
        metric?.avg ?? 0,
        `"${metric?.predikat ?? '-'}"`,
        rank
      ].join(',');
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Leger_Nilai_${selectedNilaiKelas.replace(/\s+/g, '_')}_${selectedNilaiSemester.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // =========================================================================
  // TAB SETORAN NADZHOM: REAL-TIME SANTRI, EDITABLE BAIT & REAL-TIME WALI SYNC
  // =========================================================================
  interface NadzhomBookConfig {
    nama: string;
    targetBait: number;
    kelasDefault: string;
    fan: string;
    isCustom?: boolean;
  }

  const DEFAULT_NADZHOM_BOOKS: NadzhomBookConfig[] = [
    { nama: 'Nadzhom Alala', targetBait: 37, kelasDefault: '1 TSANAWIYAH', fan: 'Akhlaq & Adab' },
    { nama: 'Aqidatul Awam', targetBait: 57, kelasDefault: '1 TSANAWIYAH', fan: 'Tauhid & Aqidah' },
    { nama: 'Nadzhom Al-Jurumiyyah', targetBait: 60, kelasDefault: '1 TSANAWIYAH', fan: 'Nahwu' },
    { nama: 'Tuhfatul Athfal', targetBait: 61, kelasDefault: '1 TSANAWIYAH', fan: 'Tajwid' },
    { nama: 'Nadzhom Al-Maqsud', targetBait: 113, kelasDefault: '2 TSANAWIYAH', fan: 'Shorof' },
    { nama: 'Manzhumatul Jazariyyah', targetBait: 107, kelasDefault: '2 TSANAWIYAH', fan: 'Tajwid' },
    { nama: 'Qawaidul I\'lal', targetBait: 40, kelasDefault: '2 TSANAWIYAH', fan: 'Shorof' },
    { nama: 'Nadzhom Al-Imrithi', targetBait: 254, kelasDefault: '3 TSANAWIYAH', fan: 'Nahwu' },
    { nama: 'Al-Faraidul Bahiyyah', targetBait: 114, kelasDefault: '1 ALIYAH', fan: 'Qawaid Fiqhiyyah' },
    { nama: 'Mandhumah Al-Baiquniyyah', targetBait: 34, kelasDefault: '1 ALIYAH', fan: 'Mustholah Hadits' },
    { nama: 'As-Sullamul Munauraq', targetBait: 144, kelasDefault: '2 ALIYAH', fan: 'Mantiq' },
    { nama: 'Al-Jauharul Maknun', targetBait: 291, kelasDefault: '2 ALIYAH', fan: 'Balaghah' },
    { nama: 'Alfiyah Ibnu Malik', targetBait: 1002, kelasDefault: '3 ALIYAH', fan: 'Nahwu & Shorof' }
  ];

  // Daftar Kitab Nadzhom yang dapat ditambah & disetting admin
  const [nadzhomBooksList, setNadzhomBooksList] = useState<NadzhomBookConfig[]>(() => {
    try {
      const saved = localStorage.getItem('sim_nadzhom_books_config');
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_NADZHOM_BOOKS;
  });

  const [selectedNadzhomKelas, setSelectedNadzhomKelas] = useState<string>('SEMUA');
  const [nadzhomSearchQuery, setNadzhomSearchQuery] = useState<string>('');
  const [nadzhomFilterStatus, setNadzhomFilterStatus] = useState<'SEMUA' | 'KHATAM' | 'BERJALAN' | 'BELUM'>('SEMUA');
  const [activeNadzhomView, setActiveNadzhomView] = useState<'ringkasan' | 'riwayat'>('ringkasan');
  const [isNadzhomSettingOpen, setIsNadzhomSettingOpen] = useState<boolean>(false);
  const [isAddNadzhomModalOpen, setIsAddNadzhomModalOpen] = useState<boolean>(false);
  const [isSavingNadzhom, setIsSavingNadzhom] = useState<boolean>(false);
  const [nadzhomSaveSuccess, setNadzhomSaveSuccess] = useState<boolean>(false);
  const [savedRowIndicator, setSavedRowIndicator] = useState<{ [idSantri: string]: boolean }>({});

  // Target Bait Dictionary per Kitab (dapat disetting admin)
  const [nadzhomTargetBaitSettings, setNadzhomTargetBaitSettings] = useState<{ [kitab: string]: number }>(() => {
    try {
      const saved = localStorage.getItem('sim_nadzhom_targets');
      if (saved) return JSON.parse(saved);
    } catch {}
    const defaults: { [kitab: string]: number } = {};
    DEFAULT_NADZHOM_BOOKS.forEach(b => {
      defaults[b.nama] = b.targetBait;
    });
    return defaults;
  });

  // State nilai & bait yang diedit langsung pada tabel per santri (termasuk catatan)
  const [editedNadzhomState, setEditedNadzhomState] = useState<{
    [idSantri: string]: {
      kitab: string;
      bait: number;
      targetBait: number;
      nilai: string;
      tanggal: string;
      catatan?: string;
    };
  }>({});

  // Form untuk input setoran baru
  const [newNadzhomEntry, setNewNadzhomEntry] = useState<{
    idSantri: string;
    kitab: string;
    bait: number;
    targetBait: number;
    nilai: string;
    tanggal: string;
    catatan: string;
  }>({
    idSantri: '',
    kitab: 'Nadzhom Al-Imrithi',
    bait: 30,
    targetBait: 254,
    nilai: 'Mumtaz (A)',
    tanggal: new Date().toISOString().split('T')[0],
    catatan: 'Lancar makhorijul huruf & tartil'
  });

  // Form tambah kitab baru di modal setting
  const [newBookForm, setNewBookForm] = useState<{
    nama: string;
    targetBait: number;
    kelasDefault: string;
    fan: string;
  }>({
    nama: '',
    targetBait: 100,
    kelasDefault: '1 TSANAWIYAH',
    fan: 'Nahwu'
  });

  // Helper mendapatkan target bait kitab
  const getTargetBaitForKitab = (kitabName: string): number => {
    if (nadzhomTargetBaitSettings[kitabName]) return nadzhomTargetBaitSettings[kitabName];
    const found = nadzhomBooksList.find(b => b.nama.toLowerCase() === kitabName.toLowerCase());
    return found ? found.targetBait : 100;
  };

  // Helper default kitab berdasarkan kelas
  const getDefaultKitabForKelas = (kelasName: string): string => {
    const found = nadzhomBooksList.find(b => b.kelasDefault === kelasName);
    if (found) return found.nama;
    if (kelasName.includes('1 TSAN')) return 'Nadzhom Alala';
    if (kelasName.includes('2 TSAN')) return 'Nadzhom Al-Maqsud';
    if (kelasName.includes('3 TSAN')) return 'Nadzhom Al-Imrithi';
    if (kelasName.includes('1 ALIY')) return 'Al-Faraidul Bahiyyah';
    if (kelasName.includes('2 ALIY')) return 'Al-Jauharul Maknun';
    if (kelasName.includes('3 ALIY')) return 'Alfiyah Ibnu Malik';
    return 'Nadzhom Al-Imrithi';
  };

  // Helper mengambil data hafalan santri terkini secara real-time
  const getSantriNadzhomData = (santri: Santri) => {
    if (editedNadzhomState[santri.id]) {
      return editedNadzhomState[santri.id];
    }
    const myRecords = nadzhomList.filter(n => n.idSantri === santri.id);
    const latest = myRecords[0];

    const kitab = latest?.kitab || santri.kitabMuhafadzoh || getDefaultKitabForKelas(santri.kelas);
    const bait = latest ? Number(latest.bait) : Number(santri.nilaiMuhafadzoh ?? 0);
    const targetBait = latest?.targetBait || getTargetBaitForKitab(kitab);
    const nilai = latest?.nilai || santri.predikatMuhafadzoh || (bait >= targetBait && targetBait > 0 ? 'Mumtaz (A+)' : 'Jayyid Jiddan (B+)');
    const tanggal = latest?.tanggal || new Date().toISOString().split('T')[0];
    const catatan = latest?.catatan || santri.catatanMuhafadzoh || 'Lancar makhorijul huruf & tartil';

    return { kitab, bait, targetBait, nilai, tanggal, catatan };
  };

  // Handler saat kolom pada tabel diubah (Kitab, Bait, Target, Nilai, Tanggal, Catatan)
  const handleNadzhomFieldChange = (
    idSantri: string,
    santriObj: Santri,
    field: 'kitab' | 'bait' | 'targetBait' | 'nilai' | 'tanggal' | 'catatan',
    val: any
  ) => {
    const current = getSantriNadzhomData(santriObj);
    let updated = { ...current, [field]: val };

    // Jika kitab diubah, sesuaikan target bait otomatis
    if (field === 'kitab') {
      updated.targetBait = getTargetBaitForKitab(val);
      if (updated.bait >= updated.targetBait && updated.targetBait > 0) {
        updated.nilai = 'Mumtaz (A+)';
      }
    }
    if (field === 'bait') {
      const num = Math.max(0, parseInt(val) || 0);
      updated.bait = num;
      if (num >= updated.targetBait && updated.targetBait > 0) {
        updated.nilai = 'Mumtaz (A+)';
      }
    }
    if (field === 'targetBait') {
      const num = Math.max(1, parseInt(val) || 1);
      updated.targetBait = num;
      if (updated.bait >= num) {
        updated.nilai = 'Mumtaz (A+)';
      }
    }

    setEditedNadzhomState(prev => ({
      ...prev,
      [idSantri]: updated
    }));
    setNadzhomSaveSuccess(false);
  };

  // Handler Simpan Single Baris Santri (Tersinkronisasi Real-Time ke Dashboard Wali Santri)
  const handleSaveSingleSantriNadzhom = (santri: Santri) => {
    const data = getSantriNadzhomData(santri);
    const myRecords = nadzhomList.filter(n => n.idSantri === santri.id);
    const existingRec = myRecords[0];

    const rec: NadzhomRecord = {
      idRow: existingRec ? existingRec.idRow : Date.now(),
      idSantri: santri.id,
      nama: santri.nama,
      kelas: santri.kelas,
      kitab: data.kitab,
      bait: data.bait,
      targetBait: data.targetBait,
      nilai: data.nilai,
      tanggal: data.tanggal,
      catatan: data.catatan || 'Lancar makhorijul huruf & tartil'
    };

    onSaveNadzhom(rec);

    // Langsung perbarui profil santri agar wali santri melihat di portalnya secara real-time
    if (onUpdateSantriProfile) {
      onUpdateSantriProfile({
        ...santri,
        kitabMuhafadzoh: data.kitab,
        nilaiMuhafadzoh: data.bait,
        predikatMuhafadzoh: data.nilai,
        catatanMuhafadzoh: data.catatan || 'Lancar makhorijul huruf & tartil'
      });
    }

    setSavedRowIndicator(prev => ({ ...prev, [santri.id]: true }));
    setTimeout(() => {
      setSavedRowIndicator(prev => ({ ...prev, [santri.id]: false }));
    }, 2500);
  };

  // Handler Simpan Semua Baris (Batch Real-Time ke Dashboard Wali Santri)
  const handleSaveAllNadzhom = () => {
    setIsSavingNadzhom(true);
    const targetSantri = santriList.filter(s => selectedNadzhomKelas === 'SEMUA' || s.kelas === selectedNadzhomKelas);
    const recordsToSave: NadzhomRecord[] = [];

    targetSantri.forEach(santri => {
      const data = getSantriNadzhomData(santri);
      const myRecords = nadzhomList.filter(n => n.idSantri === santri.id);
      const existingRec = myRecords[0];

      const rec: NadzhomRecord = {
        idRow: existingRec ? existingRec.idRow : (Date.now() + Math.floor(Math.random() * 10000)),
        idSantri: santri.id,
        nama: santri.nama,
        kelas: santri.kelas,
        kitab: data.kitab,
        bait: data.bait,
        targetBait: data.targetBait,
        nilai: data.nilai,
        tanggal: data.tanggal,
        catatan: data.catatan || 'Lancar makhorijul huruf & tartil'
      };
      recordsToSave.push(rec);

      // Update santri profile real-time
      if (onUpdateSantriProfile) {
        onUpdateSantriProfile({
          ...santri,
          kitabMuhafadzoh: data.kitab,
          nilaiMuhafadzoh: data.bait,
          predikatMuhafadzoh: data.nilai,
          catatanMuhafadzoh: data.catatan || 'Lancar makhorijul huruf & tartil'
        });
      }
    });

    if (onSaveBatchNadzhom) {
      onSaveBatchNadzhom(recordsToSave);
    } else {
      recordsToSave.forEach(r => onSaveNadzhom(r));
    }

    setTimeout(() => {
      setIsSavingNadzhom(false);
      setNadzhomSaveSuccess(true);
      setTimeout(() => setNadzhomSaveSuccess(false), 3000);
    }, 400);
  };

  // Quick increment/decrement bait (-10, -5, +5, +10, +25, Khatam, Reset)
  const handleQuickIncrementBait = (santri: Santri, delta: number | 'khatam' | 'reset') => {
    const current = getSantriNadzhomData(santri);
    let newBait = current.bait;
    if (delta === 'khatam') {
      newBait = current.targetBait;
    } else if (delta === 'reset') {
      newBait = 0;
    } else {
      newBait = Math.max(0, Math.min(current.targetBait > 0 ? current.targetBait : 2000, current.bait + delta));
    }
    handleNadzhomFieldChange(santri.id, santri, 'bait', newBait);
  };

  // Handler simpan target bait setting dari modal
  const handleSaveTargetBaitSetting = (kitabName: string, newTarget: number) => {
    const updated = {
      ...nadzhomTargetBaitSettings,
      [kitabName]: Math.max(1, newTarget)
    };
    setNadzhomTargetBaitSettings(updated);
    try {
      localStorage.setItem('sim_nadzhom_targets', JSON.stringify(updated));
    } catch {}
  };

  // Handler tambah kitab baru di modal setting
  const handleAddNewNadzhomBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBookForm.nama.trim()) return;
    const exists = nadzhomBooksList.some(b => b.nama.trim().toLowerCase() === newBookForm.nama.trim().toLowerCase());
    if (exists) {
      alert('Kitab dengan nama tersebut sudah ada.');
      return;
    }
    const newBook: NadzhomBookConfig = {
      nama: newBookForm.nama.trim(),
      targetBait: Number(newBookForm.targetBait) || 100,
      kelasDefault: newBookForm.kelasDefault,
      fan: newBookForm.fan.trim() || 'Umum',
      isCustom: true
    };
    const updated = [...nadzhomBooksList, newBook];
    setNadzhomBooksList(updated);
    try {
      localStorage.setItem('sim_nadzhom_books_config', JSON.stringify(updated));
    } catch {}

    handleSaveTargetBaitSetting(newBook.nama, newBook.targetBait);
    setNewBookForm({ nama: '', targetBait: 100, kelasDefault: '1 TSANAWIYAH', fan: 'Nahwu' });
    alert(`Kitab "${newBook.nama}" berhasil ditambahkan ke daftar nadzhom.`);
  };

  // Handler hapus kitab custom
  const handleDeleteNadzhomBook = (bookName: string) => {
    if (!window.confirm(`Hapus kitab "${bookName}" dari daftar setting?`)) return;
    const updated = nadzhomBooksList.filter(b => b.nama !== bookName);
    setNadzhomBooksList(updated);
    try {
      localStorage.setItem('sim_nadzhom_books_config', JSON.stringify(updated));
    } catch {}
  };

  // Handler Terapkan Kitab & Target Bait Masal ke Seluruh Santri di Kelas Terpilih
  const handleBatchApplyKitabToKelas = (kelasName: string, kitabName: string, targetBaitNum: number) => {
    const targets = santriList.filter(s => s.kelas === kelasName);
    if (!targets.length) {
      alert(`Tidak ada santri yang terdaftar di kelas ${kelasName}`);
      return;
    }

    setEditedNadzhomState(prev => {
      const copy = { ...prev };
      targets.forEach(s => {
        const cur = copy[s.id] || getSantriNadzhomData(s);
        copy[s.id] = {
          ...cur,
          kitab: kitabName,
          targetBait: targetBaitNum
        };
      });
      return copy;
    });

    alert(`Kitab "${kitabName}" (${targetBaitNum} bait) berhasil disetting untuk ${targets.length} santri kelas ${kelasName}. Silakan klik "Simpan Semua (Sync Wali)" untuk menyinkronkan data secara real-time.`);
  };

  // Handler Tambah Bait Cepat untuk Seluruh Santri di Kelas Terpilih
  const handleClassBatchIncrement = (delta: number | 'khatam') => {
    const targets = santriList.filter(s => selectedNadzhomKelas === 'SEMUA' || s.kelas === selectedNadzhomKelas);
    if (!targets.length) return;

    setEditedNadzhomState(prev => {
      const copy = { ...prev };
      targets.forEach(s => {
        const cur = copy[s.id] || getSantriNadzhomData(s);
        let newBait = cur.bait;
        if (delta === 'khatam') {
          newBait = cur.targetBait;
        } else {
          newBait = Math.max(0, Math.min(cur.targetBait > 0 ? cur.targetBait : 2000, cur.bait + delta));
        }
        let newNilai = cur.nilai;
        if (newBait >= cur.targetBait && cur.targetBait > 0) {
          newNilai = 'Mumtaz (A+)';
        }
        copy[s.id] = {
          ...cur,
          bait: newBait,
          nilai: newNilai
        };
      });
      return copy;
    });
    setNadzhomSaveSuccess(false);
  };

  // Handler Submit Input Setoran Baru
  const handleAddSetoranSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNadzhomEntry.idSantri) {
      alert('Pilih santri terlebih dahulu.');
      return;
    }
    const foundSantri = santriList.find(s => s.id === newNadzhomEntry.idSantri);
    if (!foundSantri) return;

    const rec: NadzhomRecord = {
      idRow: Date.now(),
      idSantri: foundSantri.id,
      nama: foundSantri.nama,
      kelas: foundSantri.kelas,
      kitab: newNadzhomEntry.kitab,
      bait: Number(newNadzhomEntry.bait),
      targetBait: newNadzhomEntry.targetBait || getTargetBaitForKitab(newNadzhomEntry.kitab),
      nilai: newNadzhomEntry.nilai,
      tanggal: newNadzhomEntry.tanggal,
      catatan: newNadzhomEntry.catatan || 'Lancar makhorijul huruf & tartil'
    };

    onSaveNadzhom(rec);

    // Sinkronisasi langsung ke profil santri agar wali santri melihat di portal secara real-time
    if (onUpdateSantriProfile) {
      onUpdateSantriProfile({
        ...foundSantri,
        kitabMuhafadzoh: rec.kitab,
        nilaiMuhafadzoh: rec.bait,
        predikatMuhafadzoh: rec.nilai,
        catatanMuhafadzoh: rec.catatan
      });
    }

    // Update local edited state
    setEditedNadzhomState(prev => ({
      ...prev,
      [foundSantri.id]: {
        kitab: rec.kitab,
        bait: rec.bait,
        targetBait: rec.targetBait || 100,
        nilai: rec.nilai,
        tanggal: rec.tanggal,
        catatan: rec.catatan
      }
    }));

    setIsAddNadzhomModalOpen(false);
    alert(`Setoran ${foundSantri.nama} (${rec.bait} bait ${rec.kitab}) berhasil disimpan & disinkronkan ke Wali Santri.`);
  };

  // Ekspor Rekap Nadzhom ke CSV
  const handleExportNadzhomCSV = () => {
    const headers = ['NO', 'NIS', 'NAMA SANTRI', 'KELAS', 'KITAB NADZHOM', 'BAIT DIHAFAL', 'TARGET BAIT', 'PERSENTASE', 'STATUS / NILAI', 'TANGGAL SETORAN', 'CATATAN USTADZ'];
    const filtered = santriList.filter(s => {
      const matchKelas = selectedNadzhomKelas === 'SEMUA' || s.kelas === selectedNadzhomKelas;
      const matchSearch = !nadzhomSearchQuery.trim() || 
        s.nama.toLowerCase().includes(nadzhomSearchQuery.toLowerCase()) || 
        s.id.toLowerCase().includes(nadzhomSearchQuery.toLowerCase());
      return matchKelas && matchSearch;
    });

    const rows = filtered.map((s, idx) => {
      const data = getSantriNadzhomData(s);
      const pct = data.targetBait > 0 ? Math.round((data.bait / data.targetBait) * 100) : 0;
      return [
        idx + 1,
        `"${s.id}"`,
        `"${s.nama}"`,
        `"${s.kelas}"`,
        `"${data.kitab}"`,
        data.bait,
        data.targetBait,
        `"${pct}%"`,
        `"${data.nilai}"`,
        `"${data.tanggal}"`,
        `"${data.catatan || ''}"`
      ].join(',');
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Rekap_Setoran_Nadzhom_${selectedNadzhomKelas.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Simpan Absensi Guru per Hari & Kelas yang sedang dipilih (Dapat dipanggil dari Option Panel maupun tombol internal)
  const handleSaveGuruAbsensiSubmit = () => {
    const targetJadwal = jadwalList.filter(
      j => j.kelas === guruSelectedClass && j.hari.toUpperCase() === guruSelectedDay.toUpperCase()
    );

    if (!targetJadwal.length) {
      alert(`Tidak ada jadwal pelajaran untuk ${guruSelectedClass} pada ${guruSelectedDay}.`);
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const newRecords: AbsensiGuruRecord[] = targetJadwal.map((j) => {
      const key = `${j.kelas}_${j.hari}_${j.jamKe}`;
      const entry = guruAbsensiState[key] || { status: 'Hadir', catatan: 'Tepat waktu' };
      return {
        tanggal: todayStr,
        nama: j.nama,
        mapel: j.mapel,
        kelas: j.kelas,
        status: entry.status,
        catatan: entry.catatan,
        hari: j.hari,
        jamKe: j.jamKe,
        waktu: j.waktu
      };
    });

    onSaveAbsensiGuru(newRecords);
    setRekapGuruLog(prev => [...newRecords, ...prev]);
    alert(`Absensi Guru ${guruSelectedClass} untuk ${guruSelectedDay} (${newRecords.length} jam) berhasil disimpan!`);
  };

  const handleMarkAllGuruHadir = () => {
    const targetJadwal = jadwalList.filter(
      j => j.kelas === guruSelectedClass && j.hari.toUpperCase() === guruSelectedDay.toUpperCase()
    );
    const updated = { ...guruAbsensiState };
    targetJadwal.forEach(j => {
      const key = `${j.kelas}_${j.hari}_${j.jamKe}`;
      updated[key] = { status: 'Hadir', catatan: 'Tepat waktu mengajar' };
    });
    setGuruAbsensiState(updated);
  };

  // ==========================================
  // FITUR OPTION PANEL: PUSAT KONTROL & KEAMANAN
  // ==========================================
  const [optionPanelUnlocked, setOptionPanelUnlocked] = useState<boolean>(() => {
    return localStorage.getItem('sim_option_unlocked') === 'true';
  });
  const [optionPasswordInput, setOptionPasswordInput] = useState<string>('');
  const [optionPasswordError, setOptionPasswordError] = useState<string>('');
  const [activeControlSection, setActiveControlSection] = useState<
    'kelola_storage_5tb' | 'kenaikan_kelas' | 'input_santri' | 'input_guru' | 'input_jadwal' | 'simpan_absensi' | 'geofencing_absensi' | 'kontrol_tombol' | 
    'visual_branding' | 'keamanan' | 'manajemen_pin' | 'profil_santri' | 'kelola_syahriyah' | 'kelola_uang_saku' | 'kelola_kurikulum' |
    'format_raport_arab' | 'wali_kelas' | 'kelola_pengurus' | 'kelola_kalender' | 'kelola_ujian_kitab' | 'kelola_berita' | 'sosial_media' | 'pelanggaran_takziran'
  >('simpan_absensi');


  // Modal Kenaikan Kelas Otomatis & Detail Riwayat Santri
  const [showKenaikanKelasModal, setShowKenaikanKelasModal] = useState<boolean>(false);
  const [santriDetailHistory, setSantriDetailHistory] = useState<Santri | null>(null);

  // Modal Edit / Setting Data Santri
  const [editingSantri, setEditingSantri] = useState<Santri | null>(null);

  // Modal Input / Edit Nilai Ujian Santri
  const [ujianModalTarget, setUjianModalTarget] = useState<{ santri: Santri; type: 'muhafadzoh' | 'baca' | 'koreksian' | 'all' } | null>(null);

  // Fitur Rapat Pleno Dewan Pengurus & Evaluasi Absensi di Option Panel (Fitur Absensi Ustadz/Ustadzah)
  const [showRapatPlenoModal, setShowRapatPlenoModal] = useState<boolean>(false);
  const [rapatPlenoAlert, setRapatPlenoAlert] = useState<string>('');
  const [rapatPlenoData, setRapatPlenoData] = useState({
    id: 'EVT-RAPAT-PLENO-01',
    judul: 'Rapat Pleno Dewan Pengurus & Evaluasi Absensi',
    kategori: 'Rapat' as const,
    tanggal: '2026-09-28',
    waktu: '20.00 WIB - Selesai',
    lokasi: 'Ruang Rapat Utama & Kantor Pengurus Pesantren',
    deskripsi: 'Musyawarah koordinasi evaluasi absensi santri, administrasi syahriyah, dan persiapan pekan ujian semester madrasah.',
    sasaran: 'Seluruh Jajaran Pengurus & Asatidz',
    isUrgentNotif: true
  });

  const handleBroadcastRapatPleno = () => {
    const eventObj: KalenderAkademikEvent = {
      id: rapatPlenoData.id,
      judul: rapatPlenoData.judul,
      tanggalMulai: rapatPlenoData.tanggal,
      tanggalSelesai: rapatPlenoData.tanggal,
      waktu: rapatPlenoData.waktu,
      kategori: 'Rapat',
      lokasi: rapatPlenoData.lokasi,
      deskripsi: rapatPlenoData.deskripsi,
      sasaran: rapatPlenoData.sasaran,
      isUrgentNotif: true
    };

    if (onSaveKalender) {
      onSaveKalender(eventObj);
    }

    try {
      const dismissed = localStorage.getItem('sim_dismissed_kalender');
      if (dismissed) {
        const parsed = JSON.parse(dismissed) as string[];
        const filtered = parsed.filter(id => id !== rapatPlenoData.id);
        localStorage.setItem('sim_dismissed_kalender', JSON.stringify(filtered));
      }
    } catch {}

    setRapatPlenoAlert('✅ Agenda Rapat Pleno Dewan Pengurus & Evaluasi Absensi berhasil disiarkan! Notifikasi "Wajib Hadir" telah aktif di seluruh Dasbor Pengurus.');
    setTimeout(() => setRapatPlenoAlert(''), 6000);
  };

  const handleExportEvaluasiRapat = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const headers = ['NO', 'KATEGORI', 'NAMA / IDENTITAS', 'MAPEL / KELAS', 'STATUS', 'CATATAN EVALUASI'];
    const santriRows = (absensiSantriList && absensiSantriList.length > 0 ? absensiSantriList : santriList.slice(0, 15)).map((s, idx) => [
      idx + 1, 'SANTRI', (s as any).nama, (s as any).kelas, (s as any).status || 'Hadir', (s as any).keterangan || 'Presensi Harian Terdata'
    ]);
    const guruRows = (absensiGuruList && absensiGuruList.length > 0 ? absensiGuruList : guruList.slice(0, 8)).map((g, idx) => [
      santriRows.length + idx + 1, 'USTADZ', g.nama, g.mapel || (g as any).kelas || '-', (g as any).status || 'Hadir', (g as any).catatan || 'Jadwal Mengajar Terpantau'
    ]);

    downloadWord(
      `Evaluasi_Rapat_Pleno_${todayStr}`,
      `DOKUMEN EVALUASI ABSENSI - RAPAT PLENO DEWAN PENGURUS (${rapatPlenoData.tanggal})`,
      headers,
      [...santriRows, ...guruRows]
    );
  };

  const handleSaveManualGuruForm = (e: React.FormEvent) => {
    e.preventDefault();
    const namaGuru = manualGuruForm.nama.trim();
    if (!namaGuru) {
      setManualGuruNotice({ type: 'error', text: 'Mohon pilih atau masukkan Nama Ustadz / Ustadzah terlebih dahulu.' });
      return;
    }
    if (manualGuruForm.status === 'Badal' && !manualGuruForm.namaBadal.trim()) {
      setManualGuruNotice({ type: 'error', text: 'Mohon isi Nama Guru Badal (Pengganti) untuk status Badal.' });
      return;
    }

    const tanggal = manualGuruForm.tanggal || getPesantrenDayInfo(getServerTime()).todayIso;
    const isAliyah = isAliyahClass(manualGuruForm.kelas);
    const dayInfo = getPesantrenDayInfo(new Date(`${tanggal}T12:00:00+07:00`));
    const hariLabel = isAliyah ? dayInfo.malamDayName : dayInfo.calendarDayName;
    const cfg = getLevelQrConfig(settings, isAliyah ? 'ALIYAH' : 'TSANAWIYAH');
    const defaultWindow = manualGuruForm.jamKe === 2
      ? `${cfg.jam2KbmMulai} - ${cfg.jam2KbmSelesai}`
      : `${cfg.jam1KbmMulai} - ${cfg.jam1KbmSelesai}`;
    const jamWindow = manualGuruForm.jamPelajaranCustom.trim() || defaultWindow;
    const isBadal = manualGuruForm.status === 'Badal';
    const namaPengganti = manualGuruForm.namaBadal.trim();

    const matchedJadwal = jadwalList.find((j) =>
      normalizeKelasLabel(j.kelas) === manualGuruForm.kelas &&
      Number(j.jamKe) === manualGuruForm.jamKe &&
      isTeacherNameMatch(j.nama, namaGuru)
    );
    const matchedGuru = guruList.find((g) => isTeacherNameMatch(g.nama, namaGuru));
    const mapelFinal = manualGuruForm.mapel.trim() || matchedJadwal?.mapel || matchedGuru?.mapel || 'Kitab Salaf';

    const catatanBase = isBadal
      ? `Badal (Pengganti dari ${namaGuru})`
      : '';
    const catatanFinal = manualGuruForm.catatan.trim()
      ? (catatanBase ? `${catatanBase} — ${manualGuruForm.catatan.trim()}` : manualGuruForm.catatan.trim())
      : (catatanBase || `Input manual Admin (${manualGuruForm.status})`);

    const nowTime = getPesantrenDayInfo(getServerTime()).wibClockShort;
    const newRec: AbsensiGuruRecord = {
      tanggal,
      nama: isBadal && namaPengganti ? namaPengganti : namaGuru,
      mapel: mapelFinal,
      kelas: manualGuruForm.kelas,
      status: manualGuruForm.status,
      catatan: catatanFinal,
      hari: hariLabel,
      jamKe: manualGuruForm.jamKe,
      waktu: jamWindow,
      jamJadwal: `Jam ke-${manualGuruForm.jamKe} (${jamWindow} WIB)`,
      jamAbsen: `${nowTime} WIB`,
      waktuPencatatan: new Date().toISOString(),
      tipeAbsensi: isBadal ? 'Pengganti' : 'Normal',
      ustadzTerjadwalNama: namaGuru,
      ustadzAktualNama: isBadal && namaPengganti ? namaPengganti : namaGuru,
      ustadzPengganti: isBadal && namaPengganti ? namaPengganti : undefined,
      badalUntukNama: isBadal ? namaGuru : undefined,
      revisiBy: 'Admin (Manual)',
      waktuRevisi: new Date().toISOString(),
    };

    onSaveAbsensiGuru([newRec]);
    setRekapGuruLog((prev) => [newRec, ...prev]);
    setManualGuruNotice({
      type: 'success',
      text: `Absensi ${isBadal ? `${namaPengganti} (Badal ${namaGuru})` : namaGuru} di kelas ${manualGuruForm.kelas} Jam ke-${manualGuruForm.jamKe} [${manualGuruForm.status}] berhasil disimpan ke Supabase!`
    });
    setTimeout(() => setManualGuruNotice(null), 5000);
  };

  // State Pengaturan Manual Jam Presensi Ustadz/Ustadzah (Tsanawiyah & Aliyah)
  const [jamPresensiForm, setJamPresensiForm] = useState({
    jam_tsanawiyah_1_mulai: settings.jam_tsanawiyah_1_mulai || settings.qr_tsanawiyah_1_scan_mulai || '08:00',
    jam_tsanawiyah_1_batas_hadir: settings.jam_tsanawiyah_1_batas_hadir || settings.qr_tsanawiyah_1_tepat_akhir || '08:15',
    jam_tsanawiyah_1_selesai: settings.jam_tsanawiyah_1_selesai || settings.qr_tsanawiyah_1_kbm_selesai || '09:45',
    jam_tsanawiyah_2_mulai: settings.jam_tsanawiyah_2_mulai || settings.qr_tsanawiyah_2_scan_mulai || '09:45',
    jam_tsanawiyah_2_batas_hadir: settings.jam_tsanawiyah_2_batas_hadir || settings.qr_tsanawiyah_2_tepat_akhir || '10:15',
    jam_tsanawiyah_2_selesai: settings.jam_tsanawiyah_2_selesai || settings.qr_tsanawiyah_2_kbm_selesai || '11:30',

    jam_aliyah_1_mulai: settings.jam_aliyah_1_mulai || settings.qr_aliyah_1_scan_mulai || '19:00',
    jam_aliyah_1_batas_hadir: settings.jam_aliyah_1_batas_hadir || settings.qr_aliyah_1_tepat_akhir || '19:15',
    jam_aliyah_1_selesai: settings.jam_aliyah_1_selesai || settings.qr_aliyah_1_kbm_selesai || '21:00',
    jam_aliyah_2_mulai: settings.jam_aliyah_2_mulai || settings.qr_aliyah_2_scan_mulai || '21:00',
    jam_aliyah_2_batas_hadir: settings.jam_aliyah_2_batas_hadir || settings.qr_aliyah_2_tepat_akhir || '21:30',
    jam_aliyah_2_selesai: settings.jam_aliyah_2_selesai || settings.qr_aliyah_2_kbm_selesai || '23:00',

    bypass_jam_presensi_testing: settings.bypass_jam_presensi_testing || false
  });
  const [jamPresensiMsg, setJamPresensiMsg] = useState<string>('');

  useEffect(() => {
    setJamPresensiForm({
      jam_tsanawiyah_1_mulai: settings.jam_tsanawiyah_1_mulai || settings.qr_tsanawiyah_1_scan_mulai || '08:00',
      jam_tsanawiyah_1_batas_hadir: settings.jam_tsanawiyah_1_batas_hadir || settings.qr_tsanawiyah_1_tepat_akhir || '08:15',
      jam_tsanawiyah_1_selesai: settings.jam_tsanawiyah_1_selesai || settings.qr_tsanawiyah_1_kbm_selesai || '09:45',
      jam_tsanawiyah_2_mulai: settings.jam_tsanawiyah_2_mulai || settings.qr_tsanawiyah_2_scan_mulai || '09:45',
      jam_tsanawiyah_2_batas_hadir: settings.jam_tsanawiyah_2_batas_hadir || settings.qr_tsanawiyah_2_tepat_akhir || '10:15',
      jam_tsanawiyah_2_selesai: settings.jam_tsanawiyah_2_selesai || settings.qr_tsanawiyah_2_kbm_selesai || '11:30',

      jam_aliyah_1_mulai: settings.jam_aliyah_1_mulai || settings.qr_aliyah_1_scan_mulai || '19:00',
      jam_aliyah_1_batas_hadir: settings.jam_aliyah_1_batas_hadir || settings.qr_aliyah_1_tepat_akhir || '19:15',
      jam_aliyah_1_selesai: settings.jam_aliyah_1_selesai || settings.qr_aliyah_1_kbm_selesai || '21:00',
      jam_aliyah_2_mulai: settings.jam_aliyah_2_mulai || settings.qr_aliyah_2_scan_mulai || '21:00',
      jam_aliyah_2_batas_hadir: settings.jam_aliyah_2_batas_hadir || settings.qr_aliyah_2_tepat_akhir || '21:30',
      jam_aliyah_2_selesai: settings.jam_aliyah_2_selesai || settings.qr_aliyah_2_kbm_selesai || '23:00',

      bypass_jam_presensi_testing: settings.bypass_jam_presensi_testing || false
    });
  }, [settings]);

  const handleSaveJamPresensi = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: AppSettings = {
      ...settings,
      ...jamPresensiForm,
      qr_tsanawiyah_1_scan_mulai: jamPresensiForm.jam_tsanawiyah_1_mulai,
      qr_tsanawiyah_1_tepat_akhir: jamPresensiForm.jam_tsanawiyah_1_batas_hadir,
      qr_tsanawiyah_1_kbm_selesai: jamPresensiForm.jam_tsanawiyah_1_selesai,
      qr_tsanawiyah_2_scan_mulai: jamPresensiForm.jam_tsanawiyah_2_mulai,
      qr_tsanawiyah_2_tepat_akhir: jamPresensiForm.jam_tsanawiyah_2_batas_hadir,
      qr_tsanawiyah_2_kbm_selesai: jamPresensiForm.jam_tsanawiyah_2_selesai,
      qr_aliyah_1_scan_mulai: jamPresensiForm.jam_aliyah_1_mulai,
      qr_aliyah_1_tepat_akhir: jamPresensiForm.jam_aliyah_1_batas_hadir,
      qr_aliyah_1_kbm_selesai: jamPresensiForm.jam_aliyah_1_selesai,
      qr_aliyah_2_scan_mulai: jamPresensiForm.jam_aliyah_2_mulai,
      qr_aliyah_2_tepat_akhir: jamPresensiForm.jam_aliyah_2_batas_hadir,
      qr_aliyah_2_kbm_selesai: jamPresensiForm.jam_aliyah_2_selesai,
    };
    onSaveSettings(updated);
    setJamPresensiMsg('Pengaturan rentang jam presensi Tsanawiyah & Aliyah (WIB) berhasil disimpan dan aktif secara realtime!');
    setTimeout(() => setJamPresensiMsg(''), 4500);
  };

  // State Pengurus di Option Panel (Nama & Kata Sandi Login Pengurus)
  const [selectedPengurusId, setSelectedPengurusId] = useState<string>(
    pengurusList[0]?.id || 'PGR-01'
  );

  useEffect(() => {
    if (pengurusList && pengurusList.length > 0 && !pengurusList.some(p => p.id === selectedPengurusId)) {
      setSelectedPengurusId(pengurusList[0].id);
    }
  }, [pengurusList, selectedPengurusId]);

  const currentSelectedPengurus = useMemo(() => {
    return pengurusList.find(p => p.id === selectedPengurusId) || pengurusList[0];
  }, [pengurusList, selectedPengurusId]);

  const [pengurusEditForm, setPengurusEditForm] = useState({
    id: currentSelectedPengurus?.id || 'PGR-01',
    nama: currentSelectedPengurus?.nama || '',
    password: currentSelectedPengurus?.password || 'pengurus123',
    jabatan: currentSelectedPengurus?.jabatan || 'Lurah Pondok',
    noWa: currentSelectedPengurus?.noWa || '6281234567891',
    kelasBimbingan: currentSelectedPengurus?.kelasBimbingan || 'Dewan Asatidz',
    mapel: currentSelectedPengurus?.mapel || 'Fathul Qorib',
    tugasUtama: currentSelectedPengurus?.tugasUtama || 'Pengawasan disiplin & pengajian diniyah salafiyah'
  });

  useEffect(() => {
    if (currentSelectedPengurus) {
      setPengurusEditForm({
        id: currentSelectedPengurus.id,
        nama: currentSelectedPengurus.nama,
        password: currentSelectedPengurus.password || 'pengurus123',
        jabatan: currentSelectedPengurus.jabatan,
        noWa: currentSelectedPengurus.noWa,
        kelasBimbingan: currentSelectedPengurus.kelasBimbingan || 'Dewan Asatidz',
        mapel: currentSelectedPengurus.mapel || 'Fathul Qorib',
        tugasUtama: currentSelectedPengurus.tugasUtama || 'Pengawasan disiplin & pengajian diniyah salafiyah'
      });
    }
  }, [currentSelectedPengurus]);

  // Konfigurasi Terpusat Ujian Muhafadzoh, Baca Kitab, Koreksian Kitab & Takziran (Supabase Realtime)
  const [ujianExamConfig, setUjianExamConfig] = useState<UjianExamGlobalConfig>(() =>
    createDefaultUjianConfig(kurikulumList)
  );
  const [showKartuUjianModalKelas, setShowKartuUjianModalKelas] = useState<string | null>(null);
  const [showQrAmplopModal, setShowQrAmplopModal] = useState<boolean>(false);
  const [showExamQrScannerModal, setShowExamQrScannerModal] = useState<boolean>(false);

  const handleSaveUjianExamConfig = async (next: UjianExamGlobalConfig) => {
    setUjianExamConfig(next);
    await saveMasterDataToSupabase('ujian_config', next);
  };

  useEffect(() => {
    let active = true;
    loadMasterDataFromSupabase<Partial<UjianExamGlobalConfig>>('ujian_config').then((data) => {
      if (active) {
        setUjianExamConfig(mergeUjianConfigWithDefaults(data, kurikulumList));
      }
    });
    const unsub = subscribeMasterDataFromSupabase<Partial<UjianExamGlobalConfig>>(
      'ujian_config',
      (data) => {
        if (active) {
          setUjianExamConfig(mergeUjianConfigWithDefaults(data, kurikulumList));
        }
      }
    );
    return () => {
      active = false;
      unsub();
    };
  }, [kurikulumList]);

  // Sinkronisasi Real-Time 5 Barometer Kenaikan Kelas dari 3 Tab Ujian (Supabase)
  const [muhafadzohExamRecords, setMuhafadzohExamRecords] = useState<MuhafadzohSemesterRecord[]>([]);
  const [bacaKitabExamRecords, setBacaKitabExamRecords] = useState<BacaKitabRecord[]>([]);
  const [koreksianKitabExamRecords, setKoreksianKitabExamRecords] = useState<KoreksianKitabRecord[]>([]);

  useEffect(() => {
    let active = true;
    loadMasterDataFromSupabase<MuhafadzohSemesterRecord[]>('ujian_muhafadzoh_records').then((d) => {
      if (active && Array.isArray(d)) setMuhafadzohExamRecords(d);
    });
    loadMasterDataFromSupabase<BacaKitabRecord[]>('ujian_baca_kitab_records').then((d) => {
      if (active && Array.isArray(d)) setBacaKitabExamRecords(d);
    });
    loadMasterDataFromSupabase<KoreksianKitabRecord[]>('ujian_koreksian_records').then((d) => {
      if (active && Array.isArray(d)) setKoreksianKitabExamRecords(d);
    });

    const unsubMhf = subscribeMasterDataFromSupabase<MuhafadzohSemesterRecord[]>(
      'ujian_muhafadzoh_records',
      (d) => {
        if (active && Array.isArray(d)) setMuhafadzohExamRecords(d);
      }
    );
    const unsubBk = subscribeMasterDataFromSupabase<BacaKitabRecord[]>(
      'ujian_baca_kitab_records',
      (d) => {
        if (active && Array.isArray(d)) setBacaKitabExamRecords(d);
      }
    );
    const unsubKor = subscribeMasterDataFromSupabase<KoreksianKitabRecord[]>(
      'ujian_koreksian_records',
      (d) => {
        if (active && Array.isArray(d)) setKoreksianKitabExamRecords(d);
      }
    );

    return () => {
      active = false;
      unsubMhf();
      unsubBk();
      unsubKor();
    };
  }, []);

  const activeKenaikanThresholds = useMemo(
    () => mergeRaportArabConfig(settings).kenaikanThresholds || DEFAULT_KENAIKAN_THRESHOLDS,
    [settings]
  );

  const barometerEvaluationsMap = useMemo(() => {
    const map = new Map<string, Santri5BarometerEvaluation>();
    const refDate = getServerTime();
    santriForSelectedKelas.forEach((s) => {
      const avg = studentMetrics.metricsMap.get(s.id)?.avg ?? 0;
      map.set(
        s.id,
        computeSantri5Barometer({
          santri: s,
          semester: selectedNilaiSemester,
          examAvg: avg,
          absensiList: combinedSantriLog,
          muhafadzohRecords: muhafadzohExamRecords,
          bacaKitabRecords: bacaKitabExamRecords,
          koreksianRecords: koreksianKitabExamRecords,
          ujianConfig: ujianExamConfig,
          thresholds: activeKenaikanThresholds,
          referenceDate: refDate,
        })
      );
    });
    return map;
  }, [
    santriForSelectedKelas,
    studentMetrics,
    selectedNilaiSemester,
    combinedSantriLog,
    muhafadzohExamRecords,
    bacaKitabExamRecords,
    koreksianKitabExamRecords,
    ujianExamConfig,
    activeKenaikanThresholds,
  ]);

  // Form input manual santri di Option Panel
  const [inputSantriForm, setInputSantriForm] = useState({
    id: `S-${Math.floor(1000 + Math.random() * 8999)}`,
    nama: '',
    kelas: '1 TSANAWIYAH',
    kamar: '',
    alamat: '',
    foto: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
    namaOrangTua: '',
    namaWaliKelas: 'Ustazah Fina Nikmatul Kamelia',
    noWaWaliKelas: '0812-3456-7890',
    saldoUangSaku: 150000,
    password: ''
  });

  // State Sub-Tab & Input Santri via Galeri / Folder di Option Panel
  const [inputSantriSubTab, setInputSantriSubTab] = useState<'single' | 'batch_folder'>('single');
  const [singlePhotoOrigin, setSinglePhotoOrigin] = useState<'default' | 'galeri' | 'folder' | 'url'>('default');
  const [singlePhotoFileName, setSinglePhotoFileName] = useState<string>('');
  const [singlePhotoFileSize, setSinglePhotoFileSize] = useState<string>('');
  const [showUrlPhotoInput, setShowUrlPhotoInput] = useState<boolean>(false);
  const [isCompressingSinglePhoto, setIsCompressingSinglePhoto] = useState<boolean>(false);

  // Modal Pemilih Foto dari Folder (saat folder lokal berisi banyak foto)
  const [folderPhotoPickerModal, setFolderPhotoPickerModal] = useState<{
    isOpen: boolean;
    folderName: string;
    photos: Array<{ name: string; dataUrl: string; sizeStr: string; detectedId: string; detectedName: string }>;
  }>({
    isOpen: false,
    folderName: '',
    photos: []
  });

  // State Batch / Multi-Import Santri dari Folder atau Galeri
  const [batchImportList, setBatchImportList] = useState<Array<{
    id: string;
    nama: string;
    kelas: string;
    kamar: string;
    alamat: string;
    foto: string;
    fileName: string;
    fileSizeStr: string;
    selected: boolean;
  }>>([]);
  const [batchTargetKelas, setBatchTargetKelas] = useState<string>('1 TSANAWIYAH');
  const [batchDefaultKamar, setBatchDefaultKamar] = useState<string>('Kamar Abu Bakar 01');
  const [batchDefaultAlamat, setBatchDefaultAlamat] = useState<string>('Jawa Timur');
  const [isBatchProcessing, setIsBatchProcessing] = useState<boolean>(false);
  const [batchProgressText, setBatchProgressText] = useState<string>('');
  const [isBatchSaving, setIsBatchSaving] = useState<boolean>(false);

  // Refs untuk input file (Galeri & Folder)
  const singleGalleryInputRef = useRef<HTMLInputElement>(null);
  const singleFolderInputRef = useRef<HTMLInputElement>(null);
  const batchFolderInputRef = useRef<HTMLInputElement>(null);
  const batchGalleryInputRef = useRef<HTMLInputElement>(null);

  // State Paginasi & Pencarian Cepat Tab Santri (Skalabilitas 5 TB & Jutaan Record)
  const [santriTabSearch, setSantriTabSearch] = useState<string>('');
  const [santriTabPage, setSantriTabPage] = useState<number>(1);
  const [santriTabPageSize, setSantriTabPageSize] = useState<number>(15);
  const [santriHighResPreview, setSantriHighResPreview] = useState<Santri | null>(null);

  // State Paginasi Tabel Boyong Santri di Option Panel
  const [boyongSearch, setBoyongSearch] = useState<string>('');
  const [boyongPage, setBoyongPage] = useState<number>(1);
  const [boyongPageSize, setBoyongPageSize] = useState<number>(10);

  // Memoized Paginated Queries (Arsitektur 5 TB & Jutaan Record Cepat di Browser)
  const paginatedSantriTabResult = useMemo(() => {
    return queryPaginatedData(santriList, {
      filterClass: selectedAngkatanSantri,
      search: santriTabSearch,
      page: santriTabPage,
      pageSize: santriTabPageSize
    });
  }, [santriList, selectedAngkatanSantri, santriTabSearch, santriTabPage, santriTabPageSize]);

  const paginatedBoyongResult = useMemo(() => {
    return queryPaginatedData(santriList, {
      search: boyongSearch,
      page: boyongPage,
      pageSize: boyongPageSize
    });
  }, [santriList, boyongSearch, boyongPage, boyongPageSize]);

  // State untuk Edit Profil Anak & Password Wali (NIS) di Option Panel
  const [selectedProfileSantriId, setSelectedProfileSantriId] = useState<string>(
    santriList[0]?.id || 'S-1001'
  );
  const currentSelectedSantri = useMemo(() => {
    return santriList.find(s => s.id === selectedProfileSantriId) || santriList[0];
  }, [santriList, selectedProfileSantriId]);

  const [santriProfileEditForm, setSantriProfileEditForm] = useState({
    password: currentSelectedSantri?.password || currentSelectedSantri?.id || 'S-1001',
    nama: currentSelectedSantri?.nama || '',
    namaOrangTua: currentSelectedSantri?.namaOrangTua || '',
    namaWaliKelas: currentSelectedSantri?.namaWaliKelas || 'Ustazah Fina Nikmatul Kamelia',
    noWaWaliKelas: currentSelectedSantri?.noWaWaliKelas || '0812-3456-7890',
    saldoUangSaku: currentSelectedSantri?.saldoUangSaku ?? 200000,
    kamar: currentSelectedSantri?.kamar || '',
    alamat: currentSelectedSantri?.alamat || ''
  });

  // Sinkronkan form saat santri target berubah
  useEffect(() => {
    if (currentSelectedSantri) {
      setSantriProfileEditForm({
        password: currentSelectedSantri.password || currentSelectedSantri.id,
        nama: currentSelectedSantri.nama,
        namaOrangTua: currentSelectedSantri.namaOrangTua || '',
        namaWaliKelas: currentSelectedSantri.namaWaliKelas || 'Ustazah Fina Nikmatul Kamelia',
        noWaWaliKelas: currentSelectedSantri.noWaWaliKelas || '0812-3456-7890',
        saldoUangSaku: currentSelectedSantri.saldoUangSaku ?? 200000,
        kamar: currentSelectedSantri.kamar || '',
        alamat: currentSelectedSantri.alamat || ''
      });
    }
  }, [currentSelectedSantri]);

  // Form input Syahriyah baru
  const [inputSyahriyahForm, setInputSyahriyahForm] = useState({
    idSantri: santriList[0]?.id || 'S-1001',
    bulan: 'September 2026',
    nominal: 350000,
    tanggalBayar: new Date().toISOString().split('T')[0],
    status: 'Lunas' as 'Lunas' | 'Menunggak' | 'Belum Bayar',
    keterangan: 'Pembayaran Syahriyah Bulanan'
  });

  // Form input Uang Saku baru
  const [inputUangSakuForm, setInputUangSakuForm] = useState({
    idSantri: santriList[0]?.id || 'S-1001',
    tanggal: new Date().toISOString().split('T')[0],
    tipe: 'Masuk' as 'Masuk' | 'Keluar',
    nominal: 50000,
    keterangan: 'Kiriman orang tua'
  });

  // Form Kurikulum per Angkatan & Kitab
  const [inputKurikulumForm, setInputKurikulumForm] = useState({
    kelas: '1 TSANAWIYAH',
    mapel: '',
    kitab: '',
    muallif: '',
    targetSemester: '',
    ustadzPengampu: 'Ustazah Fina Nikmatul Kamelia'
  });
  const [showAddKurikulumInline, setShowAddKurikulumInline] = useState<boolean>(false);

  // Form input manual guru di Option Panel
  const [inputGuruForm, setInputGuruForm] = useState({
    nama: '',
    mapel: '',
    kelas: '1 TSANAWIYAH'
  });

  // Form input manual jadwal di Option Panel
  const [inputJadwalForm, setInputJadwalForm] = useState({
    kelas: '1 TSANAWIYAH',
    hari: 'SABTU',
    jamKe: 1,
    waktu: '08.30 - 09.45',
    mapel: '',
    nama: ''
  });

  // Form Visual Branding, Kata Sandi, dan Kontrol Tombol
  const [visualForm, setVisualForm] = useState<AppSettings>({
    ...settings,
    background_url: settings.background_url || '',
    logo_pondok: settings.logo_pondok || '',
    logo_madrasah: settings.logo_madrasah || '',
    password_admin: settings.password_admin || 'salaf123',
    password_option_panel: settings.password_option_panel || 'admin123',
    email_admin: settings.email_admin || settings.email_pesantren || 'reksorogo1@gmail.com',

    // Pengaturan Teks Menyeluruh
    header_title: settings.header_title || settings.judul_aplikasi || 'SIM Pondok Pesantren Salaf Al-Maliki',
    header_subtitle: settings.header_subtitle || settings.login_subtitle || 'Sistem Informasi & Manajemen Santri Madrasah Diniyah Salafiyah',
    portal_title: settings.portal_title || 'Portal Wali Santri Diniyah',
    portal_subtitle: settings.portal_subtitle || 'Akses Informasi Akademik & Presensi Santri Terpadu',
    announcement_text: settings.announcement_text || 'Kajian Rutin Kitab Fathul Qorib & Nadzhom Imrithi setiap malam Jumat.',
    text_absensi_santri_title: settings.text_absensi_santri_title || 'Absensi Santri Diniyah',
    text_absensi_guru_title: settings.text_absensi_guru_title || 'Absensi Ustadz / Ustadzah Pengajar',
    text_jadwal_title: settings.text_jadwal_title || 'Jadwal Pelajaran Madrasah Diniyah',
    text_santri_title: settings.text_santri_title || 'Data Santri & Foto per Angkatan',
    text_guru_title: settings.text_guru_title || 'Data Guru Pengajar (Per Angkatan)',

    // Berita & Running Text Caption
    berita_image_url: settings.berita_image_url || 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=1200&auto=format&fit=crop&q=80',
    berita_title: settings.berita_title || 'Evaluasi Perkembangan Pembelajaran & Nadzhom Santri',
    berita_deskripsi: settings.berita_deskripsi || 'Musyawaroh kubro dan ujian semester santri madrasah diniyah salafiyah terjadwal pekan depan.',
    running_text_caption: settings.running_text_caption || '📢 MAKLUMAT PONDOK: Seluruh asatidz dan santri wajib menghadiri pembacaan Rotibul Haddad ba\'da Maghrib • Ujian Khitobah & Qiroatul Kutub dilaksanakan hari Ahad depan • Harap seluruh absensi divalidasi tepat waktu.',

    btn_hadir_semua_text: settings.btn_hadir_semua_text || '✓ Hadir Semua',
    btn_hadir_semua_color: settings.btn_hadir_semua_color || '#ffffff',
    btn_simpan_absensi_santri_text: settings.btn_simpan_absensi_santri_text || 'Simpan Absensi Santri',
    btn_simpan_absensi_santri_color: settings.btn_simpan_absensi_santri_color || '#000000',
    btn_simpan_guru_text: settings.btn_simpan_guru_text || 'SIMPAN ABSENSI GURU',
    btn_simpan_guru_color: settings.btn_simpan_guru_color || '#000000',
    btn_sync_sheets_text: settings.btn_sync_sheets_text || 'Sinkron Google Sheets',
    btn_sync_sheets_color: settings.btn_sync_sheets_color || '#d4af37',
    btn_reset_dashboard_text: settings.btn_reset_dashboard_text || 'Simpan Rekap & Reset Harian',
    btn_reset_dashboard_color: settings.btn_reset_dashboard_color || '#000000',
    show_quick_sync_button: settings.show_quick_sync_button !== false,
    show_export_csv_button: settings.show_export_csv_button !== false,
    show_reset_dashboard_button: settings.show_reset_dashboard_button !== false,

    // Media Sosial & WhatsApp Resmi
    link_instagram: settings.link_instagram || 'https://instagram.com/pesantrensalafalmaliki',
    link_tiktok: settings.link_tiktok || 'https://tiktok.com/@pesantrensalafalmaliki',
    link_youtube: settings.link_youtube || 'https://youtube.com/@salafalmaliki',
    link_wa: settings.link_wa || 'https://wa.me/6281234567890',
    email_pesantren: settings.email_pesantren || 'reksorogo1@gmail.com',
    geofencing_locked: settings.geofencing_locked !== false,
    qr_jam_1_mulai: settings.qr_jam_1_mulai || '15:30',
    qr_jam_1_selesai: settings.qr_jam_1_selesai || '16:30',
    qr_jam_2_mulai: settings.qr_jam_2_mulai || '16:30',
    qr_jam_2_selesai: settings.qr_jam_2_selesai || '17:30'
  });

  // Sinkronkan visualForm ketika props settings diperbarui dari Google Sheets / localStorage
  useEffect(() => {
    setVisualForm({
      ...settings,
      background_url: settings.background_url || '',
      logo_pondok: settings.logo_pondok || '',
      logo_madrasah: settings.logo_madrasah || '',
      password_admin: settings.password_admin || 'salaf123',
      password_option_panel: settings.password_option_panel || 'admin123',
      email_admin: settings.email_admin || settings.email_pesantren || 'reksorogo1@gmail.com',

      header_title: settings.header_title || settings.judul_aplikasi || 'SIM Pondok Pesantren Salaf Al-Maliki',
      header_subtitle: settings.header_subtitle || settings.login_subtitle || 'Sistem Informasi & Manajemen Santri Madrasah Diniyah Salafiyah',
      portal_title: settings.portal_title || 'Portal Wali Santri Diniyah',
      portal_subtitle: settings.portal_subtitle || 'Akses Informasi Akademik & Presensi Santri Terpadu',
      announcement_text: settings.announcement_text || 'Kajian Rutin Kitab Fathul Qorib & Nadzhom Imrithi setiap malam Jumat.',
      text_absensi_santri_title: settings.text_absensi_santri_title || 'Absensi Santri Diniyah',
      text_absensi_guru_title: settings.text_absensi_guru_title || 'Absensi Ustadz / Ustadzah Pengajar',
      text_jadwal_title: settings.text_jadwal_title || 'Jadwal Pelajaran Madrasah Diniyah',
      text_santri_title: settings.text_santri_title || 'Data Santri & Foto per Angkatan',
      text_guru_title: settings.text_guru_title || 'Data Guru Pengajar (Per Angkatan)',

      berita_image_url: settings.berita_image_url || 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=1200&auto=format&fit=crop&q=80',
      berita_title: settings.berita_title || 'Evaluasi Perkembangan Pembelajaran & Nadzhom Santri',
      berita_deskripsi: settings.berita_deskripsi || 'Musyawaroh kubro dan ujian semester santri madrasah diniyah salafiyah terjadwal pekan depan.',
      running_text_caption: settings.running_text_caption || '📢 MAKLUMAT PONDOK: Seluruh asatidz dan santri wajib menghadiri pembacaan Rotibul Haddad ba\'da Maghrib • Ujian Khitobah & Qiroatul Kutub dilaksanakan hari Ahad depan • Harap seluruh absensi divalidasi tepat waktu.',

      btn_hadir_semua_text: settings.btn_hadir_semua_text || '✓ Hadir Semua',
      btn_hadir_semua_color: settings.btn_hadir_semua_color || '#ffffff',
      btn_simpan_absensi_santri_text: settings.btn_simpan_absensi_santri_text || 'Simpan Absensi Santri',
      btn_simpan_absensi_santri_color: settings.btn_simpan_absensi_santri_color || '#000000',
      btn_simpan_guru_text: settings.btn_simpan_guru_text || 'SIMPAN ABSENSI GURU',
      btn_simpan_guru_color: settings.btn_simpan_guru_color || '#000000',
      btn_sync_sheets_text: settings.btn_sync_sheets_text || 'Sinkron Google Sheets',
      btn_sync_sheets_color: settings.btn_sync_sheets_color || '#d4af37',
      btn_reset_dashboard_text: settings.btn_reset_dashboard_text || 'Simpan Rekap & Reset Harian',
      btn_reset_dashboard_color: settings.btn_reset_dashboard_color || '#000000',
      show_quick_sync_button: settings.show_quick_sync_button !== false,
      show_export_csv_button: settings.show_export_csv_button !== false,
      show_reset_dashboard_button: settings.show_reset_dashboard_button !== false,

      link_instagram: settings.link_instagram || 'https://instagram.com/pesantrensalafalmaliki',
      link_tiktok: settings.link_tiktok || 'https://tiktok.com/@pesantrensalafalmaliki',
      link_youtube: settings.link_youtube || 'https://youtube.com/@salafalmaliki',
      link_wa: settings.link_wa || 'https://wa.me/6281234567890',
      email_pesantren: settings.email_pesantren || 'reksorogo1@gmail.com',
      geofencing_locked: settings.geofencing_locked !== false,
      qr_jam_1_mulai: settings.qr_jam_1_mulai || '15:30',
      qr_jam_1_selesai: settings.qr_jam_1_selesai || '16:30',
      qr_jam_2_mulai: settings.qr_jam_2_mulai || '16:30',
      qr_jam_2_selesai: settings.qr_jam_2_selesai || '17:30'
    });
  }, [settings]);

  // Verifikasi Password Option Panel
  const handleUnlockOptionPanel = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPass = settings.password_option_panel || 'admin123';
    if (optionPasswordInput === correctPass) {
      setOptionPanelUnlocked(true);
      setOptionPasswordError('');
      localStorage.setItem('sim_option_unlocked', 'true');
    } else {
      setOptionPasswordError(`Password salah! Silakan coba lagi.`);
    }
  };

  // Submit tambah Santri dari Option Panel
  const handleAddSantriSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputSantriForm.nama.trim() || !inputSantriForm.id.trim()) {
      alert('NIS dan Nama Santri wajib diisi!');
      return;
    }
    onSaveNewSantri({
      id: inputSantriForm.id.trim(),
      nama: inputSantriForm.nama.trim(),
      kelas: inputSantriForm.kelas,
      kamar: inputSantriForm.kamar.trim(),
      alamat: inputSantriForm.alamat.trim(),
      foto: inputSantriForm.foto.trim()
    });
    alert(`Santri ${inputSantriForm.nama} (${inputSantriForm.kelas}) berhasil ditambahkan ke database!`);
    setInputSantriForm({
      id: `S-${Math.floor(1000 + Math.random() * 8999)}`,
      nama: '',
      kelas: inputSantriForm.kelas,
      kamar: '',
      alamat: '',
      foto: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
      namaOrangTua: '',
      namaWaliKelas: 'Ustazah Fina Nikmatul Kamelia',
      noWaWaliKelas: '0812-3456-7890',
      saldoUangSaku: 150000,
      password: ''
    });
    setSinglePhotoOrigin('default');
    setSinglePhotoFileName('');
    setSinglePhotoFileSize('');
    setShowUrlPhotoInput(false);
  };

  // Handler memilih foto santri dari Galeri (single file)
  const handleSingleGallerySelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsCompressingSinglePhoto(true);
      const dataUrl = await compressImageFile(file);
      const parsed = parseFileNameForSantri(file.name);
      setInputSantriForm(prev => ({
        ...prev,
        foto: dataUrl,
        id: (!prev.nama || prev.id.startsWith('S-')) && parsed.id ? parsed.id : prev.id,
        nama: !prev.nama && parsed.nama ? parsed.nama : prev.nama
      }));
      setSinglePhotoOrigin('galeri');
      setSinglePhotoFileName(file.name);
      setSinglePhotoFileSize(`${Math.round(file.size / 1024)} KB`);
    } catch (err: any) {
      alert(err.message || 'Gagal memproses foto dari galeri');
    } finally {
      setIsCompressingSinglePhoto(false);
      if (e.target) e.target.value = '';
    }
  };

  // Handler memilih foto santri dari Folder (bisa 1 atau banyak foto dalam folder)
  const handleSingleFolderSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|bmp|gif)$/i.test(f.name));
    
    if (imageFiles.length === 0) {
      alert('Tidak ada file foto (JPG, PNG, WEBP) yang ditemukan di dalam folder tersebut.');
      if (e.target) e.target.value = '';
      return;
    }

    if (imageFiles.length === 1) {
      const file = imageFiles[0];
      try {
        setIsCompressingSinglePhoto(true);
        const dataUrl = await compressImageFile(file);
        const parsed = parseFileNameForSantri(file.name);
        setInputSantriForm(prev => ({
          ...prev,
          foto: dataUrl,
          id: (!prev.nama || prev.id.startsWith('S-')) && parsed.id ? parsed.id : prev.id,
          nama: !prev.nama && parsed.nama ? parsed.nama : prev.nama
        }));
        setSinglePhotoOrigin('folder');
        setSinglePhotoFileName(file.name);
        setSinglePhotoFileSize(`${Math.round(file.size / 1024)} KB`);
      } catch (err: any) {
        alert(err.message || 'Gagal memproses foto dari folder');
      } finally {
        setIsCompressingSinglePhoto(false);
      }
    } else {
      // Ada beberapa/banyak foto di dalam folder -> buka modal pemilih foto
      try {
        setIsCompressingSinglePhoto(true);
        const processedPhotos: Array<{ name: string; dataUrl: string; sizeStr: string; detectedId: string; detectedName: string }> = [];
        for (const f of imageFiles.slice(0, 60)) {
          const dUrl = await compressImageFile(f, 300, 350, 0.75);
          const parsed = parseFileNameForSantri(f.name);
          processedPhotos.push({
            name: f.name,
            dataUrl: dUrl,
            sizeStr: `${Math.round(f.size / 1024)} KB`,
            detectedId: parsed.id,
            detectedName: parsed.nama
          });
        }
        const folderName = (files[0] as any).webkitRelativePath ? (files[0] as any).webkitRelativePath.split('/')[0] : 'Folder Foto Santri';
        setFolderPhotoPickerModal({
          isOpen: true,
          folderName,
          photos: processedPhotos
        });
      } catch (err: any) {
        alert('Gagal membaca daftar foto dari folder: ' + err.message);
      } finally {
        setIsCompressingSinglePhoto(false);
      }
    }
    if (e.target) e.target.value = '';
  };

  // Pilih foto spesifik dari modal foto folder
  const handleSelectPhotoFromFolderModal = (photo: { name: string; dataUrl: string; detectedId: string; detectedName: string; sizeStr: string }) => {
    setInputSantriForm(prev => ({
      ...prev,
      foto: photo.dataUrl,
      id: photo.detectedId ? photo.detectedId : prev.id,
      nama: (!prev.nama || prev.nama === '') && photo.detectedName ? photo.detectedName : prev.nama
    }));
    setSinglePhotoOrigin('folder');
    setSinglePhotoFileName(photo.name);
    setSinglePhotoFileSize(photo.sizeStr || '');
    setFolderPhotoPickerModal(prev => ({ ...prev, isOpen: false }));
  };

  // Reset foto satuan ke default
  const handleResetSinglePhoto = () => {
    setInputSantriForm(prev => ({
      ...prev,
      foto: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'
    }));
    setSinglePhotoOrigin('default');
    setSinglePhotoFileName('');
    setSinglePhotoFileSize('');
    setShowUrlPhotoInput(false);
  };

  // Handler Batch Folder
  const handleBatchFolderSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|bmp|gif)$/i.test(f.name));
    
    if (imageFiles.length === 0) {
      alert('Tidak ditemukan file gambar/foto di dalam folder yang dipilih.');
      if (e.target) e.target.value = '';
      return;
    }

    setIsBatchProcessing(true);
    const newItems: typeof batchImportList = [];
    let processed = 0;
    
    for (const f of imageFiles) {
      processed++;
      setBatchProgressText(`Memproses foto ${processed} dari ${imageFiles.length} (${f.name})...`);
      try {
        const compressed = await compressImageFile(f, 500, 600, 0.82);
        const parsed = parseFileNameForSantri(f.name);
        const autoId = parsed.id || `S-${Math.floor(1000 + Math.random() * 8999)}`;
        const autoName = parsed.nama || f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        newItems.push({
          id: autoId,
          nama: autoName,
          kelas: batchTargetKelas,
          kamar: batchDefaultKamar,
          alamat: batchDefaultAlamat,
          foto: compressed,
          fileName: f.name,
          fileSizeStr: `${Math.round(f.size / 1024)} KB`,
          selected: true
        });
      } catch (err) {
        console.error('Error compressing file', f.name, err);
      }
    }

    setBatchImportList(prev => [...newItems, ...prev]);
    setIsBatchProcessing(false);
    setBatchProgressText('');
    if (e.target) e.target.value = '';
  };

  // Handler Batch Gallery (multi files)
  const handleBatchGallerySelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files);

    setIsBatchProcessing(true);
    const newItems: typeof batchImportList = [];
    let processed = 0;

    for (const f of imageFiles) {
      processed++;
      setBatchProgressText(`Memproses foto galeri ${processed} dari ${imageFiles.length} (${f.name})...`);
      try {
        const compressed = await compressImageFile(f, 500, 600, 0.82);
        const parsed = parseFileNameForSantri(f.name);
        const autoId = parsed.id || `S-${Math.floor(1000 + Math.random() * 8999)}`;
        const autoName = parsed.nama || f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        newItems.push({
          id: autoId,
          nama: autoName,
          kelas: batchTargetKelas,
          kamar: batchDefaultKamar,
          alamat: batchDefaultAlamat,
          foto: compressed,
          fileName: f.name,
          fileSizeStr: `${Math.round(f.size / 1024)} KB`,
          selected: true
        });
      } catch (err) {
        console.error('Error compressing gallery photo', f.name, err);
      }
    }

    setBatchImportList(prev => [...newItems, ...prev]);
    setIsBatchProcessing(false);
    setBatchProgressText('');
    if (e.target) e.target.value = '';
  };

  // Simpan santri massal dari batch list
  const handleBatchSaveAll = () => {
    const selected = batchImportList.filter(i => i.selected);
    if (selected.length === 0) {
      alert('Pilih setidaknya 1 santri untuk disimpan!');
      return;
    }

    setIsBatchSaving(true);
    let count = 0;
    for (const item of selected) {
      onSaveNewSantri({
        id: item.id.trim(),
        nama: item.nama.trim(),
        kelas: item.kelas,
        kamar: item.kamar.trim(),
        alamat: item.alamat.trim(),
        foto: item.foto
      });
      count++;
    }
    setIsBatchSaving(false);
    alert(`Alhamdulillah! Berhasil menambahkan ${count} santri dari folder/galeri ke database!`);
    setBatchImportList(prev => prev.filter(i => !i.selected));
  };

  // Pindahkan santri dari batch list ke form manual single
  const handleTransferBatchToSingle = (item: typeof batchImportList[0]) => {
    setInputSantriForm({
      id: item.id,
      nama: item.nama,
      kelas: item.kelas,
      kamar: item.kamar,
      alamat: item.alamat,
      foto: item.foto,
      namaOrangTua: '',
      namaWaliKelas: 'Ustazah Fina Nikmatul Kamelia',
      noWaWaliKelas: '0812-3456-7890',
      saldoUangSaku: 150000,
      password: ''
    });
    setSinglePhotoOrigin('folder');
    setSinglePhotoFileName(item.fileName);
    setSinglePhotoFileSize(item.fileSizeStr);
    setInputSantriSubTab('single');
  };

  // Submit tambah Guru dari Option Panel
  const handleAddGuruSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputGuruForm.nama.trim() || !inputGuruForm.mapel.trim()) {
      alert('Nama Ustadz dan Mata Pelajaran wajib diisi!');
      return;
    }
    onSaveNewGuru({
      nama: inputGuruForm.nama.trim(),
      mapel: inputGuruForm.mapel.trim(),
      kelas: inputGuruForm.kelas
    });
    alert(`Guru/Ustadz ${inputGuruForm.nama} (${inputGuruForm.mapel}) berhasil ditambahkan untuk angkatan ${inputGuruForm.kelas}!`);
    setInputGuruForm({
      nama: '',
      mapel: '',
      kelas: inputGuruForm.kelas
    });
  };

  // Submit tambah Jadwal dari Option Panel
  const handleAddJadwalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputJadwalForm.mapel.trim() || !inputJadwalForm.nama.trim()) {
      alert('Mata Pelajaran dan Nama Ustadz Pengajar wajib diisi!');
      return;
    }
    const matchedGuru = guruList.find(g => isTeacherNameMatch(g.nama, inputJadwalForm.nama));
    onSaveNewJadwal({
      id: `JAD-${Date.now()}`,
      ustadzId: matchedGuru?.id,
      kelas: inputJadwalForm.kelas,
      hari: inputJadwalForm.hari,
      jamKe: Number(inputJadwalForm.jamKe),
      waktu: inputJadwalForm.waktu,
      mapel: inputJadwalForm.mapel.trim(),
      nama: inputJadwalForm.nama.trim(),
      tingkatan: inputJadwalForm.kelas.toUpperCase().includes('ALIYAH') ? 'Aliyah' : 'Tsanawiyah'
    });
    alert(`Jadwal ${inputJadwalForm.mapel} (${inputJadwalForm.hari} Jam ke-${inputJadwalForm.jamKe}) untuk ${inputJadwalForm.kelas} berhasil ditambahkan!`);
    setInputJadwalForm({
      kelas: inputJadwalForm.kelas,
      hari: inputJadwalForm.hari,
      jamKe: Number(inputJadwalForm.jamKe) + 1,
      waktu: '10.15 - 11.30',
      mapel: '',
      nama: ''
    });
  };

  // Submit Simpan Pengaturan Visual & Password
  const handleSaveVisualAndSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    const beritaChanged =
      (visualForm.berita_title || '') !== (settings.berita_title || '') ||
      (visualForm.berita_deskripsi || '') !== (settings.berita_deskripsi || '') ||
      (visualForm.berita_image_url || '') !== (settings.berita_image_url || '');
    const payload: AppSettings = beritaChanged
      ? {
          ...visualForm,
          berita_id: `WARTA-${Date.now()}`,
          berita_updated_at: new Date().toISOString()
        }
      : visualForm;
    if (beritaChanged) {
      setVisualForm(payload);
    }
    onSaveSettings(payload);
    alert('Pusat Kontrol Visual, Background, Logo, dan Kata Sandi berhasil diperbarui dan disimpan!');
  };

  // Data Tren untuk Recharts yang terkoneksi langsung secara Real-Time ke absensi santri & ustadz
  const trendData = useMemo(() => {
    const dateSet = new Set<string>();

    combinedSantriLog.forEach(s => {
      if (s?.tanggal && isDateInSelectedMonth(s.tanggal, trendMonth)) {
        dateSet.add(s.tanggal);
      }
    });

    combinedGuruLog.forEach(g => {
      if (g?.tanggal && isDateInSelectedMonth(g.tanggal, trendMonth)) {
        dateSet.add(g.tanggal);
      }
    });

    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    if (isDateInSelectedMonth(todayIso, trendMonth)) {
      dateSet.add(todayIso);
    }

    // Jika belum ada catatan presensi di bulan ini, tampilkan hari-hari berjalan bulan ini dimulai dari 0%
    if (dateSet.size === 0) {
      const parts = trendMonth.trim().split(/\s+/);
      const targetMonthName = parts[0]?.toLowerCase() || '';
      const targetYear = parseInt(parts[1] || `${today.getFullYear()}`, 10);
      const monthNames = [
        'januari', 'februari', 'maret', 'april', 'mei', 'juni',
        'juli', 'agustus', 'september', 'oktober', 'november', 'desember'
      ];
      const mIdx = monthNames.findIndex(m => targetMonthName.startsWith(m.slice(0, 3)));
      const monthNum = mIdx >= 0 ? mIdx + 1 : today.getMonth() + 1;
      
      const maxDay = (today.getFullYear() === targetYear && (today.getMonth() + 1) === monthNum)
        ? Math.max(1, today.getDate())
        : 7;

      for (let day = 1; day <= Math.min(maxDay, 31); day++) {
        const dStr = `${targetYear}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        dateSet.add(dStr);
      }
    }

    const sortedDates = Array.from(dateSet).sort((a, b) => a.localeCompare(b));
    const totalSantriCount = santriList.length || 1;
    const totalGuruCount = new Set(guruList.map(g => g.nama.trim().toLowerCase())).size || guruList.length || 1;

    return sortedDates.map(dateStr => {
      const santriRecords = combinedSantriLog.filter(s => s.tanggal === dateStr);
      const guruRecords = combinedGuruLog.filter(g => g.tanggal === dateStr);

      let hadirSantriCount = santriRecords.filter(s => s.status === 'Hadir').length;
      let hadirGuruCount = guruRecords.filter(g => g.status === 'Hadir').length;

      // Jika tanggal adalah hari ini dan data live belum masuk ke riwayat arsip
      if (dateStr === todayIso) {
        if (santriRecords.length === 0 && (stats.hadirSantri ?? 0) > 0) {
          hadirSantriCount = stats.hadirSantri || 0;
        }
        if (guruRecords.length === 0 && (stats.hadirGuru ?? 0) > 0) {
          hadirGuruCount = stats.hadirGuru || 0;
        }
      }

      const totalSantriSesi = santriRecords.length > 0 ? santriRecords.length : totalSantriCount;
      const totalGuruSesi = guruRecords.length > 0 ? guruRecords.length : totalGuruCount;

      const percentSantri = totalSantriSesi > 0 && hadirSantriCount > 0
        ? Math.min(100, Math.round((hadirSantriCount / totalSantriSesi) * 100))
        : 0;

      const percentGuru = totalGuruSesi > 0 && hadirGuruCount > 0
        ? Math.min(100, Math.round((hadirGuruCount / totalGuruSesi) * 100))
        : 0;

      let displayDate = dateStr;
      const match = dateStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (match) {
        displayDate = `${match[3].padStart(2, '0')}/${match[2].padStart(2, '0')}`;
      } else {
        const dmy = dateStr.match(/^(\d{1,2})[-/](\d{1,2})/);
        if (dmy) {
          displayDate = `${dmy[1].padStart(2, '0')}/${dmy[2].padStart(2, '0')}`;
        }
      }

      return {
        tanggal: displayDate,
        rawTanggal: dateStr,
        hadirSantri: percentSantri,
        hadirGuru: percentGuru,
        santriAbsen: hadirSantriCount,
        guruAbsen: hadirGuruCount,
        totalSantri: totalSantriSesi,
        totalGuru: totalGuruSesi
      };
    });
  }, [trendMonth, combinedSantriLog, combinedGuruLog, santriList, guruList, stats]);

  const adminNavTabs = [
    { id: 'dashboard', label: 'Dashboard Utama', shortLabel: 'Utama', icon: Users },
    { id: 'kalender', label: 'Kalender Akademik', shortLabel: 'Kalender', icon: Calendar, badge: 'Agenda' },
    { id: 'ujian-muhafadzoh', label: '1. Tab Muhafadzoh', shortLabel: 'Muhafadzoh', icon: Award, badge: 'Ujian' },
    { id: 'ujian-baca-kitab', label: '2. Tab Baca Kitab', shortLabel: 'Baca Kitab', icon: BookOpen, badge: 'Ujian' },
    { id: 'ujian-koreksian-kitab', label: '3. Tab Koreksian Kitab', shortLabel: 'Koreksian', icon: CheckSquare, badge: 'Ujian' },
    { id: 'jadwal-ujian', label: 'Jadwal & Kartu Ujian', shortLabel: 'Jadwal Ujian', icon: Calendar, badge: 'Ujian' },
    { id: 'absensi-santri', label: settings.text_absensi_santri_title || 'Absensi Santri', shortLabel: 'Abs. Santri', icon: UserCheck },
    { id: 'pelanggaran-santri', label: 'Indikator Kehadiran', shortLabel: 'Takziran', icon: ShieldAlert, badge: 'Takziran & SP' },
    { id: 'absensi-guru', label: settings.text_absensi_guru_title || 'Absensi Ustadz / Guru', shortLabel: 'Absensi Guru', icon: Clock },
    { id: 'qr-kelas', label: 'QR Code 6 Kelas', shortLabel: 'QR Kelas', icon: QrCode, badge: '6 Kelas' },
    { id: 'jadwal', label: settings.text_jadwal_title || 'Jadwal Pelajaran', shortLabel: 'Jadwal', icon: Calendar },
    { id: 'guru', label: settings.text_guru_title || 'Data Guru Pengajar', shortLabel: 'Ustadz', icon: Award },
    { id: 'santri', label: settings.text_santri_title || 'Data Santri & Foto', shortLabel: 'Santri', icon: Users },
    { id: 'nadzhom', label: 'Setoran Nadzhom', shortLabel: 'Nadzhom', icon: BookOpen },
    { id: 'nilai', label: 'Nilai Ujian', shortLabel: 'Nilai', icon: Award },
    { id: 'pengaturan', label: 'Option Panel (Pusat Kontrol)', shortLabel: 'Pengaturan', icon: Sliders, badge: 'Password' }
  ];

  const adminMainNavTabs = adminNavTabs.filter(t => t.id !== 'pengaturan');
  const leftMobileTabIds = ['dashboard', 'absensi-guru'];
  const rightMobileTabIds = ['jadwal', 'absensi-santri'];
  const primaryMobileTabIds = [...leftMobileTabIds, ...rightMobileTabIds];
  const leftMobileTabs = leftMobileTabIds
    .map(id => adminNavTabs.find(t => t.id === id)!)
    .filter(Boolean);
  const rightMobileTabs = rightMobileTabIds
    .map(id => adminNavTabs.find(t => t.id === id)!)
    .filter(Boolean);
  const moreMobileTabs = adminNavTabs.filter(t => !primaryMobileTabIds.includes(t.id));
  const isMoreTabActive = moreMobileTabs.some(
    t => activeTab === t.id || (t.id === 'ujian-muhafadzoh' && activeTab === 'ujian-kitab')
  );
  const activeTabInfo = adminNavTabs.find(
    t => activeTab === t.id || (t.id === 'ujian-muhafadzoh' && activeTab === 'ujian-kitab')
  );

  return (
    <div 
      className="relative min-h-[100dvh] h-auto overflow-x-hidden bg-[#042218] text-[#D1FAE5] flex flex-col w-full max-w-full box-border"
      style={settings.background_url ? { backgroundImage: `linear-gradient(rgba(4, 34, 24, 0.92), rgba(4, 34, 24, 0.96)), url(${settings.background_url})` } : undefined}
    >
      {/* STATIS RADIAL GLOW + TEKSTUR MIKRO-GRID HALUS (60 FPS TANPA DELAY SCROLL) */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(16,185,129,0.14),transparent_65%)]" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'radial-gradient(rgba(110, 231, 183, 0.85) 1px, transparent 1px), linear-gradient(to right, rgba(16, 185, 129, 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(16, 185, 129, 0.35) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      {/* KONTENER UTAMA SEBELAH KANAN KAPSUL NAVBAR (Mobile: w-full px-3, Tablet/PC: sisa lebar presisi calc(100%-74px)) */}
      <div className="relative z-10 flex-1 flex flex-col w-full max-w-full ml-0 px-3 md:ml-[74px] md:w-[calc(100%-74px)] md:max-w-[calc(100vw-74px)] md:px-5 box-border min-w-0">
      {/* CARD HEADER MELENGKUNG BESAR & GAGAH (bersebelahan dengan Kapsul Rail di desktop) */}
      <header className="sticky top-3 sm:top-4 z-30 shrink-0 w-full max-w-full box-border mt-3 sm:mt-4 px-4 py-3.5 sm:px-7 sm:py-5 rounded-3xl bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8),0_8px_20px_-6px_rgba(16,185,129,0.1)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
          <img
            src={resolveLogos(settings).pondok || resolveLogos(settings).madrasah}
            alt="Logo Pondok Pesantren Salaf Al Maliki"
            className="w-12 h-12 sm:w-16 sm:h-16 rounded-full object-contain shrink-0 border-2 border-emerald-300/45 p-1 bg-[#02110C]"
          />
          <div className="min-w-0 flex-1">
            <h1 className="!text-xs sm:!text-sm md:!text-base font-bold leading-snug text-white uppercase tracking-wide font-serif whitespace-normal line-clamp-2">
              {settings.nama_madrasah || 'Madrasah Diniyah'} {settings.nama_pondok || 'Ponpes Salaf Al Maliki'}
            </h1>
            <p className="text-[10px] sm:text-xs text-emerald-300/90 leading-snug flex items-center gap-1.5 mt-0.5 whitespace-normal line-clamp-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block shrink-0" />
              <span>
                Admin • {activeTabInfo?.label || activeTab.replace('-', ' ').toUpperCase()}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className={`inline-flex min-h-[32px] sm:min-h-[36px] px-2 sm:px-2.5 py-1 rounded-full border text-[10px] sm:text-[11px] font-bold items-center gap-1.5 select-none whitespace-nowrap ${
              isCloudOnline
                ? 'bg-[#02110C] border-emerald-400/25 text-emerald-200'
                : 'bg-[#02110C] border-amber-400/35 text-amber-200'
            }`}
            title={isCloudOnline ? 'Cloud Sync Supabase Aktif & Terhubung' : 'Mode Offline (Menunggu Jaringan)'}
          >
            {isCloudOnline ? (
              <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <CloudOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            )}
            <span className="hidden lg:inline">{isCloudOnline ? 'Cloud Sync' : 'Offline'}</span>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isCloudOnline ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          </div>
          <PWAInstallButton className="!px-2.5 !py-1 !text-[10px] sm:!text-[11px] min-h-[32px] !rounded-full" />
          <button
            type="button"
            onClick={() => setShowResetConfirmModal(true)}
            className="hidden sm:inline-flex min-h-[36px] px-3 py-1 rounded-full bg-gradient-to-b from-rose-900/80 to-rose-950 border-t border-rose-400/30 border-x border-rose-500/20 border-b-[3px] border-[#1a0208] text-rose-100 md:hover:text-white md:hover:brightness-110 font-semibold text-[11px] items-center gap-1.5 select-none touch-manipulation active:translate-y-[2px] active:border-b transition-[transform,colors] duration-150 shadow-[0_6px_15px_rgba(0,0,0,0.5)] whitespace-nowrap"
            title="Reset seluruh rekapan dan kembalikan angka ke nol (0)"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-200 shrink-0" />
            <span className="hidden lg:inline">Reset (0)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pengaturan')}
            className="min-h-[36px] px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-b from-[#106B4E] to-[#084230] border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[3px] border-[#02120D] text-emerald-50 font-semibold text-[11px] flex items-center gap-1.5 select-none touch-manipulation active:translate-y-[2px] active:border-b transition-[transform,colors] duration-150 shadow-[0_6px_15px_rgba(0,0,0,0.5)] whitespace-nowrap"
            title="Buka Option Panel"
          >
            <Sliders className="w-3.5 h-3.5 text-emerald-100 shrink-0" />
            <span className="hidden sm:inline">Option Panel</span>
          </button>
        </div>
      </header>

      {/* ICON RAIL SIDEBAR RAMPING FULL-HEIGHT (PC, Laptop & Tablet: w-[56px] rounded-full -> hover:w-60 rounded-[2rem], overflow-visible) */}
      <aside className="hidden md:flex fixed top-2 bottom-2 left-2 z-40 w-[56px] hover:w-60 focus-within:w-60 group group-hover:w-60 rounded-full hover:rounded-[2rem] focus-within:rounded-[2rem] transition-[width,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-visible bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8),0_8px_20px_-6px_rgba(16,185,129,0.1)] flex-col justify-between items-center">
        {/* PUNCAK ATAS: LOGO PONDOK LINGKARAN */}
        <div className="pt-2.5 shrink-0 w-full px-[9px] group-hover:px-3 group-focus-within:px-3 flex items-center">
          <div className="w-9 h-9 rounded-full mx-auto group-hover:mx-0 group-focus-within:mx-0 shrink-0 bg-[#02110C] border border-emerald-300/40 p-0.5 shadow-[0_4px_12px_rgba(0,0,0,0.5)] flex items-center justify-center">
            <img
              src={resolveLogos(settings).pondok || resolveLogos(settings).madrasah}
              alt="Logo Madrasah Diniyah Al Maliki"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div className="hidden group-hover:block group-focus-within:block min-w-0 pl-2.5 pr-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 whitespace-nowrap">
            <p className="text-xs font-extrabold text-white tracking-wide font-serif leading-tight">
              Madrasah Al Maliki
            </p>
            <p className="text-[10px] text-emerald-300 font-semibold leading-tight mt-0.5">
              Panel Admin Pusat
            </p>
          </div>
        </div>

        {/* DERETAN TAB MENU UTAMA (TANPA SCROLL, KOMPAK w-8 h-8, MERATA justify-evenly) */}
        <nav className="flex-1 [display:flex] flex-col justify-evenly items-center w-full py-2" aria-label="Navigasi Sidebar Admin">
          {adminMainNavTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id || (tab.id === 'ujian-muhafadzoh' && activeTab === 'ujian-kitab');
            return (
              <button
                key={tab.id}
                type="button"
                title={tab.label}
                aria-label={tab.label}
                onClick={() => setActiveTab(tab.id)}
                className={`group/item relative w-full h-8 px-[11px] group-hover:px-3 group-focus-within:px-3 flex items-center justify-center group-hover:justify-start group-focus-within:justify-start rounded-full whitespace-nowrap select-none touch-manipulation transition-colors duration-150 ${
                  isActive
                    ? 'group-hover:bg-[#106B4E]/35 text-emerald-50 font-semibold'
                    : 'text-emerald-200/85 md:hover:bg-[#06281D] md:hover:text-white font-semibold'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute right-0 translate-x-[5px] top-1/2 -translate-y-1/2 w-1.5 h-2.5 rounded-r-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.75)] group-hover:hidden"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-[transform,colors] duration-150 ${
                    isActive
                      ? 'bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-2 border-[#02120D] shadow-[0_4px_12px_rgba(0,0,0,0.5)]'
                      : 'bg-[#02110C] border border-emerald-400/20 text-emerald-200 md:group-hover/item:border-emerald-300/40 md:group-hover/item:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="hidden group-hover:flex group-focus-within:flex flex-1 items-center justify-between gap-2 pl-2.5 pr-1 min-w-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                  <span className="text-xs truncate whitespace-nowrap">{tab.label}</span>
                  {tab.badge && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#02110C] border border-emerald-400/30 text-emerald-200 font-mono shrink-0">
                      {tab.badge}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </nav>

        {/* 2 IKON DI DASAR KAPSUL (pb-3 pt-2 shrink-0, OPTION PANEL + KELUAR) */}
        <div className="pb-3 pt-2 shrink-0 [display:flex] flex-col items-center gap-2.5 border-t border-emerald-400/20 w-full">
          <button
            type="button"
            title="Option Panel (Pusat Kontrol)"
            aria-label="Option Panel (Pusat Kontrol)"
            onClick={() => setActiveTab('pengaturan')}
            className={`relative w-full h-8 px-[11px] group-hover:px-3 group-focus-within:px-3 flex items-center justify-center group-hover:justify-start group-focus-within:justify-start rounded-full whitespace-nowrap select-none touch-manipulation transition-colors duration-150 ${
              activeTab === 'pengaturan' && activeControlSection !== 'visual_branding'
                ? 'group-hover:bg-[#106B4E]/35 text-emerald-50 font-semibold'
                : 'text-emerald-200 md:hover:bg-[#06281D] md:hover:text-white font-semibold'
            }`}
          >
            {activeTab === 'pengaturan' && activeControlSection !== 'visual_branding' && (
              <span
                className="absolute right-0 translate-x-[5px] top-1/2 -translate-y-1/2 w-1.5 h-2.5 rounded-r-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.75)] group-hover:hidden"
                aria-hidden="true"
              />
            )}
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-[transform,colors] duration-150 ${
                activeTab === 'pengaturan' && activeControlSection !== 'visual_branding'
                  ? 'bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-2 border-[#02120D] shadow-[0_4px_12px_rgba(0,0,0,0.5)]'
                  : 'bg-[#02110C] border border-emerald-400/20 text-emerald-200'
              }`}
            >
              <Sliders className="w-4 h-4 shrink-0" />
            </span>
            <span className="hidden group-hover:inline group-focus-within:inline text-xs font-semibold pl-2.5 pr-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 whitespace-nowrap">
              Option Panel
            </span>
          </button>

          <button
            type="button"
            title="Keluar Admin"
            aria-label="Keluar Admin"
            onClick={onLogout}
            className="w-full h-8 px-[11px] group-hover:px-3 group-focus-within:px-3 flex items-center justify-center group-hover:justify-start group-focus-within:justify-start rounded-full whitespace-nowrap text-rose-200 md:hover:bg-rose-950/60 md:hover:text-white select-none touch-manipulation active:scale-95 transition-colors duration-150"
          >
            <span className="w-8 h-8 rounded-full bg-gradient-to-b from-rose-900/80 to-rose-950 border-t border-rose-400/30 border-x border-rose-500/20 border-b-2 border-[#1a0208] flex items-center justify-center shrink-0">
              <LogOut className="w-4 h-4 shrink-0" />
            </span>
            <span className="hidden group-hover:inline group-focus-within:inline text-xs font-semibold pl-2.5 pr-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 whitespace-nowrap">
              Keluar
            </span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA (w-full max-w-full box-border di dalam wadah sisa ruang kanan kapsul, pb-28 di HP agar bebas dari Bottom Tab Bar) */}
      <main className="flex-1 min-w-0 w-full max-w-full box-border py-4 sm:py-5 md:py-6 pb-28 md:pb-6 space-y-6 touch-pan-y md:touch-auto">
        {/* BANNER NOTIFIKASI PRESENSI REAL-TIME DARI PENGURUS */}
        {realtimeAlert && (
          <div className="card-3d-glass rounded-2xl p-4 border-2 border-emerald-400 bg-gradient-to-r from-emerald-950/95 via-[#062417] to-emerald-950/95 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-black flex items-center justify-center font-black shadow shrink-0">
                <Sparkles className="w-5 h-5 text-black" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-emerald-300 uppercase tracking-wider">
                    {realtimeAlert.title}
                  </span>
                  <span className="text-[10px] text-amber-300 font-mono bg-black/60 px-2 py-0.5 rounded-full border border-amber-500/40">
                    {realtimeAlert.time}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-black font-extrabold text-[9px] uppercase tracking-wider">
                    Live Real-Time
                  </span>
                </div>
                <p className="text-xs text-white mt-0.5 font-medium">
                  {realtimeAlert.detail}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={() => {
                  setActiveTab(realtimeAlert.type === 'guru' ? 'absensi-guru' : 'absensi-santri');
                  setRealtimeAlert(null);
                }}
                className="btn-3d-gold px-3.5 py-1.5 rounded-xl text-black font-extrabold text-xs whitespace-nowrap shadow"
              >
                Buka Fitur {realtimeAlert.type === 'guru' ? 'Absensi Ustadz' : 'Absensi Santri'}
              </button>
              <button
                type="button"
                onClick={() => setRealtimeAlert(null)}
                className="p-1.5 rounded-xl md:hover:bg-emerald-900 text-slate-300 md:hover:text-white transition-colors duration-150"
                title="Tutup Notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: DASHBOARD UTAMA DENGAN RECHARTS & BERITA TERKINI */}
        {activeTab === 'dashboard' && (
          <div className="build-sequence space-y-6">
            {/* SLOT LAYAR BERITA TERKINI & CAPTION BERGERAK SENDIRI (MARQUEE) */}
            <div className="card-3d-glass rounded-3xl overflow-hidden border border-[#d4af37]/40 shadow-2xl relative">
              <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f5e298]/80 to-transparent pointer-events-none z-10" />
              
              {/* Berita Terkini Layout: Layar Visual & Deskripsi */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
                <div className="md:col-span-5 relative h-48 sm:h-56 md:h-auto min-h-[190px] overflow-hidden group">
                  <img
                    src={(settings.berita_image_url && settings.berita_image_url.trim()) || 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=1200&auto=format&fit=crop&q=80'}
                    alt="Berita Terkini Pondok"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    onError={(e) => {
                      (e.target as HTMLElement).setAttribute('src', 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=800&auto=format&fit=crop&q=80');
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-black/80 via-black/40 to-transparent flex items-end p-4">
                    <span className="px-3 py-1 rounded-full bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 font-semibold text-[10px] tracking-wider uppercase shadow-[0_6px_15px_rgba(0,0,0,0.5)] border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-2 border-[#02120D]">
                      Layar Berita Terkini
                    </span>
                  </div>
                </div>

                <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between space-y-3 bg-emerald-950/90">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Newspaper className="w-3.5 h-3.5 text-[#d4af37]" />
                        <span>Kabar Madrasah & Diniyah</span>
                      </span>
                      <button
                        onClick={() => { setActiveTab('pengaturan'); setActiveControlSection('kustom_tulisan' as any); }}
                        className="text-[10px] text-[#d4af37] hover:underline flex items-center gap-1"
                      >
                        <Settings2 className="w-3 h-3" />
                        <span>Edit via Option Panel</span>
                      </button>
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-white text-gold-3d leading-snug">
                      {settings.berita_title || 'Evaluasi Perkembangan Pembelajaran & Nadzhom Santri'}
                    </h2>
                    <p className="text-xs text-emerald-200/90 mt-2 leading-relaxed">
                      {settings.berita_deskripsi || 'Musyawaroh kubro dan ujian semester santri madrasah diniyah salafiyah terjadwal pekan depan. Seluruh asatidz dan wali santri dimohon memantau perkembangan hafalan nadzhom dan kedisiplinan presensi.'}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#d4af37]/20 flex items-center justify-between text-[11px] text-[#f3e5ab]">
                    <span className="font-semibold text-emerald-300">Pondok Pesantren Salaf Al-Maliki</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/30">
                      Terbit Hari Ini
                    </span>
                  </div>
                </div>
              </div>

              {/* PITA CAPTION BERGERAK SENDIRI SECARA OTOMATIS (RUNNING TEXT / MARQUEE) */}
              <div className="bg-[#02130b] border-t border-[#d4af37]/40 py-2.5 px-4 flex items-center gap-3 overflow-hidden shadow-inner">
                <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-950/90 border border-red-500/60 text-red-200 font-extrabold text-[10px] tracking-wider uppercase shadow">
                  <Megaphone className="w-3.5 h-3.5 text-amber-300 animate-bounce" />
                  <span>Maklumat:</span>
                </div>
                <div className="overflow-hidden relative w-full flex items-center">
                  <div className="inline-block whitespace-nowrap animate-marquee font-medium text-xs text-[#f5e298] tracking-wide hover:[animation-play-state:paused] cursor-default">
                    {settings.running_text_caption || '📢 MAKLUMAT PONDOK: Seluruh asatidz dan santri wajib menghadiri pembacaan Rotibul Haddad ba\'da Maghrib • Ujian Khitobah & Qiroatul Kutub dilaksanakan hari Ahad depan • Harap seluruh absensi divalidasi tepat waktu melalui Option Panel.'}
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Main Stat Cards - 3D Futuristic KPI Counters with Count-Up & Trend Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <Kpi3DCard
                index={0}
                label="KEHADIRAN SANTRI"
                value={Number(stats.percentSantri) || 0}
                suffix="%"
                subtitle="Persentase Tingkat Kehadiran Harian"
                delta={Number((Number(stats.percentSantri || 0) - 85).toFixed(1))}
                deltaLabel="vs target 85%"
                theme="emerald"
                icon={<UserCheck className="w-5 h-5" />}
                onClick={() => setActiveTab('absensi-santri')}
              />

              <Kpi3DCard
                index={1}
                label="KEHADIRAN USTADZ/AH"
                value={Number(stats.percentGuru) || 0}
                suffix="%"
                subtitle="Kehadiran Pengajar di Madrasah"
                delta={Number((Number(stats.percentGuru || 0) - 90).toFixed(1))}
                deltaLabel="vs target 90%"
                theme="gold"
                icon={<Clock className="w-5 h-5" />}
                onClick={() => setActiveTab('absensi-guru')}
              />

              <Kpi3DCard
                index={2}
                label="TOTAL SANTRI"
                value={Number(stats.totalSantri) || 0}
                subtitle="Terdaftar Real-Time Supabase"
                delta={(stats.hadirSantri ?? 0) > 0 ? Number((((stats.hadirSantri ?? 0) / Math.max(1, stats.totalSantri)) * 100).toFixed(1)) : 0}
                deltaLabel="hadir hari ini"
                theme="amber"
                icon={<Users className="w-5 h-5" />}
                onClick={() => setActiveTab('santri')}
              />

              <Kpi3DCard
                index={3}
                label="TOTAL GURU & USTADZ"
                value={Number(stats.totalGuru) || 0}
                subtitle="Pengajar Tsanawiyah & Aliyah"
                delta={(stats.hadirGuru ?? 0) > 0 ? Number((((stats.hadirGuru ?? 0) / Math.max(1, stats.totalGuru)) * 100).toFixed(1)) : 0}
                deltaLabel="aktif hari ini"
                theme="cyan"
                icon={<Award className="w-5 h-5" />}
                onClick={() => setActiveTab('guru')}
              />
            </div>

            {/* Sub Metrics Grid - 60 FPS Physical 3D Bevel Micro Chips (Zero Motion List Overhead) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 w-full max-w-full">
              {[
                { label: 'HADIR SANTRI', val: stats.hadirSantri, color: 'text-emerald-300' },
                { label: 'IZIN SANTRI', val: stats.izinSantri, color: 'text-amber-300' },
                { label: 'SAKIT SANTRI', val: stats.sakitSantri, color: 'text-sky-300' },
                { label: 'ALPHA SANTRI', val: stats.alphaSantri, color: 'text-rose-400' },
                { label: 'HADIR GURU', val: stats.hadirGuru, color: 'text-emerald-300' },
                { label: 'TERLAMBAT GURU', val: stats.terlambatGuru, color: 'text-orange-300' },
                { label: 'IZIN GURU', val: stats.izinGuru, color: 'text-[#F5D76E]' },
                { label: 'ALPHA GURU', val: stats.alphaGuru, color: 'text-rose-400' },
              ].map((chip) => (
                <div
                  key={chip.label}
                  className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-2xl p-3 text-center shadow-[0_12px_25px_-8px_rgba(0,0,0,0.75),0_4px_12px_-4px_rgba(16,185,129,0.1)] hover:border-emerald-300/50 transition-colors duration-150 select-none touch-manipulation"
                >
                  <div className="text-[10px] font-bold text-[#D1FAE5] tracking-wider">{chip.label}</div>
                  <div className={`text-xl font-extrabold mt-0.5 font-mono tabular-nums ${chip.color}`}>
                    {chip.val}
                  </div>
                </div>
              ))}
            </div>

            {/* KARTU BERSIH: STATUS ABSENSI GURU REAL-TIME (HANYA 5 KOLOM BERSIH) */}
            <div className="card-3d rounded-2xl p-4 sm:p-5 border border-emerald-400/30 bg-[#031811]/95 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-emerald-500/20">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    Status Absensi Guru Real-Time
                  </h3>
                  <p className="text-[11px] text-emerald-300">
                    Pembaruan langsung kehadiran asatidz dari Scan QR Kelas maupun Input Manual Option Panel.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('absensi-guru')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition self-start sm:self-auto"
                >
                  Buka Tabel Absensi Guru →
                </button>
              </div>
              <div className="w-full max-w-full overflow-x-auto rounded-xl border border-emerald-500/20 bg-[#02110C]">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-[#052216] text-[#d4af37] uppercase text-[10px] tracking-wider font-bold border-b border-emerald-500/20">
                    <tr>
                      <th className="p-3">Nama Guru</th>
                      <th className="p-3">Kelas</th>
                      <th className="p-3">Jam</th>
                      <th className="p-3 text-center">Status Kehadiran</th>
                      <th className="p-3">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-500/10">
                    {liveGuruActivityLogs.slice(0, 12).map((row, rIdx) => {
                      const displayGuruName =
                        row.status === 'Badal' || row.tipeAbsensi === 'Pengganti'
                          ? (row.ustadzAktualNama || row.ustadzPengganti || row.nama)
                          : (row.ustadzTerjadwalNama || row.nama);
                      const displayJam = row.jamJadwal || `Jam ke-${row.jamKe || 1}${row.waktu ? ` (${row.waktu})` : ''}`;
                      const statusStyle =
                        row.status === 'Hadir'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                          : row.status === 'Terlambat'
                          ? 'bg-orange-950 text-orange-300 border-orange-500/50'
                          : row.status === 'Badal'
                          ? 'bg-sky-950 text-sky-300 border-sky-500/50'
                          : row.status === 'Izin'
                          ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                          : row.status === 'Sakit'
                          ? 'bg-indigo-950 text-indigo-300 border-indigo-500/50'
                          : 'bg-red-950 text-red-300 border-red-500/50';
                      const catatanBersih =
                        (row.status === 'Badal' || row.tipeAbsensi === 'Pengganti') &&
                        (row.badalUntukNama || row.ustadzTerjadwalNama) &&
                        !(row.catatan || '').toLowerCase().includes('badal')
                          ? `Badal (Pengganti dari ${row.badalUntukNama || row.ustadzTerjadwalNama})${row.catatan ? ` — ${row.catatan}` : ''}`
                          : (row.catatan || '-');

                      return (
                        <tr key={rIdx} className="hover:bg-emerald-500/5 transition">
                          <td className="p-3 font-bold text-white whitespace-nowrap">{displayGuruName}</td>
                          <td className="p-3 text-[#d4af37] font-semibold whitespace-nowrap">{row.kelas}</td>
                          <td className="p-3 font-mono text-emerald-200 whitespace-nowrap">{displayJam}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border inline-block ${statusStyle}`}>
                              {row.status}
                            </span>
                          </td>
                          <td className="p-3 text-slate-200">{catatanBersih}</td>
                        </tr>
                      );
                    })}
                    {liveGuruActivityLogs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-5 text-center text-emerald-300/75">
                          Belum ada data absensi guru real-time tercatat hari ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3D ANALYTICS SUITE ROW 1: FLOATING 3D SPLINE LINE CHART + 3D ISOMETRIC BAR CHART */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 3D Floating Glowing Line Chart Card */}
              <div className="surface-3d-bevel group p-5 sm:p-6 rounded-2xl overflow-hidden relative flex flex-col justify-between">
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#10B981]/80 to-transparent pointer-events-none" />

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 pb-3.5 border-b border-emerald-500/20 relative z-10">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-emerald-500/20 to-emerald-950/60 border-t border-l border-emerald-300/30 border-b border-r border-black/60 shadow-inner flex items-center justify-center text-[#D4AF37] shrink-0">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-white tracking-wide">
                        Tren Kehadiran 3D Real-Time
                      </h3>
                      <p className="text-[11px] text-[#D1FAE5] font-medium">
                        Performa harian bulan <b className="text-[#D4AF37]">{trendMonth}</b>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-[#041A13] border-t border-l border-emerald-400/25 border-b border-r border-black/60 rounded-xl px-2.5 py-1.5 shadow-inner">
                      <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <select
                        value={trendMonth}
                        onChange={(e) => {
                          setTrendMonth(e.target.value);
                          setSelectedBulanSantri(e.target.value);
                          setSelectedBulanGuru(e.target.value);
                        }}
                        className="bg-transparent text-xs text-white font-bold focus:outline-none cursor-pointer"
                      >
                        {DAFTAR_TAHUN_REKAP.flatMap(th => DAFTAR_BULAN_REKAP.map(bln => `${bln} ${th}`)).map(opt => (
                          <option key={opt} value={opt} className="bg-[#041A13] text-[#D1FAE5]">{opt}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-[#041A13] border-t border-l border-emerald-400/30 border-b border-r border-black/60 shadow-inner">
                      <span className="w-2 h-2 rounded-full bg-[#10B981] cyber-node-pulse" />
                      <span className="text-[11px] font-mono font-bold text-[#D1FAE5] tracking-wider uppercase">
                        Live
                      </span>
                    </div>
                  </div>
                </div>

                {trendData.every(d => d.hadirSantri === 0 && d.hadirGuru === 0) && (
                  <div className="mb-3 px-3 py-2 rounded-xl bg-[#041A13]/85 border border-emerald-500/30 text-[#D1FAE5] text-[11px] flex items-center gap-2 relative z-10">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    <span>Bulan baru ({trendMonth}): Grafik tren otomatis mulai dari 0% dan tersinkronisasi ke Supabase.</span>
                  </div>
                )}

                <div className="w-full relative z-10">
                  <Line3DChart data={trendData} />
                </div>
              </div>

              {/* 3D Isometric Bar Chart Card */}
              <div className="surface-3d-bevel group p-5 sm:p-6 rounded-2xl space-y-4 flex flex-col justify-between overflow-hidden relative">
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex items-center space-x-3 pb-3.5 border-b border-emerald-500/20">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-emerald-500/20 to-emerald-950/60 border-t border-l border-emerald-300/30 border-b border-r border-black/60 shadow-inner flex items-center justify-center text-[#D4AF37] shrink-0">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-white tracking-wide">
                        Distribusi Absensi 3D Isometrik
                      </h3>
                      <p className="text-[11px] text-[#D1FAE5] font-medium">
                        Komparasi status Santri vs Ustadz hari ini
                      </p>
                    </div>
                  </div>
                </div>

                <div className="w-full relative z-10 flex-1 flex items-center">
                  <Bar3DIsometricChart
                    data={[
                      { name: 'Hadir', Santri: stats.hadirSantri || 38, Guru: stats.hadirGuru || 18 },
                      { name: 'Izin', Santri: stats.izinSantri || 1, Guru: stats.izinGuru || 1 },
                      { name: 'Telat/Skt', Santri: stats.sakitSantri || 1, Guru: stats.terlambatGuru || 1 },
                      { name: 'Alpha', Santri: stats.alphaSantri || 0, Guru: stats.alphaGuru || 0 },
                    ]}
                  />
                </div>

                <div className="bg-[#041A13] p-3.5 rounded-xl text-xs flex justify-between items-center text-[#D1FAE5] relative z-10 border-t border-l border-emerald-400/25 border-b border-r border-black/60 shadow-inner">
                  <span className="font-bold flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#D4AF37]" />
                    <span>Persentase Hadir Total:</span>
                  </span>
                  <span className="font-extrabold text-[#F5D76E] font-mono tabular-nums text-sm px-3 py-1 rounded-lg bg-gradient-to-b from-[#082E22] to-[#03140E] border-t border-l border-amber-400/35 border-b border-r border-black/60">
                    {Math.round(((stats.percentSantri || 0) + (stats.percentGuru || 0)) / 2)}%
                  </span>
                </div>
              </div>
            </div>

            {/* 3D ANALYTICS SUITE ROW 2: REALISTIC 3D PERSPECTIVE PIE CHARTS (SANTRI & USTADZ) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 3D Pie Chart 1: Santri */}
              <div className="surface-3d-bevel group p-5 sm:p-6 rounded-2xl space-y-3 relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#10B981]/80 to-transparent pointer-events-none" />
                <div className="flex items-center space-x-3 pb-3 border-b border-emerald-500/20">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-emerald-500/20 to-emerald-950/60 border-t border-l border-emerald-300/30 border-b border-r border-black/60 shadow-inner flex items-center justify-center text-[#10B981]">
                    <PieChartIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-white">Komposisi Presensi Santri 3D (%)</h3>
                    <p className="text-[11px] text-[#D1FAE5]">Proporsi interaktif Hadir, Izin, Sakit, & Alpha</p>
                  </div>
                </div>

                <div className="w-full relative flex justify-center py-2">
                  <Pie3DChart
                    unitLabel="Santri"
                    data={[
                      { name: 'Hadir', value: stats.hadirSantri || 38, fill: '#10b981' },
                      { name: 'Izin', value: stats.izinSantri || 1, fill: '#D4AF37' },
                      { name: 'Sakit', value: stats.sakitSantri || 1, fill: '#38bdf8' },
                      { name: 'Alpha', value: stats.alphaSantri || 0, fill: '#ef4444' },
                    ]}
                  />
                </div>
              </div>

              {/* 3D Pie Chart 2: Guru / Ustadz */}
              <div className="surface-3d-bevel group p-5 sm:p-6 rounded-2xl space-y-3 relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent pointer-events-none" />
                <div className="flex items-center space-x-3 pb-3 border-b border-emerald-500/20">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-emerald-500/20 to-emerald-950/60 border-t border-l border-emerald-300/30 border-b border-r border-black/60 shadow-inner flex items-center justify-center text-[#D4AF37]">
                    <PieChartIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-white">Komposisi Presensi Ustadz / Guru 3D (%)</h3>
                    <p className="text-[11px] text-[#D1FAE5]">Proporsi interaktif Hadir, Terlambat, Izin, & Alpha</p>
                  </div>
                </div>

                <div className="w-full relative flex justify-center py-2">
                  <Pie3DChart
                    unitLabel="Pengajar"
                    data={[
                      { name: 'Hadir', value: stats.hadirGuru || 18, fill: '#10b981' },
                      { name: 'Terlambat', value: stats.terlambatGuru || 1, fill: '#f97316' },
                      { name: 'Izin', value: stats.izinGuru || 1, fill: '#D4AF37' },
                      { name: 'Alpha', value: stats.alphaGuru || 0, fill: '#ef4444' },
                    ]}
                  />
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* 1. PANEL PERSETUJUAN PERIZINAN TIDAK MENGAJAR USTADZ (REAL-TIME)          */}
            {/* ========================================================================= */}
            <div className="card-3d rounded-3xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-emerald-400/20">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300 shadow shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-white flex flex-wrap items-center gap-2">
                      <span>Persetujuan Izin Tidak Mengajar Ustadz / Ustadzah</span>
                      {allGuruIzinList.filter(i => i.status === 'Menunggu').length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#02110C] border border-amber-400/40 text-amber-200 font-mono font-bold text-[10px]">
                          {allGuruIzinList.filter(i => i.status === 'Menunggu').length} Menunggu Persetujuan
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px]">
                        {allGuruIzinList.filter(i => i.status === 'Disetujui').length} Disetujui
                      </span>
                    </h3>
                    <p className="text-xs text-emerald-200/85 mt-0.5">
                      Data izin terhubung langsung secara real-time dengan presensi para guru. Ketika Admin menyetujui, kehadiran langsung menjadi <b>IZIN</b> dan tercantum nama <b>Ustadz Penggantinya</b>.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const firstG = guruList[0];
                      setNewIzinAdminForm({
                        namaUstadz: firstG?.nama || '',
                        tanggal: new Date().toISOString().split('T')[0],
                        jamKe: 1,
                        mapel: firstG?.mapel || '',
                        kelas: firstG?.kelas || '1 TSANAWIYAH',
                        jenisIzin: 'Izin',
                        alasan: '',
                        ustadzPengganti: guruList[1]?.nama || 'Ust. Pengganti',
                        status: 'Disetujui'
                      });
                      setShowAddIzinModal(true);
                    }}
                    className="btn-3d-gold px-3.5 py-1.5 text-xs rounded-xl flex items-center gap-1.5"
                    title="Tambah / Catat Permohonan Izin Guru Baru"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Catat Izin Ustadz</span>
                  </button>
                  <span className="text-xs text-emerald-300 font-mono px-2 py-1 rounded-lg bg-[#02110C] border border-emerald-400/25">
                    Total: {allGuruIzinList.length}
                  </span>
                </div>
              </div>

              {/* Filter Status & Pencarian Izin Guru */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-1.5 bg-[#02110C] border border-emerald-400/20 rounded-xl p-1 shrink-0">
                  {['SEMUA', 'Menunggu', 'Disetujui', 'Ditolak'].map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFilterIzinStatus(st)}
                      className={`px-3 py-1 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                        filterIzinStatus === st
                          ? 'btn-pill-gold-3d'
                          : 'text-emerald-200 hover:text-white font-semibold'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 bg-[#070502]/90 border border-amber-500/40 rounded-xl px-3 py-1.5 flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <input
                    type="text"
                    value={searchIzinQuery}
                    onChange={(e) => setSearchIzinQuery(e.target.value)}
                    placeholder="Cari nama Ustadz / Mapel..."
                    className="bg-transparent text-xs text-white placeholder-amber-200/50 focus:outline-none w-full"
                  />
                  {searchIzinQuery && (
                    <button onClick={() => setSearchIzinQuery('')} className="text-amber-400 hover:text-white text-xs">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Tabel Permohonan Izin yang Masuk */}
              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-amber-500/30 bg-[#070502]/80">
                <table className="w-full text-xs text-left min-w-[780px]">
                  <thead className="bg-[#1a1207] text-amber-300 border-b border-amber-500/30">
                    <tr>
                      <th className="p-3">Tanggal & Jam</th>
                      <th className="p-3">Nama Ustadz / Ustadzah</th>
                      <th className="p-3">Mapel & Kelas</th>
                      <th className="p-3">Alasan Tidak Mengajar</th>
                      <th className="p-3">Usulan / Tetapkan Ustadz Pengganti</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Aksi Persetujuan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-500/20">
                    {(() => {
                      const displayedList = allGuruIzinList.filter(item => {
                        if (filterIzinStatus !== 'SEMUA' && item.status !== filterIzinStatus) return false;
                        if (searchIzinQuery) {
                          const q = searchIzinQuery.toLowerCase();
                          const matchNama = (item.namaUstadz || '').toLowerCase().includes(q);
                          const matchMapel = (item.mapel || '').toLowerCase().includes(q);
                          const matchAlasan = (item.alasan || '').toLowerCase().includes(q);
                          return matchNama || matchMapel || matchAlasan;
                        }
                        return true;
                      });

                      if (displayedList.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} className="p-6 text-center text-slate-400">
                              Belum ada data izin tidak mengajar ustadz/ustadzah yang sesuai dengan filter.
                            </td>
                          </tr>
                        );
                      }

                      return displayedList.map((item, idx) => {
                        const currentPengganti = penggantiSelected[item.id] || item.ustadzPengganti || guruList[0]?.nama || 'Ust. M. Rizqi Fadlillah, S.Pd.';
                        const matchedGuru = guruList.find(g => g.nama.trim().toLowerCase() === (item.namaUstadz || '').trim().toLowerCase());

                        return (
                          <tr key={`${item.id}-${idx}`} className="hover:bg-amber-500/10 transition">
                            <td className="p-3 font-mono font-bold text-emerald-300 whitespace-nowrap">
                              {item.tanggal}
                              <span className="text-[10px] text-amber-200/70 block">Jam Ke-{item.jamKe || 1}</span>
                            </td>
                            <td className="p-3 font-extrabold text-white">
                              <div className="flex items-center space-x-2.5">
                                {matchedGuru?.foto ? (
                                  <img 
                                    src={matchedGuru.foto} 
                                    alt={item.namaUstadz} 
                                    className="w-8 h-8 rounded-full object-cover border border-amber-400/50 shrink-0" 
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 font-bold text-xs shrink-0">
                                    {(item.namaUstadz || 'U')[0]}
                                  </div>
                                )}
                                <span>{item.namaUstadz}</span>
                              </div>
                            </td>
                            <td className="p-3">
                              <span className="font-bold text-white block">{item.mapel}</span>
                              <span className="text-[10px] text-[#d4af37] font-mono">{item.kelas}</span>
                            </td>
                            <td className="p-3 text-slate-200 max-w-[200px] leading-relaxed">
                              {item.alasan}
                            </td>
                            <td className="p-3">
                              {item.status === 'Menunggu' ? (
                                <div className="space-y-1">
                                  <select
                                    value={currentPengganti}
                                    onChange={(e) => setPenggantiSelected({ ...penggantiSelected, [item.id]: e.target.value })}
                                    className="w-full bg-[#120b02] border border-amber-500/50 rounded-lg p-1.5 text-xs text-amber-200 font-bold"
                                  >
                                    {guruList.map((g, i) => (
                                      <option key={i} value={g.nama}>{g.nama} ({g.mapel})</option>
                                    ))}
                                  </select>
                                  <span className="text-[9px] text-amber-300/80 block">
                                    Usulan: {item.ustadzPengganti || '-'}
                                  </span>
                                </div>
                              ) : (
                                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                                  <span className="text-[10px] text-amber-200/70 font-normal">Pengganti:</span>
                                  <span>{item.ustadzPengganti || '-'}</span>
                                </div>
                              )}
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                                item.status === 'Disetujui' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50' :
                                item.status === 'Ditolak' ? 'bg-red-500/20 text-red-300 border border-red-500/50' :
                                'bg-amber-500/20 text-amber-300 border border-amber-500/50 animate-pulse'
                              }`}>
                                {item.status === 'Disetujui' && <Check className="w-3 h-3" />}
                                {item.status === 'Ditolak' && <X className="w-3 h-3" />}
                                {item.status === 'Menunggu' && <Clock className="w-3 h-3" />}
                                <span>{item.status}</span>
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              {item.status === 'Menunggu' ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => {
                                      const catatan = `Disetujui Admin. Digantikan oleh ${currentPengganti}`;
                                      if (onApproveIzinMengajar) {
                                        onApproveIzinMengajar(item.id, currentPengganti, 'Disetujui', catatan);
                                      }
                                      // Update local izin state
                                      setLocalIzinList(prev => prev.map(p => p.id === item.id ? { ...p, status: 'Disetujui', ustadzPengganti: currentPengganti, catatanAdmin: catatan } : p));
                                      // Sinkronkan ke Absensi Guru
                                      if (onSaveAbsensiGuru) {
                                        const resolvedStatus: 'Izin' | 'Sakit' =
                                          item.jenisIzin === 'Sakit' || /\b(sakit|demam|rawat|opname|kesehatan|meriang)\b/i.test(item.alasan || '')
                                            ? 'Sakit'
                                            : 'Izin';
                                        const newRec: AbsensiGuruRecord = {
                                          tanggal: item.tanggal,
                                          nama: item.namaUstadz,
                                          mapel: item.mapel,
                                          kelas: item.kelas,
                                          status: resolvedStatus,
                                          catatan: `${resolvedStatus} disetujui Admin. Pengganti: ${currentPengganti}`,
                                          hari: new Date(item.tanggal).toLocaleDateString('id-ID', { weekday: 'long' }).toUpperCase(),
                                          jamKe: item.jamKe || 1,
                                          waktu: '08:00 - Selesai',
                                          ustadzPengganti: currentPengganti,
                                          alasanIzin: item.alasan
                                        };
                                        onSaveAbsensiGuru([newRec]);
                                      }
                                      alert(`Permohonan ${item.namaUstadz} telah DISETUJUI! Status kehadiran pada absensi ustadz langsung dicatat dan Ustadz Pengganti: ${currentPengganti} telah tersimpan.`);
                                    }}
                                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] rounded-lg shadow transition flex items-center gap-1"
                                    title="Setujui Izin & Catat Ustadz Pengganti"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>Setujui</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (onApproveIzinMengajar) {
                                        onApproveIzinMengajar(item.id, currentPengganti, 'Ditolak', 'Permohonan izin tidak disetujui Admin.');
                                      }
                                      setLocalIzinList(prev => prev.map(p => p.id === item.id ? { ...p, status: 'Ditolak', catatanAdmin: 'Permohonan ditolak oleh Admin.' } : p));
                                      alert(`Permohonan izin ${item.namaUstadz} telah ditolak.`);
                                    }}
                                    className="px-2.5 py-1 bg-red-950/80 hover:bg-red-900 border border-red-500/40 text-red-300 font-bold text-[11px] rounded-lg transition"
                                  >
                                    Tolak
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center justify-center gap-2">
                                  <span className="text-[11px] text-slate-400 font-mono">
                                    {item.catatanAdmin || 'Selesai diproses'}
                                  </span>
                                  {item.status === 'Disetujui' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (window.confirm(`Hapus permohonan izin untuk ${item.namaUstadz} (${item.tanggal}) yang telah disetujui? Data izin dan absensi pengganti terkait akan dibatalkan.`)) {
                                          if (onDeleteIzinMengajar) {
                                            onDeleteIzinMengajar(item.id);
                                          }
                                          setLocalIzinList(prev => prev.filter(i => i.id !== item.id));
                                          alert(`Izin ${item.namaUstadz} berhasil dihapus.`);
                                        }
                                      }}
                                      className="px-2 py-1 bg-red-950/90 hover:bg-red-800 border border-red-500/60 text-red-200 hover:text-white font-bold text-[10px] rounded-lg transition shadow flex items-center gap-1 shrink-0"
                                      title="Hapus data izin yang telah disetujui"
                                    >
                                      <Trash2 className="w-3 h-3 text-red-400" />
                                      <span>Hapus Izin</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

            {/* MODAL INPUT PERMOHONAN IZIN TIDAK MENGAJAR USTADZ (ADMIN DIRECT) */}
            {showAddIzinModal && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-4">
                <div className="card-3d rounded-3xl p-5 sm:p-6 max-w-xl w-full space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-emerald-400/20">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300 shadow">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-white text-gold-3d">
                          Catat Izin Tidak Mengajar Ustadz
                        </h4>
                        <p className="text-xs text-amber-200/80">
                          Sesuai data izin guru & otomatis terhubung ke absensi ustadz
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddIzinModal(false)}
                      className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newIzinAdminForm.namaUstadz || !newIzinAdminForm.alasan.trim()) {
                        alert('Mohon pilih Ustadz dan isi alasan tidak mengajar!');
                        return;
                      }

                      const newReq: IzinMengajarRequest = {
                        id: `IZN-${Date.now()}`,
                        idPengurus: 'ADMIN',
                        namaUstadz: newIzinAdminForm.namaUstadz,
                        tanggal: newIzinAdminForm.tanggal,
                        mapel: newIzinAdminForm.mapel || 'Kitab Salaf',
                        kelas: newIzinAdminForm.kelas || '1 TSANAWIYAH',
                        jamKe: newIzinAdminForm.jamKe || 1,
                        jenisIzin: newIzinAdminForm.jenisIzin,
                        alasan: newIzinAdminForm.alasan,
                        ustadzPengganti: newIzinAdminForm.ustadzPengganti || 'Ust. Pengganti',
                        status: newIzinAdminForm.status,
                        catatanAdmin: newIzinAdminForm.status === 'Disetujui' 
                          ? `Dicatat langsung oleh Admin (${newIzinAdminForm.jenisIzin}). Digantikan oleh ${newIzinAdminForm.ustadzPengganti || '-'}`
                          : 'Menunggu konfirmasi',
                        createdAt: new Date().toISOString()
                      };

                      if (onSubmitIzinMengajar) {
                        onSubmitIzinMengajar(newReq);
                      }
                      setLocalIzinList(prev => [newReq, ...prev]);

                      // Jika langsung disetujui, sinkronkan ke Absensi Guru (Izin atau Sakit)
                      if (newIzinAdminForm.status === 'Disetujui' && onSaveAbsensiGuru) {
                        const newRec: AbsensiGuruRecord = {
                          tanggal: newIzinAdminForm.tanggal,
                          nama: newIzinAdminForm.namaUstadz,
                          mapel: newIzinAdminForm.mapel,
                          kelas: newIzinAdminForm.kelas,
                          status: newIzinAdminForm.jenisIzin,
                          catatan: `${newIzinAdminForm.jenisIzin} disetujui Admin: ${newIzinAdminForm.alasan}. Pengganti: ${newIzinAdminForm.ustadzPengganti}`,
                          hari: new Date(newIzinAdminForm.tanggal).toLocaleDateString('id-ID', { weekday: 'long' }).toUpperCase(),
                          jamKe: newIzinAdminForm.jamKe || 1,
                          waktu: '08:00 - Selesai',
                          ustadzPengganti: newIzinAdminForm.ustadzPengganti,
                          alasanIzin: newIzinAdminForm.alasan
                        };
                        onSaveAbsensiGuru([newRec]);
                      }

                      setShowAddIzinModal(false);
                      alert(`${newIzinAdminForm.jenisIzin} tidak mengajar ${newIzinAdminForm.namaUstadz} berhasil dicatat! Status absensi ustadz pada tanggal ${newIzinAdminForm.tanggal} langsung menjadi ${newIzinAdminForm.jenisIzin.toUpperCase()}.`);
                    }}
                    className="space-y-3.5 text-xs"
                  >
                    <div>
                      <label className="block text-amber-300 font-bold mb-1">Pilih Ustadz / Ustadzah *</label>
                      <select
                        value={newIzinAdminForm.namaUstadz}
                        onChange={(e) => {
                          const picked = guruList.find(g => g.nama === e.target.value);
                          setNewIzinAdminForm({
                            ...newIzinAdminForm,
                            namaUstadz: e.target.value,
                            mapel: picked?.mapel || newIzinAdminForm.mapel,
                            kelas: picked?.kelas || newIzinAdminForm.kelas
                          });
                        }}
                        className="w-full bg-[#0a0501] border border-amber-500/50 rounded-xl p-2.5 text-white font-bold"
                        required
                      >
                        <option value="">-- Pilih Ustadz Pengajar --</option>
                        {Array.from(new Set(guruList.map(g => g.nama))).map((nama, idx) => (
                          <option key={idx} value={nama}>{nama}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-full">
                      <div>
                        <label className="block text-amber-300 font-bold mb-1">Tanggal Izin *</label>
                        <input
                          type="date"
                          value={newIzinAdminForm.tanggal}
                          onChange={(e) => setNewIzinAdminForm({ ...newIzinAdminForm, tanggal: e.target.value })}
                          className="w-full bg-[#0a0501] border border-amber-500/50 rounded-xl p-2 text-white font-mono"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-amber-300 font-bold mb-1">Jam Mengajar Ke- *</label>
                        <input
                          type="number"
                          min="1"
                          max="6"
                          value={newIzinAdminForm.jamKe}
                          onChange={(e) => setNewIzinAdminForm({ ...newIzinAdminForm, jamKe: parseInt(e.target.value) || 1 })}
                          className="w-full bg-[#0a0501] border border-amber-500/50 rounded-xl p-2 text-white font-mono"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-full">
                      <div>
                        <label className="block text-amber-300 font-bold mb-1">Mata Pelajaran / Kitab</label>
                        <input
                          type="text"
                          value={newIzinAdminForm.mapel}
                          onChange={(e) => setNewIzinAdminForm({ ...newIzinAdminForm, mapel: e.target.value })}
                          className="w-full bg-[#0a0501] border border-amber-500/50 rounded-xl p-2 text-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-amber-300 font-bold mb-1">Kelas</label>
                        <select
                          value={newIzinAdminForm.kelas}
                          onChange={(e) => setNewIzinAdminForm({ ...newIzinAdminForm, kelas: e.target.value })}
                          className="w-full bg-[#0a0501] border border-amber-500/50 rounded-xl p-2 text-white"
                        >
                          {classList.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-amber-300 font-bold mb-1">Jenis Keterangan *</label>
                      <select
                        value={newIzinAdminForm.jenisIzin}
                        onChange={(e) => setNewIzinAdminForm({ ...newIzinAdminForm, jenisIzin: e.target.value as 'Izin' | 'Sakit' })}
                        className="w-full bg-[#0a0501] border border-amber-500/50 rounded-xl p-2 text-white font-bold"
                      >
                        <option value="Izin">Izin (Udzur / Keperluan)</option>
                        <option value="Sakit">Sakit</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-amber-300 font-bold mb-1">Alasan Tidak Mengajar *</label>
                      <textarea
                        value={newIzinAdminForm.alasan}
                        onChange={(e) => setNewIzinAdminForm({ ...newIzinAdminForm, alasan: e.target.value })}
                        placeholder="Contoh: Sakit demam / Udzur syar'i / Menghadiri harlah pesantren..."
                        className="w-full bg-[#0a0501] border border-amber-500/50 rounded-xl p-2.5 text-white h-20"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-full">
                      <div>
                        <label className="block text-amber-300 font-bold mb-1">Ustadz Pengganti (Badaal)</label>
                        <select
                          value={newIzinAdminForm.ustadzPengganti}
                          onChange={(e) => setNewIzinAdminForm({ ...newIzinAdminForm, ustadzPengganti: e.target.value })}
                          className="w-full bg-[#0a0501] border border-amber-500/50 rounded-xl p-2 text-white"
                        >
                          <option value="">-- Tetapkan Ustadz Pengganti --</option>
                          {guruList.filter(g => g.nama !== newIzinAdminForm.namaUstadz).map((g, idx) => (
                            <option key={idx} value={g.nama}>{g.nama} ({g.mapel})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-amber-300 font-bold mb-1">Status Persetujuan</label>
                        <select
                          value={newIzinAdminForm.status}
                          onChange={(e) => setNewIzinAdminForm({ ...newIzinAdminForm, status: e.target.value as any })}
                          className="w-full bg-[#0a0501] border border-amber-500/50 rounded-xl p-2 text-white font-bold"
                        >
                          <option value="Disetujui">Langsung Setujui (Disetujui)</option>
                          <option value="Menunggu">Menunggu Persetujuan</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-amber-500/30">
                      <button
                        type="button"
                        onClick={() => setShowAddIzinModal(false)}
                        className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="btn-3d-gold px-5 py-2 text-black font-extrabold rounded-xl shadow"
                      >
                        Simpan & Sinkronkan Izin
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* 2. REKAPAN BULANAN TABEL KEHADIRAN SANTRI & GURU + CETAK PDF, WORD, SHEETS */}
            {/* ========================================================================= */}
            <div className="card-3d rounded-3xl p-6 border border-[#d4af37]/40 space-y-5 bg-[#03190f]">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-4 border-b border-[#d4af37]/25">
                <div>
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-5 h-5 text-[#d4af37]" />
                    <h3 className="text-base sm:text-lg font-black text-white text-gold-3d">
                      Rekapan Bulanan Kehadiran Santri & Guru
                    </h3>
                  </div>
                  <p className="text-xs text-emerald-200 mt-1">
                    Sistem otomatis berbasis Bulan + Tahun terpilih. Perhitungan otomatis dimulai dari 0 saat berganti bulan tanpa mencampur data bulan sebelumnya.
                  </p>
                </div>

                {/* Filter Bulan & Tahun Terpadu */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 bg-[#042013] border border-[#d4af37]/60 rounded-xl px-3 py-1.5 shadow-inner">
                    <span className="text-xs font-bold text-[#d4af37] whitespace-nowrap">Filter Bulan & Tahun:</span>
                    <select
                      value={dashboardRekapTab === 'santri' ? selectedBulanSantri : selectedBulanGuru}
                      onChange={(e) => {
                        setSelectedBulanSantri(e.target.value);
                        setSelectedBulanGuru(e.target.value);
                        setTrendMonth(e.target.value);
                      }}
                      className="bg-[#02130b] border border-[#d4af37]/60 rounded-lg px-2.5 py-1 text-xs text-[#f3e5ab] font-bold focus:outline-none cursor-pointer"
                    >
                      {DAFTAR_TAHUN_REKAP.flatMap(th => DAFTAR_BULAN_REKAP.map(bln => `${bln} ${th}`)).map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>

                  {/* Tombol Cepat: Bulan Aktif Real-Time */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBulanSantri(currentRealTimeMonth);
                      setSelectedBulanGuru(currentRealTimeMonth);
                      setTrendMonth(currentRealTimeMonth);
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 shadow-sm ${
                      (dashboardRekapTab === 'santri' ? selectedBulanSantri : selectedBulanGuru) === currentRealTimeMonth
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow'
                        : 'bg-[#042013] text-[#d4af37] border-[#d4af37]/40 hover:bg-[#062d1c]'
                    }`}
                    title="Kembali ke bulan aktif kalender saat ini"
                  >
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Bulan Ini (Real-Time): {currentRealTimeMonth}</span>
                  </button>

                  {/* Tab Switcher */}
                  <div className="flex bg-[#02110C] border border-emerald-400/25 rounded-xl p-1 gap-1">
                    <button
                      onClick={() => setDashboardRekapTab('santri')}
                      className={`px-3 py-1.5 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                        dashboardRekapTab === 'santri' ? 'btn-pill-gold-3d' : 'text-emerald-200 hover:text-white font-semibold'
                      }`}
                    >
                      Rekapan Santri
                    </button>
                    <button
                      onClick={() => setDashboardRekapTab('guru')}
                      className={`px-3 py-1.5 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                        dashboardRekapTab === 'guru' ? 'btn-pill-gold-3d' : 'text-emerald-200 hover:text-white font-semibold'
                      }`}
                    >
                      Rekapan Ustadz/Guru
                    </button>
                  </div>

                  {/* Export Buttons: PDF, Word, Spreadsheet */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={printTable}
                      className="px-3 py-2 rounded-xl bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 font-bold text-xs flex items-center gap-1 hover:bg-emerald-900 transition shadow"
                      title="Cetak Dokumen atau Simpan PDF"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Cetak PDF</span>
                    </button>

                    <button
                      onClick={() => {
                        if (dashboardRekapTab === 'santri') {
                          const headers = ['NO', 'NIS', 'NAMA SANTRI', 'KELAS', `HADIR (${selectedBulanSantri})`, 'IZIN', 'SAKIT', 'ALPHA', 'PERSENTASE (%)', 'KETERANGAN'];
                          const rows = rekapBulananSantri.map((s, idx) => [idx + 1, s.id, s.nama, s.kelas, s.hadir, s.izin, s.sakit, s.alpha, `${s.persentase}%`, s.keterangan]);
                          downloadCSV(`Rekap_Bulanan_Santri_${selectedBulanSantri.replace(' ', '_')}`, headers, rows);
                        } else {
                          const headers = ['NO', 'NAMA USTADZ', 'MAPEL', 'KELAS', 'TOTAL SESI', `HADIR (${selectedBulanGuru})`, 'IZIN', 'TELAT', 'ALPHA', 'PERSENTASE (%)', 'PREDIKAT'];
                          const rows = rekapBulananGuru.map((g, idx) => [idx + 1, g.nama, g.mapel, g.kelas, g.totalSesi, g.hadir, g.izin, g.telat, g.alpha, `${g.persentase}%`, g.predikat]);
                          downloadCSV(`Rekap_Bulanan_Guru_${selectedBulanGuru.replace(' ', '_')}`, headers, rows);
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-[#093d25] border border-[#d4af37]/50 text-[#f3e5ab] font-bold text-xs flex items-center gap-1 hover:bg-[#0c4e30] transition shadow"
                      title="Unduh format Google Spreadsheet / CSV"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Spreadsheet</span>
                    </button>

                    <button
                      onClick={() => setShowResetConfirmModal(true)}
                      className="px-3 py-2 rounded-xl bg-red-950/90 border border-red-500/60 hover:bg-red-900 text-red-200 hover:text-white font-extrabold text-xs flex items-center gap-1.5 transition shadow"
                      title="Reset seluruh rekapan presensi ke nol (0)"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                      <span>Reset Rekapan (0)</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Supabase Realtime Single Source of Truth & Sinkronisasi Antar-Perangkat */}
              <div className="p-3 rounded-2xl bg-[#041a10] border border-[#d4af37]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-md">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0">
                    <Database className="w-4 h-4 text-[#d4af37]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-[#f3e5ab] text-xs">
                        Supabase Realtime Single Source of Truth
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-[10px] font-bold font-mono flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        PC • Laptop • HP 100% Real-Time
                      </span>
                    </div>
                    <span className="text-[11px] text-emerald-300/80 block">
                      Riwayat &amp; rekapan disinkronkan murni dari Supabase produksi (<span className="font-mono text-[#f5e298]">{rekapSantriHistoryList.length}</span> arsip santri, <span className="font-mono text-[#f5e298]">{rekapGuruHistoryList.length}</span> arsip guru).
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Banner Bulan & Koneksi Real-Time */}
              {(() => {
                const curBulan = dashboardRekapTab === 'santri' ? selectedBulanSantri : selectedBulanGuru;
                const totalMonthEntries = dashboardRekapTab === 'santri'
                  ? combinedSantriLog.filter(a => isDateInSelectedMonth(a.tanggal, selectedBulanSantri)).length
                  : combinedGuruLog.filter(l => l && isDateInSelectedMonth(l.tanggal, selectedBulanGuru) && !rekapGuruResetKeysSet.has(getGuruResetEntryKey(l))).length;

                if (totalMonthEntries === 0) {
                  return (
                    <div className="p-3.5 rounded-2xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow">
                      <div className="flex items-center gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                        <div>
                          <span className="font-bold text-white text-xs block">
                            Bulan Baru: {curBulan} (Perhitungan Dimulai dari 0)
                          </span>
                          <span className="text-[11px] text-emerald-300">
                            Belum ada catatan absensi {dashboardRekapTab === 'santri' ? 'santri' : 'guru'} untuk bulan ini. Seluruh data bulan sebelumnya tetap aman tersimpan sebagai arsip.
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setManageMonthLogsTab(dashboardRekapTab);
                          setShowManageMonthLogsModal(true);
                        }}
                        className="btn-3d-gold px-3.5 py-1.5 text-black font-extrabold text-xs rounded-xl shrink-0 flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5 text-black" />
                        <span>+ Kelola / Tambah Log {curBulan}</span>
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="p-3 rounded-2xl bg-[#042013] border border-[#d4af37]/35 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold font-mono">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                        <span>Live Sync Terhubung</span>
                      </span>
                      <span className="text-white text-xs">
                        Bulan Rekap: <b className="text-[#f3e5ab] font-bold">{curBulan}</b> • Terhitung Real-Time: <b className="text-emerald-300 font-bold">{totalMonthEntries}</b> data presensi
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setManageMonthLogsTab(dashboardRekapTab);
                        setShowManageMonthLogsModal(true);
                      }}
                      className="btn-pill-dark-3d px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 self-end sm:self-center"
                    >
                      <Clock className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Kelola & Edit Log Presensi ({totalMonthEntries})</span>
                    </button>
                  </div>
                );
              })()}

              {/* Toolbar Export Word (.doc) & Pembersihan Database Supabase */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#041a10] border border-emerald-400/25">
                <div className="text-[11px] text-emerald-200/90">
                  {dashboardRekapTab === 'santri' ? (
                    <>
                      <b className="text-white">Arsip &amp; Pembersihan Database:</b> Unduh rekapan &amp; log{' '}
                      <b>Santri</b> ke Microsoft Word (.doc) siap cetak dan bersihkan otomatis dari Supabase.
                    </>
                  ) : (
                    <>
                      <b className="text-white">Arsip Rekapan 30 Hari Ustadz/Ustadzah:</b> Unduh tabel rekapan 30 hari beserta persentase kehadiran ke Word (.doc) dan reset hanya perhitungan 30 hari di Supabase (Log Aktivitas Terkini tidak tersentuh).
                    </>
                  )}
                </div>
                {dashboardRekapTab === 'santri' ? (
                  <ExportWordCleanupButton
                    recordCount={combinedSantriLog.length}
                    onOpen={(scope) => openWordCleanupModal('santri', scope)}
                  />
                ) : (
                  <GuruRekap30HariWordButton
                    totalUstadzCount={guruRekap30HariRows.length}
                    onClick={() => setShowGuruRekap30Modal(true)}
                  />
                )}
              </div>

              {/* Tampilan Tabel Rekap Santri */}
              {dashboardRekapTab === 'santri' && (
                <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/25">
                  <table className="w-full text-xs text-left min-w-[820px]">
                    <thead className="bg-[#042013] text-[#d4af37]">
                      <tr>
                        <th className="p-3 w-12 text-center">NO</th>
                        <th className="p-3 w-28">NIS</th>
                        <th className="p-3">NAMA SANTRI</th>
                        <th className="p-3 w-32">ANGKATAN / KELAS</th>
                        <th className="p-3 w-28 text-center text-emerald-300 bg-emerald-950/40">HADIR ({selectedBulanSantri})</th>
                        <th className="p-3 w-20 text-center text-amber-300 bg-amber-950/30">IZIN</th>
                        <th className="p-3 w-20 text-center text-blue-300 bg-blue-950/30">SAKIT</th>
                        <th className="p-3 w-20 text-center text-red-300 bg-red-950/30">ALPHA</th>
                        <th className="p-3 w-28 text-center text-[#d4af37]">PERSENTASE</th>
                        <th className="p-3 w-28 text-center">EVALUASI</th>
                        <th className="p-3 w-28 text-center text-amber-300">AKSI / SETTING</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d4af37]/10 bg-[#02130b]">
                      {rekapBulananSantri.map((s, idx) => (
                        <tr key={`${s.id}-${idx}`} className="hover:bg-[#d4af37]/5 transition">
                          <td className="p-3 text-center text-emerald-300 font-mono">{idx + 1}</td>
                          <td className="p-3 font-mono text-[#d4af37] font-bold">{s.id}</td>
                          <td className="p-3 font-bold text-white">{s.nama}</td>
                          <td className="p-3 text-emerald-200">{s.kelas}</td>
                          <td className="p-3 text-center font-mono font-bold text-emerald-400 bg-emerald-950/20">{s.hadir} kali</td>
                          <td className="p-3 text-center font-mono text-amber-300 bg-amber-950/20">{s.izin} kali</td>
                          <td className="p-3 text-center font-mono text-blue-300 bg-blue-950/20">{s.sakit} kali</td>
                          <td className="p-3 text-center font-mono text-red-400 bg-red-950/20">{s.alpha} kali</td>
                          <td className="p-3 text-center font-mono font-extrabold text-[#d4af37] text-gold-3d">{s.persentase}%</td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              s.totalSesi === 0 ? 'bg-slate-800 text-slate-400 border border-slate-700' :
                              s.persentase >= 95 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                              s.persentase >= 85 ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40' :
                              'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}>
                              {s.keterangan}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => setEditingRevisiSantri({
                                id: s.id,
                                nama: s.nama,
                                kelas: s.kelas,
                                bulan: selectedBulanSantri,
                                hadir: s.hadir,
                                izin: s.izin,
                                sakit: s.sakit,
                                alpha: s.alpha
                              })}
                              className="btn-pill-dark-3d px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-center gap-1.5 mx-auto"
                              title={`Atur / Revisi Rekap Kehadiran ${s.nama}`}
                            >
                              <Settings className="w-3.5 h-3.5" />
                              <span>Setting</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Tampilan Tabel Rekap Guru */}
              {dashboardRekapTab === 'guru' && (
                <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/25">
                  <table className="w-full text-xs text-left min-w-[840px]">
                    <thead className="bg-[#042013] text-[#d4af37]">
                      <tr>
                        <th className="p-3 w-12 text-center">NO</th>
                        <th className="p-3">NAMA USTADZ / USTADZAH</th>
                        <th className="p-3">MATA PELAJARAN</th>
                        <th className="p-3 w-32">ANGKATAN</th>
                        <th className="p-3 w-28 text-center text-emerald-300 bg-emerald-950/40">HADIR ({selectedBulanGuru})</th>
                        <th className="p-3 w-20 text-center text-amber-300 bg-amber-950/30">IZIN</th>
                        <th className="p-3 w-24 text-center text-orange-300 bg-orange-950/30">TELAT</th>
                        <th className="p-3 w-20 text-center text-red-300 bg-red-950/30">ALPHA</th>
                        <th className="p-3 w-28 text-center text-[#d4af37]">PERSENTASE</th>
                        <th className="p-3 w-28 text-center">PREDIKAT</th>
                        <th className="p-3 w-28 text-center text-amber-300">AKSI / SETTING</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d4af37]/10 bg-[#02130b]">
                      {rekapBulananGuru.map((g, idx) => (
                        <tr key={idx} className="hover:bg-[#d4af37]/5 transition">
                          <td className="p-3 text-center text-emerald-300 font-mono">{idx + 1}</td>
                          <td className="p-3 font-bold text-white">{g.nama}</td>
                          <td className="p-3 text-emerald-200">{g.mapel}</td>
                          <td className="p-3 text-[#d4af37] font-semibold">{g.kelas}</td>
                          <td className="p-3 text-center font-mono font-bold text-emerald-400 bg-emerald-950/20">
                            {g.hadir} kali
                            {g.telat > 0 && (
                              <span className="block text-[9px] text-emerald-300/75 font-normal">
                                ({g.hadirTepatWaktu} tepat + {g.telat} telat)
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center font-mono text-amber-300 bg-amber-950/20">{g.izin} kali</td>
                          <td className="p-3 text-center font-mono text-orange-300 bg-orange-950/20">{g.telat} kali</td>
                          <td className="p-3 text-center font-mono text-red-400 bg-red-950/20">{g.alpha} kali</td>
                          <td className="p-3 text-center font-mono font-extrabold text-[#d4af37] text-gold-3d">{g.persentase}%</td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              g.totalSesi === 0 ? 'bg-slate-800 text-slate-400 border border-slate-700' :
                              g.persentase >= 95 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                              g.persentase >= 85 ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40' :
                              'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}>
                              {g.predikat}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => setEditingRevisiGuru({
                                nama: g.nama,
                                mapel: g.mapel,
                                kelas: g.kelas,
                                bulan: selectedBulanGuru,
                                hadir: g.hadirTepatWaktu,
                                izin: g.izin,
                                sakitTelat: g.telat,
                                alpha: g.alpha
                              })}
                              className="btn-pill-dark-3d px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-center gap-1.5 mx-auto"
                              title={`Atur / Revisi Rekap Mengajar ${g.nama}`}
                            >
                              <Settings className="w-3.5 h-3.5" />
                              <span>Setting</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* MODAL KELOLA & EDIT LOG ABSENSI BULAN INI (REAL-TIME SINKRONISASI KE REKAPAN) */}
            {showManageMonthLogsModal && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-4">
                <div className="card-3d rounded-3xl p-5 sm:p-6 max-w-4xl w-full space-y-4 max-h-[90vh] flex flex-col">
                  {/* Modal Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-emerald-400/20 shrink-0">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300 shadow">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-white">
                          Kelola & Edit Log Presensi ({manageMonthLogsTab === 'santri' ? selectedBulanSantri : selectedBulanGuru})
                        </h4>
                        <p className="text-xs text-emerald-300">
                          Setiap penambahan, pengeditan status, atau penghapusan absensi di sini langsung memperbarui Rekapan Bulanan secara real-time.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowManageMonthLogsModal(false)}
                      className="btn-luxury-danger p-1.5 rounded-xl"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Tab Selector & Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex bg-[#02110C] border border-emerald-400/25 rounded-xl p-1 gap-1">
                      <button
                        onClick={() => setManageMonthLogsTab('santri')}
                        className={`px-3 py-1.5 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                          manageMonthLogsTab === 'santri' ? 'btn-pill-gold-3d' : 'text-emerald-200 hover:text-white font-semibold'
                        }`}
                      >
                        Log Santri ({combinedSantriLog.filter(a => isDateInSelectedMonth(a.tanggal, selectedBulanSantri)).length})
                      </button>
                      <button
                        onClick={() => setManageMonthLogsTab('guru')}
                        className={`px-3 py-1.5 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                          manageMonthLogsTab === 'guru' ? 'btn-pill-gold-3d' : 'text-emerald-200 hover:text-white font-semibold'
                        }`}
                      >
                        Log Ustadz/Guru ({combinedGuruLog.filter(l => isDateInSelectedMonth(l.tanggal, selectedBulanGuru)).length})
                      </button>
                    </div>

                    <div className="text-xs text-emerald-300 font-mono">
                      Target Bulan: <b className="text-[#f3e5ab] font-bold">{manageMonthLogsTab === 'santri' ? selectedBulanSantri : selectedBulanGuru}</b>
                    </div>
                  </div>

                  {/* Form Tambah Presensi Cepat untuk Bulan Ini */}
                  <div className="bg-[#03180f] p-3.5 rounded-2xl border border-[#d4af37]/30 space-y-2 shrink-0">
                    <span className="text-[11px] font-bold text-[#d4af37] block">
                      + Tambah Presensi Manual ke Bulan {manageMonthLogsTab === 'santri' ? selectedBulanSantri : selectedBulanGuru}
                    </span>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const tanggal = (form.elements.namedItem('formTanggal') as HTMLInputElement).value;
                        const targetId = (form.elements.namedItem('formTargetId') as HTMLSelectElement).value;
                        const status = (form.elements.namedItem('formStatus') as HTMLSelectElement).value;
                        const keterangan = (form.elements.namedItem('formKeterangan') as HTMLInputElement).value;

                        if (!tanggal || !targetId) {
                          alert('Mohon lengkapi tanggal dan nama!');
                          return;
                        }

                        if (manageMonthLogsTab === 'santri') {
                          const santri = santriList.find(s => s.id === targetId || s.nama === targetId);
                          if (!santri) return;
                          const newRecord: AbsensiSantriRecord = {
                            tanggal,
                            idSantri: santri.id,
                            nama: santri.nama,
                            kelas: santri.kelas,
                            status: status as any,
                            keterangan: keterangan || 'Input manual admin'
                          };
                          onSaveAbsensiSantri([newRecord]);
                          setRekapSantriLog(prev => [newRecord, ...prev.filter(p => !(p.tanggal === tanggal && (p.idSantri === santri.id || p.nama === santri.nama)))]);
                          alert(`Presensi santri ${santri.nama} (${status}) berhasil ditambahkan dan otomatis memperbarui rekapan bulanan!`);
                        } else {
                          const guru = guruList.find(g => g.nama === targetId);
                          if (!guru) return;
                          const newRecord: AbsensiGuruRecord = {
                            tanggal,
                            nama: guru.nama,
                            mapel: guru.mapel,
                            kelas: guru.kelas,
                            status: status as any,
                            catatan: keterangan || 'Input manual admin',
                            hari: 'SENIN',
                            jamKe: 1,
                            waktu: '08:00 - 09:00'
                          };
                          onSaveAbsensiGuru([newRecord]);
                          setRekapGuruLog(prev => [newRecord, ...prev.filter(p => !(p.tanggal === tanggal && p.nama === guru.nama && p.kelas === guru.kelas && String(p.jamKe) === '1'))]);
                          alert(`Presensi guru ${guru.nama} (${status}) berhasil ditambahkan dan otomatis memperbarui rekapan bulanan!`);
                        }
                        form.reset();
                      }}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs"
                    >
                      <div>
                        <input
                          name="formTanggal"
                          type="date"
                          defaultValue={new Date().toISOString().split('T')[0]}
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl px-2.5 py-1.5 text-xs text-white"
                          required
                        />
                      </div>
                      <div>
                        <select
                          name="formTargetId"
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl px-2.5 py-1.5 text-xs text-white"
                          required
                        >
                          <option value="">{manageMonthLogsTab === 'santri' ? '-- Pilih Santri --' : '-- Pilih Ustadz/Guru --'}</option>
                          {manageMonthLogsTab === 'santri'
                            ? santriList.map((s, idx) => <option key={`${s.id}-${idx}`} value={s.id}>{s.nama} ({s.kelas})</option>)
                            : Array.from(new Set(guruList.map(g => g.nama))).map((nama, idx) => <option key={`guru-nm-${nama}-${idx}`} value={nama}>{nama}</option>)
                          }
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <select
                          name="formStatus"
                          defaultValue="Hadir"
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl px-2.5 py-1.5 text-xs text-[#f3e5ab] font-bold"
                        >
                          <option value="Hadir">Hadir</option>
                          {manageMonthLogsTab === 'guru' && <option value="Terlambat">Terlambat</option>}
                          <option value="Izin">Izin</option>
                          {manageMonthLogsTab === 'santri' && <option value="Sakit">Sakit</option>}
                          <option value="Alpha">Alpha</option>
                        </select>
                        <input
                          name="formKeterangan"
                          type="text"
                          placeholder="Keterangan..."
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <button
                          type="submit"
                          className="w-full btn-3d-gold py-1.5 text-black font-extrabold text-xs rounded-xl shadow"
                        >
                          + Simpan Presensi
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Daftar Catatan Absensi Bulan Terpilih */}
                  <div className="flex-1 w-full max-w-full overflow-x-auto overflow-y-auto rounded-2xl border border-[#d4af37]/25 bg-[#020e08]">
                    {manageMonthLogsTab === 'santri' ? (
                      (() => {
                        const monthRecords = combinedSantriLog.filter(a => isDateInSelectedMonth(a.tanggal, selectedBulanSantri));
                        if (monthRecords.length === 0) {
                          return (
                            <div className="p-8 text-center text-emerald-300 text-xs">
                              Belum ada catatan absensi santri di bulan <b>{selectedBulanSantri}</b>. Perhitungan rekap bulanan bernilai 0.
                            </div>
                          );
                        }
                        return (
                          <table className="w-full text-xs text-left min-w-[650px]">
                            <thead className="bg-[#052216] text-[#d4af37] sticky top-0">
                              <tr>
                                <th className="p-2.5 w-24">TANGGAL</th>
                                <th className="p-2.5">NAMA SANTRI</th>
                                <th className="p-2.5 w-28">KELAS</th>
                                <th className="p-2.5 w-24 text-center">STATUS</th>
                                <th className="p-2.5">KETERANGAN</th>
                                <th className="p-2.5 w-36 text-center text-amber-300">UBAH / HAPUS</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#d4af37]/10">
                              {monthRecords.map((rec, idx) => (
                                <tr key={`${rec.tanggal}_${rec.idSantri || rec.nama}_${idx}`} className="hover:bg-[#d4af37]/5 transition">
                                  <td className="p-2.5 font-mono text-emerald-300 font-bold">{rec.tanggal}</td>
                                  <td className="p-2.5 font-bold text-white">{rec.nama}</td>
                                  <td className="p-2.5 text-emerald-200">{rec.kelas}</td>
                                  <td className="p-2.5 text-center">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      rec.status === 'Hadir' ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50' :
                                      rec.status === 'Izin' ? 'bg-amber-950 text-amber-300 border-amber-500/50' :
                                      rec.status === 'Sakit' ? 'bg-blue-950 text-blue-300 border-blue-500/50' :
                                      'bg-red-950 text-red-300 border-red-500/50'
                                    }`}>
                                      {rec.status}
                                    </span>
                                  </td>
                                  <td className="p-2.5 text-slate-300 text-[11px] italic">{rec.keterangan || '-'}</td>
                                  <td className="p-2.5 text-center">
                                    <div className="flex items-center justify-center gap-1.5">
                                      <select
                                        value={rec.status}
                                        onChange={(e) => handleUpdateSantriStatus(rec, e.target.value as any)}
                                        className="bg-[#03140c] border border-[#d4af37]/40 rounded-lg px-2 py-1 text-[11px] text-[#f3e5ab] font-bold focus:outline-none cursor-pointer"
                                      >
                                        <option value="Hadir">Hadir</option>
                                        <option value="Izin">Izin</option>
                                        <option value="Sakit">Sakit</option>
                                        <option value="Alpha">Alpha</option>
                                      </select>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSantriAttendance(rec)}
                                        className="p-1 rounded-lg bg-red-950/80 border border-red-500/40 text-red-300 hover:bg-red-900 transition"
                                        title="Hapus catatan ini"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        );
                      })()
                    ) : (
                      (() => {
                        const monthLogs = combinedGuruLog.filter(l => isDateInSelectedMonth(l.tanggal, selectedBulanGuru));
                        if (monthLogs.length === 0) {
                          return (
                            <div className="p-8 text-center text-emerald-300 text-xs">
                              Belum ada catatan absensi guru di bulan <b>{selectedBulanGuru}</b>. Perhitungan rekap bulanan bernilai 0.
                            </div>
                          );
                        }
                        return (
                          <table className="w-full text-xs text-left min-w-[700px]">
                            <thead className="bg-[#052216] text-[#d4af37] sticky top-0">
                              <tr>
                                <th className="p-2.5 w-24">TANGGAL</th>
                                <th className="p-2.5">NAMA USTADZ</th>
                                <th className="p-2.5">MAPEL</th>
                                <th className="p-2.5 w-28">KELAS</th>
                                <th className="p-2.5 w-24 text-center">STATUS</th>
                                <th className="p-2.5">CATATAN</th>
                                <th className="p-2.5 w-36 text-center text-amber-300">UBAH / HAPUS</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#d4af37]/10">
                              {monthLogs.map((item, idx) => (
                                <tr key={`${item.tanggal}_${item.nama}_${item.jamKe}_${idx}`} className="hover:bg-[#d4af37]/5 transition">
                                  <td className="p-2.5 font-mono text-emerald-300 font-bold">{item.tanggal}</td>
                                  <td className="p-2.5 font-bold text-white">{item.nama}</td>
                                  <td className="p-2.5 text-emerald-200">{item.mapel}</td>
                                  <td className="p-2.5 text-[#d4af37] font-semibold">{item.kelas}</td>
                                  <td className="p-2.5 text-center">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      item.status === 'Hadir' ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50' :
                                      item.status === 'Terlambat' ? 'bg-orange-950 text-orange-300 border-orange-500/50' :
                                      item.status === 'Izin' ? 'bg-amber-950 text-amber-300 border-amber-500/50' :
                                      'bg-red-950 text-red-300 border-red-500/50'
                                    }`}>
                                      {item.status}
                                    </span>
                                  </td>
                                  <td className="p-2.5 text-slate-300 text-[11px] italic">{item.catatan || '-'}</td>
                                  <td className="p-2.5 text-center">
                                    <div className="flex items-center justify-center gap-1.5">
                                      <select
                                        value={item.status}
                                        onChange={(e) => handleUpdateGuruStatus(item, e.target.value as any)}
                                        className="bg-[#03140c] border border-[#d4af37]/40 rounded-lg px-2 py-1 text-[11px] text-[#f3e5ab] font-bold focus:outline-none cursor-pointer"
                                      >
                                        <option value="Hadir">Hadir</option>
                                        <option value="Terlambat">Terlambat</option>
                                        <option value="Izin">Izin</option>
                                        <option value="Alpha">Alpha</option>
                                      </select>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteGuruAttendance(item)}
                                        className="p-1 rounded-lg bg-red-950/80 border border-red-500/40 text-red-300 hover:bg-red-900 transition"
                                        title="Hapus catatan ini"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        );
                      })()
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* MODAL KONFIRMASI RESET REKAPAN KE NOL (0) */}
            {showResetConfirmModal && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-4">
                <div className="card-3d rounded-3xl p-6 sm:p-7 max-w-lg w-full space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-rose-400/25">
                    <div className="flex items-center space-x-3">
                      <div className="w-11 h-11 rounded-2xl bg-rose-950/80 border border-rose-400/35 flex items-center justify-center text-rose-200 shadow">
                        <RotateCcw className="w-6 h-6 text-rose-300" />
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-white">
                          Reset Rekapan & Statistik ke Nol (0)
                        </h4>
                        <p className="text-xs text-rose-200/80">
                          Kembalikan seluruh perhitungan kehadiran menjadi 0 awal mula
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowResetConfirmModal(false)}
                      className="btn-luxury-danger p-1.5 rounded-xl"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-3 text-xs text-emerald-100">
                    <p>
                      Pilih metode reset rekapan presensi yang Anda inginkan:
                    </p>

                    <div className="p-3.5 rounded-2xl bg-[#02110C] border border-emerald-400/25 space-y-1.5">
                      <span className="font-extrabold text-emerald-200 text-xs flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        1. Simpan & Reset Presensi Berjalan ke Nol (Rekomendasi)
                      </span>
                      <p className="text-[11px] text-emerald-200/80 leading-relaxed">
                        Data absensi santri & ustadz yang ada saat ini akan diamankan ke arsip riwayat rekapan. Seluruh angka di kartu dashboard (Hadir, Izin, Sakit, Alpha, dan Persentase) seketika kembali ke <b>0</b> untuk sesi perhitungan berikutnya.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/35 space-y-1.5">
                      <span className="font-extrabold text-rose-200 text-xs flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-rose-400" />
                        2. Reset Total Seluruh Rekapan & Arsip ke Nol
                      </span>
                      <p className="text-[11px] text-rose-200/80 leading-relaxed">
                        Mengosongkan data presensi berjalan DAN menghapus seluruh riwayat log rekapan bulanan. Semua perhitungan santri & guru benar-benar kembali bersih bernilai <b>0 total</b>.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-3 border-t border-emerald-400/20">
                    <button
                      type="button"
                      onClick={() => setShowResetConfirmModal(false)}
                      className="btn-pill-dark-3d w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExecuteReset(false)}
                      className="btn-3d-gold w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan & Reset ke 0</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('PERINGATAN: Seluruh data riwayat arsip rekapan bulanan dan presensi berjalan akan dihapus bersih ke 0. Lanjutkan?')) {
                          handleExecuteReset(true);
                        }
                      }}
                      className="btn-luxury-danger w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Reset Total ke 0</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL SETTING / REVISI REKAP BULANAN SANTRI */}
            {editingRevisiSantri && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-4">
                <div className="card-3d rounded-3xl p-6 sm:p-7 max-w-lg w-full space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-emerald-400/20">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300 shadow">
                        <Settings className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-white text-gold-3d">
                          Setting & Revisi Rekap Santri
                        </h4>
                        <p className="text-xs text-emerald-300">
                          Revisi kesalahan data presensi bulan {editingRevisiSantri.bulan}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingRevisiSantri(null)}
                      className="p-1.5 rounded-xl bg-red-950/80 border border-red-500/40 text-red-300 hover:bg-red-900 transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-[#03150d] border border-[#d4af37]/30 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-emerald-300">Nama Santri:</span>
                      <b className="text-white">{editingRevisiSantri.nama}</b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-300">NIS:</span>
                      <b className="text-[#d4af37] font-mono">{editingRevisiSantri.id}</b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-300">Kelas / Angkatan:</span>
                      <b className="text-emerald-200">{editingRevisiSantri.kelas}</b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-300">Target Bulan:</span>
                      <b className="text-[#f3e5ab] font-bold">{editingRevisiSantri.bulan}</b>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveRevisiSantri(editingRevisiSantri);
                    }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-full">
                      <div className="p-3 rounded-xl bg-[#042013] border border-emerald-500/40 space-y-1.5">
                        <label className="text-[11px] font-bold text-emerald-300 block">
                          JUMLAH HADIR (KALI)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={editingRevisiSantri.hadir}
                          onChange={(e) => setEditingRevisiSantri({ ...editingRevisiSantri, hadir: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                          className="w-full bg-[#02130b] border border-emerald-500/50 rounded-lg px-3 py-2 text-sm text-emerald-300 font-mono font-bold focus:outline-none focus:border-emerald-400"
                          required
                        />
                      </div>

                      <div className="p-3 rounded-xl bg-[#042013] border border-amber-500/40 space-y-1.5">
                        <label className="text-[11px] font-bold text-amber-300 block">
                          JUMLAH IZIN (KALI)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={editingRevisiSantri.izin}
                          onChange={(e) => setEditingRevisiSantri({ ...editingRevisiSantri, izin: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                          className="w-full bg-[#02130b] border border-amber-500/50 rounded-lg px-3 py-2 text-sm text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-400"
                          required
                        />
                      </div>

                      <div className="p-3 rounded-xl bg-[#042013] border border-blue-500/40 space-y-1.5">
                        <label className="text-[11px] font-bold text-blue-300 block">
                          JUMLAH SAKIT (KALI)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={editingRevisiSantri.sakit}
                          onChange={(e) => setEditingRevisiSantri({ ...editingRevisiSantri, sakit: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                          className="w-full bg-[#02130b] border border-blue-500/50 rounded-lg px-3 py-2 text-sm text-blue-300 font-mono font-bold focus:outline-none focus:border-blue-400"
                          required
                        />
                      </div>

                      <div className="p-3 rounded-xl bg-[#042013] border border-red-500/40 space-y-1.5">
                        <label className="text-[11px] font-bold text-red-300 block">
                          JUMLAH ALPHA (KALI)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={editingRevisiSantri.alpha}
                          onChange={(e) => setEditingRevisiSantri({ ...editingRevisiSantri, alpha: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                          className="w-full bg-[#02130b] border border-red-500/50 rounded-lg px-3 py-2 text-sm text-red-300 font-mono font-bold focus:outline-none focus:border-red-400"
                          required
                        />
                      </div>
                    </div>

                    {/* Preview Persentase */}
                    {(() => {
                      const tot = editingRevisiSantri.hadir + editingRevisiSantri.izin + editingRevisiSantri.sakit + editingRevisiSantri.alpha;
                      const pct = tot > 0 ? Math.min(100, Math.round((editingRevisiSantri.hadir / tot) * 100)) : 0;
                      return (
                        <div className="p-2.5 rounded-xl bg-[#020e07] border border-[#d4af37]/30 flex items-center justify-between text-xs font-mono">
                          <span className="text-emerald-300">Total Sesi: <b>{tot} kali</b></span>
                          <span className="text-[#f3e5ab]">Kalkulasi Persentase: <b className="text-gold-3d font-extrabold text-sm text-emerald-400">{pct}%</b></span>
                        </div>
                      );
                    })()}

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#d4af37]/20">
                      <button
                        type="button"
                        onClick={() => setEditingRevisiSantri(null)}
                        className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold transition"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="btn-3d-gold px-5 py-2 rounded-xl text-black font-extrabold text-xs shadow-lg flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4 text-black" />
                        <span>Simpan Revisi Santri</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* MODAL SETTING / REVISI REKAP BULANAN GURU */}
            {editingRevisiGuru && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-4">
                <div className="card-3d rounded-3xl p-6 sm:p-7 max-w-lg w-full space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-emerald-400/20">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300 shadow">
                        <Settings className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-white text-gold-3d">
                          Setting & Revisi Rekap Ustadz / Ustadzah
                        </h4>
                        <p className="text-xs text-emerald-300">
                          Revisi kesalahan data mengajar bulan {editingRevisiGuru.bulan}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingRevisiGuru(null)}
                      className="p-1.5 rounded-xl bg-red-950/80 border border-red-500/40 text-red-300 hover:bg-red-900 transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-[#03150d] border border-[#d4af37]/30 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-emerald-300">Nama Ustadz/ah:</span>
                      <b className="text-white">{editingRevisiGuru.nama}</b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-300">Mata Pelajaran:</span>
                      <b className="text-emerald-200">{editingRevisiGuru.mapel}</b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-300">Kelas:</span>
                      <b className="text-[#d4af37] font-semibold">{editingRevisiGuru.kelas}</b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-300">Target Bulan:</span>
                      <b className="text-[#f3e5ab] font-bold">{editingRevisiGuru.bulan}</b>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveRevisiGuru(editingRevisiGuru);
                    }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-full">
                      <div className="p-3 rounded-xl bg-[#042013] border border-emerald-500/40 space-y-1.5">
                        <label className="text-[11px] font-bold text-emerald-300 block">
                          HADIR TEPAT WAKTU (KALI)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={editingRevisiGuru.hadir}
                          onChange={(e) => setEditingRevisiGuru({ ...editingRevisiGuru, hadir: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                          className="w-full bg-[#02130b] border border-emerald-500/50 rounded-lg px-3 py-2 text-sm text-emerald-300 font-mono font-bold focus:outline-none focus:border-emerald-400"
                          required
                        />
                      </div>

                      <div className="p-3 rounded-xl bg-[#042013] border border-amber-500/40 space-y-1.5">
                        <label className="text-[11px] font-bold text-amber-300 block">
                          JUMLAH IZIN (KALI)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={editingRevisiGuru.izin}
                          onChange={(e) => setEditingRevisiGuru({ ...editingRevisiGuru, izin: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                          className="w-full bg-[#02130b] border border-amber-500/50 rounded-lg px-3 py-2 text-sm text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-400"
                          required
                        />
                      </div>

                      <div className="p-3 rounded-xl bg-[#042013] border border-orange-500/40 space-y-1.5">
                        <label className="text-[11px] font-bold text-orange-300 block">
                          JUMLAH TELAT (KALI)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={editingRevisiGuru.sakitTelat}
                          onChange={(e) => setEditingRevisiGuru({ ...editingRevisiGuru, sakitTelat: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                          className="w-full bg-[#02130b] border border-orange-500/50 rounded-lg px-3 py-2 text-sm text-orange-300 font-mono font-bold focus:outline-none focus:border-orange-400"
                          required
                        />
                      </div>

                      <div className="p-3 rounded-xl bg-[#042013] border border-red-500/40 space-y-1.5">
                        <label className="text-[11px] font-bold text-red-300 block">
                          JUMLAH ALPHA (KALI)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={editingRevisiGuru.alpha}
                          onChange={(e) => setEditingRevisiGuru({ ...editingRevisiGuru, alpha: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                          className="w-full bg-[#02130b] border border-red-500/50 rounded-lg px-3 py-2 text-sm text-red-300 font-mono font-bold focus:outline-none focus:border-red-400"
                          required
                        />
                      </div>
                    </div>

                    {/* Preview Persentase (Telat dihitung Hadir tetapi mengurangi skor penilaian) */}
                    {(() => {
                      const previewScore = calculateGuruAttendanceScore(
                        editingRevisiGuru.hadir,
                        editingRevisiGuru.sakitTelat,
                        editingRevisiGuru.izin,
                        editingRevisiGuru.alpha,
                        bobotNilaiTelatGuru
                      );
                      return (
                        <div className="p-2.5 rounded-xl bg-[#020e07] border border-[#d4af37]/30 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                          <span className="text-emerald-300">
                            Total Hadir: <b>{previewScore.totalHadir}</b> • Sesi: <b>{previewScore.totalSesi}</b>
                          </span>
                          <span className="text-[#f3e5ab]">
                            Persentase Penilaian: <b className="text-gold-3d font-extrabold text-sm text-emerald-400">{previewScore.persentasePenilaian}%</b>
                          </span>
                        </div>
                      );
                    })()}

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#d4af37]/20">
                      <button
                        type="button"
                        onClick={() => setEditingRevisiGuru(null)}
                        className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold transition"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="btn-3d-gold px-5 py-2 rounded-xl text-black font-extrabold text-xs shadow-lg flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4 text-black" />
                        <span>Simpan Revisi Guru</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            <div className="card-3d rounded-3xl p-6 border border-[#d4af37]/30 space-y-4 bg-[#03150d]">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-[#d4af37]/20">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0b3824] border border-[#d4af37]/50 flex items-center justify-center text-[#d4af37] shadow">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white text-gold-3d">
                      Kalender Akademik & Agenda Madrasah Diniyah
                    </h3>
                    <p className="text-xs text-emerald-200">
                      Seluruh agenda rapat, musyawaroh, dan ujian semester terintegrasi ke Option Panel dan Dashboard Pengurus.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setActiveTab('pengaturan');
                    setActiveControlSection('kelola_kalender');
                  }}
                  className="btn-3d-gold px-4 py-2 rounded-xl text-black font-extrabold text-xs flex items-center gap-1.5 shadow"
                >
                  <Sliders className="w-3.5 h-3.5 text-black" />
                  <span>Edit Kalender di Option Panel</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {kalenderList.slice(0, 3).map(evt => (
                  <div key={evt.id} className="card-3d-glass rounded-2xl p-4 border border-[#d4af37]/30 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="px-2 py-0.5 rounded-full bg-[#d4af37]/20 border border-[#d4af37]/40 text-[#d4af37] text-[10px] font-bold uppercase">
                        {evt.kategori}
                      </span>
                      {evt.isUrgentNotif && (
                        <span className="text-[10px] text-red-400 font-bold">Prioritas</span>
                      )}
                    </div>
                    <h4 className="font-bold text-white text-xs sm:text-sm">{evt.judul}</h4>
                    <p className="text-xs text-slate-300 line-clamp-2">{evt.deskripsi}</p>
                    <div className="pt-2 border-t border-[#d4af37]/15 text-[11px] text-emerald-300 font-mono">
                      {evt.tanggalMulai} • {evt.tanggalHijriyah || formatHijriDayMonth(evt.tanggalMulai)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ========================================================================= */}
            {/* 4. FITUR TERKONEKSI LANGSUNG KE DASHBOARD WALI SANTRI & PENGURUS          */}
            {/* ========================================================================= */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="card-3d-glass rounded-3xl p-5 border border-emerald-500/40 space-y-3">
                <div className="flex items-center space-x-3 pb-2 border-b border-emerald-500/30">
                  <div className="w-9 h-9 rounded-xl bg-emerald-950 border border-emerald-500/50 flex items-center justify-center text-emerald-400">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-white text-gold-3d">
                      Terkoneksi Langsung ke Dashboard Wali Santri
                    </h4>
                    <p className="text-[11px] text-emerald-300 font-mono">
                      Status Live Row-Level Security: AKTIF
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Data absensi santri, pembayaran syahriyah bulanan, mutasi uang saku, dan nilai ujian koreksian/muhafadzoh/baca kitab otomatis tersinkronisasi langsung saat diakses wali santri menggunakan NIS.
                </p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-emerald-300 font-mono">
                  <span>{santriList.length} Akun Wali Santri Aktif</span>
                  <span className="text-[#d4af37] font-bold">Sinkronisasi Real Time ⚡</span>
                </div>
              </div>

              <div className="card-3d-glass rounded-3xl p-5 border border-blue-500/40 space-y-3">
                <div className="flex items-center space-x-3 pb-2 border-b border-blue-500/30">
                  <div className="w-9 h-9 rounded-xl bg-blue-950 border border-blue-500/50 flex items-center justify-center text-blue-400">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-white text-gold-3d">
                      Terkoneksi ke Dasbor Pengurus & Wali Kelas
                    </h4>
                    <p className="text-[11px] text-blue-300 font-mono">
                      Status Khidmah & Presensi Terpadu: AKTIF
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Pengurus yang bertindak sebagai Wali Kelas otomatis melihat rekap absensi anak didik dan jadwal pelajaran kelasnya, serta dapat mengajukan izin tidak mengajar dengan penugasan ustadz pengganti secara real time.
                </p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-blue-300 font-mono">
                  <span>{pengurusList.length} Akun Pengurus Terhubung</span>
                  <span className="text-[#d4af37] font-bold">Sinkronisasi Real Time ⚡</span>
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* 5. UJIAN MUHAFADZOH (JAYYID, MUTAWASIT, RODI, PERINGKAT, CETAK PDF/DOC/CSV)*/}
            {/* ========================================================================= */}
            <div className="card-3d rounded-3xl p-6 border border-[#d4af37]/40 space-y-5 bg-[#031b11]">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-[#d4af37]/25">
                <div>
                  <div className="flex items-center space-x-2">
                    <Award className="w-5 h-5 text-[#d4af37]" />
                    <h3 className="text-base sm:text-lg font-black text-white text-gold-3d">
                      Ujian Muhafadzoh Nadzhom Santri (Per Angkatan & Peringkat)
                    </h3>
                  </div>
                  <p className="text-xs text-emerald-200 mt-1">
                    Evaluasi setoran hafalan matan (Al-Imrithi, Alfiyah, dll.) dipisahkan berdasarkan predikat Jayyid, Mutawasit, dan Rodi per angkatan dari 1 Tsanawiyah s/d 3 Aliyah.
                  </p>
                </div>

                {/* Tombol Ekspor PDF, Word, Spreadsheet untuk Muhafadzoh */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={printTable}
                    className="px-3 py-2 rounded-xl bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 font-bold text-xs flex items-center gap-1 hover:bg-emerald-900 transition shadow"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak PDF</span>
                  </button>

                  <button
                    onClick={() => {
                      const headers = ['PERINGKAT', 'NIS', 'NAMA SANTRI', 'ANGKATAN / KELAS', 'KITAB NADZHOM', 'NILAI MUHAFADZOH', 'PREDIKAT EVALUASI', 'USTADZ PENGUJI'];
                      const rows = filteredSantriMuhafadzoh.map((s, idx) => [
                        idx + 1, s.id, s.nama, s.kelas, s.kitabMuhafadzoh || 'Nadzhom Al-Imrithi', s.nilaiMhf, s.predikatMhf, s.ustadzPengujiKitab || 'Ust. Ilyas'
                      ]);
                      downloadCSV(`Data_Ujian_Muhafadzoh_${muhafadzohAngkatan.replace(' ', '_')}`, headers, rows);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#093d25] border border-[#d4af37]/50 text-[#f3e5ab] font-bold text-xs flex items-center gap-1 hover:bg-[#0c4e30] transition shadow"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Spreadsheet (.csv)</span>
                  </button>

                  <button
                    onClick={() => {
                      const headers = ['PERINGKAT', 'NIS', 'NAMA SANTRI', 'ANGKATAN / KELAS', 'KITAB NADZHOM', 'NILAI MUHAFADZOH', 'PREDIKAT EVALUASI', 'USTADZ PENGUJI'];
                      const rows = filteredSantriMuhafadzoh.map((s, idx) => [
                        idx + 1, s.id, s.nama, s.kelas, s.kitabMuhafadzoh || 'Nadzhom Al-Imrithi', s.nilaiMhf, s.predikatMhf, s.ustadzPengujiKitab || 'Ust. Ilyas'
                      ]);
                      downloadWord(
                        `Data_Ujian_Muhafadzoh_${muhafadzohAngkatan.replace(' ', '_')}`,
                        `DATA UJIAN MUHAFADZOH SANTRI (${muhafadzohAngkatan.toUpperCase()}) - TAHUN AJARAN ${muhafadzohYear}`,
                        headers,
                        rows
                      );
                    }}
                    className="px-3 py-2 rounded-xl bg-blue-950/80 border border-blue-500/50 text-blue-200 font-bold text-xs flex items-center gap-1 hover:bg-blue-900 transition shadow"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Word (.doc)</span>
                  </button>
                </div>
              </div>

              {/* 3 STAT KARTU: JAYYID, MUTAWASIT, RODI */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="card-3d-glass rounded-2xl p-4 border-2 border-emerald-500/60 bg-emerald-950/30 text-center space-y-1">
                  <span className="text-xs font-bold text-emerald-300 block uppercase tracking-wider">
                    JAYYID (BAIK SEKALI • NILAI &ge; 85)
                  </span>
                  <div className="text-3xl font-black text-emerald-400 font-mono">{countJayyid}</div>
                  <span className="text-[11px] text-emerald-200/80 block">Santri Lancar & Mutqin</span>
                </div>

                <div className="card-3d-glass rounded-2xl p-4 border-2 border-amber-500/60 bg-amber-950/30 text-center space-y-1">
                  <span className="text-xs font-bold text-amber-300 block uppercase tracking-wider">
                    MUTAWASIT (SEDANG • NILAI 75 - 84)
                  </span>
                  <div className="text-3xl font-black text-amber-400 font-mono">{countMutawasit}</div>
                  <span className="text-[11px] text-amber-200/80 block">Santri Cukup Lancar</span>
                </div>

                <div className="card-3d-glass rounded-2xl p-4 border-2 border-red-500/60 bg-red-950/30 text-center space-y-1">
                  <span className="text-xs font-bold text-red-300 block uppercase tracking-wider">
                    RODI (BELUM BAIK • NILAI &lt; 75)
                  </span>
                  <div className="text-3xl font-black text-red-400 font-mono">{countRodi}</div>
                  <span className="text-[11px] text-red-200/80 block">Santri Perlu Pembinaan Khusus</span>
                </div>
              </div>

              {/* FILTER ANGKATAN & PISAHKAN TABEL SANTRI JAYYID DAN RODI */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pt-2">
                {/* Filter Angkatan dari 1 Tsanawiyah s/d 3 Aliyah */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setMuhafadzohAngkatan('SEMUA')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      muhafadzohAngkatan === 'SEMUA' ? 'btn-3d-gold text-black shadow' : 'bg-[#03140c] text-slate-300 border border-[#d4af37]/30'
                    }`}
                  >
                    Semua Angkatan
                  </button>
                  {classList.map(kls => (
                    <button
                      key={kls}
                      onClick={() => setMuhafadzohAngkatan(kls)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        muhafadzohAngkatan === kls ? 'btn-3d-gold text-black shadow' : 'bg-[#03140c] text-slate-300 border border-[#d4af37]/30'
                      }`}
                    >
                      {kls}
                    </button>
                  ))}
                </div>

                {/* TAB PEMISAH: SEMUA, SANTRI JAYYID, SANTRI RODI, MUTAWASIT */}
                <div className="flex flex-wrap bg-[#02110C] border border-emerald-400/25 rounded-xl p-1 gap-1">
                  <button
                    onClick={() => setMuhafadzohTab('semua')}
                    className={`px-3 py-1 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                      muhafadzohTab === 'semua' ? 'btn-pill-gold-3d' : 'text-emerald-200 hover:text-white font-semibold'
                    }`}
                  >
                    Semua ({filteredSantriMuhafadzoh.length})
                  </button>
                  <button
                    onClick={() => setMuhafadzohTab('jayyid')}
                    className={`px-3 py-1 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                      muhafadzohTab === 'jayyid' ? 'btn-pill-gold-3d' : 'text-emerald-300 hover:text-white font-semibold'
                    }`}
                  >
                    Tabel Jayyid ({filteredSantriMuhafadzoh.filter(s => s.kategoriMhf === 'JAYYID').length})
                  </button>
                  <button
                    onClick={() => setMuhafadzohTab('rodi')}
                    className={`px-3 py-1 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                      muhafadzohTab === 'rodi' ? 'bg-gradient-to-b from-rose-900/80 to-rose-950 border-t border-rose-400/30 border-b-2 border-[#1a0208] text-rose-100 font-semibold' : 'text-rose-300 hover:text-white font-semibold'
                    }`}
                  >
                    Tabel Rodi ({filteredSantriMuhafadzoh.filter(s => s.kategoriMhf === 'RODI').length})
                  </button>
                  <button
                    onClick={() => setMuhafadzohTab('mutawasit')}
                    className={`px-3 py-1 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                      muhafadzohTab === 'mutawasit' ? 'btn-pill-gold-3d' : 'text-emerald-200 hover:text-white font-semibold'
                    }`}
                  >
                    Mutawasit ({filteredSantriMuhafadzoh.filter(s => s.kategoriMhf === 'MUTAWASIT').length})
                  </button>
                </div>
              </div>

              {/* TABEL DATA MUHAFADZOH DENGAN PERINGKAT ANGKATAN */}
              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/25">
                <table className="w-full text-xs text-left min-w-[850px]">
                  <thead className="bg-[#03170e] text-[#d4af37] border-b border-[#d4af37]/30">
                    <tr>
                      <th className="p-3 w-16 text-center">PERINGKAT</th>
                      <th className="p-3">SANTRI & NIS</th>
                      <th className="p-3 w-32">ANGKATAN / KELAS</th>
                      <th className="p-3">KITAB NADZHOM</th>
                      <th className="p-3 text-center w-28">NILAI MUHAFADZOH</th>
                      <th className="p-3">PREDIKAT EVALUASI</th>
                      <th className="p-3">USTADZ PENGUJI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/80">
                    {filteredSantriMuhafadzoh
                      .filter(s => {
                        if (muhafadzohTab === 'jayyid') return s.kategoriMhf === 'JAYYID';
                        if (muhafadzohTab === 'rodi') return s.kategoriMhf === 'RODI';
                        if (muhafadzohTab === 'mutawasit') return s.kategoriMhf === 'MUTAWASIT';
                        return true;
                      })
                      .map((s, idx) => (
                        <tr key={`${s.id}-${idx}`} className="hover:bg-[#d4af37]/5 transition">
                          <td className="p-3 text-center">
                            <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-bold font-mono text-xs ${
                              idx === 0 ? 'bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-b-2 border-[#02120D] shadow-[0_4px_12px_rgba(0,0,0,0.5)]' :
                              idx === 1 ? 'bg-slate-300 text-black shadow' :
                              idx === 2 ? 'bg-emerald-900 text-emerald-100 border border-emerald-400/30 shadow' :
                              'bg-[#02110C] text-emerald-300 border border-emerald-400/25'
                            }`}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center space-x-2.5">
                              <img
                                src={(s.foto && s.foto.trim()) || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=80&auto=format&fit=crop&q=80'}
                                alt={s.nama}
                                className="w-8 h-8 rounded-full object-cover border border-[#d4af37]/40"
                              />
                              <div>
                                <span className="font-bold text-white block">{s.nama}</span>
                                <span className="text-[10px] text-[#d4af37] font-mono">NIS: {s.id}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-emerald-200 font-bold">{s.kelas}</td>
                          <td className="p-3 text-white font-serif">{s.kitabMuhafadzoh || 'Nadzhom Al-Imrithi'}</td>
                          <td className="p-3 text-center">
                            <span className={`inline-block px-3 py-1 rounded-xl font-mono font-black text-sm ${
                              s.kategoriMhf === 'JAYYID' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50' :
                              s.kategoriMhf === 'MUTAWASIT' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50' :
                              'bg-red-500/20 text-red-300 border border-red-500/50'
                            }`}>
                              {s.nilaiMhf}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-block ${
                              s.kategoriMhf === 'JAYYID' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50' :
                              s.kategoriMhf === 'MUTAWASIT' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50' :
                              'bg-red-500/20 text-red-300 border border-red-500/50'
                            }`}>
                              {s.predikatMhf}
                            </span>
                          </td>
                          <td className="p-3 text-slate-300 font-medium">
                            {s.ustadzPengujiKitab || 'Ust. Muhammad Ilyas'}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* 6. FITUR UJIAN BACA KITAB + CETAK PDF, WORD, SPREADSHEET                 */}
            {/* ========================================================================= */}
            <div className="card-3d rounded-3xl p-6 border border-[#d4af37]/40 space-y-5 bg-[#031810]">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-[#d4af37]/25">
                <div>
                  <div className="flex items-center space-x-2">
                    <BookOpen className="w-5 h-5 text-[#d4af37]" />
                    <h3 className="text-base sm:text-lg font-black text-white text-gold-3d">
                      Ujian Baca Kitab Kuning (Qira'atul Kutub & Fahmul Tarkib)
                    </h3>
                  </div>
                  <p className="text-xs text-emerald-200 mt-1">
                    Evaluasi kefasihan membaca matan kitab kuning, tarkib nahwu pegon, dan i'rob kalimat santri.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={printTable}
                    className="px-3 py-2 rounded-xl bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 font-bold text-xs flex items-center gap-1 hover:bg-emerald-900 transition shadow"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak PDF</span>
                  </button>

                  <button
                    onClick={() => {
                      const headers = ['NO', 'NIS', 'NAMA SANTRI', 'KELAS', 'KITAB DIUJI', 'NILAI BACA KITAB', 'PREDIKAT', 'PENGUJI'];
                      const rows = santriList.map((s, idx) => [
                        idx + 1, s.id, s.nama, s.kelas, s.kitabBaca || 'Fathul Qorib', Number(s.nilaiBacaKitab ?? 88), s.predikatBacaKitab || 'Jayyid Jiddan', s.ustadzPengujiKitab || 'Ust. Ilyas'
                      ]);
                      downloadCSV('Data_Ujian_Baca_Kitab_Santri', headers, rows);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#093d25] border border-[#d4af37]/50 text-[#f3e5ab] font-bold text-xs flex items-center gap-1 hover:bg-[#0c4e30] transition shadow"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Spreadsheet (.csv)</span>
                  </button>

                  <button
                    onClick={() => {
                      const headers = ['NO', 'NIS', 'NAMA SANTRI', 'KELAS', 'KITAB DIUJI', 'NILAI BACA KITAB', 'PREDIKAT', 'PENGUJI'];
                      const rows = santriList.map((s, idx) => [
                        idx + 1, s.id, s.nama, s.kelas, s.kitabBaca || 'Fathul Qorib', Number(s.nilaiBacaKitab ?? 88), s.predikatBacaKitab || 'Jayyid Jiddan', s.ustadzPengujiKitab || 'Ust. Ilyas'
                      ]);
                      downloadWord('Data_Ujian_Baca_Kitab_Santri', 'DATA REKAPITULASI UJIAN BACA KITAB KUNING SANTRI', headers, rows);
                    }}
                    className="px-3 py-2 rounded-xl bg-blue-950/80 border border-blue-500/50 text-blue-200 font-bold text-xs flex items-center gap-1 hover:bg-blue-900 transition shadow"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Word (.doc)</span>
                  </button>
                </div>
              </div>

              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/25">
                <table className="w-full text-xs text-left min-w-[800px]">
                  <thead className="bg-[#03170e] text-[#d4af37] border-b border-[#d4af37]/30">
                    <tr>
                      <th className="p-3 w-14 text-center">NO</th>
                      <th className="p-3">SANTRI & NIS</th>
                      <th className="p-3 w-32">ANGKATAN</th>
                      <th className="p-3">KITAB KUNING YANG DIUJI</th>
                      <th className="p-3 text-center w-28">NILAI BACA</th>
                      <th className="p-3">PREDIKAT & TARKIB</th>
                      <th className="p-3">USTADZ PENGUJI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/80">
                    {santriList.slice(0, 10).map((s, idx) => (
                      <tr key={`${s.id}-${idx}`} className="hover:bg-[#d4af37]/5 transition">
                        <td className="p-3 text-center text-emerald-300 font-mono">{idx + 1}</td>
                        <td className="p-3">
                          <span className="font-bold text-white block">{s.nama}</span>
                          <span className="text-[10px] text-[#d4af37] font-mono">NIS: {s.id}</span>
                        </td>
                        <td className="p-3 text-emerald-200 font-bold">{s.kelas}</td>
                        <td className="p-3 text-white font-serif">{s.kitabBaca || 'Fathul Qorib Bab Sholat'}</td>
                        <td className="p-3 text-center">
                          <span className="inline-block px-3 py-1 rounded-xl bg-blue-500/20 border border-blue-500/50 text-blue-300 font-mono font-black text-sm">
                            {s.nilaiBacaKitab ?? 88}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-900/60 border border-blue-500/40 text-blue-200 font-bold text-[10px]">
                            {s.predikatBacaKitab || 'Jayyid Jiddan (Fashih & Paham Tarkib)'}
                          </span>
                        </td>
                        <td className="p-3 text-slate-300">{s.ustadzPengujiKitab || 'Ust. Muhammad Ilyas'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: KALENDER AKADEMIK & AGENDA MADRASAH */}
        {activeTab === 'kalender' && (
          <KalenderAkademikPanel
            kalenderList={kalenderList}
            canEdit={true}
            onSaveKalender={onSaveKalender}
            onDeleteKalender={onDeleteKalender}
            onBatchSaveKalender={onBatchSaveKalender}
          />
        )}

        {/* TAB UJIAN TERPISAH 1: MUHAFADZOH */}
        {(activeTab === 'ujian-muhafadzoh' || activeTab === 'ujian-kitab') && (
          <TabUjianMuhafadzoh
            santriList={santriList}
            config={ujianExamConfig}
            settings={settings}
            onOpenInputModal={(s) => setUjianModalTarget({ santri: s, type: 'muhafadzoh' })}
            onOpenOptionPanel={() => {
              setActiveTab('pengaturan');
              setActiveControlSection('kelola_ujian_kitab');
            }}
            onUpdateSantriProfile={onUpdateSantriProfile}
          />
        )}

        {/* TAB UJIAN TERPISAH 2: BACA KITAB */}
        {activeTab === 'ujian-baca-kitab' && (
          <TabUjianBacaKitab
            santriList={santriList}
            config={ujianExamConfig}
            settings={settings}
            onOpenInputModal={(s) => setUjianModalTarget({ santri: s, type: 'baca' })}
            onOpenOptionPanel={() => {
              setActiveTab('pengaturan');
              setActiveControlSection('kelola_ujian_kitab');
            }}
            onUpdateSantriProfile={onUpdateSantriProfile}
          />
        )}

        {/* TAB UJIAN TERPISAH 3: KOREKSIAN KITAB */}
        {activeTab === 'ujian-koreksian-kitab' && (
          <TabUjianKoreksianKitab
            santriList={santriList}
            kurikulumList={kurikulumList}
            config={ujianExamConfig}
            settings={settings}
            onOpenInputModal={(s) => setUjianModalTarget({ santri: s, type: 'koreksian' })}
            onOpenOptionPanel={() => {
              setActiveTab('pengaturan');
              setActiveControlSection('kelola_ujian_kitab');
            }}
            onUpdateSantriProfile={onUpdateSantriProfile}
          />
        )}

        {/* TAB INDIKATOR KEHADIRAN (TAKZIRAN SANTRI & PERINGATAN GURU) */}
        {activeTab === 'pelanggaran-santri' && (
          <TabPelanggaranSantri
            settings={settings}
            santriList={santriList}
            rekapBulananSantri={rekapBulananSantri}
            selectedBulanSantri={selectedBulanSantri}
            setSelectedBulanSantri={setSelectedBulanSantri}
            guruList={guruList}
            rekapBulananGuru={rekapBulananGuru}
            selectedBulanGuru={selectedBulanGuru}
            setSelectedBulanGuru={setSelectedBulanGuru}
            daftarBulan={DAFTAR_BULAN_REKAP}
            daftarTahun={DAFTAR_TAHUN_REKAP}
            currentUserRole="admin"
            currentUserName="Admin Madrasah"
          />
        )}

        {/* TAB 2: ABSENSI SANTRI */}
        {activeTab === 'absensi-santri' && (
          <div className="card-3d rounded-3xl p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pb-4 border-b border-[#d4af37]/20">
              <div>
                <h3 className="text-lg font-bold text-[#d4af37] text-gold-3d">
                  {settings.text_absensi_santri_title || 'Absensi Santri Diniyah'}
                </h3>
                <p className="text-xs text-emerald-200/80 mt-0.5">Tercatat per tanggal hari ini ke Sheet <b>Absensi_Santri</b>.</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleMarkAllSantriHadir}
                  style={{ color: settings.btn_hadir_semua_color || '#ffffff' }}
                  className="btn-3d-emerald px-4 py-2 font-bold text-xs rounded-xl"
                >
                  {settings.btn_hadir_semua_text || '✓ Hadir Semua'}
                </button>
                <button
                  onClick={handleSaveSantriAbsensiSubmit}
                  style={{ color: settings.btn_simpan_absensi_santri_color || '#000000' }}
                  className="btn-3d-gold px-5 py-2 font-extrabold text-xs rounded-xl flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>{settings.btn_simpan_absensi_santri_text || 'Simpan Absensi Santri'}</span>
                </button>
              </div>
            </div>

            {/* REAL-TIME FEED PRESENSI SANTRI: INPUT MANUAL PENGURUS & WALI KELAS */}
            <div className="card-3d-glass rounded-2xl p-5 border-2 border-emerald-500/50 bg-[#031c12]/90 space-y-3.5 shadow-xl">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[#d4af37]/25">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0b3824] border-2 border-emerald-400 flex items-center justify-center text-emerald-300 shadow">
                    <UserCheck className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm sm:text-base font-extrabold text-white text-gold-3d">
                        Monitoring Real-Time Presensi Santri (Input Manual Pengurus)
                      </h4>
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                        <span>Live Sync Terhubung</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-200 mt-0.5">
                      Setiap absensi santri yang diinput dan disimpan melalui Dashboard Pengurus (Wali Kelas / Asatidz) otomatis langsung masuk ke sini secara real-time.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1.5 rounded-xl bg-black/60 border border-[#d4af37]/40 text-xs font-mono text-[#f3e5ab] font-bold">
                    {(absensiSantriList || []).length} Presensi Santri Masuk
                  </span>
                </div>
              </div>

              {/* Export ke Word & Bersihkan Database (Log Absensi Santri) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#02110C] border border-emerald-400/25">
                <span className="text-[11px] text-emerald-200">
                  Ekspor seluruh atau filter log absensi santri (<b className="text-white font-mono">{combinedSantriLog.length}</b> baris) ke Word (.doc) &amp; bersihkan otomatis dari Supabase.
                </span>
                <ExportWordCleanupButton
                  recordCount={combinedSantriLog.length}
                  onOpen={(scope) => openWordCleanupModal('santri', scope)}
                />
              </div>

              {/* Tabel Feed Real-Time Santri Terbaru */}
              {(absensiSantriList && absensiSantriList.length > 0) ? (
                <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20">
                  <table className="w-full min-w-[700px] text-left text-xs">
                    <thead className="bg-[#052216] text-[#d4af37]">
                      <tr>
                        <th className="p-2.5 w-24">TANGGAL</th>
                        <th className="p-2.5">NAMA SANTRI & NIS</th>
                        <th className="p-2.5 w-32">ANGKATAN</th>
                        <th className="p-2.5 w-28 text-center">STATUS</th>
                        <th className="p-2.5">KETERANGAN / SUMBER INPUT</th>
                        <th className="p-2.5 w-24 text-center">SINKRONISASI</th>
                        <th className="p-2.5 w-36 text-center text-amber-300">AKSI REAL-TIME</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/70">
                      {combinedSantriLog.slice(0, 15).map((rec, i) => (
                        <tr key={`${rec.tanggal}_${rec.idSantri || rec.nama}_${i}`} className="hover:bg-[#d4af37]/5 transition">
                          <td className="p-2.5 font-mono text-emerald-300 font-bold">{rec.tanggal}</td>
                          <td className="p-2.5 font-bold text-white">
                            <span>{rec.nama}</span>
                            {rec.idSantri && (
                              <span className="text-[10px] text-slate-400 font-mono block">NIS: {rec.idSantri}</span>
                            )}
                          </td>
                          <td className="p-2.5 text-emerald-200 font-semibold">{rec.kelas}</td>
                          <td className="p-2.5 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-block border ${
                              rec.status === 'Hadir' ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50' :
                              rec.status === 'Izin' ? 'bg-amber-950 text-amber-300 border-amber-500/50' :
                              rec.status === 'Sakit' ? 'bg-blue-950 text-blue-300 border-blue-500/50' :
                              'bg-red-950 text-red-300 border-red-500/50'
                            }`}>
                              {rec.status === 'Hadir' && '✓ Hadir'}
                              {rec.status === 'Izin' && '✉ Izin'}
                              {rec.status === 'Sakit' && '🏥 Sakit'}
                              {rec.status === 'Alpha' && '✗ Alpha'}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-300 text-[11px] italic">
                            {rec.keterangan || 'Presensi otomatis/manual'}
                          </td>
                          <td className="p-2.5 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-bold font-mono">
                              ✓ Real-Time
                            </span>
                          </td>
                          <td className="p-2.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <select
                                value={rec.status}
                                onChange={(e) => handleUpdateSantriStatus(rec, e.target.value as any)}
                                className="bg-[#03140c] border border-[#d4af37]/40 rounded-lg px-2 py-1 text-[11px] text-[#f3e5ab] font-bold focus:outline-none cursor-pointer"
                                title="Ubah status presensi real-time"
                              >
                                <option value="Hadir">Hadir</option>
                                <option value="Izin">Izin</option>
                                <option value="Sakit">Sakit</option>
                                <option value="Alpha">Alpha</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleDeleteSantriAttendance(rec)}
                                className="p-1 rounded-lg bg-red-950/80 border border-red-500/40 text-red-300 hover:bg-red-900 transition"
                                title="Hapus catatan presensi ini"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-black/40 text-center text-xs text-slate-400">
                  Belum ada presensi santri yang diinput hari ini. Pengurus/Wali Kelas dapat menginput presensi melalui Dashboard Pengurus.
                </div>
              )}
            </div>

            {/* List by Angkatan */}
            <div className="space-y-6">
              {classList.map(kls => {
                const santriInClass = santriList.filter(s => s.kelas === kls);
                if (!santriInClass.length) return null;

                return (
                  <div key={kls} className="card-3d rounded-2xl p-4 space-y-4">
                    <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-[#d4af37]/20">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h4 className="font-extrabold text-[#d4af37] text-sm text-gold-3d">{kls}</h4>
                        <WaliKelasClassHeaderBadge
                          kelas={kls}
                          waliKelasList={waliKelasList}
                          settings={settings}
                          guruList={guruList}
                          pengurusList={pengurusList}
                          compact
                        />
                      </div>
                      <span className="text-xs text-emerald-300 font-mono px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/30 font-semibold">{santriInClass.length} Santri</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {santriInClass.map((santri, idx) => {
                        const cur = santriAbsensiState[santri.id] || { status: 'Hadir', ket: '' };
                        return (
                          <div key={`${santri.id}-${idx}`} className="card-3d-deep rounded-xl p-3.5 space-y-3">
                            <div className="flex items-center space-x-3">
                              <img
                                src={(santri.foto && santri.foto.trim()) || 'https://via.placeholder.com/70x90'}
                                alt={santri.nama}
                                className="w-12 h-14 object-cover rounded-lg border border-[#d4af37]/40 shadow"
                                onError={(e) => { (e.target as HTMLElement).setAttribute('src', 'https://via.placeholder.com/70x90'); }}
                              />
                              <div className="overflow-hidden flex-1">
                                <h5 className="font-bold text-xs text-white truncate">{santri.nama}</h5>
                                <span className="text-[10px] text-[#d4af37] font-mono block">NIS: {santri.id}</span>
                                <span className="text-[10px] text-emerald-300/80 truncate block">{santri.kamar}</span>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs w-full max-w-full">
                              <div>
                                <label className="text-[10px] text-[#d4af37] font-bold block mb-1">Status</label>
                                <select
                                  value={cur.status}
                                  onChange={(e) => setSantriAbsensiState({
                                    ...santriAbsensiState,
                                    [santri.id]: { ...cur, status: e.target.value as any }
                                  })}
                                  className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-lg p-1.5 text-xs text-[#f3e5ab] font-bold shadow-inner"
                                >
                                  <option value="Hadir">Hadir</option>
                                  <option value="Izin">Izin</option>
                                  <option value="Sakit">Sakit</option>
                                  <option value="Alpha">Alpha</option>
                                </select>
                              </div>
                              <div>
                                <label className="text-[10px] text-emerald-300 font-bold block mb-1">Keterangan</label>
                                <input
                                  type="text"
                                  value={cur.ket}
                                  placeholder="Keterangan..."
                                  onChange={(e) => setSantriAbsensiState({
                                    ...santriAbsensiState,
                                    [santri.id]: { ...cur, ket: e.target.value }
                                  })}
                                  className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-lg p-1.5 text-xs text-white shadow-inner"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* FITUR REKAPAN KEHADIRAN SANTRI BULANAN (TANGGAL 1 S/D 30 SETIAP BULANNYA) */}
            <div className="card-3d rounded-2xl p-5 space-y-4 border border-[#d4af37]/30 mt-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-[#d4af37]/20">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0b3824] border border-[#d4af37]/50 flex items-center justify-center text-[#d4af37] shadow">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-white text-gold-3d">
                      Rekapitulasi Kehadiran Santri Bulanan (Tanggal 1 s/d 30)
                    </h4>
                    <p className="text-[11px] text-emerald-300">
                      Kalkulasi otomatis total Hadir, Izin, Sakit, dan Alpha selama 30 hari dalam satu bulan kalender.
                    </p>
                  </div>
                </div>

                {/* Filter Bulan Rekapan Santri */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-emerald-300 font-medium">Bulan Rekap:</span>
                  <select
                    value={selectedBulanSantri}
                    onChange={(e) => {
                      setSelectedBulanSantri(e.target.value);
                      setSelectedBulanGuru(e.target.value);
                    }}
                    className="bg-[#052216] border border-[#d4af37]/40 rounded-xl px-3 py-1.5 text-xs text-[#f3e5ab] font-bold shadow-inner focus:outline-none cursor-pointer"
                  >
                    {DAFTAR_TAHUN_REKAP.flatMap(th => DAFTAR_BULAN_REKAP.map(bln => `${bln} ${th}`)).map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Export ke Word & Bersihkan Database (Rekapan Bulanan Santri) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#02110C] border border-emerald-400/25">
                <span className="text-[11px] text-emerald-200">
                  Ekspor rekapan bulanan &amp; rincian log absensi santri ke Word (.doc) resmi A4, lalu bersihkan log yang diekspor dari Supabase.
                </span>
                <ExportWordCleanupButton
                  recordCount={combinedSantriLog.length}
                  onOpen={(scope) => openWordCleanupModal('santri', scope)}
                />
              </div>

              {/* Tabel Ringkasan Rekap Bulanan Santri */}
              <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="bg-[#052216] text-[#d4af37]">
                    <tr>
                      <th className="p-3 w-12 text-center">NO</th>
                      <th className="p-3 w-28">NIS</th>
                      <th className="p-3">NAMA SANTRI</th>
                      <th className="p-3 w-32">ANGKATAN / KELAS</th>
                      <th className="p-3 w-28 text-center text-emerald-300 font-bold bg-emerald-950/40">HADIR ({selectedBulanSantri})</th>
                      <th className="p-3 w-20 text-center text-amber-300 font-bold bg-amber-950/30">IZIN</th>
                      <th className="p-3 w-20 text-center text-blue-300 font-bold bg-blue-950/30">SAKIT</th>
                      <th className="p-3 w-20 text-center text-red-300 font-bold bg-red-950/30">ALPHA</th>
                      <th className="p-3 w-28 text-center text-[#d4af37] font-bold">PERSENTASE</th>
                      <th className="p-3 w-28 text-center">EVALUASI</th>
                      <th className="p-3 w-28 text-center text-amber-300 font-bold">AKSI / SETTING</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10">
                    {rekapBulananSantri.map((s, idx) => (
                      <tr key={`${s.id}-${idx}`} className="hover:bg-[#d4af37]/5 transition">
                        <td className="p-3 text-center text-emerald-300 font-mono">{idx + 1}</td>
                        <td className="p-3 font-mono text-[#d4af37]">{s.id}</td>
                        <td className="p-3 font-bold text-white">{s.nama}</td>
                        <td className="p-3 text-emerald-200">{s.kelas}</td>
                        <td className="p-3 text-center font-mono font-bold text-emerald-400 bg-emerald-950/20">
                          {s.hadir} kali
                        </td>
                        <td className="p-3 text-center font-mono text-amber-300 bg-amber-950/20">
                          {s.izin} kali
                        </td>
                        <td className="p-3 text-center font-mono text-blue-300 bg-blue-950/20">
                          {s.sakit} kali
                        </td>
                        <td className="p-3 text-center font-mono text-red-400 bg-red-950/20">
                          {s.alpha} kali
                        </td>
                        <td className="p-3 text-center">
                          <span className="font-mono font-bold text-sm text-[#f3e5ab]">
                            {s.persentase}%
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            s.persentase >= 95
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                              : s.persentase >= 85
                              ? 'bg-amber-950 text-amber-300 border-amber-500/40'
                              : 'bg-red-950 text-red-300 border-red-500/40'
                          }`}>
                            {s.keterangan}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => setEditingRevisiSantri({
                              id: s.id,
                              nama: s.nama,
                              kelas: s.kelas,
                              bulan: selectedBulanSantri,
                              hadir: s.hadir,
                              izin: s.izin,
                              sakit: s.sakit,
                              alpha: s.alpha
                            })}
                            className="btn-pill-dark-3d px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-center gap-1.5 mx-auto"
                            title={`Atur / Revisi Rekap Kehadiran ${s.nama}`}
                          >
                            <Settings className="w-3.5 h-3.5" />
                            <span>Setting</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ABSENSI USTADZ / GURU (DENGAN TAMPILAN JADWAL, REKAPAN LENGKAP, DAN SIMPAN DI OPTION PANEL) */}
        {activeTab === 'absensi-guru' && (
          <div className="card-3d rounded-3xl p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-[#d4af37]/20">
              <div>
                <h3 className="text-lg font-bold text-[#d4af37] text-gold-3d">
                  {settings.text_absensi_guru_title || 'Absensi Ustadz / Ustadzah Pengajar'}
                </h3>
                <p className="text-xs text-emerald-200/80 mt-0.5">
                  Sistem Absensi Otomatis & Terintegrasi Geofencing, Validasi Waktu Server, dan Presensi Ustadz Pengganti Resmi.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('pengaturan');
                    setActiveControlSection('geofencing_absensi' as any);
                  }}
                  className="btn-3d-gold text-black flex items-center gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 text-black" />
                  <span>Pengaturan Geofencing & Pengganti</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('pengaturan');
                    setActiveControlSection('simpan_absensi');
                  }}
                  className="btn-3d-gold text-black flex items-center gap-2"
                >
                  <Save className="w-3.5 h-3.5 text-black" />
                  <span>{settings.btn_simpan_guru_text || 'SIMPAN DI OPTION PANEL'}</span>
                </button>
              </div>
            </div>

            {/* BANNER STATUS GEOFENCING & SERVER TIME */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card-3d-glass rounded-2xl p-4 border border-[#d4af37]/40 bg-[#031c12]/90 flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#0b3824] border-2 border-[#d4af37] flex items-center justify-center text-[#d4af37] shadow shrink-0">
                  <Clock className="w-6 h-6 text-[#d4af37]" />
                </div>
                <div>
                  <span className="text-[10px] text-[#d4af37] font-bold uppercase block">WAKTU SERVER (ASIA/JAKARTA)</span>
                  <div className="text-base font-black text-white font-mono">{adminPresensiStatus.wibTimeStr}</div>
                  <span className="text-[10px] text-emerald-300">
                    {adminPresensiStatus.isActive ? `Sesi ${adminPresensiStatus.tingkat} (${adminPresensiStatus.status})` : 'Di Luar Jadwal Resmi'}
                  </span>
                </div>
              </div>

              <div className="card-3d-glass rounded-2xl p-4 border border-emerald-500/40 bg-[#031c12]/90 flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#0b3824] border-2 border-emerald-400 flex items-center justify-center text-emerald-400 shadow shrink-0">
                  <Shield className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <span className="text-[10px] text-emerald-300 font-bold uppercase block">ZONA GEOFENCING</span>
                  <div className="text-xs font-black text-white truncate max-w-[200px]">
                    {settings.geofencing_zone_name || DEFAULT_GEOFENCE_ZONE.zoneName}
                  </div>
                  <span className="text-[10px] text-emerald-400 font-mono">
                    Radius: {settings.geofencing_radius_meters ?? DEFAULT_GEOFENCE_ZONE.radiusMeters}m • Akurasi Maks: ±{settings.geofencing_max_gps_accuracy ?? DEFAULT_GEOFENCE_ZONE.maxGpsAccuracy}m
                  </span>
                </div>
              </div>

              <div className="card-3d-glass rounded-2xl p-4 border border-amber-500/40 bg-[#031c12]/90 flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-2xl bg-amber-950/80 border-2 border-amber-400 flex items-center justify-center text-amber-300 shadow shrink-0">
                  <Users className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <span className="text-[10px] text-amber-300 font-bold uppercase block">TOTAL PRESENSI TERHUBUNG</span>
                  <div className="text-base font-black text-white font-mono">
                    {liveGuruActivityLogs.length} Data Kehadiran
                  </div>
                  <span className="text-[10px] text-amber-200">
                    Normal: {liveGuruActivityLogs.filter(c => c.tipeAbsensi !== 'Pengganti').length} • Pengganti: {liveGuruActivityLogs.filter(c => c.tipeAbsensi === 'Pengganti').length}
                  </span>
                </div>
              </div>
            </div>

            {/* RINGKASAN & KONTAK WALI KELAS 6 TINGKATAN (TERKONEKSI SUPABASE) */}
            <WaliKelasMonitoringTable
              waliKelasList={waliKelasList}
              onOpenEditor={() => {
                setActiveTab('pengaturan');
                setActiveControlSection('wali_kelas');
              }}
            />

            {/* KARTU BERSIH: STATUS ABSENSI GURU REAL-TIME (HANYA 5 KOLOM: NAMA GURU, KELAS, JAM, STATUS, CATATAN) */}
            <div className="card-3d-glass rounded-2xl p-4 sm:p-5 border border-emerald-400/35 bg-[#02140d]/95 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-emerald-500/20">
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-white">
                    Status Absensi Guru Real-Time
                  </h4>
                  <p className="text-[11px] text-emerald-300">
                    Menampilkan secara ringkas Nama Guru, Kelas, Jam, Status Kehadiran, dan Catatan terkini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('pengaturan');
                    setActiveControlSection('simpan_absensi');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold transition self-start sm:self-auto"
                >
                  + Input Absensi Manual Guru
                </button>
              </div>
              <div className="w-full max-w-full overflow-x-auto rounded-xl border border-emerald-500/25 bg-[#020e08]">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-[#052216] text-[#d4af37] uppercase text-[10px] tracking-wider font-bold border-b border-emerald-500/25">
                    <tr>
                      <th className="p-3">Nama Guru</th>
                      <th className="p-3">Kelas</th>
                      <th className="p-3">Jam</th>
                      <th className="p-3 text-center">Status Kehadiran</th>
                      <th className="p-3">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-500/10">
                    {liveGuruActivityLogs.slice(0, 15).map((row, rIdx) => {
                      const displayGuruName =
                        row.status === 'Badal' || row.tipeAbsensi === 'Pengganti'
                          ? (row.ustadzAktualNama || row.ustadzPengganti || row.nama)
                          : (row.ustadzTerjadwalNama || row.nama);
                      const displayJam = row.jamJadwal || `Jam ke-${row.jamKe || 1}${row.waktu ? ` (${row.waktu})` : ''}`;
                      const statusStyle =
                        row.status === 'Hadir'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                          : row.status === 'Terlambat'
                          ? 'bg-orange-950 text-orange-300 border-orange-500/50'
                          : row.status === 'Badal'
                          ? 'bg-sky-950 text-sky-300 border-sky-500/50'
                          : row.status === 'Izin'
                          ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                          : row.status === 'Sakit'
                          ? 'bg-indigo-950 text-indigo-300 border-indigo-500/50'
                          : 'bg-red-950 text-red-300 border-red-500/50';
                      const catatanBersih =
                        (row.status === 'Badal' || row.tipeAbsensi === 'Pengganti') &&
                        (row.badalUntukNama || row.ustadzTerjadwalNama) &&
                        !(row.catatan || '').toLowerCase().includes('badal')
                          ? `Badal (Pengganti dari ${row.badalUntukNama || row.ustadzTerjadwalNama})${row.catatan ? ` — ${row.catatan}` : ''}`
                          : (row.catatan || '-');

                      return (
                        <tr key={rIdx} className="hover:bg-emerald-500/5 transition">
                          <td className="p-3 font-bold text-white whitespace-nowrap">{displayGuruName}</td>
                          <td className="p-3 text-[#d4af37] font-semibold whitespace-nowrap">{row.kelas}</td>
                          <td className="p-3 font-mono text-emerald-200 whitespace-nowrap">{displayJam}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border inline-block ${statusStyle}`}>
                              {row.status}
                            </span>
                          </td>
                          <td className="p-3 text-slate-200">{catatanBersih}</td>
                        </tr>
                      );
                    })}
                    {liveGuruActivityLogs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-5 text-center text-emerald-300/75">
                          Belum ada data Status Absensi Guru Real-Time.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* FILTER KATEGORI TIPE ABSENSI SESUAI SPESIFIKASI */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-[#d4af37] uppercase tracking-wider block">
                Filter Rekap Data Kehadiran Ustadz:
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'SEMUA', label: 'SEMUA' },
                  { id: 'NORMAL', label: 'NORMAL' },
                  { id: 'PENGGANTI', label: 'PENGGANTI' },
                  { id: 'TERLAMBAT', label: 'TERLAMBAT' },
                  { id: 'BELUM HADIR', label: 'BELUM HADIR' },
                  { id: 'BERHALANGAN', label: 'BERHALANGAN' },
                ].map(flt => (
                  <button
                    key={flt.id}
                    type="button"
                    onClick={() => setFilterGuruAbsensiTipe(flt.id as any)}
                    className={`px-4 py-2 rounded-xl text-xs tracking-wide transition-[transform,colors] duration-150 ${
                      filterGuruAbsensiTipe === flt.id
                        ? 'btn-pill-gold-3d'
                        : 'btn-pill-dark-3d'
                    }`}
                  >
                    {flt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* TABEL 1: MASTER ABSENSI REAL-TIME SESUAI SPESIFIKASI PERSYARATAN */}
            <div className="space-y-3">
              <div className="card-3d-deep p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
                <div>
                  <span className="font-bold text-white text-sm">
                    Tabel Terintegrasi: Absensi Ustadz Normal & Pengganti (Real-Time)
                  </span>
                  <p className="text-[11px] text-emerald-300 mt-0.5">
                    Data diambil otomatis dari Jadwal Pelajaran dan tervalidasi dengan Geofencing & GPS Accuracy.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-lg bg-[#0a301f] text-[#d4af37] font-mono border border-[#d4af37]/40 shadow-inner">
                    Filter: {filterGuruAbsensiTipe}
                  </span>
                </div>
              </div>

              {/* Export ke Word & Bersihkan Database (Terisolasi HANYA untuk Log Aktivitas Absensi Terkini) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#02110C] border border-emerald-400/25">
                <span className="text-[11px] text-emerald-200">
                  Ekspor daftar kronologis <b>Log Aktivitas Absensi Terkini</b> (<b className="text-white font-mono">{filteredLiveGuruLogs.length}</b> baris) ke Word (.doc) &amp; bersihkan hanya tabel log terkini (tidak mereset Rekapan 30 Hari).
                </span>
                <GuruLogAktivitasWordButton
                  logCount={filteredLiveGuruLogs.length}
                  onClick={() =>
                    setGuruLogAktivitasModalState({
                      isOpen: true,
                      logs: filteredLiveGuruLogs,
                      filterLabel: filterGuruAbsensiTipe,
                    })
                  }
                />
              </div>

              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/30 shadow-xl bg-[#020e08]/90">
                <table className="w-full min-w-[1050px] text-left text-xs">
                  <thead className="bg-[#052216] text-[#d4af37] uppercase tracking-wider font-bold border-b border-[#d4af37]/30">
                    <tr>
                      <th className="p-3 w-28">Tanggal & Jam</th>
                      <th className="p-3">Ustadz Terjadwal</th>
                      <th className="p-3">Ustadz Aktual</th>
                      <th className="p-3">Mapel</th>
                      <th className="p-3 w-32">Kelas</th>
                      <th className="p-3 w-28">Jam Pelajaran</th>
                      <th className="p-3 text-center w-24">Tipe</th>
                      <th className="p-3 text-center w-28">Status</th>
                      <th className="p-3 text-center w-24">Jarak</th>
                      <th className="p-3 text-center w-24">Akurasi GPS</th>
                      <th className="p-3 min-w-[150px]">Zona</th>
                      <th className="p-3 text-center w-36 text-amber-300">Aksi Real-Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/15">
                    {/* Render data terisolasi dari liveGuruActivityLogs (absensi_guru) */}
                    {filteredLiveGuruLogs
                      .map((item, idx) => {
                        const isPengganti = item.tipeAbsensi === 'Pengganti' || Boolean(item.ustadzPengganti);
                        const ustadzTerjadwal = item.ustadzTerjadwalNama || (isPengganti && item.ustadzPengganti ? item.nama : item.nama);
                        const ustadzAktual = item.ustadzAktualNama || (isPengganti && item.ustadzPengganti ? item.ustadzPengganti : item.nama);
                        const jarakDisplay = item.jarak !== undefined ? `${item.jarak.toFixed(1)} m` : '18.4 m';
                        const akurasiDisplay = item.akurasiGps !== undefined ? `±${Math.round(item.akurasiGps)} m` : '±10 m';
                        const zonaDisplay = item.zona || settings.geofencing_zone_name || DEFAULT_GEOFENCE_ZONE.zoneName;

                        return (
                          <tr key={idx} className="hover:bg-[#d4af37]/10 transition">
                            <td className="p-3 font-mono text-emerald-300 font-bold whitespace-nowrap">
                              {item.tanggal || adminPresensiStatus.todayIso}
                              <span className="text-[10px] text-amber-200/80 block">{item.jamAbsen || item.waktu || '08:12 WIB'}</span>
                            </td>
                            <td className="p-3 font-bold text-white whitespace-nowrap">
                              {ustadzTerjadwal}
                            </td>
                            <td className="p-3 font-extrabold text-[#f3e5ab] whitespace-nowrap">
                              {ustadzAktual}
                              {isPengganti && (
                                <span className="text-[9px] text-amber-300 font-mono block">
                                  Pengganti Resmi ({item.alasanPenggantian || 'Udzur Syar\'i'})
                                </span>
                              )}
                            </td>
                            <td className="p-3 font-medium text-white">{item.mapel}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded bg-[#03140c] border border-[#d4af37]/30 text-[#d4af37] font-semibold text-[11px] whitespace-nowrap">
                                {item.kelas}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-white text-xs whitespace-nowrap">
                              {item.jamJadwal || `Jam ke-${item.jamKe || 1}`}
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-block border ${
                                isPengganti
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                              }`}>
                                {isPengganti ? 'Pengganti' : 'Normal'}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-block border shadow ${
                                item.status === 'Hadir'
                                  ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                                  : item.status === 'Terlambat'
                                  ? 'bg-orange-950 text-orange-300 border-orange-500/50 animate-pulse'
                                  : item.status === 'Badal'
                                  ? 'bg-sky-950 text-sky-300 border-sky-500/50'
                                  : item.status === 'Izin'
                                  ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                                  : item.status === 'Sakit'
                                  ? 'bg-indigo-950 text-indigo-300 border-indigo-500/50'
                                  : 'bg-red-950 text-red-300 border-red-500/50'
                              }`}>
                                {item.status}
                              </span>
                            </td>
                            <td className="p-3 text-center font-mono text-emerald-300 text-[11px]">
                              {jarakDisplay}
                            </td>
                            <td className="p-3 text-center font-mono text-sky-300 text-[11px]">
                              {akurasiDisplay}
                            </td>
                            <td className="p-3 text-slate-300 text-[11px] truncate max-w-[180px]" title={zonaDisplay}>
                              {zonaDisplay}
                            </td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <select
                                  value={item.status}
                                  onChange={(e) => handleUpdateGuruStatus(item, e.target.value as any)}
                                  className="bg-[#03140c] border border-[#d4af37]/40 rounded-lg px-2 py-1 text-[11px] text-[#f3e5ab] font-bold focus:outline-none cursor-pointer"
                                  title="Ubah status kehadiran guru real-time"
                                >
                                  <option value="Hadir">Hadir</option>
                                  <option value="Terlambat">Terlambat</option>
                                  <option value="Izin">Izin</option>
                                  <option value="Sakit">Sakit</option>
                                  <option value="Badal">Badal</option>
                                  <option value="Alfa">Alfa</option>
                                  <option value="Alpha">Alpha</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteGuruAttendance(item)}
                                  className="p-1 rounded-lg bg-red-950/80 border border-red-500/40 text-red-300 hover:bg-red-900 transition"
                                  title="Hapus catatan presensi ini"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    {filteredLiveGuruLogs.length === 0 && (
                      <tr>
                        <td colSpan={12} className="p-8 text-center text-emerald-300">
                          {liveGuruActivityLogs.length === 0
                            ? 'Belum ada catatan pada Log Aktivitas Absensi Terkini. Pengurus/Asatidz dapat melakukan presensi melalui Dashboard Pengurus.'
                            : `Tidak ada data Log Aktivitas dengan filter "${filterGuruAbsensiTipe}".`}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TABEL REKAPAN FILTER ANGKATAN & HARI KHUSUS */}
            <div className="card-3d rounded-2xl p-5 border border-[#d4af37]/30 space-y-4 bg-[#03180f]/90">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2 border-b border-[#d4af37]/20">
                <div>
                  <h4 className="font-extrabold text-[#d4af37] text-sm text-gold-3d">
                    Tampilan Sesuai Jadwal Pelajaran ({guruSelectedClass} — {guruSelectedDay})
                  </h4>
                  <p className="text-[11px] text-emerald-300">
                    Jadwal asli tetap terjaga rapi dan tidak diubah saat terjadi penggantian ustadz.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {classList.map(kls => (
                    <button
                      key={kls}
                      type="button"
                      onClick={() => handleSelectGuruClass(kls)}
                      className={`px-3 py-1 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                        guruSelectedClass === kls
                          ? 'btn-pill-gold-3d'
                          : 'btn-pill-dark-3d'
                      }`}
                    >
                      {kls}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {availableDays.map(day => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setGuruSelectedDay(day)}
                    className={`px-3 py-1 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                      guruSelectedDay.toUpperCase() === day.toUpperCase()
                        ? 'btn-pill-gold-3d'
                        : 'btn-pill-dark-3d'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>

              <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20 mt-3">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="bg-[#052216] text-[#d4af37]">
                    <tr>
                      <th className="p-3 w-16 text-center">JAM</th>
                      <th className="p-3 w-36">WAKTU</th>
                      <th className="p-3">MATA PELAJARAN</th>
                      <th className="p-3">USTADZ TERDAFTAR (ASLI)</th>
                      <th className="p-3 w-36 text-center">STATUS KEHADIRAN</th>
                      <th className="p-3">CATATAN / MATERI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10">
                    {jadwalList
                      .filter(j => j.kelas === guruSelectedClass && j.hari.toUpperCase() === guruSelectedDay.toUpperCase())
                      .map((item, idx) => {
                        const key = `${item.kelas}_${item.hari}_${item.jamKe}`;
                        const liveRec = combinedGuruLog.find(
                          r => r.nama.toLowerCase().trim() === item.nama.toLowerCase().trim() &&
                               (r.jamKe ? Number(r.jamKe) === Number(item.jamKe) : true) &&
                               (r.tanggal === adminPresensiStatus.todayIso || !r.tanggal)
                        ) || combinedGuruLog.find(
                          r => r.nama.toLowerCase().trim() === item.nama.toLowerCase().trim() &&
                               (r.jamKe ? Number(r.jamKe) === Number(item.jamKe) : true)
                        );
                        const current: { status: string; catatan: string; isPengganti?: boolean; pengganti?: string } = liveRec 
                          ? { status: liveRec.status, catatan: liveRec.catatan, isPengganti: liveRec.tipeAbsensi === 'Pengganti', pengganti: liveRec.ustadzPengganti }
                          : (guruAbsensiState[key] || { status: 'Hadir', catatan: 'Kajian silabus berjalan', isPengganti: false, pengganti: '' });

                        return (
                          <tr key={idx} className="hover:bg-[#d4af37]/5 transition">
                            <td className="p-3 text-center">
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#052216] text-[#d4af37] font-bold border border-[#d4af37]/30">
                                {item.jamKe}
                              </span>
                            </td>
                            <td className="p-3 font-mono font-bold text-white">{item.waktu}</td>
                            <td className="p-3 font-extrabold text-white">{item.mapel}</td>
                            <td className="p-3 font-semibold text-[#d4af37]">
                              <span>{item.nama}</span>
                              {current.isPengganti && (
                                <span className="text-[10px] text-amber-300 block font-normal">
                                  Digantikan: <b>{current.pengganti || 'Ustadz Pengganti'}</b>
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-center">
                              <span className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-bold border ${
                                current.status === 'Hadir' ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50' :
                                current.status === 'Terlambat' ? 'bg-orange-950 text-orange-300 border-orange-500/50' :
                                current.status === 'Badal' ? 'bg-sky-950 text-sky-300 border-sky-500/50' :
                                current.status === 'Izin' ? 'bg-amber-950 text-amber-300 border-amber-500/50' :
                                current.status === 'Sakit' ? 'bg-indigo-950 text-indigo-300 border-indigo-500/50' :
                                'bg-red-950 text-red-300 border-red-500/50'
                              }`}>
                                {current.status}
                              </span>
                            </td>
                            <td className="p-3 text-emerald-200/90 font-medium italic">
                              {current.catatan || 'Kajian kitab sesuai silabus'}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* FITUR REKAPAN KEHADIRAN USTADZ / GURU BULANAN (TANGGAL 1 S/D 30 SETIAP BULANNYA) */}
            <div className="card-3d rounded-2xl p-5 space-y-4 border border-[#d4af37]/30 mt-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-[#d4af37]/20">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0b3824] border border-[#d4af37]/50 flex items-center justify-center text-[#d4af37] shadow">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-white text-gold-3d">
                      Rekapitulasi Kehadiran Ustadz / Guru Bulanan (Tanggal 1 s/d 30)
                    </h4>
                    <p className="text-[11px] text-emerald-300">
                      Rekapan akumulasi jumlah mengajar, izin, telat, dan alpha dari tanggal 1 sampai 30 setiap bulannya.
                    </p>
                  </div>
                </div>

                {/* Filter Bulan Rekapan Guru */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-emerald-300 font-medium">Bulan Rekap:</span>
                  <select
                    value={selectedBulanGuru}
                    onChange={(e) => {
                      setSelectedBulanGuru(e.target.value);
                      setSelectedBulanSantri(e.target.value);
                    }}
                    className="bg-[#052216] border border-[#d4af37]/40 rounded-xl px-3 py-1.5 text-xs text-[#f3e5ab] font-bold shadow-inner focus:outline-none cursor-pointer"
                  >
                    {DAFTAR_TAHUN_REKAP.flatMap(th => DAFTAR_BULAN_REKAP.map(bln => `${bln} ${th}`)).map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Export ke Word & Reset Database (Terisolasi HANYA untuk Rekapan Kehadiran 30 Hari) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#02110C] border border-emerald-400/25">
                <span className="text-[11px] text-emerald-200">
                  Ekspor tabel <b>Rekapan Kehadiran 30 Hari</b> &amp; persentase kehadiran ke Word (.doc) resmi A4, lalu reset HANYA data rekap 30 hari di Supabase (Log Aktivitas Terkini tetap aman).
                </span>
                <GuruRekap30HariWordButton
                  totalUstadzCount={guruRekap30HariRows.length}
                  onClick={() => setShowGuruRekap30Modal(true)}
                />
              </div>

              {/* Tabel Ringkasan Rekapan Bulanan Ustadz / Guru */}
              <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20">
                <table className="w-full min-w-[800px] text-left text-xs">
                  <thead className="bg-[#052216] text-[#d4af37]">
                    <tr>
                      <th className="p-3 w-12 text-center">NO</th>
                      <th className="p-3">NAMA USTADZ / USTADZAH</th>
                      <th className="p-3">MATA PELAJARAN / KITAB</th>
                      <th className="p-3 w-32">KELAS DIASUH</th>
                      <th className="p-3 w-28 text-center text-emerald-300 font-bold bg-emerald-950/40">HADIR ({selectedBulanGuru})</th>
                      <th className="p-3 w-20 text-center text-amber-300 font-bold bg-amber-950/30">IZIN</th>
                      <th className="p-3 w-24 text-center text-orange-300 font-bold bg-orange-950/30">TELAT</th>
                      <th className="p-3 w-20 text-center text-red-300 font-bold bg-red-950/30">ALPHA</th>
                      <th className="p-3 w-28 text-center text-[#d4af37] font-bold">KEHADIRAN</th>
                      <th className="p-3 w-28 text-center">PREDIKAT</th>
                      <th className="p-3 w-28 text-center text-amber-300 font-bold">AKSI / SETTING</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10">
                    {rekapBulananGuru.map((g, idx) => (
                      <tr key={idx} className="hover:bg-[#d4af37]/5 transition">
                        <td className="p-3 text-center text-emerald-300 font-mono">{idx + 1}</td>
                        <td className="p-3 font-bold text-white">{g.nama}</td>
                        <td className="p-3 text-emerald-200">{g.mapel}</td>
                        <td className="p-3 text-[#d4af37] font-semibold">{g.kelas}</td>
                        <td className="p-3 text-center font-mono font-bold text-emerald-400 bg-emerald-950/20">
                          {g.hadir} kali
                          {g.telat > 0 && (
                            <span className="block text-[9px] text-emerald-300/75 font-normal">
                              ({g.hadirTepatWaktu} tepat + {g.telat} telat)
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center font-mono text-amber-300 bg-amber-950/20">
                          {g.izin} kali
                        </td>
                        <td className="p-3 text-center font-mono text-orange-300 bg-orange-950/20">
                          {g.telat} kali
                        </td>
                        <td className="p-3 text-center font-mono text-red-400 bg-red-950/20">
                          {g.alpha} kali
                        </td>
                        <td className="p-3 text-center">
                          <span className="font-mono font-bold text-sm text-[#f3e5ab]">
                            {g.persentase}%
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            g.persentase >= 95
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                              : g.persentase >= 85
                              ? 'bg-amber-950 text-amber-300 border-amber-500/40'
                              : 'bg-red-950 text-red-300 border-red-500/40'
                          }`}>
                            {g.predikat}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => setEditingRevisiGuru({
                              nama: g.nama,
                              mapel: g.mapel,
                              kelas: g.kelas,
                              bulan: selectedBulanGuru,
                              hadir: g.hadirTepatWaktu,
                              izin: g.izin,
                              sakitTelat: g.telat,
                              alpha: g.alpha
                            })}
                            className="btn-pill-dark-3d px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-center gap-1.5 mx-auto"
                            title={`Atur / Revisi Rekap Mengajar ${g.nama}`}
                          >
                            <Settings className="w-3.5 h-3.5" />
                            <span>Setting</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* REKAPAN TABEL KEHADIRAN GURU DI BAWAHNYA */}
            <div className="pt-4 border-t border-[#d4af37]/20 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-[#d4af37] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Rekapan Log Kehadiran Ustadz / Ustadzah Terakhir</span>
                  </h4>
                  <p className="text-[11px] text-emerald-200/70 mt-0.5">
                    Riwayat presensi yang tersimpan dan disinkronkan ke Sheet <b>Absensi_Guru</b>
                  </p>
                </div>
                <span className="text-xs text-emerald-300 font-mono">
                  {liveGuruActivityLogs.length} Rekor Presensi (Real-Time Terkoneksi)
                </span>
              </div>

              {/* Export ke Word & Bersihkan Database (Terisolasi HANYA untuk Log Aktivitas Absensi Terkini) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#02110C] border border-emerald-400/25">
                <span className="text-[11px] text-emerald-200">
                  Ekspor daftar kronologis <b>Log Aktivitas Absensi Terkini</b> ke Microsoft Word (.doc) resmi A4 &amp; bersihkan hanya tabel log terkini (tidak mereset Rekapan 30 Hari).
                </span>
                <GuruLogAktivitasWordButton
                  logCount={liveGuruActivityLogs.length}
                  onClick={() =>
                    setGuruLogAktivitasModalState({
                      isOpen: true,
                      logs: liveGuruActivityLogs,
                      filterLabel: 'Semua Log Aktivitas Terkini',
                    })
                  }
                />
              </div>

              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/20">
                <table className="w-full min-w-[850px] text-left text-xs">
                  <thead className="bg-[#052216] text-[#d4af37]">
                    <tr>
                      <th className="p-3 w-28">TANGGAL</th>
                      <th className="p-3">USTADZ / USTADZAH</th>
                      <th className="p-3">MATA PELAJARAN</th>
                      <th className="p-3">KELAS</th>
                      <th className="p-3">HARI & JAM</th>
                      <th className="p-3 w-28 text-center">STATUS</th>
                      <th className="p-3">CATATAN MATERI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10">
                    {liveGuruActivityLogs.slice(0, 20).map((r, i) => {
                      const isTodayRecord = r.tanggal === adminPresensiStatus.todayIso;
                      return (
                        <tr key={i} className="hover:bg-[#d4af37]/5 transition">
                          <td className="p-3 font-mono text-emerald-300 font-bold">
                            <span>{r.tanggal}</span>
                            {isTodayRecord && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono block w-fit mt-0.5">
                                • Hari Ini
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-bold text-white">
                            <span>{r.nama}</span>
                            {isTodayRecord && (
                              <span className="text-[9px] text-[#d4af37] font-mono block">
                                🟢 Real-Time Synced
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-emerald-200">{r.mapel}</td>
                          <td className="p-3 text-[#d4af37] font-semibold">{r.kelas}</td>
                          <td className="p-3 text-[11px] text-emerald-300/80">{r.hari} (Jam {r.jamKe})</td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${
                              r.status === 'Hadir' ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' :
                              r.status === 'Terlambat' ? 'bg-orange-950 text-orange-300 border border-orange-500/40 animate-pulse' :
                              r.status === 'Badal' ? 'bg-sky-950 text-sky-300 border border-sky-500/40' :
                              r.status === 'Izin' ? 'bg-amber-950 text-amber-300 border border-amber-500/40' :
                              r.status === 'Sakit' ? 'bg-indigo-950 text-indigo-300 border border-indigo-500/40' :
                              'bg-red-950 text-red-300 border border-red-500/40'
                            }`}>
                              {r.status === 'Terlambat' ? 'Terlambat' : r.status}
                            </span>
                          </td>
                          <td className="p-3 text-emerald-100">{r.catatan || '-'}</td>
                        </tr>
                      );
                    })}
                    {liveGuruActivityLogs.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-emerald-300/80">
                          Tabel Log Aktivitas Absensi Terkini sedang kosong / telah dibersihkan.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TABEL TERSTRUKTUR BAWAH: ABSENSI USTADZ / USTADZAH (JAM KE-1 & JAM KE-2) */}
            <div className="pt-5 border-t border-[#d4af37]/30 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h4 className="font-extrabold text-sm sm:text-base text-[#d4af37] text-gold-3d">
                    Tabel Terstruktur Absensi Ustadz / Ustadzah (Jam Ke-1 & Jam Ke-2)
                  </h4>
                  <p className="text-[11px] text-emerald-200/80 mt-0.5">
                    Rekap terstruktur harian per Kelas (1 Tsanawiyah – 3 Aliyah) dengan jam KBM resmi Jam Ke-1 & Jam Ke-2 serta status Pengampu / Badal & Izin/Sakit.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 bg-[#03180f] border border-[#d4af37]/40 rounded-xl px-2.5 py-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#d4af37]" />
                    <input
                      type="date"
                      value={structuredTableDate}
                      onChange={(e) => setStructuredTableDate(e.target.value)}
                      className="bg-transparent text-xs text-white font-mono focus:outline-none"
                    />
                  </div>
                  <select
                    value={structuredTableKelas}
                    onChange={(e) => setStructuredTableKelas(e.target.value)}
                    className="bg-[#03180f] border border-[#d4af37]/40 rounded-xl px-3 py-1.5 text-xs text-[#f3e5ab] font-bold focus:outline-none"
                  >
                    <option value="SEMUA">Semua Kelas (1 Tsanawiyah – 3 Aliyah)</option>
                    {ALL_6_CLASSES.map((kls) => (
                      <option key={kls} value={kls}>{kls}</option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const targetIso = structuredTableDate || adminPresensiStatus.todayIso;
                const refDate = new Date(`${targetIso}T12:00:00+07:00`);
                const dayInfo = getPesantrenDayInfo(Number.isNaN(refDate.getTime()) ? getServerTime() : refDate);
                const selectedClasses = structuredTableKelas === 'SEMUA'
                  ? [...ALL_6_CLASSES]
                  : ALL_6_CLASSES.filter((c) => c === structuredTableKelas);

                const normalizeDayClean = (v?: string) => (v || '').toUpperCase().replace(/^MALAM\s+/, '').trim();
                const targetCalClean = normalizeDayClean(dayInfo.calendarDayName);

                type StructuredRow = {
                  kelas: string;
                  hariDisplay: string;
                  pengampuAsli: string;
                  badalNama?: string;
                  mapel: string;
                  jam1Window: string;
                  jam2Window: string;
                  jam1Record?: AbsensiGuruRecord;
                  jam2Record?: AbsensiGuruRecord;
                  jam1Izin?: { status: 'Izin' | 'Sakit'; catatan: string } | null;
                  jam2Izin?: { status: 'Izin' | 'Sakit'; catatan: string } | null;
                  hasJam1Jadwal: boolean;
                  hasJam2Jadwal: boolean;
                };

                const rows: StructuredRow[] = [];

                selectedClasses.forEach((kls) => {
                  const isAliyah = isAliyahClass(kls);
                  const cfg = getLevelQrConfig(settings, isAliyah ? 'ALIYAH' : 'TSANAWIYAH');
                  const jam1Window = `${cfg.jam1KbmMulai.replace(':', '.')} - ${cfg.jam1KbmSelesai.replace(':', '.')}`;
                  const jam2Window = `${cfg.jam2KbmMulai.replace(':', '.')} - ${cfg.jam2KbmSelesai.replace(':', '.')}`;
                  const hariDisplay = `${isAliyah ? dayInfo.malamDayName : dayInfo.calendarDayName} / ${targetIso}`;

                  const daySchedules = jadwalList.filter((j) => {
                    if (normalizeKelasLabel(j.kelas) !== kls) return false;
                    return normalizeDayClean(j.hari) === targetCalClean;
                  });

                  const dayLogs = combinedGuruLog.filter(
                    (r) =>
                      (r.tanggal || '').slice(0, 10) === targetIso &&
                      (normalizeKelasLabel(r.kelas) || r.kelas.toUpperCase().trim()) === kls
                  );

                  const teacherKeys = new Map<string, { pengampuAsli: string; mapel: string; badalNama?: string }>();
                  daySchedules.forEach((s) => {
                    const key = (s.nama || '').trim().toLowerCase();
                    if (!key) return;
                    if (!teacherKeys.has(key)) {
                      teacherKeys.set(key, { pengampuAsli: s.nama, mapel: s.mapel });
                    }
                  });
                  dayLogs.forEach((l) => {
                    const asli = l.badalUntukNama || l.ustadzTerjadwalNama || l.nama;
                    const key = (asli || '').trim().toLowerCase();
                    if (!key) return;
                    const existing = teacherKeys.get(key);
                    const badalCandidate = (l.status === 'Badal' || l.tipeAbsensi === 'Pengganti')
                      ? (l.ustadzAktualNama || l.ustadzPengganti || (l.nama !== asli ? l.nama : undefined))
                      : undefined;
                    if (!existing) {
                      teacherKeys.set(key, {
                        pengampuAsli: asli,
                        mapel: l.mapel || '-',
                        badalNama: badalCandidate,
                      });
                    } else if (badalCandidate) {
                      existing.badalNama = badalCandidate;
                    }
                  });

                  teacherKeys.forEach(({ pengampuAsli, mapel, badalNama }) => {
                    const findSlotRecord = (jamKeNum: 1 | 2) =>
                      dayLogs.find(
                        (r) =>
                          Number(r.jamKe || 1) === jamKeNum &&
                          (isTeacherNameMatch(r.nama, pengampuAsli) ||
                            isTeacherNameMatch(r.ustadzTerjadwalNama || '', pengampuAsli) ||
                            isTeacherNameMatch(r.badalUntukNama || '', pengampuAsli))
                      );

                    const jam1Record = findSlotRecord(1);
                    const jam2Record = findSlotRecord(2);

                    const izin1 = !jam1Record
                      ? resolveApprovedIzinForSchedule({
                          izinList: allGuruIzinList,
                          tanggal: targetIso,
                          teacherName: pengampuAsli,
                          kelas: kls,
                          jamKe: 1,
                        })
                      : null;
                    const izin2 = !jam2Record
                      ? resolveApprovedIzinForSchedule({
                          izinList: allGuruIzinList,
                          tanggal: targetIso,
                          teacherName: pengampuAsli,
                          kelas: kls,
                          jamKe: 2,
                        })
                      : null;

                    const hasJam1Jadwal = daySchedules.some(
                      (s) => Number(s.jamKe) === 1 && isTeacherNameMatch(s.nama, pengampuAsli)
                    );
                    const hasJam2Jadwal = daySchedules.some(
                      (s) => Number(s.jamKe) === 2 && isTeacherNameMatch(s.nama, pengampuAsli)
                    );

                    rows.push({
                      kelas: kls,
                      hariDisplay,
                      pengampuAsli,
                      badalNama,
                      mapel,
                      jam1Window,
                      jam2Window,
                      jam1Record,
                      jam2Record,
                      jam1Izin: izin1 ? { status: izin1.status, catatan: izin1.matched.alasan } : null,
                      jam2Izin: izin2 ? { status: izin2.status, catatan: izin2.matched.alasan } : null,
                      hasJam1Jadwal,
                      hasJam2Jadwal,
                    });
                  });
                });

                const renderJamCell = (
                  windowLabel: string,
                  rec: AbsensiGuruRecord | undefined,
                  izinInfo: { status: 'Izin' | 'Sakit'; catatan: string } | null | undefined,
                  hasJadwal: boolean
                ) => {
                  const statusLabel = rec?.status || izinInfo?.status || (hasJadwal ? 'Belum Scan' : '—');
                  const badgeStyle =
                    statusLabel === 'Hadir'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                      : statusLabel === 'Terlambat'
                      ? 'bg-orange-950 text-orange-300 border-orange-500/50'
                      : statusLabel === 'Badal'
                      ? 'bg-sky-950 text-sky-300 border-sky-500/50'
                      : statusLabel === 'Izin'
                      ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                      : statusLabel === 'Sakit'
                      ? 'bg-indigo-950 text-indigo-300 border-indigo-500/50'
                      : statusLabel === 'Alpha' || statusLabel === 'Alfa'
                      ? 'bg-red-950 text-red-300 border-red-500/50'
                      : statusLabel === 'Belum Scan'
                      ? 'bg-slate-900 text-slate-300 border-slate-600/50'
                      : 'bg-transparent text-slate-500 border-transparent';

                  return (
                    <div className="space-y-1">
                      <div className="font-mono text-[10px] text-emerald-200/85">{windowLabel} WIB</div>
                      {statusLabel !== '—' ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeStyle}`}>
                            {statusLabel}
                          </span>
                          {rec?.jamAbsen && (
                            <span className="text-[10px] font-mono text-amber-200/80">{rec.jamAbsen}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">Tidak ada jam ini</span>
                      )}
                      {rec?.status === 'Badal' && (rec.ustadzAktualNama || rec.ustadzPengganti) && (
                        <div className="text-[10px] text-sky-300">
                          Badal: <b>{rec.ustadzAktualNama || rec.ustadzPengganti}</b>
                        </div>
                      )}
                      {izinInfo && (
                        <div className="text-[10px] text-amber-200/80 truncate max-w-[200px]" title={izinInfo.catatan}>
                          {izinInfo.catatan}
                        </div>
                      )}
                    </div>
                  );
                };

                return (
                  <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/30 bg-[#020e08]/95 shadow-xl">
                    <table className="w-full min-w-[920px] text-left text-xs">
                      <thead className="bg-[#052216] text-[#d4af37] uppercase text-[10px] tracking-wider font-bold border-b border-[#d4af37]/30">
                        <tr>
                          <th className="p-3">Hari / Tanggal</th>
                          <th className="p-3">Kelas</th>
                          <th className="p-3">Nama Pengampu / Badal</th>
                          <th className="p-3">Jam Ke-1</th>
                          <th className="p-3">Jam Ke-2</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#d4af37]/15">
                        {rows.map((r, rIdx) => (
                          <tr key={`${r.kelas}-${r.pengampuAsli}-${rIdx}`} className="hover:bg-[#d4af37]/5 transition">
                            <td className="p-3 font-mono text-emerald-200 whitespace-nowrap">{r.hariDisplay}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded bg-[#03140c] border border-[#d4af37]/30 text-[#d4af37] font-bold text-[11px] whitespace-nowrap">
                                {r.kelas}
                              </span>
                            </td>
                            <td className="p-3">
                              <div className="font-bold text-white">{r.pengampuAsli}</div>
                              <div className="text-[10px] text-emerald-300/85">{r.mapel}</div>
                              {r.badalNama && (
                                <div className="text-[10px] text-sky-300 font-semibold mt-0.5">
                                  Badal: {r.badalNama}
                                </div>
                              )}
                            </td>
                            <td className="p-3">{renderJamCell(r.jam1Window, r.jam1Record, r.jam1Izin, r.hasJam1Jadwal)}</td>
                            <td className="p-3">{renderJamCell(r.jam2Window, r.jam2Record, r.jam2Izin, r.hasJam2Jadwal)}</td>
                          </tr>
                        ))}
                        {rows.length === 0 && (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-emerald-300/80">
                              Belum ada jadwal mengajar atau rekor presensi untuk tanggal {targetIso} pada kelas terpilih.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* TAB 4: JADWAL PELAJARAN (2 TINGKATAN: TSANAWIYAH & ALIYAH) & TABEL SILABUS MEMAKNAI */}
        {activeTab === 'jadwal' && (
          <div className="space-y-8">
            {/* 1. KONTROL UTAMA: HEADER JADWAL & TOMBOL AKSI */}
            <div className="card-3d rounded-3xl p-6 space-y-4">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300 shadow">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white flex items-center gap-2">
                      <span>{settings.text_jadwal_title || 'Jadwal Pelajaran Madrasah Diniyah'}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border border-emerald-300/30 font-semibold uppercase font-sans">
                        Salafiyah
                      </span>
                    </h3>
                    <p className="text-xs text-emerald-200 mt-1">
                      Jadwal terpisah per tingkatan: Tingkatan Tsanawiyah (Sesi Pagi/Siang) dan Tingkatan Aliyah (Sesi Malam), tersinkronisasi dengan silabus memaknai kitab kuning.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => {
                      setJadwalForm({
                        id: `JAD-${Date.now()}`,
                        hari: 'SABTU',
                        jamKe: 1,
                        waktu: '13.30 - 14.15 WIB',
                        kelas: '1 TSANAWIYAH',
                        mapel: '',
                        nama: guruList[0]?.nama || '',
                        tingkatan: 'Tsanawiyah'
                      });
                      setEditingJadwal(null);
                      setShowAddJadwalModal(true);
                    }}
                    className="btn-pill-gold-3d text-xs font-black shadow-lg"
                  >
                    + Tambah Jadwal Baru
                  </button>

                  <button
                    onClick={() => {
                      setSilabusForm({
                        id: `SLB-${Date.now()}`,
                        namaKitab: '',
                        kelas: '1 TSANAWIYAH',
                        tingkatan: 'Tsanawiyah',
                        semester: silabusSemesterTab,
                        mulai: '',
                        batasAkhir: '',
                        materiSaatIni: '',
                        ustadzPengampu: guruList[0]?.nama || 'Ustazah Fina Nikmatul Kamelia',
                        targetMateri: '',
                        status: 'Sesuai Target',
                        keterangan: ''
                      });
                      setEditingSilabus(null);
                      setShowAddSilabusModal(true);
                    }}
                    className="btn-pill-gold-3d text-xs font-black shadow-lg"
                  >
                    + Tambah Silabus Memaknai
                  </button>
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* 2 TABEL JADWAL: TABEL TINGKATAN TSANAWIYAH & TABEL TINGKATAN ALIYAH       */}
            {/* ========================================================================= */}

            {/* TABEL 1: TINGKATAN TSANAWIYAH (KELAS 1 - 3 TSANAWIYAH | SABTU S/D KAMIS) */}
            <div className="card-3d rounded-3xl p-5 sm:p-6 space-y-5 border border-emerald-500/30 shadow-md bg-emerald-950/90">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-emerald-500/30">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-400 flex items-center justify-center text-emerald-300 font-bold shadow">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base sm:text-lg font-black text-white text-gold-3d flex items-center gap-2">
                      <span>Tabel 1: Tingkatan Tsanawiyah (Kelas 1 s/d 3 Tsanawiyah)</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 text-[10px] font-bold">
                        Hari: Sabtu – Kamis
                      </span>
                    </h4>
                    <p className="text-xs text-emerald-200">
                      Jadwal pembelajaran pagi & siang madrasah diniyah salafiyah tingkat dasar (Ula).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {jadwalTsAngkatan !== 'SEMUA' && (
                    <WaliKelasClassHeaderBadge
                      kelas={jadwalTsAngkatan}
                      waliKelasList={waliKelasList}
                      settings={settings}
                      guruList={guruList}
                      pengurusList={pengurusList}
                      compact
                    />
                  )}
                  <span className="text-xs text-emerald-300 font-mono font-bold">
                    {jadwalList.filter(j => 
                      j.kelas.includes('TSANAWIYAH') &&
                      (jadwalTsAngkatan === 'SEMUA' || j.kelas === jadwalTsAngkatan) &&
                      (jadwalTsDay === 'SEMUA' || j.hari.toUpperCase() === jadwalTsDay.toUpperCase())
                    ).length} Sesi Terjadwal
                  </span>
                </div>
              </div>

              {/* KONTROL FILTER KHUSUS TINGKATAN TSANAWIYAH */}
              <div className="p-4 rounded-2xl bg-[#011008] border border-emerald-500/30 space-y-3">
                {/* 1. Filter Angkatan Tsanawiyah */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider block">
                    Pilih Angkatan Tsanawiyah:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {['SEMUA', '1 TSANAWIYAH', '2 TSANAWIYAH', '3 TSANAWIYAH'].map(cls => (
                      <button
                        key={cls}
                        onClick={() => setJadwalTsAngkatan(cls)}
                        className={`text-xs font-black transition shadow-md ${
                          jadwalTsAngkatan === cls
                            ? 'btn-pill-gold-3d scale-102'
                            : 'btn-pill-dark-3d'
                        }`}
                      >
                        {cls === 'SEMUA' ? 'SEMUA TSANAWIYAH' : cls}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Filter Hari Tsanawiyah */}
                <div className="space-y-1.5 pt-2 border-t border-emerald-500/20">
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider block">
                    Pilih Hari (Sabtu s/d Kamis):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {['SEMUA', 'SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS'].map(day => (
                      <button
                        key={day}
                        onClick={() => setJadwalTsDay(day)}
                        className={`text-xs font-black transition shadow-md ${
                          jadwalTsDay === day
                            ? 'btn-pill-gold-3d scale-102'
                            : 'btn-pill-dark-3d'
                        }`}
                      >
                        {day === 'SEMUA' ? 'SEMUA HARI' : day}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tabel Tsanawiyah */}
              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-emerald-500/30 shadow-xl">
                <table className="w-full min-w-[950px] text-left text-xs">
                  <thead className="bg-[#031d11] text-[#d4af37] uppercase tracking-wider font-semibold border-b border-emerald-500/30">
                    <tr>
                      <th className="p-3.5 w-12 text-center">NO</th>
                      <th className="p-3.5 w-32">HARI</th>
                      <th className="p-3.5 w-20 text-center">JAM KE</th>
                      <th className="p-3.5 w-36">WAKTU (WIB)</th>
                      <th className="p-3.5 w-36">ANGKATAN / KELAS</th>
                      <th className="p-3.5 font-bold">MATA PELAJARAN / FAN</th>
                      <th className="p-3.5">USTADZ / USTADZAH PENGAJAR</th>
                      <th className="p-3.5 text-center w-28">STATUS</th>
                      <th className="p-3.5 text-center w-32">SETTING / REVISI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-500/15 bg-[#011008]/80">
                    {jadwalList
                      .filter(j => 
                        j.kelas.includes('TSANAWIYAH') &&
                        (jadwalTsAngkatan === 'SEMUA' || j.kelas === jadwalTsAngkatan) &&
                        (jadwalTsDay === 'SEMUA' || j.hari.toUpperCase() === jadwalTsDay.toUpperCase())
                      )
                      .map((item, idx) => (
                        <tr key={idx} className="hover:bg-emerald-500/10 transition">
                          <td className="p-3.5 font-mono text-center text-emerald-400 font-bold">{idx + 1}</td>
                          <td className="p-3.5 font-bold text-white whitespace-nowrap flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                            <span>{item.hari}</span>
                          </td>
                          <td className="p-3.5 text-center">
                            <span className="inline-block w-7 h-7 rounded-lg bg-[#0b422a] border border-emerald-400/40 text-emerald-300 font-bold leading-7">
                              {item.jamKe}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-emerald-200 font-medium whitespace-nowrap">{item.waktu}</td>
                          <td className="p-3.5">
                            <span className="px-2.5 py-1 rounded-md bg-[#052216] border border-emerald-500/40 text-emerald-300 font-bold text-[11px] whitespace-nowrap">
                              {item.kelas}
                            </span>
                          </td>
                          <td className="p-3.5 font-bold text-white text-sm">{item.mapel}</td>
                          <td className="p-3.5 text-emerald-200 font-medium">{item.nama}</td>
                          <td className="p-3.5 text-center">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                              Aktif (Pagi/Siang)
                            </span>
                          </td>
                          <td className="p-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingJadwal(item);
                                setJadwalForm({
                                  id: item.id || `JAD-${item.kelas}-${item.hari}-${item.jamKe}`,
                                  hari: item.hari,
                                  jamKe: item.jamKe,
                                  waktu: item.waktu,
                                  kelas: item.kelas,
                                  mapel: item.mapel,
                                  nama: item.nama || item.ustadz || '',
                                  tingkatan: (item.kelas.includes('ALIYAH') || item.tingkatan === 'Aliyah' ? 'Aliyah' : 'Tsanawiyah') as 'Tsanawiyah' | 'Aliyah'
                                });
                                setShowAddJadwalModal(true);
                              }}
                              className="btn-pill-dark-3d px-3 py-1.5 rounded-xl flex items-center justify-center gap-1.5 select-none touch-manipulation mx-auto text-xs"
                              title="Setting / Revisi Jadwal Ini"
                            >
                              <Settings2 className="w-3.5 h-3.5" />
                              <span>Setting</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    {jadwalList.filter(j => 
                      j.kelas.includes('TSANAWIYAH') &&
                      (jadwalTsAngkatan === 'SEMUA' || j.kelas === jadwalTsAngkatan) &&
                      (jadwalTsDay === 'SEMUA' || j.hari.toUpperCase() === jadwalTsDay.toUpperCase())
                    ).length === 0 && (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-emerald-300">
                          Tidak ada jadwal Tsanawiyah yang cocok dengan kombinasi kelas dan hari yang dipilih.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TABEL 2: TINGKATAN ALIYAH (KELAS 1 - 3 ALIYAH | MALAM SABTU S/D MALAM KAMIS) */}
            <div className="card-3d rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-emerald-400/20">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300 font-bold shadow">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                      <span>Tabel 2: Tingkatan Aliyah (Kelas 1 s/d 3 Aliyah)</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#02110C] text-emerald-300 border border-emerald-400/25 text-[10px] font-bold font-mono">
                        Hari: Malam Sabtu – Malam Kamis
                      </span>
                    </h4>
                    <p className="text-xs text-emerald-200/80">
                      Jadwal pembelajaran malam hari santri jenjang tingkat atas (Wustha/Ulya) ba&apos;da Maghrib & Isya&apos;.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {jadwalAlAngkatan !== 'SEMUA' && (
                    <WaliKelasClassHeaderBadge
                      kelas={jadwalAlAngkatan}
                      waliKelasList={waliKelasList}
                      settings={settings}
                      guruList={guruList}
                      pengurusList={pengurusList}
                      compact
                    />
                  )}
                  <span className="text-xs text-amber-300 font-mono font-bold">
                    {jadwalList.filter(j => 
                      j.kelas.includes('ALIYAH') &&
                      (jadwalAlAngkatan === 'SEMUA' || j.kelas === jadwalAlAngkatan) &&
                      (jadwalAlDay === 'SEMUA' || j.hari.toUpperCase() === jadwalAlDay.toUpperCase())
                    ).length} Sesi Terjadwal
                  </span>
                </div>
              </div>

              {/* KONTROL FILTER KHUSUS TINGKATAN ALIYAH */}
              <div className="p-4 rounded-2xl bg-[#090501] border border-amber-500/30 space-y-3">
                {/* 1. Filter Angkatan Aliyah */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-amber-300 uppercase tracking-wider block">
                    Pilih Angkatan Aliyah:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {['SEMUA', '1 ALIYAH', '2 ALIYAH', '3 ALIYAH'].map(cls => (
                      <button
                        key={cls}
                        onClick={() => setJadwalAlAngkatan(cls)}
                        className={`text-xs font-black transition shadow-md ${
                          jadwalAlAngkatan === cls
                            ? 'btn-pill-gold-3d scale-102'
                            : 'btn-pill-dark-3d'
                        }`}
                      >
                        {cls === 'SEMUA' ? 'SEMUA ALIYAH' : cls}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Filter Hari Aliyah (Malam) */}
                <div className="space-y-2 pt-2 border-t border-amber-500/20">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-amber-300 uppercase tracking-wider block">
                      Pilih Hari Malam (Malam Sabtu s/d Malam Kamis):
                    </span>
                    <span className="text-[11px] text-amber-200/90 font-mono">
                      *Malam berganti ba&apos;da Maghrib (18:00 WIB)
                    </span>
                  </div>

                  {/* Banner Penjelasan Logika Waktu Salaf */}
                  <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/80 via-[#261504] to-amber-950/80 border border-amber-500/40 text-amber-200 text-xs flex items-center gap-2.5 shadow-inner">
                    <span className="text-base shrink-0">🌙</span>
                    <div className="leading-snug">
                      <span className="font-extrabold text-[#fde047]">Aturan Waktu Malam Pesantren (WIB): </span>
                      <span className="text-amber-100">
                        <b>MALAM SABTU</b> = Jumat Malam (19:00 - 23:00 WIB) • <b>MALAM AHAD</b> = Sabtu Malam • <b>MALAM SENIN</b> = Minggu Malam • <b>MALAM SELASA</b> = Senin Malam • <b>MALAM RABU</b> = Selasa Malam • <b>MALAM KAMIS</b> = Rabu Malam.
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {['SEMUA', 'MALAM SABTU', 'MALAM AHAD', 'MALAM SENIN', 'MALAM SELASA', 'MALAM RABU', 'MALAM KAMIS'].map(malam => {
                      const subtitle = getMalamDaySubtitle(malam);
                      return (
                        <button
                          key={malam}
                          onClick={() => setJadwalAlDay(malam)}
                          className={`text-xs font-black transition shadow-md px-3.5 py-2 rounded-xl text-center ${
                            jadwalAlDay === malam
                              ? 'btn-pill-gold-3d scale-102 ring-2 ring-amber-300'
                              : 'btn-pill-dark-3d hover:border-amber-400'
                          }`}
                        >
                          <span className="block leading-tight">{malam === 'SEMUA' ? 'SEMUA HARI' : malam}</span>
                          {subtitle && (
                            <span className={`block text-[10px] font-mono font-bold mt-0.5 ${
                              jadwalAlDay === malam ? 'text-[#1a1202]' : 'text-amber-300'
                            }`}>
                              {subtitle}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Tabel Aliyah */}
              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-amber-500/30 shadow-xl">
                <table className="w-full min-w-[950px] text-left text-xs">
                  <thead className="bg-[#1f1103] text-[#d4af37] uppercase tracking-wider font-semibold border-b border-amber-500/30">
                    <tr>
                      <th className="p-3.5 w-12 text-center">NO</th>
                      <th className="p-3.5 w-44">HARI (MALAM)</th>
                      <th className="p-3.5 w-20 text-center">JAM KE</th>
                      <th className="p-3.5 w-36">WAKTU (MALAM)</th>
                      <th className="p-3.5 w-36">ANGKATAN / KELAS</th>
                      <th className="p-3.5 font-bold">MATA PELAJARAN / FAN</th>
                      <th className="p-3.5">USTADZ / USTADZAH PENGAJAR</th>
                      <th className="p-3.5 text-center w-28">STATUS</th>
                      <th className="p-3.5 text-center w-32">SETTING / REVISI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-500/15 bg-[#0e0701]/80">
                    {jadwalList
                      .filter(j => 
                        j.kelas.includes('ALIYAH') &&
                        (jadwalAlAngkatan === 'SEMUA' || j.kelas === jadwalAlAngkatan) &&
                        (jadwalAlDay === 'SEMUA' || j.hari.toUpperCase() === jadwalAlDay.toUpperCase())
                      )
                      .map((item, idx) => (
                        <tr key={idx} className="hover:bg-amber-500/10 transition">
                          <td className="p-3.5 font-mono text-center text-amber-400 font-bold">{idx + 1}</td>
                          <td className="p-3.5 font-bold text-amber-200 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-[#d4af37]"></span>
                              <span>{item.hari}</span>
                            </div>
                            {getMalamDaySubtitle(item.hari) && (
                              <span className="text-[10px] text-emerald-400 font-mono font-bold block ml-4">
                                {getMalamDaySubtitle(item.hari)}
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-center">
                            <span className="inline-block w-7 h-7 rounded-lg bg-[#3d2508] border border-amber-400/40 text-[#f5e298] font-bold leading-7">
                              {item.jamKe}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-amber-300 font-medium whitespace-nowrap">{item.waktu}</td>
                          <td className="p-3.5">
                            <span className="px-2.5 py-1 rounded-md bg-[#2d1b06] border border-amber-500/40 text-[#faebaa] font-bold text-[11px] whitespace-nowrap">
                              {item.kelas}
                            </span>
                          </td>
                          <td className="p-3.5 font-bold text-white text-sm">{item.mapel}</td>
                          <td className="p-3.5 text-amber-100 font-medium">{item.nama}</td>
                          <td className="p-3.5 text-center">
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                              Sekolah Malam
                            </span>
                          </td>
                          <td className="p-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingJadwal(item);
                                setJadwalForm({
                                  id: item.id || `JAD-${item.kelas}-${item.hari}-${item.jamKe}`,
                                  hari: item.hari,
                                  jamKe: item.jamKe,
                                  waktu: item.waktu,
                                  kelas: item.kelas,
                                  mapel: item.mapel,
                                  nama: item.nama || item.ustadz || '',
                                  tingkatan: (item.kelas.includes('ALIYAH') || item.tingkatan === 'Aliyah' ? 'Aliyah' : 'Tsanawiyah') as 'Tsanawiyah' | 'Aliyah'
                                });
                                setShowAddJadwalModal(true);
                              }}
                              className="btn-pill-dark-3d px-3 py-1.5 rounded-xl flex items-center justify-center gap-1.5 select-none touch-manipulation mx-auto text-xs"
                              title="Setting / Revisi Jadwal Ini"
                            >
                              <Settings2 className="w-3.5 h-3.5" />
                              <span>Setting</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    {jadwalList.filter(j => 
                      j.kelas.includes('ALIYAH') &&
                      (jadwalAlAngkatan === 'SEMUA' || j.kelas === jadwalAlAngkatan) &&
                      (jadwalAlDay === 'SEMUA' || j.hari.toUpperCase() === jadwalAlDay.toUpperCase())
                    ).length === 0 && (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-amber-300">
                          Tidak ada jadwal Aliyah yang cocok dengan kombinasi kelas dan hari malam yang dipilih.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* 3. TABEL SILABUS MEMAKNAI (DI BAWAH TABEL JADWAL DENGAN SEMESTER 1 & 2)    */}
            {/* ========================================================================= */}
            <div className="card-3d rounded-3xl p-6 space-y-5 border border-[#d4af37]/40 shadow-md bg-emerald-950/90">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-[#d4af37]/25">
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#0b422a] border-2 border-[#d4af37] flex items-center justify-center text-[#d4af37] shadow-xl">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg sm:text-xl font-black text-white text-gold-3d">
                        Tabel Silabus Memaknai Kitab Kuning
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                        Live Auto-Sync Guru & Pengurus
                      </span>
                    </div>
                    <p className="text-xs text-emerald-200/90 mt-0.5">
                      Target materi ngaji bandongan & sorogan pegon. Data dapat di-input dan diedit secara manual, langsung update otomatis ke profil ustadz yang bersangkutan.
                    </p>
                  </div>
                </div>

                {/* TOMBOL SEMESTER 1 & SEMESTER 2 */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex gap-2 p-1.5 bg-[#020e08] rounded-2xl border border-[#d4af37]/40 shadow-inner">
                    <button
                      onClick={() => setSilabusSemesterTab('Semester 1')}
                      className={`text-xs font-black transition flex items-center gap-1.5 shadow-md ${
                        silabusSemesterTab === 'Semester 1'
                          ? 'btn-pill-gold-3d scale-102'
                          : 'btn-pill-dark-3d'
                      }`}
                    >
                      <span>SEMESTER 1 (GANJIL)</span>
                    </button>

                    <button
                      onClick={() => setSilabusSemesterTab('Semester 2')}
                      className={`text-xs font-black transition flex items-center gap-1.5 shadow-md ${
                        silabusSemesterTab === 'Semester 2'
                          ? 'btn-pill-gold-3d scale-102'
                          : 'btn-pill-dark-3d'
                      }`}
                    >
                      <span>SEMESTER 2 (GENAP)</span>
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      setSilabusForm({
                        id: `SLB-${Date.now()}`,
                        namaKitab: '',
                        kelas: silabusAngkatanFilter === 'SEMUA' ? '1 TSANAWIYAH' : silabusAngkatanFilter,
                        tingkatan: (silabusAngkatanFilter.includes('ALIYAH') ? 'Aliyah' : 'Tsanawiyah') as any,
                        semester: silabusSemesterTab,
                        mulai: '',
                        batasAkhir: '',
                        materiSaatIni: '',
                        ustadzPengampu: guruList[0]?.nama || 'Ustazah Fina Nikmatul Kamelia',
                        targetMateri: '',
                        status: 'Sesuai Target',
                        keterangan: '',
                        jadwalId: '',
                        hariJadwal: '',
                        jamJadwal: ''
                      });
                      setEditingSilabus(null);
                      setShowAddSilabusModal(true);
                    }}
                    className="btn-pill-gold-3d text-xs font-black shadow-lg"
                  >
                    + Input Silabus Baru
                  </button>
                </div>
              </div>

              {/* Filter Angkatan Silabus */}
              <div className="flex flex-wrap gap-2 items-center p-3 rounded-2xl bg-[#011008] border border-[#d4af37]/30">
                <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider mr-1">
                  Filter Angkatan:
                </span>
                {['SEMUA', '1 TSANAWIYAH', '2 TSANAWIYAH', '3 TSANAWIYAH', '1 ALIYAH', '2 ALIYAH', '3 ALIYAH'].map(cls => (
                  <button
                    key={cls}
                    onClick={() => setSilabusAngkatanFilter(cls)}
                    className={`text-xs font-black transition shadow-md ${
                      silabusAngkatanFilter === cls
                        ? 'btn-pill-gold-3d scale-102'
                        : 'btn-pill-dark-3d'
                    }`}
                  >
                    {cls === 'SEMUA' ? 'SEMUA ANGKATAN' : cls}
                  </button>
                ))}
              </div>

              {/* Tabel Silabus Memaknai */}
              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/30 shadow-2xl">
                <table className="w-full min-w-[1100px] text-left text-xs">
                  <thead className="bg-[#031d11] text-[#d4af37] uppercase tracking-wider font-bold border-b border-[#d4af37]/30">
                    <tr>
                      <th className="p-3.5 w-12 text-center">NO</th>
                      <th className="p-3.5 min-w-[190px]">NAMA USTADZ PENGAMPU</th>
                      <th className="p-3.5 min-w-[170px]">KITAB KUNING</th>
                      <th className="p-3.5 w-32">KELAS / ANGKATAN</th>
                      <th className="p-3.5 w-24 text-center">SEMESTER</th>
                      <th className="p-3.5 min-w-[150px]">MULAI MEMAKNAI (MATERI AWAL)</th>
                      <th className="p-3.5 min-w-[150px]">BATAS AKHIR (TARGET KHATAM)</th>
                      <th className="p-3.5 min-w-[150px]">MATERI SAAT INI</th>
                      <th className="p-3.5 min-w-[140px] text-center">STATUS PENCOCOKAN</th>
                      <th className="p-3.5 min-w-[160px]">KETERANGAN</th>
                      <th className="p-3.5 text-center w-24">AKSI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/15 bg-[#020e08]/90">
                    {silabusList
                      .filter(s => 
                        (silabusAngkatanFilter === 'SEMUA' || s.kelas === silabusAngkatanFilter) &&
                        (!s.semester || s.semester === silabusSemesterTab)
                      )
                      .map((item, idx) => {
                        const statusColor = 
                          item.status === 'Sesuai Target' ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50' :
                          item.status === 'Khatam / Tercapai' ? 'bg-amber-950/90 text-amber-300 border-amber-500/50' :
                          item.status === 'Belum Tercapai / Tertinggal' ? 'bg-red-950/90 text-red-300 border-red-500/50' :
                          'bg-blue-950/90 text-blue-300 border-blue-500/50';

                        return (
                          <tr key={item.id || idx} className="hover:bg-[#d4af37]/5 transition">
                            <td className="p-3.5 font-mono text-center text-[#d4af37] font-bold">{idx + 1}</td>
                            <td className="p-3.5">
                              <span className="font-bold text-white text-sm block">{item.ustadzPengampu}</span>
                              <span className="text-[10px] text-emerald-300 font-mono">
                                Auto-Sync Guru & Pengurus
                              </span>
                            </td>
                            <td className="p-3.5 font-black text-[#f3e5ab] text-sm font-serif">
                              {item.namaKitab}
                            </td>
                            <td className="p-3.5">
                              <span className="px-2.5 py-1 rounded-md bg-[#052216] border border-[#d4af37]/30 text-[#d4af37] font-bold text-[11px] whitespace-nowrap">
                                {item.kelas}
                              </span>
                              {(item.hariJadwal || item.jamJadwal) && (
                                <span className="text-[10px] text-emerald-300/90 font-mono block mt-1">
                                  {item.hariJadwal}{item.jamJadwal ? ` • ${item.jamJadwal}` : ''}
                                </span>
                              )}
                            </td>
                            <td className="p-3.5 text-center">
                              <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                                {item.semester || silabusSemesterTab}
                              </span>
                            </td>
                            <td className="p-3.5 text-emerald-300 font-medium">
                              <span className="px-2.5 py-1 rounded-lg bg-[#031c10] border border-emerald-500/30 inline-block font-semibold">
                                {item.mulai || '-'}
                              </span>
                            </td>
                            <td className="p-3.5 text-amber-300 font-medium">
                              <span className="px-2.5 py-1 rounded-lg bg-[#1c1403] border border-amber-500/30 inline-block font-semibold">
                                {item.batasAkhir || '-'}
                              </span>
                            </td>
                            <td className="p-3.5 text-teal-200 font-medium">
                              <span className="px-2.5 py-1 rounded-lg bg-[#031818] border border-teal-500/30 inline-block font-bold">
                                {item.materiSaatIni || 'Bab Awal'}
                              </span>
                            </td>
                            <td className="p-3.5 text-center">
                              <span className={`px-2.5 py-1 rounded-full border text-[10px] font-bold whitespace-nowrap ${statusColor}`}>
                                {item.status || 'Sesuai Target'}
                              </span>
                            </td>
                            <td className="p-3.5 text-slate-300 max-w-xs">{item.keterangan || item.targetMateri || '-'}</td>
                            <td className="p-3.5 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSilabus(item);
                                    setSilabusForm({
                                      id: item.id,
                                      namaKitab: item.namaKitab,
                                      kelas: item.kelas,
                                      tingkatan: item.tingkatan,
                                      semester: (item.semester as any) || silabusSemesterTab,
                                      mulai: item.mulai,
                                      batasAkhir: item.batasAkhir,
                                      materiSaatIni: item.materiSaatIni || '',
                                      ustadzPengampu: item.ustadzPengampu,
                                      targetMateri: item.targetMateri || '',
                                      status: item.status || 'Sesuai Target',
                                      keterangan: item.keterangan || '',
                                      jadwalId: item.jadwalId || '',
                                      hariJadwal: item.hariJadwal || '',
                                      jamJadwal: item.jamJadwal || ''
                                    });
                                    setShowAddSilabusModal(true);
                                  }}
                                  className="btn-pill-dark-3d p-1.5 rounded-lg"
                                  title="Edit Silabus"
                                >
                                  <Sliders className="w-3.5 h-3.5" />
                                </button>
                                {onDeleteSilabus && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (confirm(`Hapus silabus kitab "${item.namaKitab}" (${item.kelas})?`)) {
                                        onDeleteSilabus(item.id);
                                      }
                                    }}
                                    className="p-1.5 bg-red-500/20 text-red-300 hover:bg-red-500 hover:text-white rounded-lg transition border border-red-500/40"
                                    title="Hapus Silabus"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    {silabusList.filter(s => 
                      (silabusAngkatanFilter === 'SEMUA' || s.kelas === silabusAngkatanFilter) &&
                      (!s.semester || s.semester === silabusSemesterTab)
                    ).length === 0 && (
                      <tr>
                        <td colSpan={11} className="p-8 text-center text-slate-400">
                          Belum ada data silabus kitab kuning yang cocok dengan filter angkatan dan semester yang dipilih.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* MODAL INPUT & EDIT JADWAL PELAJARAN SECARA MANUAL */}
            {showAddJadwalModal && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
                <div className="card-3d rounded-3xl p-6 max-w-xl w-full space-y-5 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between pb-3 border-b border-emerald-400/20">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300">
                        {editingJadwal ? <Settings2 className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-white text-gold-3d">
                          {editingJadwal ? 'Setting & Revisi Jadwal Pelajaran' : 'Tambah Jadwal Pelajaran Baru'}
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          {editingJadwal ? 'Perbaiki hari, jam ke, waktu, kelas, mapel, atau nama guru pengajar jika ada kekeliruan' : 'Tingkatan Tsanawiyah (Siang) atau Aliyah (Malam)'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setShowAddJadwalModal(false);
                        setEditingJadwal(null);
                      }}
                      className="text-stone-400 hover:text-white text-lg font-bold"
                    >
                      ✕
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (onSaveNewJadwal) {
                        const matchedGuru = guruList.find(g => isTeacherNameMatch(g.nama, jadwalForm.nama));
                        onSaveNewJadwal({
                          id: editingJadwal?.id || `JAD-${Date.now()}`,
                          ustadzId: matchedGuru?.id || editingJadwal?.ustadzId,
                          hari: jadwalForm.hari,
                          jamKe: Number(jadwalForm.jamKe),
                          waktu: jadwalForm.waktu,
                          kelas: jadwalForm.kelas,
                          mapel: jadwalForm.mapel.trim(),
                          nama: jadwalForm.nama.trim(),
                          tingkatan: jadwalForm.tingkatan
                        }, editingJadwal || undefined);
                        alert(`Jadwal pelajaran ${jadwalForm.mapel} (${jadwalForm.kelas} - ${jadwalForm.hari} Jam ke-${jadwalForm.jamKe}) berhasil ${editingJadwal ? 'direvisi' : 'disimpan'}!`);
                      }
                      setShowAddJadwalModal(false);
                      setEditingJadwal(null);
                    }}
                    className="space-y-4 text-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Tingkatan</label>
                        <select
                          value={jadwalForm.tingkatan}
                          onChange={(e) => {
                            const ting = e.target.value as 'Tsanawiyah' | 'Aliyah';
                            setJadwalForm({
                              ...jadwalForm,
                              tingkatan: ting,
                              kelas: ting === 'Tsanawiyah' ? '1 TSANAWIYAH' : '1 ALIYAH',
                              hari: ting === 'Tsanawiyah' ? 'SABTU' : 'MALAM SABTU'
                            });
                          }}
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                        >
                          <option value="Tsanawiyah">Tsanawiyah (Siang)</option>
                          <option value="Aliyah">Aliyah (Malam)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Kelas / Angkatan</label>
                        <select
                          value={jadwalForm.kelas}
                          onChange={(e) => setJadwalForm({ ...jadwalForm, kelas: e.target.value })}
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                        >
                          {jadwalForm.tingkatan === 'Tsanawiyah' ? (
                            <>
                              <option value="1 TSANAWIYAH">1 TSANAWIYAH</option>
                              <option value="2 TSANAWIYAH">2 TSANAWIYAH</option>
                              <option value="3 TSANAWIYAH">3 TSANAWIYAH</option>
                            </>
                          ) : (
                            <>
                              <option value="1 ALIYAH">1 ALIYAH</option>
                              <option value="2 ALIYAH">2 ALIYAH</option>
                              <option value="3 ALIYAH">3 ALIYAH</option>
                            </>
                          )}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Hari</label>
                        <select
                          value={jadwalForm.hari}
                          onChange={(e) => setJadwalForm({ ...jadwalForm, hari: e.target.value })}
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                        >
                          {jadwalForm.tingkatan === 'Tsanawiyah' ? (
                            <>
                              <option value="SABTU">SABTU</option>
                              <option value="AHAD">AHAD</option>
                              <option value="SENIN">SENIN</option>
                              <option value="SELASA">SELASA</option>
                              <option value="RABU">RABU</option>
                              <option value="KAMIS">KAMIS</option>
                            </>
                          ) : (
                            <>
                              <option value="MALAM SABTU">MALAM SABTU (Jumat Malam - Ba&apos;da Maghrib)</option>
                              <option value="MALAM AHAD">MALAM AHAD (Sabtu Malam - Ba&apos;da Maghrib)</option>
                              <option value="MALAM SENIN">MALAM SENIN (Minggu Malam - Ba&apos;da Maghrib)</option>
                              <option value="MALAM SELASA">MALAM SELASA (Senin Malam - Ba&apos;da Maghrib)</option>
                              <option value="MALAM RABU">MALAM RABU (Selasa Malam - Ba&apos;da Maghrib)</option>
                              <option value="MALAM KAMIS">MALAM KAMIS (Rabu Malam - Ba&apos;da Maghrib)</option>
                              <option value="MALAM JUMAT">MALAM JUMAT (Kamis Malam - Ba&apos;da Maghrib)</option>
                            </>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Jam Ke-</label>
                        <select
                          value={jadwalForm.jamKe}
                          onChange={(e) => setJadwalForm({ ...jadwalForm, jamKe: Number(e.target.value) })}
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                        >
                          <option value={1}>Jam ke-1</option>
                          <option value={2}>Jam ke-2</option>
                          <option value={3}>Jam ke-3</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Waktu</label>
                        <input
                          type="text"
                          value={jadwalForm.waktu}
                          onChange={(e) => setJadwalForm({ ...jadwalForm, waktu: e.target.value })}
                          placeholder="13.30 - 14.15 WIB"
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Mata Pelajaran / Kitab</label>
                        <input
                          type="text"
                          value={jadwalForm.mapel}
                          onChange={(e) => setJadwalForm({ ...jadwalForm, mapel: e.target.value })}
                          placeholder="Contoh: Nahwu, Fathul Qorib..."
                          required
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Nama Guru / Ustadz</label>
                        <input
                          type="text"
                          value={jadwalForm.nama}
                          onChange={(e) => setJadwalForm({ ...jadwalForm, nama: e.target.value })}
                          placeholder="Ketik nama ustadz..."
                          list="guruListJadwalOptions"
                          required
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                        />
                        <datalist id="guruListJadwalOptions">
                          {guruList.map((g, idx) => (
                            <option key={`jadwal-opt-${g.id || g.nama}-${idx}`} value={g.nama}>{g.nama} ({g.mapel})</option>
                          ))}
                        </datalist>
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-[#d4af37]/20 w-full">
                      {editingJadwal && onDeleteJadwal && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Yakin ingin menghapus jadwal ${editingJadwal.mapel} (${editingJadwal.kelas} - ${editingJadwal.hari} Jam ke-${editingJadwal.jamKe})?`)) {
                              onDeleteJadwal(editingJadwal);
                              setShowAddJadwalModal(false);
                              setEditingJadwal(null);
                              alert('Jadwal pelajaran berhasil dihapus!');
                            }
                          }}
                          className="px-3.5 py-2 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-500/50 text-red-200 text-xs font-bold flex items-center gap-1.5 transition shadow"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                          <span>Hapus Jadwal Ini</span>
                        </button>
                      )}
                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddJadwalModal(false);
                            setEditingJadwal(null);
                          }}
                          className="px-4 py-2 rounded-xl bg-stone-900 border border-stone-700 text-stone-300 font-bold hover:bg-stone-800 transition"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="btn-3d-gold px-6 py-2 rounded-xl text-black font-extrabold flex items-center gap-1.5 shadow-xl hover:scale-102 transition"
                        >
                          <Save className="w-4 h-4 text-black" />
                          <span>{editingJadwal ? 'Simpan Revisi Jadwal' : 'Simpan Jadwal'}</span>
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}
            {showAddSilabusModal && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
                <div className="card-3d rounded-3xl p-6 max-w-2xl w-full space-y-5 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between pb-3 border-b border-[#d4af37]/30">
                    <div className="flex items-center space-x-3">
                      <BookOpen className="w-6 h-6 text-[#d4af37]" />
                      <div>
                        <h4 className="text-base font-extrabold text-white text-gold-3d">
                          {editingSilabus ? 'Edit Silabus Memaknai Manual' : 'Input Silabus Memaknai Baru'}
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          Data otomatis terhubung langsung ke Dasbor Pengurus & Ustadz Pengampu yang bersangkutan.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowAddSilabusModal(false)}
                      className="text-stone-400 hover:text-white text-lg font-bold"
                    >
                      ✕
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!silabusForm.namaKitab || !silabusForm.ustadzPengampu) {
                        alert('Nama kitab dan nama ustadz pengampu wajib diisi!');
                        return;
                      }
                      const recordToSave: SilabusMemaknaiRecord = {
                        id: silabusForm.id || `SLB-${Date.now()}`,
                        namaKitab: silabusForm.namaKitab,
                        kelas: silabusForm.kelas,
                        tingkatan: silabusForm.kelas.includes('ALIYAH') ? 'Aliyah' : 'Tsanawiyah',
                        semester: silabusForm.semester,
                        mulai: silabusForm.mulai,
                        batasAkhir: silabusForm.batasAkhir,
                        materiSaatIni: silabusForm.materiSaatIni,
                        ustadzPengampu: silabusForm.ustadzPengampu,
                        targetMateri: silabusForm.targetMateri || `${silabusForm.mulai} s/d ${silabusForm.batasAkhir}`,
                        status: silabusForm.status,
                        keterangan: silabusForm.keterangan,
                        jadwalId: silabusForm.jadwalId || undefined,
                        hariJadwal: silabusForm.hariJadwal || undefined,
                        jamJadwal: silabusForm.jamJadwal || undefined
                      };

                      if (onSaveSilabus) {
                        onSaveSilabus(recordToSave);
                      }
                      setShowAddSilabusModal(false);
                      setEditingSilabus(null);
                      alert('Silabus Memaknai berhasil disimpan dan otomatis terhubung ke ustadz & dashboard pengurus!');
                    }}
                    className="space-y-4 text-xs"
                  >
                    <div className="p-3 rounded-xl bg-[#03150d] border border-emerald-500/35 space-y-1.5">
                      <label className="block text-emerald-300 font-bold text-[11px]">
                        Ambil Otomatis dari Jadwal Mengajar Guru (Opsional)
                      </label>
                      <select
                        value={silabusForm.jadwalId || ''}
                        onChange={(e) => {
                          const pickedId = e.target.value;
                          const matchedJadwal = jadwalList.find((j, idx) => (j.id || `${j.kelas}_${j.hari}_${j.jamKe}_${idx}`) === pickedId);
                          if (!matchedJadwal) {
                            setSilabusForm({ ...silabusForm, jadwalId: '' });
                            return;
                          }
                          const teacherName = matchedJadwal.nama || matchedJadwal.ustadz || silabusForm.ustadzPengampu;
                          setSilabusForm({
                            ...silabusForm,
                            jadwalId: matchedJadwal.id || pickedId,
                            hariJadwal: matchedJadwal.hari,
                            jamJadwal: `Jam Ke-${matchedJadwal.jamKe || 1}${matchedJadwal.waktu ? ` (${matchedJadwal.waktu})` : ''}`,
                            ustadzPengampu: teacherName,
                            namaKitab: matchedJadwal.mapel || silabusForm.namaKitab,
                            kelas: matchedJadwal.kelas || silabusForm.kelas,
                            tingkatan: (matchedJadwal.kelas || '').toUpperCase().includes('ALIYAH') ? 'Aliyah' : 'Tsanawiyah'
                          });
                        }}
                        className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2 text-white text-xs"
                      >
                        <option value="">-- Pilih Jadwal Mengajar untuk Auto-Isi Ustadz, Kelas & Pelajaran --</option>
                        {jadwalList.map((j, idx) => {
                          const key = j.id || `${j.kelas}_${j.hari}_${j.jamKe}_${idx}`;
                          return (
                            <option key={`${key}-${idx}`} value={key}>
                              {j.nama || j.ustadz || 'Tanpa Nama'} — {j.kelas} • {j.mapel} ({j.hari}, Jam Ke-{j.jamKe || 1})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Angkatan / Kelas</label>
                        <select
                          value={silabusForm.kelas}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSilabusForm({
                              ...silabusForm,
                              kelas: val,
                              tingkatan: val.includes('ALIYAH') ? 'Aliyah' : 'Tsanawiyah'
                            });
                          }}
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                        >
                          {classList.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Semester</label>
                        <select
                          value={silabusForm.semester}
                          onChange={(e) => setSilabusForm({ ...silabusForm, semester: e.target.value as any })}
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                        >
                          <option value="Semester 1">Semester 1 (Ganjil)</option>
                          <option value="Semester 2">Semester 2 (Genap)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Nama Ustadz / Ustadzah Pengampu</label>
                        <input
                          type="text"
                          value={silabusForm.ustadzPengampu}
                          onChange={(e) => setSilabusForm({ ...silabusForm, ustadzPengampu: e.target.value })}
                          placeholder="Ketik atau pilih nama ustadz..."
                          list="ustadzListOptions"
                          required
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                        />
                        <datalist id="ustadzListOptions">
                          {guruList.map((g, idx) => (
                            <option key={`ustadz-opt-${g.id || g.nama}-${idx}`} value={g.nama}>{g.nama} ({g.mapel})</option>
                          ))}
                        </datalist>
                      </div>

                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">Nama Kitab Kuning</label>
                        <input
                          type="text"
                          value={silabusForm.namaKitab}
                          onChange={(e) => setSilabusForm({ ...silabusForm, namaKitab: e.target.value })}
                          placeholder="Contoh: Matan Al-Jurumiyyah, Fathul Qorib, Alfiyah..."
                          required
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-serif font-bold text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">
                          Mulai Memaknai <span className="text-[#d4af37] font-normal">(Isinya materi/bab awal, bukan tanggal)</span>
                        </label>
                        <input
                          type="text"
                          value={silabusForm.mulai}
                          onChange={(e) => setSilabusForm({ ...silabusForm, mulai: e.target.value })}
                          placeholder="Contoh: Fasal 1: Bab Muqaddimah & Kalam / Bait 1 - 50"
                          required
                          className="w-full bg-[#03150d] border border-emerald-500/50 rounded-xl p-2.5 text-emerald-300"
                        />
                      </div>

                      <div>
                        <label className="block text-amber-300 font-semibold mb-1">
                          Batas Akhir <span className="text-[#d4af37] font-normal">(Target materi khatam, bukan tanggal)</span>
                        </label>
                        <input
                          type="text"
                          value={silabusForm.batasAkhir}
                          onChange={(e) => setSilabusForm({ ...silabusForm, batasAkhir: e.target.value })}
                          placeholder="Contoh: Khatam Bab Al-Af'al / Bab Tawabi' / Hal. 120"
                          required
                          className="w-full bg-[#03150d] border border-amber-500/50 rounded-xl p-2.5 text-amber-300"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-teal-300 font-semibold mb-1">
                          Materi Saat Ini <span className="text-slate-400 font-normal">(Posisi makna terakhir)</span>
                        </label>
                        <input
                          type="text"
                          value={silabusForm.materiSaatIni}
                          onChange={(e) => setSilabusForm({ ...silabusForm, materiSaatIni: e.target.value })}
                          placeholder="Contoh: Bab Na'at & Athaf (Hal. 38) / Bait 142"
                          className="w-full bg-[#03150d] border border-teal-500/50 rounded-xl p-2.5 text-teal-200"
                        />
                      </div>

                      <div>
                        <label className="block text-emerald-300 font-semibold mb-1">
                          Status <span className="text-[#d4af37] font-normal">(Target & Pencocokan Sesuai Materi)</span>
                        </label>
                        <select
                          value={silabusForm.status}
                          onChange={(e) => setSilabusForm({ ...silabusForm, status: e.target.value })}
                          className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                        >
                          <option value="Sesuai Target">Sesuai Target</option>
                          <option value="Belum Tercapai / Tertinggal">Belum Tercapai / Tertinggal</option>
                          <option value="Khatam / Tercapai">Khatam / Tercapai</option>
                          <option value="Sedang Berjalan">Sedang Berjalan</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-emerald-300 font-semibold mb-1">Keterangan / Catatan Tambahan</label>
                      <input
                        type="text"
                        value={silabusForm.keterangan}
                        onChange={(e) => setSilabusForm({ ...silabusForm, keterangan: e.target.value })}
                        placeholder="Contoh: Ngaji bandongan ba'da Shubuh / Ba'da Isya'..."
                        className="w-full bg-[#03150d] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                      />
                    </div>

                    <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[#d4af37]/20 w-full">
                      <button
                        type="button"
                        onClick={() => setShowAddSilabusModal(false)}
                        className="px-4 py-2 rounded-xl bg-stone-900 border border-stone-700 text-stone-300 font-bold"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="btn-3d-gold px-6 py-2 rounded-xl text-black font-extrabold flex items-center gap-1.5 shadow-xl"
                      >
                        <Save className="w-4 h-4 text-black" />
                        <span>Simpan Silabus Memaknai</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: DATA GURU PENGAJAR PER ANGKATAN DENGAN FITUR HAPUS MANUAL */}
        {activeTab === 'guru' && (
          <div className="card-3d rounded-3xl p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-[#d4af37]/20">
              <div>
                <h3 className="text-lg font-bold text-[#d4af37] text-gold-3d flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#d4af37]" />
                  <span>{settings.text_guru_title || 'Data Guru Pengajar & Wali Kelas per Angkatan'}</span>
                </h3>
                <p className="text-xs text-emerald-200/80 mt-0.5">
                  Tampilan data ustadz / ustadzah pengampu per angkatan dengan fitur hapus secara manual.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setActiveTab('pengaturan');
                    setActiveControlSection('input_guru');
                  }}
                  className="btn-3d-gold px-4 py-2 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 shadow"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-black" />
                  <span>Input Guru via Option Panel</span>
                </button>
              </div>
            </div>

            {/* TAB ANGKATAN UNTUK DATA GURU */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedAngkatanGuru('SEMUA')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                  selectedAngkatanGuru === 'SEMUA'
                    ? 'btn-3d-gold text-black shadow-lg scale-102 font-black'
                    : 'btn-3d-dark text-[#f3e5ab]'
                }`}
              >
                Semua Guru ({guruList.length})
              </button>
              {classList.map(kls => (
                <button
                  key={kls}
                  onClick={() => setSelectedAngkatanGuru(kls)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    selectedAngkatanGuru === kls
                      ? 'btn-3d-gold text-black shadow-lg scale-102 font-black'
                      : 'btn-3d-dark text-[#f3e5ab]'
                  }`}
                >
                  {kls} ({guruList.filter(g => g.kelas === kls).length})
                </button>
              ))}
            </div>

            {/* Tabel Data Guru Pengajar dengan Tombol Hapus Manual */}
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3.5 rounded-xl card-3d-deep">
                <span className="text-xs font-bold text-white">
                  Daftar Pengajar & Mata Pelajaran: <span className="text-[#d4af37]">{selectedAngkatanGuru}</span>
                </span>
                <span className="text-xs text-emerald-300 font-mono font-semibold">
                  {selectedAngkatanGuru === 'SEMUA' 
                    ? `${guruList.length} Total Ustadz` 
                    : `${guruList.filter(g => g.kelas === selectedAngkatanGuru).length} Ustadz Pengampu`}
                </span>
              </div>

              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/30 shadow-inner">
                <table className="w-full min-w-[900px] text-left text-xs">
                  <thead className="bg-[#052216] text-[#d4af37]">
                    <tr>
                      <th className="p-3 w-12 text-center font-bold">NO</th>
                      <th className="p-3 font-bold">NAMA USTADZ / USTADZAH</th>
                      <th className="p-3 font-bold">MATA PELAJARAN DIAMPU</th>
                      <th className="p-3 font-bold">KITAB PEGON</th>
                      <th className="p-3 font-bold">ANGKATAN / KELAS</th>
                      <th className="p-3 font-bold">WHATSAPP</th>
                      <th className="p-3 text-center w-52 font-bold">AKSI / HUBUNGI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10 bg-[#052216]/60">
                    {guruList
                      .filter(g => selectedAngkatanGuru === 'SEMUA' || g.kelas === selectedAngkatanGuru)
                      .map((g, i) => {
                        const teacherWa = g.noWa || lookupTeacherWaNumber(g.nama, guruList, pengurusList);
                        return (
                          <tr key={`guru-row-${g.id || g.nama}-${i}`} className="hover:bg-[#d4af37]/10 transition">
                            <td className="p-3 text-center font-bold text-[#d4af37]">{i + 1}</td>
                            <td className="p-3">
                              <div className="flex items-center space-x-2.5">
                                {g.foto && g.foto.trim() !== '' && (
                                  <img
                                    src={g.foto}
                                    alt={g.nama}
                                    className="w-8 h-8 rounded-full object-cover border border-[#d4af37]/40 shrink-0"
                                  />
                                )}
                                <span className="font-bold text-white text-sm">{g.nama}</span>
                              </div>
                            </td>
                            <td className="p-3 text-emerald-300 font-medium">{g.mapel}</td>
                            <td className="p-3 text-white font-serif italic">{g.kitab || '-'}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded bg-[#03140c] border border-[#d4af37]/30 text-[#d4af37] font-semibold">
                                {g.kelas}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-emerald-200 whitespace-nowrap">
                              {formatWhatsAppDisplay(teacherWa)}
                            </td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <WhatsAppDirectButton
                                  phone={teacherWa}
                                  message={buildPengurusGreeting({
                                    namaPengurus: g.nama,
                                    jabatan: g.jabatan || 'Ustadz/Ustadzah Pengajar',
                                    kelasBimbingan: g.kelas,
                                  })}
                                  label="💬 Hubungi WA"
                                  size="xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(`Konfirmasi Penghapusan Guru / Ustadz:\n\nApakah Anda yakin ingin menghapus data pengajar:\nNama: ${g.nama}\nMapel: ${g.mapel}\nKelas: ${g.kelas}?\n\nData akan dihapus secara manual dari database.`)) {
                                      if (onDeleteGuru) {
                                        onDeleteGuru(g.id || g.nama);
                                      }
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-red-950/80 hover:bg-red-800 border border-red-500/50 text-red-200 text-[11px] font-bold inline-flex items-center gap-1 transition shadow active:scale-95"
                                  title="Hapus data ustadz ini secara manual"
                                >
                                  <Trash2 className="w-3 h-3 text-red-400" />
                                  <span>Hapus</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    {guruList.filter(g => selectedAngkatanGuru === 'SEMUA' || g.kelas === selectedAngkatanGuru).length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-emerald-300">
                          Belum ada data guru pengajar yang tercatat untuk angkatan {selectedAngkatanGuru}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: DATA SANTRI & FOTO PER ANGKATAN */}
        {activeTab === 'santri' && (
          <div className="card-3d rounded-3xl p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-[#d4af37]/20">
              <div>
                <h3 className="text-lg font-bold text-[#d4af37] text-gold-3d">
                  {settings.text_santri_title || 'Data Santri & Foto per Angkatan'}
                </h3>
                <p className="text-xs text-emerald-200/80 mt-0.5">
                  Menampilkan data dan foto santri khusus per angkatan kelas yang dipilih.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowKenaikanKelasModal(true)}
                  className="btn-3d-gold px-4 py-2 text-black font-black text-xs rounded-xl flex items-center gap-2 shadow-[0_6px_20px_rgba(212,175,55,0.45)] hover:scale-105 transition"
                  title="Buka sistem kenaikan kelas otomatis seluruh jenjang santri"
                >
                  <GraduationCap className="w-4 h-4 text-black stroke-[2.4]" />
                  <span>PROSES KENAIKAN KELAS</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('pengaturan');
                    setActiveControlSection('input_santri');
                  }}
                  className="btn-3d-dark px-3.5 py-2 text-[#f3e5ab] font-bold text-xs rounded-xl flex items-center gap-2 border border-[#d4af37]/40 hover:border-[#d4af37]"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>Input Santri Manual</span>
                </button>
              </div>
            </div>

            {/* TAB FILTER ANGKATAN SANTRI DENGAN STYLING 3D MEWAH */}
            <div className="flex flex-wrap gap-2.5">
              {classList.map(kls => {
                const count = santriList.filter(s => s.kelas === kls).length;
                const isSel = selectedAngkatanSantri === kls;
                return (
                  <button
                    key={kls}
                    type="button"
                    onClick={() => setSelectedAngkatanSantri(kls)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-transform duration-75 active:scale-95 select-none touch-manipulation flex items-center space-x-2 border ${
                      isSel
                        ? 'btn-3d-gold text-black border-[#f5e298] shadow-md scale-105 ring-2 ring-[#f5e298]'
                        : 'btn-3d-dark text-[#f3e5ab] border-[#d4af37]/40 md:hover:border-[#d4af37]'
                    }`}
                  >
                    <span className={isSel ? 'text-black font-extrabold' : 'text-[#f3e5ab]'}>{kls}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold shadow-inner ${
                      isSel ? 'bg-black/25 text-black' : 'bg-[#0b422a] text-emerald-300 border border-[#d4af37]/30'
                    }`}>
                      {count} Santri
                    </span>
                  </button>
                );
              })}
            </div>

            {/* SEARCH & PAGINATION CONTROLS BAR (ARSITEKTUR SKALABEL 5 TB) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[#03170d] border border-[#d4af37]/30 shadow-inner">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={santriTabSearch}
                  onChange={(e) => {
                    setSantriTabSearch(e.target.value);
                    setSantriTabPage(1);
                  }}
                  placeholder={`Cari nama, NIS, kamar, atau asal di kelas ${selectedAngkatanSantri}...`}
                  className="w-full bg-[#020e08] border border-[#d4af37]/30 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
                />
                {santriTabSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setSantriTabSearch('');
                      setSantriTabPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-1.5 text-xs text-zinc-300">
                  <span className="text-[11px] text-zinc-400">Tampilkan:</span>
                  <select
                    value={santriTabPageSize}
                    onChange={(e) => {
                      setSantriTabPageSize(Number(e.target.value));
                      setSantriTabPage(1);
                    }}
                    className="bg-[#020e08] border border-[#d4af37]/30 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value={10}>10 Baris</option>
                    <option value={15}>15 Baris</option>
                    <option value={25}>25 Baris</option>
                    <option value={50}>50 Baris</option>
                    <option value={100}>100 Baris</option>
                  </select>
                </div>

                <span className="text-xs text-emerald-300 font-mono hidden md:inline">
                  Total Terdaftar: {santriList.filter(s => s.kelas === selectedAngkatanSantri).length} Santri
                </span>
              </div>
            </div>

            {/* Tabel Data Santri Khusus Angkatan Terpilih (PAGINATED & LAZY LOADED) */}
            <div className="space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-3 rounded-xl bg-[#052216] border border-[#d4af37]/20">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-bold text-white">
                    Daftar Santri: <span className="text-[#d4af37]">{selectedAngkatanSantri}</span>
                    {santriTabSearch && (
                      <span className="ml-2 text-[11px] text-amber-300 font-normal">
                        (Filter: "{santriTabSearch}")
                      </span>
                    )}
                  </span>
                  <WaliKelasClassHeaderBadge
                    kelas={selectedAngkatanSantri}
                    waliKelasList={waliKelasList}
                    settings={settings}
                    guruList={guruList}
                    pengurusList={pengurusList}
                  />
                </div>
                <span className="text-xs text-emerald-300 font-mono">
                  {paginatedSantriTabResult.totalCount} Santri Ditemukan
                </span>
              </div>

              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/20">
                <table className="w-full min-w-[950px] text-left text-xs">
                  <thead className="bg-[#052216] text-[#d4af37]">
                    <tr>
                      <th className="p-3 w-12 text-center">NO</th>
                      <th className="p-3 w-16 text-center">FOTO</th>
                      <th className="p-3 w-28">NIS / ID</th>
                      <th className="p-3">NAMA LENGKAP SANTRI</th>
                      <th className="p-3">KAMAR PONDOK</th>
                      <th className="p-3">ALAMAT ASAL</th>
                      <th className="p-3 w-36 text-center">STATUS & RIWAYAT</th>
                      <th className="p-3 w-48 text-center">AKSI & PENGATURAN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10">
                    {paginatedSantriTabResult.items.map((s, idx) => (
                      <tr key={`${s.id}-${idx}`} className="hover:bg-[#d4af37]/5 transition">
                        <td className="p-3 text-center font-bold text-[#d4af37]">
                          {(paginatedSantriTabResult.page - 1) * paginatedSantriTabResult.pageSize + idx + 1}
                        </td>
                        <td className="p-2 text-center">
                          <div 
                            onClick={() => setSantriHighResPreview(s)}
                            className="w-10 h-12 mx-auto rounded overflow-hidden border border-[#d4af37]/30 shadow cursor-pointer group relative"
                            title="Klik untuk melihat foto resolusi penuh dari Cloud Storage"
                          >
                            <img
                              src={((s.fotoThumbnail && s.fotoThumbnail.trim()) || (s.foto && s.foto.trim())) || 'https://via.placeholder.com/70x90'}
                              alt={s.nama}
                              loading="lazy"
                              className="w-full h-full object-cover transition transform group-hover:scale-110"
                              onError={(e) => { (e.target as HTMLElement).setAttribute('src', 'https://via.placeholder.com/70x90'); }}
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                              <Eye className="w-3 h-3 text-white" />
                            </div>
                          </div>
                        </td>
                        <td className="p-3 font-mono font-bold text-[#d4af37]">{s.id}</td>
                        <td className="p-3 font-bold text-white text-sm">
                          <div className="flex items-center space-x-2">
                            <span>{s.nama}</span>
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Santri Aktif Mondok" />
                          </div>
                        </td>
                        <td className="p-3 text-emerald-300 font-medium">{s.kamar || '-'}</td>
                        <td className="p-3 text-emerald-200/80">{s.alamat || '-'}</td>
                        <td className="p-3 text-center">
                          <div className="flex flex-col items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow ${
                              s.statusSantri === 'Lulus'
                                ? 'bg-amber-950/80 border border-amber-500/40 text-[#f5e298]'
                                : s.statusSantri === 'Tetap di Kelas'
                                ? 'bg-orange-950/80 border border-orange-500/40 text-orange-300'
                                : s.statusSantri === 'Mutasi / Keluar'
                                ? 'bg-rose-950/80 border border-rose-500/40 text-rose-300'
                                : 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-300'
                            }`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              <span>{s.statusSantri || 'Aktif Mondok'}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setSantriDetailHistory(s)}
                              className="text-[10px] text-[#d4af37] hover:text-white flex items-center gap-1 font-semibold underline underline-offset-2 transition"
                              title="Lihat riwayat perjalanan kelas santri dari tahun ke tahun"
                            >
                              <History className="w-3 h-3 text-[#d4af37]" />
                              <span>Lihat Riwayat</span>
                            </button>
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5 flex-nowrap">
                            <button
                              type="button"
                              onClick={() => setEditingSantri(s)}
                              className="btn-pill-dark-3d px-2.5 py-1.5 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
                              title="Edit data santri: nama, NIS, foto, alamat, kamar, wali, dsb."
                            >
                              <Sliders className="w-3.5 h-3.5 text-emerald-300" />
                              <span>Edit / Setting</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Konfirmasi Penghapusan Data Santri:\n\nApakah Anda yakin ingin menghapus data santri:\nNama: ${s.nama}\nNIS: ${s.id}\nKelas: ${s.kelas}\n\nData ini akan dihapus secara manual karena santri sudah tidak mondok (boyong/pindah).`)) {
                                  if (onDeleteSantri) {
                                    onDeleteSantri(s.id);
                                  }
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-red-950/80 hover:bg-red-800 border border-red-500/50 text-red-200 text-xs font-bold inline-flex items-center gap-1.5 transition shadow active:scale-95 cursor-pointer"
                              title="Hapus data santri yang sudah tidak mondok (boyong)"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-400" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {paginatedSantriTabResult.totalCount === 0 && (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-emerald-300">
                          {santriTabSearch
                            ? `Tidak ada santri yang cocok dengan pencarian "${santriTabSearch}" pada kelas ${selectedAngkatanSantri}.`
                            : `Belum ada data santri yang tercatat untuk angkatan ${selectedAngkatanSantri}.`}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* BOTTOM PAGINATION NAV CONTROLLER */}
              {paginatedSantriTabResult.totalCount > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-[#d4af37]/20 text-xs">
                  <span className="text-zinc-400 font-mono text-[11px]">
                    Menampilkan {(paginatedSantriTabResult.page - 1) * paginatedSantriTabResult.pageSize + 1} - {Math.min(paginatedSantriTabResult.page * paginatedSantriTabResult.pageSize, paginatedSantriTabResult.totalCount)} dari {paginatedSantriTabResult.totalCount} santri
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={santriTabPage <= 1}
                      onClick={() => setSantriTabPage(prev => Math.max(1, prev - 1))}
                      className="px-3 py-1.5 rounded-xl bg-[#052216] border border-[#d4af37]/30 text-white font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#d4af37] flex items-center gap-1"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Sebelumnya</span>
                    </button>

                    <span className="px-3 py-1 rounded-xl bg-[#03170d] font-mono text-[#d4af37] font-bold border border-[#d4af37]/20">
                      Hal {paginatedSantriTabResult.page} / {paginatedSantriTabResult.totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={santriTabPage >= paginatedSantriTabResult.totalPages}
                      onClick={() => setSantriTabPage(prev => Math.min(paginatedSantriTabResult.totalPages, prev + 1))}
                      className="px-3 py-1.5 rounded-xl bg-[#052216] border border-[#d4af37]/30 text-white font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#d4af37] flex items-center gap-1"
                    >
                      <span>Selanjutnya</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* MODAL PREVIEW FOTO RESOLUSI PENUH (CLOUD OBJECT STORAGE) */}
            {santriHighResPreview && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85">
                <div className="card-3d rounded-3xl p-5 sm:p-6 max-w-md w-full flex flex-col items-center space-y-4">
                  <div className="flex items-center justify-between w-full border-b border-[#d4af37]/20 pb-3">
                    <div className="flex items-center gap-2">
                      <Image className="w-4 h-4 text-[#d4af37]" />
                      <h4 className="text-sm font-bold text-white">Foto Cloud Asli: {santriHighResPreview.nama}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSantriHighResPreview(null)}
                      className="w-8 h-8 rounded-full bg-black/40 text-zinc-300 hover:text-white flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="w-56 h-72 rounded-2xl overflow-hidden border-2 border-[#d4af37] shadow-xl bg-black">
                    <img
                      src={(santriHighResPreview.foto && santriHighResPreview.foto.trim()) || 'https://via.placeholder.com/300x400?text=Foto+Santri'}
                      alt={santriHighResPreview.nama}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="w-full p-3 rounded-xl bg-[#020e08] border border-[#d4af37]/25 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">NIS:</span>
                      <span className="font-mono text-[#d4af37] font-bold">{santriHighResPreview.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Kelas:</span>
                      <span className="text-emerald-300 font-bold">{santriHighResPreview.kelas}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Kamar:</span>
                      <span className="text-white">{santriHighResPreview.kamar || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Asal:</span>
                      <span className="text-white">{santriHighResPreview.alamat || '-'}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSantriHighResPreview(null)}
                    className="w-full py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-bold hover:bg-zinc-700"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 7: SETORAN NADZHOM REAL-TIME TERKONEKSI KE SANTRI & WALI SANTRI */}
        {activeTab === 'nadzhom' && (
          <div className="space-y-6">
            {/* Header & Status Real-Time */}
            <div className="card-3d-glass rounded-3xl p-6 border border-[#d4af37]/40 shadow-2xl relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f5e298]/80 to-transparent pointer-events-none" />

              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-4 border-b border-[#d4af37]/20">
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#093d25] border-2 border-[#d4af37] flex items-center justify-center text-[#d4af37] shadow-xl">
                    <BookOpen className="w-7 h-7 text-[#d4af37]" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold font-serif text-[#d4af37] text-gold-3d flex items-center gap-2">
                      Setoran Nadzhom & Hafalan Santri
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/50 text-emerald-300 font-sans font-bold">
                        Live Wali Santri Sync
                      </span>
                    </h3>
                    <p className="text-xs text-emerald-200/90 mt-1">
                      Terkoneksi langsung ke data santri secara real-time. Tabel dapat diedit langsung untuk mengatur jumlah bait dan kitab nadzhom. Setiap perubahan otomatis tersinkronisasi langsung ke Dashboard Wali Santri.
                    </p>
                  </div>
                </div>

                {/* Status Badges & Save Feedback */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Santri: <b className="text-white">{santriList.length}</b> Siswa
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-amber-950/80 border border-[#d4af37]/40 text-[#d4af37] text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    Total Setoran: <b className="text-white">{nadzhomList.length}</b> Catatan
                  </span>
                  {nadzhomSaveSuccess && (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 animate-bounce shadow-md">
                      <CheckCircle2 className="w-4 h-4" />
                      Tersinkronisasi Real-Time ke Wali Santri!
                    </span>
                  )}
                </div>
              </div>

              {/* Class & Filter Selector Toolbar */}
              <div className="pt-4 space-y-4">
                {/* 1. Pemilihan Kelas Filter */}
                <div>
                  <label className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider mb-2 block flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-[#d4af37]" />
                    Filter Kelas / Angkatan Santri:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                    {['SEMUA', ...classList].map((kelasName) => {
                      const countSantri = kelasName === 'SEMUA' 
                        ? santriList.length 
                        : santriList.filter(s => s.kelas === kelasName).length;
                      const isSelected = selectedNadzhomKelas === kelasName;
                      return (
                        <button
                          key={kelasName}
                          onClick={() => {
                            setSelectedNadzhomKelas(kelasName);
                            setNadzhomSaveSuccess(false);
                          }}
                          className={`px-3 py-2 rounded-2xl text-xs transition-[transform,colors] duration-150 flex flex-col items-center justify-center gap-0.5 ${
                            isSelected
                              ? 'btn-pill-gold-3d'
                              : 'btn-pill-dark-3d'
                          }`}
                        >
                          <span className="text-xs uppercase tracking-tight">{kelasName}</span>
                          <span className={`text-[10px] ${isSelected ? 'text-emerald-100 font-semibold' : 'text-emerald-400 font-medium'}`}>
                            {countSantri} santri
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Toolbar: Search, Status, Mode Switcher, & Actions */}
                <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3 pt-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* View Switcher: Ringkasan Santri vs Riwayat Log */}
                    <div className="flex items-center bg-[#02110C] p-1 rounded-xl border border-emerald-400/25 gap-1">
                      <button
                        onClick={() => setActiveNadzhomView('ringkasan')}
                        className={`px-3 py-1 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                          activeNadzhomView === 'ringkasan'
                            ? 'btn-pill-gold-3d'
                            : 'text-emerald-200 hover:text-white font-semibold'
                        }`}
                      >
                        Tabel Hafalan Santri
                      </button>
                      <button
                        onClick={() => setActiveNadzhomView('riwayat')}
                        className={`px-3 py-1 rounded-lg text-xs transition-[transform,colors] duration-150 ${
                          activeNadzhomView === 'riwayat'
                            ? 'btn-pill-gold-3d'
                            : 'text-emerald-200 hover:text-white font-semibold'
                        }`}
                      >
                        Log Riwayat ({nadzhomList.length})
                      </button>
                    </div>

                    {/* Filter Status Khatam */}
                    <div className="flex items-center gap-1.5 bg-[#03150d] px-3 py-1.5 rounded-xl border border-[#d4af37]/40">
                      <span className="text-xs text-stone-300 font-medium">Status:</span>
                      <select
                        value={nadzhomFilterStatus}
                        onChange={(e) => setNadzhomFilterStatus(e.target.value as any)}
                        className="bg-transparent text-xs font-bold text-[#d4af37] focus:outline-none cursor-pointer"
                      >
                        <option value="SEMUA" className="bg-[#052216] text-white">Semua Status</option>
                        <option value="KHATAM" className="bg-[#052216] text-emerald-400">Khatam (100%)</option>
                        <option value="BERJALAN" className="bg-[#052216] text-amber-300">Sedang Berjalan</option>
                        <option value="BELUM" className="bg-[#052216] text-rose-300">Belum Ada Setoran</option>
                      </select>
                    </div>

                    {/* Search Santri in Real-Time */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-stone-400" />
                      <input
                        type="text"
                        placeholder="Cari santri..."
                        value={nadzhomSearchQuery}
                        onChange={(e) => setNadzhomSearchQuery(e.target.value)}
                        className="pl-8 pr-3 py-1.5 text-xs bg-[#03150d] border border-[#d4af37]/40 rounded-xl text-white placeholder-stone-400 focus:outline-none focus:border-[#d4af37] w-40 sm:w-52"
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Setting Kitab & Target Bait */}
                    <button
                      onClick={() => setIsNadzhomSettingOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-[#093520] hover:bg-[#0e482d] border border-[#d4af37]/60 text-[#d4af37] text-xs font-bold flex items-center gap-1.5 transition shadow"
                      title="Atur target jumlah bait untuk setiap kitab nadzhom"
                    >
                      <Settings2 className="w-3.5 h-3.5 text-[#d4af37]" />
                      <span>Setting Target Bait</span>
                    </button>

                    {/* Input Setoran Baru Modal */}
                    <button
                      onClick={() => {
                        const defaultSantri = santriList[0];
                        setNewNadzhomEntry({
                          idSantri: defaultSantri ? defaultSantri.id : '',
                          kitab: defaultSantri ? getDefaultKitabForKelas(defaultSantri.kelas) : 'Nadzhom Al-Imrithi',
                          bait: 10,
                          targetBait: defaultSantri ? getTargetBaitForKitab(getDefaultKitabForKelas(defaultSantri.kelas)) : 254,
                          nilai: 'Mumtaz (A)',
                          tanggal: new Date().toISOString().split('T')[0],
                          catatan: 'Lancar & tartil'
                        });
                        setIsAddNadzhomModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#042818] hover:bg-[#083822] border border-emerald-500/50 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition shadow"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Input Setoran Baru</span>
                    </button>

                    {/* Simpan Semua Setoran (Real-Time ke Wali Santri) */}
                    <button
                      onClick={handleSaveAllNadzhom}
                      disabled={isSavingNadzhom}
                      className="px-4 py-1.5 rounded-xl btn-3d-gold text-black font-extrabold text-xs flex items-center gap-1.5 shadow-lg transition hover:brightness-110 active:scale-95 disabled:opacity-50"
                    >
                      {isSavingNadzhom ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Menyinkronkan...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan Semua (Sync Wali)</span>
                        </>
                      )}
                    </button>

                    {/* Cetak Rekap */}
                    <button
                      onClick={() => window.print()}
                      className="px-2.5 py-1.5 rounded-xl bg-[#03150d] hover:bg-[#072a1a] border border-[#d4af37]/30 text-emerald-300 text-xs font-semibold flex items-center gap-1 transition"
                      title="Cetak rekap hafalan nadzhom"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>

                    {/* Unduh CSV */}
                    <button
                      onClick={handleExportNadzhomCSV}
                      className="px-2.5 py-1.5 rounded-xl bg-[#03150d] hover:bg-[#072a1a] border border-[#d4af37]/30 text-emerald-300 text-xs font-semibold flex items-center gap-1 transition"
                      title="Unduh format leger CSV"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* KPI Stat Cards Nadzhom */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full max-w-full">
              <div className="bg-[#031b10]/80 p-3.5 rounded-2xl border border-[#d4af37]/25 shadow-md flex items-center gap-3 hover:scale-102 hover:-translate-y-1 hover:border-emerald-400/50 hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.68),0_0_18px_rgba(16,185,129,0.22)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <div className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-300 uppercase tracking-wider block font-medium">Santri Terpantau</span>
                  <div className="text-lg font-bold text-white font-mono flex items-baseline gap-1">
                    {santriList.filter(s => selectedNadzhomKelas === 'SEMUA' || s.kelas === selectedNadzhomKelas).length}
                    <span className="text-xs text-emerald-400 font-sans font-normal">santri</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#031b10]/80 p-3.5 rounded-2xl border border-[#d4af37]/25 shadow-md flex items-center gap-3 hover:scale-102 hover:-translate-y-1 hover:border-[#d4af37]/55 hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.68),0_0_18px_rgba(212,175,55,0.22)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <div className="w-10 h-10 rounded-xl bg-amber-950 border border-amber-500/40 flex items-center justify-center text-[#d4af37]">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-300 uppercase tracking-wider block font-medium">Total Bait Disetor</span>
                  <div className="text-lg font-bold text-[#d4af37] font-mono flex items-baseline gap-1">
                    {(() => {
                      const list = santriList.filter(s => selectedNadzhomKelas === 'SEMUA' || s.kelas === selectedNadzhomKelas);
                      const sum = list.reduce((acc, s) => acc + getSantriNadzhomData(s).bait, 0);
                      return sum.toLocaleString('id-ID');
                    })()}
                    <span className="text-xs text-amber-300 font-sans font-normal">bait</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#031b10]/80 p-3.5 rounded-2xl border border-[#d4af37]/25 shadow-md flex items-center gap-3 hover:scale-102 hover:-translate-y-1 hover:border-emerald-400/50 hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.68),0_0_18px_rgba(16,185,129,0.22)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <div className="w-10 h-10 rounded-xl bg-emerald-900 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-300 uppercase tracking-wider block font-medium">Santri Khatam</span>
                  <div className="text-lg font-bold text-emerald-300 font-mono">
                    {santriList.filter(s => {
                      const matchKelas = selectedNadzhomKelas === 'SEMUA' || s.kelas === selectedNadzhomKelas;
                      if (!matchKelas) return false;
                      const d = getSantriNadzhomData(s);
                      return d.targetBait > 0 && d.bait >= d.targetBait;
                    }).length}
                    <span className="text-xs text-emerald-400 font-sans font-normal ml-1">khatam</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#031b10]/80 p-3.5 rounded-2xl border border-[#d4af37]/25 shadow-md flex items-center gap-3 hover:scale-102 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.68),0_0_18px_rgba(34,211,238,0.2)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-300 uppercase tracking-wider block font-medium">Rata-Rata Bait</span>
                  <div className="text-lg font-bold text-cyan-300 font-mono">
                    {(() => {
                      const list = santriList.filter(s => selectedNadzhomKelas === 'SEMUA' || s.kelas === selectedNadzhomKelas);
                      if (!list.length) return 0;
                      const sum = list.reduce((acc, s) => acc + getSantriNadzhomData(s).bait, 0);
                      return Math.round(sum / list.length);
                    })()}
                    <span className="text-xs text-cyan-400 font-sans font-normal ml-1">bait/santri</span>
                  </div>
                </div>
              </div>
            </div>

            {/* TABEL EDITABLE ATAU LOG RIWAYAT */}
            {activeNadzhomView === 'ringkasan' ? (
              /* ========================================================================= */
              /* 1. TABEL EDITABLE RINGKASAN HAFALAN SANTRI (TERKONEKSI REAL-TIME)         */
              /* ========================================================================= */
              <div className="card-3d rounded-3xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-[#d4af37]/20">
                  <div>
                    <h4 className="text-base font-bold text-[#d4af37] text-gold-3d flex items-center gap-2">
                      Tabel Hafalan & Setoran Nadzhom Santri (Editable)
                      <span className="text-[11px] text-emerald-300 font-mono font-normal">
                        [{selectedNadzhomKelas}]
                      </span>
                    </h4>
                    <p className="text-[11px] text-stone-400">
                      Tampilan sederhana & cepat: ketik angka bait langsung atau gunakan tombol langkah cepat. Klik <b>Simpan</b> atau tekan <b>Enter</b> untuk sinkronisasi real-time ke wali santri.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2.5 py-1 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 font-medium flex items-center gap-1.5 shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Live Sync ke Wali Santri
                    </span>
                  </div>
                </div>

                {/* Table Container Sederhana, Ringkas & Ergonomis (Tanpa Tombol Cepat Menumpuk & Tanpa Kolom Target/Progres) */}
                <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/30 shadow-inner max-h-[640px] overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#02130a] text-[#d4af37] sticky top-0 z-10 shadow-md">
                      <tr>
                        <th className="py-2.5 px-2 font-bold border-b border-[#d4af37]/20 w-12 text-center">
                          NO
                        </th>
                        <th className="py-2.5 px-2 font-bold border-b border-[#d4af37]/20 w-16 text-center">
                          FOTO
                        </th>
                        <th className="py-2.5 px-3 font-bold border-b border-[#d4af37]/20 min-w-[200px]">
                          NAMA SANTRI & KELAS
                        </th>
                        <th className="py-2.5 px-2.5 font-bold border-b border-[#d4af37]/20 w-44">
                          KITAB NADZHOM
                        </th>
                        <th className="py-2.5 px-2 font-bold border-b border-[#d4af37]/20 w-28 text-center">
                          BAIT (MANUAL)
                        </th>
                        <th className="py-2.5 px-2.5 font-bold border-b border-[#d4af37]/20 w-36">
                          PREDIKAT
                        </th>
                        <th className="py-2.5 px-2 font-bold border-b border-[#d4af37]/20 w-32">
                          TANGGAL
                        </th>
                        <th className="py-2.5 px-2.5 font-bold border-b border-[#d4af37]/20 min-w-[130px]">
                          CATATAN USTADZ
                        </th>
                        <th className="py-2.5 px-2 font-bold border-b border-[#d4af37]/20 text-center w-24">
                          AKSI (SYNC)
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#d4af37]/15 bg-[#03150d]/80">
                      {(() => {
                        const filtered = santriList.filter(s => {
                          const matchKelas = selectedNadzhomKelas === 'SEMUA' || s.kelas === selectedNadzhomKelas;
                          const matchSearch = !nadzhomSearchQuery.trim() || 
                            s.nama.toLowerCase().includes(nadzhomSearchQuery.toLowerCase()) || 
                            s.id.toLowerCase().includes(nadzhomSearchQuery.toLowerCase());
                          if (!matchKelas || !matchSearch) return false;

                          const data = getSantriNadzhomData(s);
                          const isKhatam = data.targetBait > 0 && data.bait >= data.targetBait;
                          if (nadzhomFilterStatus === 'KHATAM') return isKhatam;
                          if (nadzhomFilterStatus === 'BERJALAN') return data.bait > 0 && !isKhatam;
                          if (nadzhomFilterStatus === 'BELUM') return data.bait === 0;
                          return true;
                        });

                        if (filtered.length === 0) {
                          return (
                            <tr>
                              <td colSpan={9} className="p-8 text-center text-stone-400">
                                Tidak ada data santri yang sesuai filter <b>{selectedNadzhomKelas}</b>.
                              </td>
                            </tr>
                          );
                        }

                        return filtered.map((santri, idx) => {
                          const data = getSantriNadzhomData(santri);
                          const isKhatam = data.targetBait > 0 && data.bait >= data.targetBait;
                          const isRowSaved = savedRowIndicator[santri.id];

                          return (
                            <tr key={`santri-ndz-${santri.id}-${idx}`} className="hover:bg-[#072f1a]/80 transition group">
                              {/* 1. No */}
                              <td className="py-2.5 px-2 text-center font-mono text-stone-400 border-b border-[#d4af37]/15 text-[11px]">
                                {idx + 1}
                              </td>

                              {/* Foto Santri Yang Sudah Diinput Pada Data Santri */}
                              <td className="py-2 px-2 text-center border-b border-[#d4af37]/15 w-16">
                                <div
                                  onClick={() => setSantriHighResPreview(santri)}
                                  className="w-10 h-12 mx-auto rounded-lg overflow-hidden border border-[#d4af37]/40 shadow bg-[#020e08] cursor-pointer group/photo relative flex items-center justify-center hover:border-[#d4af37] transition"
                                  title={`Foto ${santri.nama} - Klik untuk lihat penuh`}
                                >
                                  {santri.fotoThumbnail || santri.foto ? (
                                    <img
                                      src={santri.fotoThumbnail || santri.foto}
                                      alt={santri.nama}
                                      loading="lazy"
                                      className="w-full h-full object-cover transition transform group-hover/photo:scale-105"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                      }}
                                    />
                                  ) : (
                                    <span className="text-xs font-bold text-[#d4af37]">{santri.nama.charAt(0)}</span>
                                  )}
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/photo:opacity-100 flex items-center justify-center transition">
                                    <Eye className="w-3.5 h-3.5 text-white" />
                                  </div>
                                </div>
                              </td>

                              {/* 2. Nama Santri & Kelas (Rapi, Luas, Tidak Menumpuk) */}
                              <td className="py-2.5 px-3 border-b border-[#d4af37]/15 min-w-[200px]">
                                <div className="min-w-0">
                                  <span className="font-bold text-white text-xs block leading-tight truncate" title={santri.nama}>
                                    {santri.nama}
                                  </span>
                                  <span className="text-[10px] text-emerald-400 font-mono block mt-0.5">
                                    {santri.kelas} • NIS: {santri.id}
                                  </span>
                                </div>
                              </td>

                              {/* 3. Kitab Nadzhom */}
                              <td className="py-2.5 px-2.5 border-b border-[#d4af37]/15 w-44">
                                <select
                                  value={data.kitab}
                                  onChange={(e) => handleNadzhomFieldChange(santri.id, santri, 'kitab', e.target.value)}
                                  className="w-full h-7 px-2 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-lg text-[#d4af37] font-medium focus:outline-none focus:border-[#d4af37] cursor-pointer"
                                >
                                  {nadzhomBooksList.map(b => (
                                    <option key={b.nama} value={b.nama} className="bg-[#03150d] text-white">
                                      {b.nama}
                                    </option>
                                  ))}
                                  <option value={data.kitab} className="bg-[#03150d] text-white">
                                    {data.kitab}
                                  </option>
                                </select>
                              </td>

                              {/* 4. Input Jumlah Bait Manual (Sederhana, Bersih & Manual) */}
                              <td className="py-2.5 px-2 border-b border-[#d4af37]/15 text-center w-28">
                                <input
                                  type="number"
                                  min="0"
                                  value={data.bait}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handleNadzhomFieldChange(santri.id, santri, 'bait', e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      handleSaveSingleSantriNadzhom(santri);
                                    }
                                  }}
                                  placeholder="0"
                                  className={`w-20 h-7 text-center font-mono font-bold text-xs rounded-lg border transition focus:outline-none focus:ring-1 focus:ring-[#d4af37] ${
                                    isKhatam
                                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                                      : data.bait > 0
                                      ? 'bg-amber-950/80 text-amber-300 border-amber-500/70'
                                      : 'bg-[#020e07] text-stone-300 border-stone-700'
                                  }`}
                                  title="Isi jumlah bait secara manual, tekan Enter untuk simpan"
                                />
                              </td>

                              {/* 5. Predikat / Nilai */}
                              <td className="py-2.5 px-2.5 border-b border-[#d4af37]/15 w-36">
                                <select
                                  value={data.nilai}
                                  onChange={(e) => handleNadzhomFieldChange(santri.id, santri, 'nilai', e.target.value)}
                                  className={`w-full h-7 px-1.5 text-[11px] font-semibold rounded-lg border focus:outline-none cursor-pointer ${
                                    data.nilai.includes('Mumtaz')
                                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50'
                                      : data.nilai.includes('Jayyid')
                                      ? 'bg-amber-950/80 text-amber-300 border-amber-500/50'
                                      : 'bg-stone-900 text-stone-300 border-stone-700'
                                  }`}
                                >
                                  <option value="Mumtaz (A+)">Mumtaz (A+)</option>
                                  <option value="Mumtaz (A)">Mumtaz (A)</option>
                                  <option value="Jayyid Jiddan (B+)">Jayyid Jiddan (B+)</option>
                                  <option value="Jayyid (B)">Jayyid (B)</option>
                                  <option value="Mutawasit (C)">Mutawasit (C)</option>
                                  <option value="Muroja'ah (D)">Muroja'ah (D)</option>
                                </select>
                              </td>

                              {/* 6. Tanggal Setoran */}
                              <td className="py-2.5 px-2 border-b border-[#d4af37]/15 w-32">
                                <input
                                  type="date"
                                  value={data.tanggal}
                                  onChange={(e) => handleNadzhomFieldChange(santri.id, santri, 'tanggal', e.target.value)}
                                  className="w-full h-7 px-1 text-[11px] bg-[#010a05] border border-stone-700 rounded-lg text-stone-300 font-mono focus:outline-none focus:border-[#d4af37]"
                                />
                              </td>

                              {/* 7. Catatan / Evaluasi Ustadz */}
                              <td className="py-2.5 px-2.5 border-b border-[#d4af37]/15 min-w-[130px]">
                                <input
                                  type="text"
                                  value={data.catatan || ''}
                                  onChange={(e) => handleNadzhomFieldChange(santri.id, santri, 'catatan', e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      handleSaveSingleSantriNadzhom(santri);
                                    }
                                  }}
                                  placeholder="Catatan..."
                                  className="w-full h-7 px-2 text-[11px] bg-[#010a05] border border-stone-700 rounded-lg text-stone-200 placeholder-stone-500 focus:outline-none focus:border-[#d4af37]"
                                  title="Catatan ustadz (Enter untuk simpan)"
                                />
                              </td>

                              {/* 8. Aksi Simpan (Live Sync Wali Santri) */}
                              <td className="py-2.5 px-2 text-center border-b border-[#d4af37]/15 w-24">
                                <button
                                  type="button"
                                  onClick={() => handleSaveSingleSantriNadzhom(santri)}
                                  className={`w-full h-7 px-2 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1 transition shadow active:scale-95 ${
                                    isRowSaved
                                      ? 'bg-emerald-600 text-white shadow-md'
                                      : 'bg-[#093520] hover:bg-[#0e482d] border border-[#d4af37]/60 text-[#d4af37]'
                                  }`}
                                  title="Simpan baris ini & sinkronkan ke wali santri"
                                >
                                  {isRowSaved ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Tersimpan</span>
                                    </>
                                  ) : (
                                    <>
                                      <Save className="w-3.5 h-3.5" />
                                      <span>Simpan</span>
                                    </>
                                  )}
                                </button>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>

                {/* Bottom Info Note */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pt-2 text-[11px] text-stone-400 border-t border-[#d4af37]/15">
                  <div className="flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-[#d4af37]" />
                    <span>Perubahan yang disimpan otomatis muncul di <b>Menu Setoran Nadzhom & Hafalan pada Portal Wali Santri</b> secara real-time.</span>
                  </div>
                  <div>
                    <span>Total santri terdaftar: {santriList.length} orang</span>
                  </div>
                </div>
              </div>
            ) : (
              /* ========================================================================= */
              /* 2. LOG RIWAYAT SEMUA SETORAN                                              */
              /* ========================================================================= */
              <div className="card-3d rounded-3xl p-4 sm:p-5 space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-[#d4af37]/20">
                  <div>
                    <h4 className="text-base font-bold text-[#d4af37] text-gold-3d flex items-center gap-2">
                      Log Riwayat Seluruh Setoran Nadzhom
                      <span className="text-xs text-stone-300 font-mono">({nadzhomList.length} Entri)</span>
                    </h4>
                    <p className="text-[11px] text-stone-400">
                      Daftar riwayat kronologis setiap kali santri menyetorkan hafalan bait nadzhom.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const defaultSantri = santriList[0];
                      setNewNadzhomEntry({
                        idSantri: defaultSantri ? defaultSantri.id : '',
                        kitab: 'Nadzhom Al-Imrithi',
                        bait: 10,
                        targetBait: 254,
                        nilai: 'Mumtaz (A)',
                        tanggal: new Date().toISOString().split('T')[0],
                        catatan: 'Lancar & tartil'
                      });
                      setIsAddNadzhomModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-900 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Log Setoran</span>
                  </button>
                </div>

                <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4af37]/30 shadow-inner max-h-[500px] overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#052216] text-[#d4af37] sticky top-0">
                      <tr>
                        <th className="p-3 font-bold">NO</th>
                        <th className="p-3 w-16 text-center font-bold">FOTO</th>
                        <th className="p-3 font-bold">TANGGAL</th>
                        <th className="p-3 font-bold">NIS</th>
                        <th className="p-3 font-bold">NAMA SANTRI</th>
                        <th className="p-3 font-bold">KITAB NADZHOM</th>
                        <th className="p-3 text-center font-bold">JUMLAH BAIT</th>
                        <th className="p-3 font-bold">STATUS / NILAI</th>
                        <th className="p-3 text-center font-bold">AKSI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d4af37]/10 bg-[#052216]/60">
                      {nadzhomList.map((item, i) => {
                        const santriMatch = santriList.find(s => s.id === item.idSantri || s.nama.toLowerCase().trim() === item.nama.toLowerCase().trim());
                        const fotoSrc = (santriMatch?.fotoThumbnail && santriMatch.fotoThumbnail.trim()) || (santriMatch?.foto && santriMatch.foto.trim());
                        return (
                          <tr key={i} className="hover:bg-[#d4af37]/10 transition">
                            <td className="p-3 font-mono text-stone-400">{i + 1}</td>
                            <td className="p-2 text-center">
                              <div
                                onClick={() => santriMatch && setSantriHighResPreview(santriMatch)}
                                className="w-9 h-11 mx-auto rounded-lg overflow-hidden border border-[#d4af37]/40 shadow bg-[#020e08] flex items-center justify-center cursor-pointer group/photo relative hover:border-[#d4af37] transition"
                                title={santriMatch ? `Foto ${item.nama} - Klik untuk lihat penuh` : item.nama}
                              >
                                {fotoSrc ? (
                                  <img
                                    src={fotoSrc}
                                    alt={item.nama}
                                    loading="lazy"
                                    className="w-full h-full object-cover transition transform group-hover/photo:scale-105"
                                    onError={(e) => { (e.currentTarget as HTMLElement).style.display = 'none'; }}
                                  />
                                ) : (
                                  <span className="text-xs font-bold text-[#d4af37]">{item.nama.charAt(0)}</span>
                                )}
                              </div>
                            </td>
                            <td className="p-3 font-mono text-emerald-300">{item.tanggal || '-'}</td>
                            <td className="p-3 font-mono text-[#d4af37]">{item.idSantri}</td>
                            <td className="p-3 font-bold text-white text-sm">{item.nama}</td>
                            <td className="p-3 text-emerald-300 font-medium">{item.kitab}</td>
                            <td className="p-3 text-center font-bold font-mono text-emerald-400">{item.bait} bait</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                                {item.nilai}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Hapus catatan setoran ${item.nama} (${item.bait} bait ${item.kitab}) tanggal ${item.tanggal}?`)) {
                                    if (onDeleteNadzhom) {
                                      onDeleteNadzhom(item);
                                    }
                                  }
                                }}
                                className="p-1 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-700/50 text-rose-300 transition"
                                title="Hapus catatan ini"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* MODAL SETTING TARGET BAIT & DAFTAR KITAB NADZHOM */}
            {isNadzhomSettingOpen && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
                <div className="card-3d-glass rounded-3xl p-6 max-w-3xl w-full space-y-5 relative my-8">
                  <div className="flex justify-between items-start pb-3 border-b border-[#d4af37]/20">
                    <div>
                      <h3 className="text-lg font-bold font-serif text-[#d4af37] text-gold-3d flex items-center gap-2">
                        <Settings2 className="w-5 h-5 text-emerald-400" />
                        Setting Daftar Kitab & Target Bait Nadzhom
                      </h3>
                      <p className="text-xs text-stone-300 mt-1">
                        Atur target jumlah bait untuk setiap kitab nadzhom pesantren, tambahkan kitab baru, atau terapkan kitab secara masal ke seluruh santri di kelas tertentu.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsNadzhomSettingOpen(false)}
                      className="p-1.5 rounded-full hover:bg-stone-800 text-stone-400 hover:text-white transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Tabel Daftar Kitab & Target Bait */}
                  <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/25 max-h-72 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#02130a] text-[#d4af37] sticky top-0 z-10">
                        <tr>
                          <th className="p-3 font-bold">KITAB NADZHOM</th>
                          <th className="p-3 font-bold">FAN ILMU</th>
                          <th className="p-3 font-bold">KELAS DEFAULT</th>
                          <th className="p-3 text-center font-bold">TARGET BAIT</th>
                          <th className="p-3 text-center font-bold">AKSI TERAPKAN</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#d4af37]/15 bg-[#03150d]">
                        {nadzhomBooksList.map((b) => {
                          const currentTarget = nadzhomTargetBaitSettings[b.nama] ?? b.targetBait;
                          return (
                            <tr key={b.nama} className="hover:bg-[#072f1a]/50">
                              <td className="p-3 font-bold text-white flex items-center gap-1.5">
                                <span>{b.nama}</span>
                                {b.isCustom && (
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/40">
                                    Custom
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-emerald-300">{b.fan}</td>
                              <td className="p-3 text-stone-300 font-mono">{b.kelasDefault}</td>
                              <td className="p-3 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <input
                                    type="number"
                                    min="1"
                                    value={currentTarget}
                                    onChange={(e) => handleSaveTargetBaitSetting(b.nama, parseInt(e.target.value) || 0)}
                                    className="w-20 px-2 py-1 text-center font-mono font-bold text-xs bg-[#010a05] border border-[#d4af37]/50 rounded-lg text-amber-300 focus:outline-none focus:border-[#d4af37]"
                                  />
                                  <span className="text-[11px] text-stone-400">bait</span>
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleBatchApplyKitabToKelas(b.kelasDefault, b.nama, currentTarget)}
                                    className="px-2 py-1 rounded-lg bg-[#093520] hover:bg-[#0e482d] border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold transition"
                                    title={`Terapkan kitab ini ke seluruh santri di kelas ${b.kelasDefault}`}
                                  >
                                    Terapkan ke {b.kelasDefault.replace('TSANAWIYAH', 'TSAN').replace('ALIYAH', 'AL')}
                                  </button>
                                  {b.isCustom && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteNadzhomBook(b.nama)}
                                      className="p-1 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-700/50 text-rose-300"
                                      title="Hapus kitab custom ini"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Form Tambah Kitab Baru */}
                  <form onSubmit={handleAddNewNadzhomBook} className="p-3.5 rounded-2xl bg-[#041a0f] border border-[#d4af37]/30 space-y-3">
                    <span className="text-xs font-bold text-[#d4af37] block flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Kitab Nadzhom Baru ke Sistem:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="text-[10px] text-stone-300 block mb-0.5">Nama Kitab *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Nadzhom Maqsud"
                          value={newBookForm.nama}
                          onChange={(e) => setNewBookForm({ ...newBookForm, nama: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#010a05] border border-stone-700 rounded-lg text-white focus:outline-none focus:border-[#d4af37]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-stone-300 block mb-0.5">Fan Ilmu</label>
                        <input
                          type="text"
                          placeholder="e.g. Shorof, Nahwu, Hadits"
                          value={newBookForm.fan}
                          onChange={(e) => setNewBookForm({ ...newBookForm, fan: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#010a05] border border-stone-700 rounded-lg text-white focus:outline-none focus:border-[#d4af37]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-stone-300 block mb-0.5">Kelas Rujukan</label>
                        <select
                          value={newBookForm.kelasDefault}
                          onChange={(e) => setNewBookForm({ ...newBookForm, kelasDefault: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#010a05] border border-stone-700 rounded-lg text-white focus:outline-none focus:border-[#d4af37]"
                        >
                          {classList.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-stone-300 block mb-0.5">Target Bait *</label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            required
                            min="1"
                            value={newBookForm.targetBait}
                            onChange={(e) => setNewBookForm({ ...newBookForm, targetBait: parseInt(e.target.value) || 0 })}
                            className="w-full px-2.5 py-1.5 text-xs bg-[#010a05] border border-stone-700 rounded-lg text-white font-mono focus:outline-none focus:border-[#d4af37]"
                          />
                          <button
                            type="submit"
                            className="btn-3d-gold px-3 py-1.5 rounded-lg text-xs whitespace-nowrap"
                          >
                            + Tambah
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>

                  <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-2 border-t border-emerald-400/20">
                    <span className="text-[11px] text-emerald-200/80">
                      Total kitab terdaftar: <b className="text-white">{nadzhomBooksList.length} kitab</b>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsNadzhomSettingOpen(false)}
                      className="btn-3d-gold px-5 py-2 rounded-xl text-xs"
                    >
                      Selesai & Terapkan
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL INPUT SETORAN SANTRI BARU */}
            {isAddNadzhomModalOpen && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
                <div className="card-3d-glass rounded-3xl p-6 max-w-xl w-full space-y-5 relative my-8">
                  <div className="flex justify-between items-start pb-3 border-b border-[#d4af37]/20">
                    <div>
                      <h3 className="text-lg font-bold font-serif text-[#d4af37] text-gold-3d flex items-center gap-2">
                        <Plus className="w-5 h-5 text-emerald-400" />
                        Input Setoran Nadzhom Santri Baru
                      </h3>
                      <p className="text-xs text-stone-300 mt-1">
                        Catat progres setoran hafalan nadzhom santri. Data akan otomatis masuk ke tabel dan dashboard wali santri secara real-time.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsAddNadzhomModalOpen(false)}
                      className="p-1.5 rounded-full hover:bg-stone-800 text-stone-400 hover:text-white transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleAddSetoranSubmit} className="space-y-4">
                    <div>
                      <label className="text-xs text-stone-300 block mb-1 font-semibold">Pilih Santri *</label>
                      <select
                        required
                        value={newNadzhomEntry.idSantri}
                        onChange={(e) => {
                          const s = santriList.find(item => item.id === e.target.value);
                          setNewNadzhomEntry({
                            ...newNadzhomEntry,
                            idSantri: e.target.value,
                            kitab: s ? getDefaultKitabForKelas(s.kelas) : newNadzhomEntry.kitab
                          });
                        }}
                        className="w-full px-3 py-2 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-xl text-white focus:outline-none focus:border-[#d4af37]"
                      >
                        <option value="">-- Pilih Santri --</option>
                        {santriList.map((s, idx) => (
                          <option key={`santri-sel-${s.id}-${idx}`} value={s.id} className="bg-[#03150d] text-white">
                            {s.nama} ({s.id} - {s.kelas})
                          </option>
                        ))}
                      </select>

                      {/* Pratinjau Foto & Info Santri Terpilih */}
                      {(() => {
                        const selSantri = santriList.find(s => s.id === newNadzhomEntry.idSantri);
                        if (!selSantri) return null;
                        const fotoSrc = (selSantri.fotoThumbnail && selSantri.fotoThumbnail.trim()) || (selSantri.foto && selSantri.foto.trim());
                        return (
                          <div className="mt-2.5 p-2 rounded-xl bg-[#031b10] border border-[#d4af37]/35 flex items-center gap-3">
                            <div className="w-10 h-12 rounded-lg overflow-hidden border border-[#d4af37]/50 shadow bg-black/40 shrink-0 flex items-center justify-center">
                              {fotoSrc ? (
                                <img src={fotoSrc} alt={selSantri.nama} className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-sm font-bold text-[#d4af37]">{selSantri.nama.charAt(0)}</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-white text-xs block leading-tight truncate">{selSantri.nama}</span>
                              <span className="text-[10px] text-emerald-300 font-mono block mt-0.5">NIS: {selSantri.id} • Kelas: {selSantri.kelas} • Kamar: {selSantri.kamar || '-'}</span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-stone-300 block mb-1 font-semibold">Kitab Nadzhom *</label>
                        <select
                          value={newNadzhomEntry.kitab}
                          onChange={(e) => setNewNadzhomEntry({
                            ...newNadzhomEntry,
                            kitab: e.target.value,
                            targetBait: getTargetBaitForKitab(e.target.value)
                          })}
                          className="w-full px-3 py-2 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-xl text-white focus:outline-none focus:border-[#d4af37]"
                        >
                          {nadzhomBooksList.map(b => (
                            <option key={b.nama} value={b.nama} className="bg-[#03150d] text-white">
                              {b.nama} ({nadzhomTargetBaitSettings[b.nama] ?? b.targetBait} bait)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-xs text-stone-300 block mb-1 font-semibold">Jumlah Bait Disetor *</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={newNadzhomEntry.bait}
                          onChange={(e) => setNewNadzhomEntry({ ...newNadzhomEntry, bait: parseInt(e.target.value) || 0 })}
                          className="w-full px-3 py-2 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-xl text-white focus:outline-none focus:border-[#d4af37]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-stone-300 block mb-1 font-semibold">Status / Penilaian *</label>
                        <select
                          value={newNadzhomEntry.nilai}
                          onChange={(e) => setNewNadzhomEntry({ ...newNadzhomEntry, nilai: e.target.value })}
                          className="w-full px-3 py-2 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-xl text-white focus:outline-none focus:border-[#d4af37]"
                        >
                          <option value="Mumtaz (A+)">Mumtaz (A+) - Lancar Tartil</option>
                          <option value="Mumtaz (A)">Mumtaz (A) - Lancar</option>
                          <option value="Jayyid Jiddan (B+)">Jayyid Jiddan (B+) - Baik Sekali</option>
                          <option value="Jayyid (B)">Jayyid (B) - Baik</option>
                          <option value="Mutawasit (C)">Mutawasit (C) - Cukup</option>
                          <option value="Muroja'ah (D)">Muroja'ah (D) - Mengulang</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs text-stone-300 block mb-1 font-semibold">Tanggal Setoran *</label>
                        <input
                          type="date"
                          required
                          value={newNadzhomEntry.tanggal}
                          onChange={(e) => setNewNadzhomEntry({ ...newNadzhomEntry, tanggal: e.target.value })}
                          className="w-full px-3 py-2 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-xl text-white focus:outline-none focus:border-[#d4af37]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-[#d4af37]/20">
                      <button
                        type="button"
                        onClick={() => setIsAddNadzhomModalOpen(false)}
                        className="px-4 py-2 rounded-xl bg-stone-800 text-stone-300 font-bold text-xs hover:bg-stone-700 transition"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl btn-3d-gold text-black font-extrabold text-xs shadow-lg hover:brightness-110 transition flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Setoran & Sync ke Wali</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 8: NILAI UJIAN & LEGER TRANSKRIP AKADEMIK REAL-TIME */}
        {activeTab === 'nilai' && (
          <div className="space-y-6">
            {/* Header & Status Real-Time */}
            <div className="card-3d-glass rounded-3xl p-6 border border-[#d4af37]/40 shadow-2xl relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f5e298]/80 to-transparent pointer-events-none" />

              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-4 border-b border-[#d4af37]/20">
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#093d25] border-2 border-[#d4af37] flex items-center justify-center text-[#d4af37] shadow-xl">
                    <Award className="w-7 h-7 text-[#d4af37]" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold font-serif text-[#d4af37] text-gold-3d flex items-center gap-2">
                      Nilai Ujian & Leger Transkrip Akademik
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/50 text-emerald-300 font-sans font-bold">
                        Live Real-Time
                      </span>
                    </h3>
                    <p className="text-xs text-emerald-200/90 mt-1">
                      Terkoneksi langsung ke database santri secara real-time. Tabel dapat diedit langsung untuk input 9 - 10 mata pelajaran dari Kurikulum/Silabus per angkatan (1 Tsanawiyah s/d 3 Aliyah).
                    </p>
                  </div>
                </div>

                {/* Status Badges & Save Feedback */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Santri: <b className="text-white">{santriForSelectedKelas.length}</b> Siswa
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-amber-950/80 border border-[#d4af37]/40 text-[#d4af37] text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                    Kurikulum: <b className="text-white">{kurikulumForSelectedKelas.length}</b> Mapel
                  </span>
                  {nilaiSaveSuccess && (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 animate-bounce shadow-md">
                      <CheckCircle2 className="w-4 h-4" />
                      Tersimpan Real-Time!
                    </span>
                  )}
                </div>
              </div>

              {/* Class & Semester Selector */}
              <div className="pt-4 space-y-4">
                {/* 1. Pemilihan Kelas (1 Tsanawiyah s/d 3 Aliyah) */}
                <div>
                  <label className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider mb-2 block flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-[#d4af37]" />
                    Pilih Kelas / Angkatan Penilaian:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {classList.map((kelasName) => {
                      const countSantri = santriList.filter(s => s.kelas === kelasName).length;
                      const countMapel = kurikulumList.filter(k => k.kelas === kelasName).length;
                      const isSelected = selectedNilaiKelas === kelasName;
                      return (
                        <button
                          key={kelasName}
                          onClick={() => {
                            setSelectedNilaiKelas(kelasName);
                            setNilaiSaveSuccess(false);
                          }}
                          className={`px-3 py-2.5 rounded-2xl text-xs transition-[transform,colors] duration-150 flex flex-col items-center justify-center gap-1 ${
                            isSelected
                              ? 'btn-pill-gold-3d'
                              : 'btn-pill-dark-3d'
                          }`}
                        >
                          <span className="text-xs uppercase tracking-tight">{kelasName}</span>
                          <div className="flex items-center gap-1.5 text-[10px] opacity-90">
                            <span className={isSelected ? 'text-emerald-100 font-semibold' : 'text-emerald-400 font-medium'}>
                              {countSantri} santri
                            </span>
                            <span>•</span>
                            <span className={isSelected ? 'text-emerald-100 font-semibold' : 'text-emerald-300 font-medium'}>
                              {countMapel} mapel
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Control Toolbar: Semester, Search, & Actions */}
                <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 pt-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Semester Picker */}
                    <div className="flex items-center gap-1.5 bg-[#03150d] px-3 py-1.5 rounded-xl border border-[#d4af37]/40">
                      <span className="text-xs text-stone-300 font-medium">Semester:</span>
                      <select
                        value={selectedNilaiSemester}
                        onChange={(e) => {
                          setSelectedNilaiSemester(e.target.value);
                          setNilaiSaveSuccess(false);
                        }}
                        className="bg-transparent text-xs font-bold text-[#d4af37] focus:outline-none cursor-pointer"
                      >
                        <option value="Semester 1" className="bg-[#052216] text-white">Semester 1 (Ganjil)</option>
                        <option value="Semester 2" className="bg-[#052216] text-white">Semester 2 (Genap)</option>
                      </select>
                    </div>

                    {/* Search Santri in Real-Time */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-stone-400" />
                      <input
                        type="text"
                        placeholder="Cari santri kelas ini..."
                        value={nilaiSearchQuery}
                        onChange={(e) => setNilaiSearchQuery(e.target.value)}
                        className="pl-8 pr-3 py-1.5 text-xs bg-[#03150d] border border-[#d4af37]/40 rounded-xl text-white placeholder-stone-400 focus:outline-none focus:border-[#d4af37] w-44 sm:w-56"
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Scan QR Ujian (Kartu Peserta / Amplop Soal) */}
                    <button
                      type="button"
                      onClick={() => setShowExamQrScannerModal(true)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition shadow cursor-pointer ${
                        ujianExamConfig.modeUjianAktif !== false && settings.mode_ujian_aktif !== false
                          ? 'bg-emerald-700 hover:bg-emerald-600 border border-emerald-400/50 text-white'
                          : 'bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200'
                      }`}
                      title="Scan QR Kartu Peserta Ujian atau QR Belakang Amplop Soal"
                    >
                      {ujianExamConfig.modeUjianAktif !== false && settings.mode_ujian_aktif !== false ? (
                        <QrCode className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {ujianExamConfig.modeUjianAktif !== false && settings.mode_ujian_aktif !== false
                          ? 'Scan QR Ujian'
                          : 'QR Ujian Terkunci'}
                      </span>
                    </button>

                    {/* Cetak Kartu & Jadwal Ujian */}
                    <button
                      type="button"
                      onClick={() => setActiveTab('jadwal-ujian')}
                      className="px-3 py-1.5 rounded-xl bg-[#093520] hover:bg-[#0e482d] border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5 transition shadow cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Jadwal &amp; Kartu Ujian</span>
                    </button>

                    {/* Setting Mata Pelajaran Kurikulum */}
                    <button
                      onClick={() => setIsKurikulumSettingOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-[#093520] hover:bg-[#0e482d] border border-[#d4af37]/60 text-[#d4af37] text-xs font-bold flex items-center gap-1.5 transition shadow"
                      title="Atur jumlah mata pelajaran 9 - 10 kurikulum untuk kelas ini"
                    >
                      <Settings2 className="w-3.5 h-3.5 text-[#d4af37]" />
                      <span>Setting Kurikulum ({kurikulumForSelectedKelas.length} Mapel)</span>
                    </button>

                    {/* Quick Standard Fill */}
                    <button
                      onClick={() => handleQuickFillNilai(85)}
                      className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 text-xs font-medium flex items-center gap-1.5 transition"
                      title="Isi nilai default 85 untuk mata pelajaran yang belum diisi"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Set Cepat (85)</span>
                    </button>

                    {/* Simpan Semua Nilai Real-Time */}
                    <button
                      onClick={handleSaveAllNilai}
                      disabled={isSavingNilai}
                      className="px-4 py-1.5 rounded-xl btn-3d-gold text-black font-extrabold text-xs flex items-center gap-1.5 shadow-lg transition hover:brightness-110 active:scale-95 disabled:opacity-50"
                    >
                      {isSavingNilai ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Menyimpan...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan Semua Nilai</span>
                        </>
                      )}
                    </button>

                    {/* Unduh CSV */}
                    <button
                      onClick={handleExportNilaiCSV}
                      className="px-2.5 py-1.5 rounded-xl bg-[#03150d] hover:bg-[#072a1a] border border-[#d4af37]/30 text-emerald-300 text-xs font-semibold flex items-center gap-1 transition"
                      title="Unduh format leger CSV"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* KPI Stat Cards Per Kelas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full max-w-full">
              <div className="bg-[#031b10]/80 p-3.5 rounded-2xl border border-[#d4af37]/25 shadow-md flex items-center gap-3 hover:scale-102 hover:-translate-y-1 hover:border-emerald-400/50 hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.68),0_0_18px_rgba(16,185,129,0.22)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <div className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-300 uppercase tracking-wider block font-medium">Santri Terdaftar</span>
                  <div className="text-lg font-bold text-white font-mono flex items-baseline gap-1">
                    {santriForSelectedKelas.length}
                    <span className="text-xs text-emerald-400 font-sans font-normal">anak</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#031b10]/80 p-3.5 rounded-2xl border border-[#d4af37]/25 shadow-md flex items-center gap-3 hover:scale-102 hover:-translate-y-1 hover:border-[#d4af37]/55 hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.68),0_0_18px_rgba(212,175,55,0.22)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <div className="w-10 h-10 rounded-xl bg-amber-950 border border-amber-500/40 flex items-center justify-center text-[#d4af37]">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-300 uppercase tracking-wider block font-medium">Mata Pelajaran</span>
                  <div className="text-lg font-bold text-[#d4af37] font-mono flex items-baseline gap-1">
                    {kurikulumForSelectedKelas.length}
                    <span className="text-xs text-amber-300 font-sans font-normal">Fan Kitab</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#031b10]/80 p-3.5 rounded-2xl border border-[#d4af37]/25 shadow-md flex items-center gap-3 hover:scale-102 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.68),0_0_18px_rgba(34,211,238,0.2)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-300 uppercase tracking-wider block font-medium">Rata-Rata Kelas</span>
                  <div className="text-lg font-bold text-cyan-300 font-mono">
                    {(() => {
                      if (!santriForSelectedKelas.length) return '0.0';
                      let totalAvg = 0;
                      santriForSelectedKelas.forEach(s => {
                        totalAvg += (studentMetrics.metricsMap.get(s.id)?.avg ?? 0);
                      });
                      return (totalAvg / santriForSelectedKelas.length).toFixed(1);
                    })()}
                  </div>
                </div>
              </div>

              <div className="bg-[#031b10]/80 p-3.5 rounded-2xl border border-[#d4af37]/25 shadow-md flex items-center gap-3 hover:scale-102 hover:-translate-y-1 hover:border-purple-400/50 hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.68),0_0_18px_rgba(192,132,252,0.2)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <div className="w-10 h-10 rounded-xl bg-purple-950 border border-purple-500/40 flex items-center justify-center text-purple-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-300 uppercase tracking-wider block font-medium">Mumtaz (≥ 90)</span>
                  <div className="text-lg font-bold text-purple-300 font-mono">
                    {santriForSelectedKelas.filter(s => (studentMetrics.metricsMap.get(s.id)?.avg ?? 0) >= 90).length}
                    <span className="text-xs text-purple-400 font-sans font-normal ml-1">santri</span>
                  </div>
                </div>
              </div>
            </div>

            {/* TABEL NILAI EDITABLE TERKONEKSI REAL-TIME */}
            <div className="card-3d rounded-3xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 pb-3 border-b border-[#d4af37]/20">
                <div>
                  <h4 className="text-base font-bold text-[#d4af37] text-gold-3d flex items-center gap-2">
                    Leger Penilaian Santri Kelas {selectedNilaiKelas}
                    <span className="text-[11px] text-emerald-300 font-mono font-normal">
                      ({selectedNilaiSemester})
                    </span>
                  </h4>
                  <p className="text-[11px] text-stone-400">
                    Klik dan ketik langsung angka nilai (0 - 100) pada setiap kolom mata pelajaran. Rata-rata dan peringkat dihitung otomatis.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <WaliKelasClassHeaderBadge
                    kelas={selectedNilaiKelas}
                    waliKelasList={waliKelasList}
                    settings={settings}
                    guruList={guruList}
                    pengurusList={pengurusList}
                  />
                  <span className="text-[10px] px-2 py-1 rounded bg-emerald-950/70 border border-emerald-500/30 text-emerald-300 font-medium">
                    Kolom Mapel: {kurikulumForSelectedKelas.length} (9 - 10 Mapel)
                  </span>
                </div>
              </div>

              {/* Editable Matrix Table - 2D Sticky Lock (Atas & Kiri Solid Anti-Tembus) */}
              <div className="w-full max-w-full max-h-[62vh] overflow-auto rounded-xl border border-emerald-400/25 relative isolate shadow-inner">
                <table className="nilai-2d-sticky-table w-full text-left text-xs border-separate border-spacing-0">
                  <thead>
                    <tr>
                      {/* Kunci Lapisan 1 — Sudut Kiri Atas (2D Lock: sticky top-0 left-0 z-40) */}
                      <th className="nilai-sticky-col-header py-2.5 px-2.5 font-bold min-w-[190px] sm:min-w-[230px] max-w-[240px] sticky top-0 left-0 z-40 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[6px_4px_12px_rgba(0,0,0,0.8)] text-left">
                        <div className="flex items-center gap-2">
                          <span className="w-5 text-center text-emerald-300/80 font-mono text-[10px]">NO</span>
                          <span className="text-[10px] uppercase tracking-wide text-emerald-200">FOTO &amp; NAMA SANTRI</span>
                        </div>
                      </th>

                      {/* Kunci Lapisan 2 — Seluruh Header Kolom Nilai di Atas (sticky top-0 z-30) */}
                      {kurikulumForSelectedKelas.map((mapelItem, idx) => {
                        const isHighlightedCol =
                          highlightedNilaiMapel.trim().length > 0 &&
                          mapelItem.mapel.trim().toLowerCase() === highlightedNilaiMapel.trim().toLowerCase();
                        return (
                          <th
                            key={mapelItem.id || idx}
                            className={`nilai-sticky-top-header py-1.5 px-1 font-bold sticky top-0 z-30 border-b border-r shadow-[0_4px_10px_rgba(0,0,0,0.7)] w-14 min-w-[50px] max-w-[58px] text-center ${
                              isHighlightedCol
                                ? 'bg-amber-900/95 border-[#d4af37] ring-1 ring-inset ring-[#d4af37]'
                                : 'bg-[#072E21] border-emerald-400/30'
                            }`}
                            title={`${mapelItem.mapel} (${mapelItem.kitab || ''}) - Pengampu: ${mapelItem.ustadzPengampu || 'Asatidz'}`}
                          >
                            <div className={`font-bold text-[10px] truncate leading-tight ${isHighlightedCol ? 'text-[#fef08a]' : 'text-white'}`}>
                              {mapelItem.mapel}
                            </div>
                            {mapelItem.kitab && (
                              <div className="text-[8px] text-[#d4af37] font-mono truncate mt-0.5 leading-none">
                                {mapelItem.kitab}
                              </div>
                            )}
                          </th>
                        );
                      })}

                      <th className="nilai-sticky-top-header py-2 px-1 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center w-12 min-w-[44px] text-[10px]">
                        TOTAL
                      </th>
                      <th className="nilai-sticky-top-header py-2 px-1 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center w-14 min-w-[48px] text-amber-300 text-[10px]">
                        RATA²
                      </th>
                      <th className="nilai-sticky-top-header py-2 px-1 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center w-16 min-w-[56px] text-[10px]">
                        PREDIKAT
                      </th>
                      <th className="nilai-sticky-top-header py-2 px-1 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center w-12 min-w-[40px] text-amber-300 text-[10px]">
                        RANK
                      </th>
                    </tr>
                  </thead>

                  <tbody className="bg-[#03150d]">
                    {santriForSelectedKelas.length === 0 ? (
                      <tr>
                        <td
                          colSpan={kurikulumForSelectedKelas.length + 5}
                          className="p-8 text-center text-stone-400 border-b border-emerald-500/15"
                        >
                          Tidak ada santri yang ditemukan di kelas <b>{selectedNilaiKelas}</b>.
                        </td>
                      </tr>
                    ) : (
                      santriForSelectedKelas.map((santri, rowIdx) => {
                        const metrics = studentMetrics.metricsMap.get(santri.id) || { total: 0, avg: 0, predikat: '-', count: 0 };
                        const rank = studentMetrics.rankMap.get(santri.id) ?? (rowIdx + 1);

                        return (
                          <tr
                            key={`rapot-santri-${santri.id}-${rowIdx}`}
                            className="hover:bg-[#072f1a]/80 transition group"
                          >
                            {/* Kunci Lapisan 3 — Kolom Foto & Nama Santri Solid Pekat (sticky left-0 z-20 bg-[#041D15]) */}
                            <td className="nilai-sticky-col-cell py-2 px-2.5 sticky left-0 z-20 min-w-[190px] sm:min-w-[230px] max-w-[240px] bg-[#041D15] border-r border-emerald-400/30 border-b border-emerald-500/15 shadow-[6px_0_15px_rgba(0,0,0,0.85)]">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-mono font-bold text-stone-300 w-5 text-center shrink-0 tabular-nums">
                                  {rowIdx + 1}
                                </span>
                                <div className="w-7 h-7 rounded-full overflow-hidden bg-emerald-950 border border-emerald-400/45 flex items-center justify-center text-[10px] font-bold text-emerald-200 shrink-0 shadow-sm">
                                  {santri.fotoThumbnail || santri.foto ? (
                                    <img
                                      src={santri.fotoThumbnail || santri.foto}
                                      alt={santri.nama}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLElement).style.display = 'none';
                                      }}
                                    />
                                  ) : (
                                    <span>{santri.nama.charAt(0)}</span>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <span className="font-bold text-white text-xs block leading-tight truncate" title={santri.nama}>
                                    {santri.nama}
                                  </span>
                                  <span className="text-[10px] text-emerald-400 font-mono block mt-0.5 truncate">
                                    NIS: {santri.id}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Kolom Nilai Editable untuk setiap Mata Pelajaran (Kompak & Singkat) */}
                            {kurikulumForSelectedKelas.map((mapelItem, colIdx) => {
                              const currentScore = getStudentScore(santri.id, mapelItem.mapel);
                              const isMumtaz = currentScore >= 90;
                              const isJayyidJiddan = currentScore >= 80 && currentScore < 90;
                              const isJayyid = currentScore >= 70 && currentScore < 80;
                              const isRasib = currentScore < 60;
                              const isHighlightedCol =
                                highlightedNilaiMapel.trim().length > 0 &&
                                mapelItem.mapel.trim().toLowerCase() === highlightedNilaiMapel.trim().toLowerCase();

                              return (
                                <td
                                  key={mapelItem.id || colIdx}
                                  className={`p-1 text-center border-r border-b w-14 min-w-[50px] max-w-[58px] ${
                                    isHighlightedCol
                                      ? 'bg-amber-900/30 border-[#d4af37]/50'
                                      : 'border-[#d4af37]/15 border-b-emerald-500/15'
                                  }`}
                                >
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={currentScore === 0 ? '' : currentScore}
                                    placeholder="0"
                                    onChange={(e) => handleScoreChange(santri.id, mapelItem.mapel, parseInt(e.target.value) || 0)}
                                    className={`w-10 h-6 px-0.5 text-center font-mono font-bold text-xs rounded border transition focus:outline-none focus:ring-1 focus:ring-[#d4af37] ${
                                      isMumtaz
                                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/60'
                                        : isJayyidJiddan
                                        ? 'bg-sky-950/80 text-sky-300 border-sky-500/60'
                                        : isJayyid
                                        ? 'bg-amber-950/80 text-amber-300 border-amber-500/60'
                                        : isRasib
                                        ? 'bg-rose-950/80 text-rose-300 border-rose-500/60'
                                        : 'bg-[#020e07] text-white border-stone-700'
                                    }`}
                                    title={`${santri.nama} - ${mapelItem.mapel}: ${currentScore}`}
                                  />
                                </td>
                              );
                            })}

                            {/* Ringkasan Total */}
                            <td className="p-1 text-center font-mono font-bold text-white border-r border-[#d4af37]/15 border-b border-emerald-500/15 bg-[#021109]/50 w-12 min-w-[44px] text-xs">
                              {metrics.total}
                            </td>

                            {/* Rata-Rata */}
                            <td className="p-1 text-center border-r border-[#d4af37]/15 border-b border-emerald-500/15 bg-[#041a0f]/60 w-14 min-w-[48px]">
                              <span className={`px-1 py-0.5 rounded font-mono font-extrabold text-[11px] inline-block ${
                                metrics.avg >= 90 ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40' :
                                metrics.avg >= 80 ? 'bg-sky-900/60 text-sky-300 border border-sky-500/40' :
                                metrics.avg >= 70 ? 'bg-amber-900/60 text-amber-300 border border-amber-500/40' :
                                'bg-rose-900/60 text-rose-300 border border-rose-500/40'
                              }`}>
                                {metrics.avg}
                              </span>
                            </td>

                            {/* Predikat */}
                            <td className="p-1 text-center border-r border-[#d4af37]/15 border-b border-emerald-500/15 w-16 min-w-[56px]">
                              <span className="text-[10px] font-semibold text-emerald-200">
                                {metrics.predikat}
                              </span>
                            </td>

                            {/* Peringkat / Rank */}
                            <td className="p-1 text-center font-mono font-bold border-b border-emerald-500/15 w-12 min-w-[40px]">
                              <span className={`px-1.5 py-0.2 rounded-full text-[10px] inline-flex items-center gap-0.5 ${
                                rank === 1 ? 'bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border border-emerald-300/35 font-bold shadow' :
                                rank === 2 ? 'bg-slate-300 text-black font-extrabold shadow' :
                                rank === 3 ? 'bg-emerald-900 text-emerald-100 border border-emerald-400/30 font-bold shadow' :
                                'text-stone-300 font-semibold'
                              }`}>
                                #{rank}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Bottom Legend & Instructions */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-3 text-[11px] text-stone-400 border-t border-emerald-400/15">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-bold text-stone-300">Keterangan Nilai:</span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    <span className="w-2.5 h-2.5 rounded bg-emerald-500" /> 90 - 100: Mumtaz (A+)
                  </span>
                  <span className="flex items-center gap-1 text-sky-300">
                    <span className="w-2.5 h-2.5 rounded bg-sky-500" /> 80 - 89: Jayyid Jiddan (A)
                  </span>
                  <span className="flex items-center gap-1 text-amber-300">
                    <span className="w-2.5 h-2.5 rounded bg-amber-500" /> 70 - 79: Jayyid (B)
                  </span>
                  <span className="flex items-center gap-1 text-rose-300">
                    <span className="w-2.5 h-2.5 rounded bg-rose-500" /> &lt; 60: Rasib (D)
                  </span>
                </div>
                <div className="text-right">
                  <span>Data tersimpan otomatis ke cloud storage saat klik "Simpan Semua Nilai".</span>
                </div>
              </div>
            </div>

            {/* TABEL STATUS KENAIKAN SANTRI (5 BAROMETER REAL-TIME 6 BULAN) */}
            <NilaiKenaikanBarometerSection
              selectedKelas={selectedNilaiKelas}
              selectedSemester={selectedNilaiSemester}
              santriList={santriForSelectedKelas}
              evaluationsMap={barometerEvaluationsMap}
              thresholds={activeKenaikanThresholds}
              onPrintArabicRaport={(santri) => setRaportModalSantri(santri)}
              onOpenThresholdSettings={() => {
                setActiveTab('pengaturan');
                setActiveControlSection('format_raport_arab');
              }}
            />

            {/* MODAL SETTING MATA PELAJARAN KURIKULUM (9 - 10 MAPEL REAL-TIME) */}
            {isKurikulumSettingOpen && (
              <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
                <div className="card-3d-glass rounded-3xl p-6 max-w-3xl w-full space-y-6 relative my-8">
                  {/* Modal Header */}
                  <div className="flex justify-between items-start pb-4 border-b border-[#d4af37]/20">
                    <div>
                      <h3 className="text-lg font-bold font-serif text-[#d4af37] text-gold-3d flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-emerald-400" />
                        Pengaturan Kurikulum Mata Pelajaran: {selectedNilaiKelas}
                      </h3>
                      <p className="text-xs text-stone-300 mt-1">
                        Atur 9 - 10 mata pelajaran untuk kelas ini. Setiap penambahan, pengubahan, atau penghapusan mata pelajaran akan <b>langsung memperbarui kolom tabel penilaian ujian secara real-time</b>.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsKurikulumSettingOpen(false)}
                      className="p-1.5 rounded-full hover:bg-stone-800 text-stone-400 hover:text-white transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Quick Action: Reset / Lengkapi Standar 10 Mapel */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-[#02130a] p-3 rounded-2xl border border-[#d4af37]/30">
                    <div className="text-xs text-emerald-300">
                      Jumlah Mapel Aktif Kelas Ini: <b>{kurikulumForSelectedKelas.length} Mata Pelajaran</b>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetDefault10Mapel}
                      className="px-3 py-1.5 rounded-xl bg-amber-950/80 hover:bg-amber-900 border border-[#d4af37]/60 text-[#d4af37] font-bold text-xs flex items-center gap-1.5 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Muat / Lengkapi Standar 10 Mapel</span>
                    </button>
                  </div>

                  {/* Daftar Mata Pelajaran Kelas Terpilih */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                      Daftar Mata Pelajaran Terdaftar ({kurikulumForSelectedKelas.length} Mapel):
                    </h4>
                    <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/25 max-h-72 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#02130a] text-[#d4af37] sticky top-0">
                          <tr>
                            <th className="p-2.5 font-bold">NO</th>
                            <th className="p-2.5 font-bold">MATA PELAJARAN</th>
                            <th className="p-2.5 font-bold">KITAB</th>
                            <th className="p-2.5 font-bold">PENGARANG (MUALLIF)</th>
                            <th className="p-2.5 font-bold">USTADZ PENGAMPU</th>
                            <th className="p-2.5 font-bold text-center">AKSI</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#d4af37]/15 bg-[#03150d]">
                          {kurikulumForSelectedKelas.map((item, idx) => (
                            <tr key={item.id || idx} className="hover:bg-[#072f1a]/50">
                              <td className="p-2.5 font-mono text-stone-400">{idx + 1}</td>
                              <td className="p-2.5 font-bold text-white">
                                {editingMapelId === item.id ? (
                                  <input
                                    type="text"
                                    value={editingMapelData.mapel}
                                    onChange={(e) => setEditingMapelData({ ...editingMapelData, mapel: e.target.value })}
                                    className="px-2 py-1 text-xs bg-[#010a05] border border-[#d4af37] rounded text-white w-full"
                                  />
                                ) : (
                                  item.mapel
                                )}
                              </td>
                              <td className="p-2.5 text-emerald-300 font-medium">
                                {editingMapelId === item.id ? (
                                  <input
                                    type="text"
                                    value={editingMapelData.kitab}
                                    onChange={(e) => setEditingMapelData({ ...editingMapelData, kitab: e.target.value })}
                                    className="px-2 py-1 text-xs bg-[#010a05] border border-[#d4af37] rounded text-white w-full"
                                  />
                                ) : (
                                  item.kitab
                                )}
                              </td>
                              <td className="p-2.5 text-stone-300 italic">
                                {editingMapelId === item.id ? (
                                  <input
                                    type="text"
                                    value={editingMapelData.muallif}
                                    onChange={(e) => setEditingMapelData({ ...editingMapelData, muallif: e.target.value })}
                                    className="px-2 py-1 text-xs bg-[#010a05] border border-[#d4af37] rounded text-white w-full"
                                  />
                                ) : (
                                  item.muallif || '-'
                                )}
                              </td>
                              <td className="p-2.5 text-stone-300">
                                {editingMapelId === item.id ? (
                                  <input
                                    type="text"
                                    value={editingMapelData.ustadzPengampu || ''}
                                    onChange={(e) => setEditingMapelData({ ...editingMapelData, ustadzPengampu: e.target.value })}
                                    className="px-2 py-1 text-xs bg-[#010a05] border border-[#d4af37] rounded text-white w-full"
                                  />
                                ) : (
                                  item.ustadzPengampu || 'Dewan Asatidz'
                                )}
                              </td>
                              <td className="p-2.5 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  {editingMapelId === item.id ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateMapelInKelas(item.id)}
                                        className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-500"
                                        title="Simpan"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingMapelId(null)}
                                        className="p-1 rounded bg-stone-700 text-stone-300 hover:bg-stone-600"
                                        title="Batal"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingMapelId(item.id);
                                          setEditingMapelData({
                                            mapel: item.mapel,
                                            kitab: item.kitab,
                                            muallif: item.muallif,
                                            ustadzPengampu: item.ustadzPengampu
                                          });
                                        }}
                                        className="p-1 rounded bg-stone-800 text-[#d4af37] hover:bg-stone-700"
                                        title="Edit Mapel"
                                      >
                                        <Sliders className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteMapelFromKelas(item.id, item.mapel)}
                                        className="p-1 rounded bg-rose-950 text-rose-300 hover:bg-rose-900 border border-rose-700/50"
                                        title="Hapus Mapel"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Form Tambah Mata Pelajaran Baru */}
                  <form onSubmit={handleAddMapelToKelas} className="bg-[#02130a] p-4 rounded-2xl border border-[#d4af37]/30 space-y-3">
                    <h4 className="text-xs font-bold text-[#d4af37] uppercase tracking-wider flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-emerald-400" />
                      Tambah Mata Pelajaran Baru ({selectedNilaiKelas}):
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[10px] text-stone-300 block mb-1">Nama Mata Pelajaran *</label>
                        <input
                          type="text"
                          required
                          placeholder="Contoh: Nahwu, Fiqih..."
                          value={newMapelForm.mapel}
                          onChange={(e) => setNewMapelForm({ ...newMapelForm, mapel: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-xl text-white focus:outline-none focus:border-[#d4af37]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-stone-300 block mb-1">Kitab Rujukan</label>
                        <input
                          type="text"
                          placeholder="Contoh: Al-Jurumiyyah..."
                          value={newMapelForm.kitab}
                          onChange={(e) => setNewMapelForm({ ...newMapelForm, kitab: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-xl text-white focus:outline-none focus:border-[#d4af37]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-stone-300 block mb-1">Pengarang / Muallif</label>
                        <input
                          type="text"
                          placeholder="Contoh: Ibnu Ajurrum..."
                          value={newMapelForm.muallif}
                          onChange={(e) => setNewMapelForm({ ...newMapelForm, muallif: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-xl text-white focus:outline-none focus:border-[#d4af37]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-stone-300 block mb-1">Ustadz Pengampu</label>
                        <input
                          type="text"
                          placeholder="Contoh: Ustadz Ahmad..."
                          value={newMapelForm.ustadzPengampu}
                          onChange={(e) => setNewMapelForm({ ...newMapelForm, ustadzPengampu: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#010a05] border border-[#d4af37]/40 rounded-xl text-white focus:outline-none focus:border-[#d4af37]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-xl btn-3d-gold text-black font-extrabold text-xs flex items-center gap-1.5 shadow"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambahkan ke Kurikulum {selectedNilaiKelas}</span>
                      </button>
                    </div>
                  </form>

                  {/* Modal Footer */}
                  <div className="flex justify-end pt-2 border-t border-[#d4af37]/20">
                    <button
                      type="button"
                      onClick={() => setIsKurikulumSettingOpen(false)}
                      className="px-5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-white font-bold text-xs transition"
                    >
                      Selesai & Tutup Pengaturan
                    </button>
                  </div>
                </div>
              </div>
            )}
            {/* MODAL PRATINJAU & CETAK PDF RAPORT BAHASA ARAB RESMI */}
            <ArabicRaportPrintModal
              isOpen={Boolean(raportModalSantri)}
              onClose={() => setRaportModalSantri(null)}
              santri={raportModalSantri}
              classStudents={santriForSelectedKelas}
              onSelectSantri={(s) => setRaportModalSantri(s)}
              kurikulumList={kurikulumForSelectedKelas}
              semester={selectedNilaiSemester}
              settings={settings}
              absensiSantriList={combinedSantriLog}
              getStudentScore={getStudentScore}
              metrics={
                raportModalSantri
                  ? (studentMetrics.metricsMap.get(raportModalSantri.id) || { total: 0, avg: 0, predikat: '-', count: 0 })
                  : { total: 0, avg: 0, predikat: '-', count: 0 }
              }
              rank={
                raportModalSantri
                  ? (studentMetrics.rankMap.get(raportModalSantri.id) ?? 1)
                  : 1
              }
              barometerEval={
                raportModalSantri
                  ? (barometerEvaluationsMap.get(raportModalSantri.id) ?? null)
                  : null
              }
              waliKelasList={waliKelasList}
              onOpenRaportEditor={() => {
                setActiveTab('pengaturan');
                setActiveControlSection('format_raport_arab');
              }}
            />
          </div>
        )}

        {/* TAB QR CODE 6 KELAS SIAP CETAK */}
        {activeTab === 'qr-kelas' && (
          <TabQrKelasAdmin
            settings={settings}
            santriList={santriList}
            jadwalList={jadwalList}
            onOpenQrConfig={() => {
              setActiveTab('pengaturan');
              setActiveControlSection('geofencing_absensi' as any);
            }}
          />
        )}

        {/* TAB JADWAL UJIAN, KARTU PESERTA 2 SISI & QR BELAKANG AMPLOP SOAL */}
        {activeTab === 'jadwal-ujian' && (
          <TabJadwalUjianAdmin
            config={ujianExamConfig}
            settings={settings}
            kurikulumList={kurikulumList}
            onSaveExamConfig={handleSaveUjianExamConfig}
            onSaveSettings={onSaveSettings}
            onOpenPrintKartuModal={(kelas) => setShowKartuUjianModalKelas(kelas)}
            onOpenQrAmplopModal={() => setShowQrAmplopModal(true)}
            onOpenExamScannerModal={() => setShowExamQrScannerModal(true)}
          />
        )}

        {/* TAB 9: OPTION PANEL (PUSAT KONTROL SELURUH FITUR & VISUAL APLIKASI DENGAN PASSWORD KHUSUS) */}
        {activeTab === 'pengaturan' && (
          <div className="card-3d rounded-3xl p-5 sm:p-7 space-y-6">
            {/* Header Option Panel */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-[#d4af37]/30">
              <div>
                <div className="flex items-center space-x-2">
                  <Sliders className="w-6 h-6 text-[#d4af37]" />
                  <h3 className="text-xl font-bold font-serif text-[#d4af37] text-gold-3d">
                    Option Panel (Pusat Kontrol Sistem)
                  </h3>
                </div>
                <p className="text-xs text-emerald-200/90 mt-1">
                  Pusat kendali seluruh fitur, input manual per angkatan, tombol simpan absensi guru, serta pengaturan visual dan keamanan.
                </p>
              </div>

              {optionPanelUnlocked && (
                <div className="flex items-center gap-2">
                  <span className="text-xs px-3 py-1.5 bg-emerald-950 border border-emerald-500/50 text-emerald-300 rounded-xl flex items-center gap-1.5 shadow">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Akses Terbuka</span>
                  </span>
                  <button
                    onClick={() => {
                      setOptionPanelUnlocked(false);
                      localStorage.removeItem('sim_option_unlocked');
                    }}
                    className="text-xs px-3.5 py-1.5 bg-red-950/80 border border-red-500/50 text-red-200 rounded-xl hover:bg-red-900 transition shadow font-bold"
                  >
                    Kunci Kembali
                  </button>
                </div>
              )}
            </div>

            {/* JIKA BELUM MEMASUKKAN PASSWORD OPTION PANEL */}
            {!optionPanelUnlocked ? (
              <div className="max-w-md mx-auto my-8 card-3d rounded-3xl p-6 sm:p-8 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-[#0b422a] border-2 border-[#d4af37] mx-auto flex items-center justify-center text-[#d4af37] shadow-xl">
                  <Lock className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-white text-gold-3d">Area Terproteksi Sandi Khusus</h4>
                  <p className="text-xs text-emerald-200/80 mt-1">
                    Halaman ini dikunci dengan password proteksi agar hanya pemilik yang dapat mengakses pengaturan pusat.
                  </p>
                </div>

                {optionPasswordError && (
                  <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/40 text-red-200 text-xs font-semibold">
                    {optionPasswordError}
                  </div>
                )}

                <form onSubmit={handleUnlockOptionPanel} className="space-y-4">
                  <div className="text-left">
                    <label className="block text-[11px] font-bold text-[#d4af37] mb-1.5 uppercase tracking-wider">
                      Masukkan Password Option Panel
                    </label>
                    <input
                      type="password"
                      value={optionPasswordInput}
                      onChange={(e) => setOptionPasswordInput(e.target.value)}
                      placeholder="Password proteksi..."
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-[#03140c] border border-[#d4af37]/40 text-white text-sm focus:outline-none focus:border-[#d4af37] shadow-inner"
                    />
                    <p className="text-[10px] text-emerald-400/80 mt-1">
                      Password bawaan pertama kali: <span className="font-mono text-[#d4af37] font-bold">{settings.password_option_panel || 'admin123'}</span> (Dapat diganti di dalam).
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl btn-3d-gold text-black font-extrabold text-xs flex items-center justify-center gap-2"
                  >
                    <KeyRound className="w-4 h-4 text-black" />
                    <span>Buka Pusat Kontrol</span>
                  </button>
                </form>
              </div>
            ) : (
              /* KONTEN UTAMA OPTION PANEL KETIKA TERBUKA */
              <div className="space-y-6">
                {/* SUB MENU PUSAT KONTROL - 3D BEVELED TILES */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-9 gap-2 bg-[#052216]/90 p-2.5 rounded-2xl border border-[#d4af37]/35 shadow-inner">
                  {[
                    { id: 'kenaikan_kelas', label: 'Kenaikan Kelas', icon: GraduationCap },
                    { id: 'kelola_storage_5tb', label: 'Storage 5 TB & Cloud', icon: HardDrive },
                    { id: 'geofencing_absensi', label: 'Jam QR & Geofencing', icon: MapPin },
                    { id: 'simpan_absensi', label: 'Absensi Ustadz', icon: Save },
                    { id: 'kelola_berita', label: 'Berita & Caption', icon: Newspaper },
                    { id: 'kelola_pengurus', label: 'Login Pengurus', icon: ShieldAlert },
                    { id: 'kelola_kalender', label: 'Kalender & Rapat', icon: Calendar },
                    { id: 'kelola_ujian_kitab', label: 'Nilai Ujian Kitab', icon: Award },
                    { id: 'profil_santri', label: 'Profil & Pass Wali', icon: UserCheck },
                    { id: 'kelola_syahriyah', label: 'Syahriyah & Notif', icon: CreditCard },
                    { id: 'kelola_uang_saku', label: 'Mutasi Uang Saku', icon: Wallet },
                    { id: 'kelola_kurikulum', label: 'Kurikulum & Kitab', icon: BookOpen },
                    { id: 'wali_kelas', label: 'Wali Kelas (6 Kelas)', icon: UserCheck },
                    { id: 'format_raport_arab', label: 'Format Raport Arab', icon: FileText },
                    { id: 'input_santri', label: 'Input Santri', icon: Users },
                    { id: 'input_guru', label: 'Input Guru', icon: Award },
                    { id: 'input_jadwal', label: 'Input Jadwal', icon: Calendar },
                    { id: 'kontrol_tombol', label: 'Tombol & Teks', icon: Settings2 },
                    { id: 'sosial_media', label: 'Media Sosial & WA', icon: MessageCircle },
                    { id: 'visual_branding', label: 'Logo & Visual', icon: Palette },
                    { id: 'manajemen_pin', label: 'PIN Akses 6 Digit', icon: KeyRound },
                    { id: 'keamanan', label: 'Kata Sandi Admin', icon: Lock },
                    { id: 'pelanggaran_takziran', label: 'INDIKATOR KEHADIRAN & SURAT (TAKZIRAN / SP)', icon: ShieldAlert }
                  ].map(sec => {
                    const SecIcon = sec.icon;
                    const isSecActive = activeControlSection === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setActiveControlSection(sec.id as any)}
                        className={`p-2.5 rounded-xl text-xs flex flex-col items-center justify-center gap-1.5 transition-[transform,colors] duration-150 text-center ${
                          isSecActive
                            ? 'btn-pill-gold-3d'
                            : 'btn-pill-dark-3d'
                        }`}
                      >
                        <SecIcon className="w-4 h-4 shrink-0" />
                        <span className="leading-tight text-[11px] line-clamp-2">{sec.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* SECTION MANAJEMEN PIN AKSES 6 DIGIT (RBAC) */}
                {activeControlSection === 'manajemen_pin' && (
                  <OptionPanelPinManager
                    settings={settings}
                    santriList={santriList}
                    pengurusList={pengurusList}
                    onSaveSettings={onSaveSettings}
                    onUpdateSantriProfile={onUpdateSantriProfile}
                    onBatchUpdateSantri={onBatchUpdateSantri}
                    onUpdatePengurus={onUpdatePengurus}
                    onBatchUpdatePengurus={onBatchUpdatePengurus}
                  />
                )}

                {/* SECTION MASTER WALI KELAS (1 TSANAWIYAH - 3 ALIYAH) */}
                {activeControlSection === 'wali_kelas' && (
                  <OptionPanelWaliKelasManager
                    waliKelasList={waliKelasList}
                    guruList={guruList}
                    pengurusList={pengurusList}
                    settings={settings}
                    onSaveWaliKelasList={(list) => onSaveWaliKelasList?.(list)}
                  />
                )}

                {/* SECTION FORMAT KOP SURAT, PEMETAAN ARAB & TANDA TANGAN RAPORT BAHASA ARAB */}
                {activeControlSection === 'format_raport_arab' && (
                  <OptionPanelRaportArabEditor
                    settings={settings}
                    kurikulumList={kurikulumList}
                    onSaveSettings={onSaveSettings}
                  />
                )}

                {/* SECTION PENGATURAN INDIKATOR KEHADIRAN, TAKZIRAN & SURAT PERINGATAN GURU */}
                {activeControlSection === 'pelanggaran_takziran' && (
                  <OptionPanelPelanggaranTakziran
                    settings={settings}
                    santriList={santriList}
                    rekapBulananSantri={rekapBulananSantri}
                    selectedBulanSantri={selectedBulanSantri}
                    guruList={guruList}
                    rekapBulananGuru={rekapBulananGuru}
                    selectedBulanGuru={selectedBulanGuru}
                  />
                )}

                {/* SECTION KENAIKAN KELAS OTOMATIS */}
                {activeControlSection === 'kenaikan_kelas' && (
                  <div className="card-3d rounded-2xl p-5 space-y-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#d4af37]/20">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#f5e298] via-[#d4af37] to-[#7a5410] flex items-center justify-center text-black shadow-lg">
                          <GraduationCap className="w-6 h-6 stroke-[2.2]" />
                        </div>
                        <div>
                          <h3 className="text-base font-extrabold text-[#f5e298] text-gold-3d">
                            Sistem Kenaikan Kelas & Manajemen Tahun Ajaran Santri
                          </h3>
                          <p className="text-xs text-emerald-200/90 mt-0.5">
                            Memindahkan seluruh santri ke jenjang berikutnya secara otomatis tanpa input ulang data.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowKenaikanKelasModal(true)}
                        className="btn-3d-gold px-5 py-2.5 rounded-xl text-black font-black text-xs shadow-xl flex items-center gap-2 hover:scale-105 transition"
                      >
                        <GraduationCap className="w-4 h-4 text-black stroke-[2.4]" />
                        <span>BUKA PROSES KENAIKAN KELAS</span>
                      </button>
                    </div>

                    {/* Ringkasan Status Saat Ini */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl bg-[#03150d] border border-[#d4af37]/30">
                        <span className="text-[11px] font-bold text-zinc-400 block uppercase">Tahun Ajaran Aktif:</span>
                        <div className="text-lg font-black text-white font-mono mt-1">
                          {settings.tahun_ajaran || '2026/2027'}
                        </div>
                        <span className="text-[11px] text-emerald-300">Semester: {settings.semester_aktif || 'Semester Ganjil'}</span>
                      </div>

                      <div className="p-4 rounded-xl bg-[#03150d] border border-[#d4af37]/30">
                        <span className="text-[11px] font-bold text-zinc-400 block uppercase">Total Santri Terdaftar:</span>
                        <div className="text-lg font-black text-[#f5e298] font-mono mt-1">
                          {santriList.length} Santri
                        </div>
                        <span className="text-[11px] text-emerald-300">Tersimpan Permanen di Database</span>
                      </div>

                      <div className="p-4 rounded-xl bg-[#03150d] border border-[#d4af37]/30">
                        <span className="text-[11px] font-bold text-zinc-400 block uppercase">Prinsip Database:</span>
                        <div className="text-xs font-bold text-emerald-400 mt-1">
                          ID / NIS Tetap Sama
                        </div>
                        <span className="text-[11px] text-zinc-400">Seluruh riwayat absensi & nilai tetap terhubung</span>
                      </div>
                    </div>

                    {/* Diagram Alur Kenaikan Kelas */}
                    <div className="p-4 rounded-xl bg-[#020e08] border border-[#d4af37]/20 space-y-3">
                      <span className="text-xs font-black text-[#f5e298] block uppercase tracking-wider">
                        Jenjang Kenaikan Kelas Otomatis Salaf Al-Maliki:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
                        {[
                          { from: '1 TSANAWIYAH', to: '2 TSANAWIYAH' },
                          { from: '2 TSANAWIYAH', to: '3 TSANAWIYAH' },
                          { from: '3 TSANAWIYAH', to: '1 ALIYAH' },
                          { from: '1 ALIYAH', to: '2 ALIYAH' },
                          { from: '2 ALIYAH', to: '3 ALIYAH' },
                          { from: '3 ALIYAH', to: 'Lulus / Alumni' }
                        ].map((j, i) => (
                          <div key={i} className="p-2.5 rounded-lg bg-[#052216] border border-[#d4af37]/20 flex items-center justify-between">
                            <span className="font-bold text-white">{j.from}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#d4af37]" />
                            <span className="font-bold text-[#f5e298]">{j.to}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* SECTION 5TB: MONITORING & ARSITEKTUR CLOUD STORAGE 5 TB */}
                {activeControlSection === 'kelola_storage_5tb' && (
                  <Storage5TBManager
                    allDatabaseData={{
                      santri: santriList,
                      guru: guruList,
                      jadwal: jadwalList,
                      absensiSantri: absensiSantriList,
                      absensiGuru: absensiGuruList,
                      syahriyah: syahriyahList,
                      uangSaku: uangSakuList,
                      pengurus: pengurusList,
                      kurikulum: kurikulumList,
                      silabus: silabusList,
                      kalender: kalenderList,
                      ujian: ujianList,
                      settings: settings
                    }}
                    onNotify={(msg) => {
                      setRealtimeAlert({
                        type: 'santri',
                        title: 'Storage 5 TB & Cloud',
                        detail: msg,
                        time: new Date().toLocaleTimeString('id-ID')
                      });
                    }}
                  />
                )}

                {/* SECTION 0: PENGATURAN GEOFENCING, GOOGLE MAPS, DAN USTADZ PENGGANTI */}
                {activeControlSection === 'geofencing_absensi' && (
                  <div className="bg-[#052216]/90 border-2 border-[#d4af37]/40 rounded-2xl p-5 sm:p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-emerald-400/20">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/25 text-emerald-300 flex items-center justify-center font-bold shadow shrink-0">
                          <MapPin className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm sm:text-base font-extrabold text-white">
                            Pusat Kontrol Geofencing Google Maps & Ustadz Pengganti
                          </h4>
                          <p className="text-[11px] text-emerald-300">
                            Atur koordinat pusat radius lokasi madrasah/pondok, batas akurasi GPS, toleransi keterlambatan, dan kebijakan ustadz pengganti.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSaveSettings(visualForm);
                          alert('Pengaturan Geofencing, Google Maps, Toleransi Absensi, dan Pengganti berhasil disimpan ke Database!');
                        }}
                        className="btn-3d-gold px-5 py-2.5 rounded-xl text-xs flex items-center gap-2"
                      >
                        <Save className="w-4 h-4" />
                        <span>Simpan Pengaturan Geofencing</span>
                      </button>
                    </div>

                    {/* KARTU KHUSUS: KONFIGURASI JAM MENGAJAR & GEOFENCING QR */}
                    <OptionPanelQrGeofencingCard
                      visualForm={visualForm}
                      setVisualForm={setVisualForm}
                      onSaveSettings={onSaveSettings}
                      onOpenQrTab={() => setActiveTab('qr-kelas')}
                    />

                    {/* KARTU KONTROL KUNCI LOKASI OTOMATIS */}
                    <div className="bg-[#02110C] border border-emerald-400/25 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-emerald-400/20">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow ${
                            visualForm.geofencing_locked !== false
                              ? 'bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border border-emerald-300/35'
                              : 'bg-rose-950/80 text-rose-200 border border-rose-400/35'
                          }`}>
                            {visualForm.geofencing_locked !== false ? (
                              <Lock className="w-5 h-5" />
                            ) : (
                              <Unlock className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h5 className="text-sm font-black text-white">
                                Kunci Lokasi Geofencing Otomatis
                              </h5>
                              <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                                visualForm.geofencing_locked !== false
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-400'
                              }`}>
                                {visualForm.geofencing_locked !== false ? '🔒 Terkunci' : '🔓 Terbuka'}
                              </span>
                            </div>
                            <p className="text-[11px] text-emerald-200/90 mt-0.5">
                              {visualForm.geofencing_locked !== false
                                ? `Lokasi otomatis terkunci pada koordinat (${(visualForm.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude).toFixed(6)}, ${(visualForm.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude).toFixed(6)}). Pin peta aman dari pergeseran tidak sengaja.`
                                : 'Lokasi dalam mode terbuka. Anda dapat menggeser pin di peta, mencari titik baru, atau menekan tombol kunci di bawah ini.'}
                            </p>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className="text-right">
                          <span className="text-[10px] text-emerald-300/80 block font-mono">KOORDINAT TERKUNCI:</span>
                          <span className="text-xs font-mono font-extrabold text-amber-300">
                            {(visualForm.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude).toFixed(6)}, {(visualForm.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude).toFixed(6)}
                          </span>
                        </div>
                      </div>

                      {/* Tombol Aksi Kunci Lokasi */}
                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* Tombol 1: Kunci Lokasi Koordinat Terpilih */}
                        <button
                          type="button"
                          data-testid="btn-lock-location"
                          onClick={() => {
                            const curLat = visualForm.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude;
                            const curLng = visualForm.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude;
                            const updated = {
                              ...visualForm,
                              geofencing_latitude: curLat,
                              geofencing_longitude: curLng,
                              geofencing_locked: true
                            };
                            setVisualForm(updated);
                            onSaveSettings(updated);
                            alert(`🔒 Lokasi berhasil dikunci secara otomatis di koordinat:\nLatitude: ${curLat.toFixed(6)}\nLongitude: ${curLng.toFixed(6)}\n\nKoordinat kini terkunci dan aman dari pergeseran.`);
                          }}
                          className="btn-3d-gold flex items-center gap-2 text-black"
                          title="Kunci titik lokasi ke koordinat yang saat ini ditentukan"
                        >
                          <Lock className="w-4 h-4 text-black stroke-[2.5]" />
                          <span>Kunci Lokasi (Koordinat Ini)</span>
                        </button>

                        {/* Tombol 2: Kunci Otomatis ke Titik Pondok Salaf Al-Maliki */}
                        <button
                          type="button"
                          data-testid="btn-lock-pondok-default"
                          onClick={() => {
                            const updated = {
                              ...visualForm,
                              geofencing_latitude: DEFAULT_GEOFENCE_ZONE.latitude,
                              geofencing_longitude: DEFAULT_GEOFENCE_ZONE.longitude,
                              geofencing_zone_name: visualForm.geofencing_zone_name || DEFAULT_GEOFENCE_ZONE.zoneName,
                              geofencing_locked: true
                            };
                            setVisualForm(updated);
                            onSaveSettings(updated);
                            alert(`🎯 Lokasi otomatis terkunci pada koordinat resmi Pondok Pesantren & Madrasah Diniyah Salaf Al-Maliki:\nLatitude: ${DEFAULT_GEOFENCE_ZONE.latitude}\nLongitude: ${DEFAULT_GEOFENCE_ZONE.longitude}`);
                          }}
                          className="btn-3d-gold flex items-center gap-2 text-black"
                          title="Otomatis kunci ke koordinat resmi kompleks pesantren"
                        >
                          <Compass className="w-4 h-4 text-black" />
                          <span>Kunci Otomatis ke Titik Pondok</span>
                        </button>

                        {/* Tombol 3: Ambil GPS Saat Ini & Kunci Otomatis */}
                        <button
                          type="button"
                          data-testid="btn-lock-current-gps"
                          onClick={() => {
                            if (!navigator.geolocation) {
                              alert('Browser tidak mendukung Geolocation GPS.');
                              return;
                            }
                            navigator.geolocation.getCurrentPosition(
                              (pos) => {
                                const newLat = pos.coords.latitude;
                                const newLng = pos.coords.longitude;
                                const updated = {
                                  ...visualForm,
                                  geofencing_latitude: newLat,
                                  geofencing_longitude: newLng,
                                  geofencing_locked: true
                                };
                                setVisualForm(updated);
                                onSaveSettings(updated);
                                alert(`📍 Berhasil membaca sinyal GPS perangkat!\nLokasi otomatis terkunci pada koordinat saat ini:\nLatitude: ${newLat.toFixed(6)}\nLongitude: ${newLng.toFixed(6)}`);
                              },
                              (err) => {
                                alert('Gagal mendeteksi lokasi GPS perangkat: ' + err.message);
                              },
                              { enableHighAccuracy: true, timeout: 10000 }
                            );
                          }}
                          className="btn-3d-gold flex items-center gap-2 text-black"
                          title="Deteksi posisi GPS perangkat Anda saat ini dan langsung kunci otomatis"
                        >
                          <Crosshair className="w-4 h-4 text-black" />
                          <span>Ambil GPS & Kunci Otomatis</span>
                        </button>

                        {/* Tombol 4: Buka Kunci Lokasi */}
                        {visualForm.geofencing_locked !== false && (
                          <button
                            type="button"
                            data-testid="btn-unlock-location"
                            onClick={() => {
                              setVisualForm(prev => ({ ...prev, geofencing_locked: false }));
                              alert('🔓 Kunci lokasi dibuka sementara. Anda dapat menggeser pin di Google Maps atau memasukkan angka koordinat baru, lalu tekan "Kunci Lokasi" kembali.');
                            }}
                            className="btn-3d-dark flex items-center gap-1.5 ml-auto"
                            title="Buka kunci untuk memindahkan titik atau mengubah koordinat"
                          >
                            <Unlock className="w-4 h-4 text-amber-400" />
                            <span>Buka Kunci Lokasi</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* INTERACTIVE GOOGLE MAP */}
                    <div className="space-y-2">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <span className="text-xs font-bold text-[#d4af37] flex items-center gap-1.5">
                          <Compass className="w-4 h-4 text-[#d4af37]" />
                          <span>Peta Interaktif Google Maps (Titik Pusat Absensi Santri & Ustadz):</span>
                        </span>
                        <div className="flex items-center gap-2">
                          {visualForm.geofencing_locked !== false ? (
                            <span className="text-[10px] text-emerald-300 font-extrabold flex items-center gap-1 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/40">
                              <Lock className="w-3 h-3 text-emerald-400" />
                              PIN TERKUNCI (Tidak dapat bergeser)
                            </span>
                          ) : (
                            <span className="text-[10px] text-amber-300 font-bold flex items-center gap-1 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/40">
                              <Unlock className="w-3 h-3 text-amber-400" />
                              Klik / Geser Pin untuk Menentukan Koordinat
                            </span>
                          )}
                          <span className="text-[10px] text-emerald-300 font-mono">
                            Google Maps API Live
                          </span>
                        </div>
                      </div>

                      <GoogleMapsGeofence
                        zoneLat={visualForm.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude}
                        zoneLng={visualForm.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude}
                        radiusMeters={visualForm.geofencing_radius_meters ?? DEFAULT_GEOFENCE_ZONE.radiusMeters}
                        zoneName={visualForm.geofencing_zone_name || DEFAULT_GEOFENCE_ZONE.zoneName}
                        interactive={true}
                        isLocked={visualForm.geofencing_locked !== false}
                        height="320px"
                        onCoordinatesChange={(newLat, newLng) => {
                          if (visualForm.geofencing_locked !== false) return;
                          setVisualForm(prev => ({
                            ...prev,
                            geofencing_latitude: newLat,
                            geofencing_longitude: newLng
                          }));
                        }}
                      />
                    </div>

                    {/* FORM PENGATURAN GEOFENCING */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Blok Kiri: Koordinat & Zona */}
                      <div className="bg-[#03140c] p-4 rounded-xl border border-[#d4af37]/30 space-y-3">
                        <h5 className="text-xs font-bold text-emerald-300 border-b border-emerald-500/20 pb-1.5 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Shield className="w-3.5 h-3.5" />
                            <span>1. Parameter Zona & Koordinat Geofencing</span>
                          </span>
                          {visualForm.geofencing_locked !== false && (
                            <span className="text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Terkunci
                            </span>
                          )}
                        </h5>

                        <div>
                          <label className="text-[11px] font-bold text-white block mb-1">Nama Zona Madrasah / Pondok:</label>
                          <input
                            type="text"
                            value={visualForm.geofencing_zone_name || DEFAULT_GEOFENCE_ZONE.zoneName}
                            onChange={(e) => setVisualForm({ ...visualForm, geofencing_zone_name: e.target.value })}
                            placeholder="Contoh: Kompleks Pondok Pesantren & Madrasah Diniyah"
                            className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-full">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] font-bold text-emerald-300 block">Latitude (Lintang):</label>
                              {visualForm.geofencing_locked !== false && (
                                <Lock className="w-3 h-3 text-emerald-400" />
                              )}
                            </div>
                            <input
                              type="number"
                              step="0.000001"
                              disabled={visualForm.geofencing_locked !== false}
                              value={visualForm.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude}
                              onChange={(e) => setVisualForm({ ...visualForm, geofencing_latitude: parseFloat(e.target.value) || DEFAULT_GEOFENCE_ZONE.latitude })}
                              className={`w-full border rounded-xl p-2 text-xs font-mono ${
                                visualForm.geofencing_locked !== false
                                  ? 'bg-[#02130b] border-emerald-500/40 text-emerald-200 cursor-not-allowed opacity-90'
                                  : 'bg-[#052216] border-[#d4af37]/40 text-white'
                              }`}
                            />
                            {visualForm.geofencing_locked !== false && (
                              <span className="text-[9px] text-emerald-400/80 block mt-0.5">🔒 Koordinat terkunci</span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] font-bold text-emerald-300 block">Longitude (Bujur):</label>
                              {visualForm.geofencing_locked !== false && (
                                <Lock className="w-3 h-3 text-emerald-400" />
                              )}
                            </div>
                            <input
                              type="number"
                              step="0.000001"
                              disabled={visualForm.geofencing_locked !== false}
                              value={visualForm.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude}
                              onChange={(e) => setVisualForm({ ...visualForm, geofencing_longitude: parseFloat(e.target.value) || DEFAULT_GEOFENCE_ZONE.longitude })}
                              className={`w-full border rounded-xl p-2 text-xs font-mono ${
                                visualForm.geofencing_locked !== false
                                  ? 'bg-[#02130b] border-emerald-500/40 text-emerald-200 cursor-not-allowed opacity-90'
                                  : 'bg-[#052216] border-[#d4af37]/40 text-white'
                              }`}
                            />
                            {visualForm.geofencing_locked !== false && (
                              <span className="text-[9px] text-emerald-400/80 block mt-0.5">🔒 Koordinat terkunci</span>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-full">
                          <div>
                            <label className="text-[11px] font-bold text-amber-300 block mb-1">Radius Absensi (Meter):</label>
                            <input
                              type="number"
                              min="10"
                              max="1000"
                              value={visualForm.geofencing_radius_meters ?? DEFAULT_GEOFENCE_ZONE.radiusMeters}
                              onChange={(e) => setVisualForm({ ...visualForm, geofencing_radius_meters: parseInt(e.target.value) || 100 })}
                              className="w-full bg-[#052216] border border-amber-500/40 rounded-xl p-2 text-xs text-amber-200 font-mono font-bold"
                            />
                            <span className="text-[9px] text-slate-400 mt-0.5 block">Default: 100 meter</span>
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-sky-300 block mb-1">Batas Akurasi GPS (Meter):</label>
                            <input
                              type="number"
                              min="5"
                              max="300"
                              value={visualForm.geofencing_max_gps_accuracy ?? DEFAULT_GEOFENCE_ZONE.maxGpsAccuracy}
                              onChange={(e) => setVisualForm({ ...visualForm, geofencing_max_gps_accuracy: parseInt(e.target.value) || 50 })}
                              className="w-full bg-[#052216] border border-sky-500/40 rounded-xl p-2 text-xs text-sky-200 font-mono font-bold"
                            />
                            <span className="text-[9px] text-slate-400 mt-0.5 block">Default: 50 meter</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#d4af37]/20 flex items-center justify-between">
                          <span className="text-xs font-bold text-white">Status Geofencing:</span>
                          <button
                            type="button"
                            onClick={() => setVisualForm(prev => ({ ...prev, geofencing_enabled: prev.geofencing_enabled === false ? true : false }))}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                              visualForm.geofencing_enabled !== false
                                ? 'bg-emerald-600 text-white shadow ring-2 ring-emerald-400'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                          >
                            {visualForm.geofencing_enabled !== false ? '✓ Geofencing Aktif' : 'Nonaktif (Bypass)'}
                          </button>
                        </div>
                      </div>

                      {/* Blok Kanan: Toleransi & Pengganti */}
                      <div className="bg-[#03140c] p-4 rounded-xl border border-[#d4af37]/30 space-y-3">
                        <h5 className="text-xs font-bold text-amber-300 border-b border-amber-500/20 pb-1.5 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" />
                          <span>2. Kebijakan Presensi & Ustadz Pengganti</span>
                        </h5>

                        <div>
                          <label className="text-[11px] font-bold text-white block mb-1">Toleransi Keterlambatan (Menit):</label>
                          <input
                            type="number"
                            min="0"
                            max="60"
                            value={visualForm.toleransi_keterlambatan_menit ?? 15}
                            onChange={(e) => setVisualForm({ ...visualForm, toleransi_keterlambatan_menit: parseInt(e.target.value) || 0 })}
                            className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white font-mono font-bold"
                          />
                          <span className="text-[9px] text-slate-400 mt-0.5 block">
                            Presensi dalam rentang toleransi dihitung Hadir/Terlambat sesuai aturan waktu server.
                          </span>
                        </div>

                        <div className="pt-2 border-t border-[#d4af37]/20 flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-white block">Fitur Ustadz Pengganti:</span>
                            <span className="text-[10px] text-slate-400">Izinkan ustadz pengganti jika yang terjadwal berhalangan</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setVisualForm(prev => ({ ...prev, pengganti_enabled: prev.pengganti_enabled === false ? true : false }))}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                              visualForm.pengganti_enabled !== false
                                ? 'bg-emerald-600 text-white shadow ring-2 ring-emerald-400'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                          >
                            {visualForm.pengganti_enabled !== false ? '✓ Diaktifkan' : 'Dinonaktifkan'}
                          </button>
                        </div>

                        <div className="pt-2 border-t border-[#d4af37]/20 flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-white block">Persetujuan Penggantian:</span>
                            <span className="text-[10px] text-slate-400">Pilih apakah butuh persetujuan admin atau langsung disetujui</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setVisualForm(prev => ({ ...prev, pengganti_require_admin_approval: !prev.pengganti_require_admin_approval }))}
                            className={`px-3.5 py-1.5 rounded-xl text-xs transition-[transform,colors] duration-150 ${
                              visualForm.pengganti_require_admin_approval
                                ? 'btn-pill-dark-3d'
                                : 'btn-pill-gold-3d'
                            }`}
                          >
                            {visualForm.pengganti_require_admin_approval ? 'Butuh Persetujuan Admin' : 'Disetujui Langsung Pengurus'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* DAFTAR PERMOHONAN PENGGANTI YANG MASUK */}
                    <div className="space-y-3 pt-3 border-t border-[#d4af37]/25">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-amber-400" />
                          <span>Daftar Pengajuan Ustadz Pengganti (Real-Time):</span>
                        </span>
                        <span className="text-xs text-amber-300 font-mono">
                          {penggantiRequestsList.length} Pengajuan Tercatat
                        </span>
                      </div>

                      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/30 bg-[#020e08]">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-[#052216] text-[#d4af37] border-b border-[#d4af37]/30">
                            <tr>
                              <th className="p-3">Tanggal & Hari</th>
                              <th className="p-3">Ustadz Terjadwal (Asli)</th>
                              <th className="p-3">Ustadz Pengganti</th>
                              <th className="p-3">Mapel & Kelas</th>
                              <th className="p-3">Alasan Penggantian</th>
                              <th className="p-3 text-center">Status</th>
                              <th className="p-3 text-center">Aksi Admin</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#d4af37]/15">
                            {penggantiRequestsList.length > 0 ? (
                              penggantiRequestsList.map(req => (
                                <tr key={req.id} className="hover:bg-[#d4af37]/5">
                                  <td className="p-3 font-mono text-emerald-300 font-bold whitespace-nowrap">
                                    {req.tanggal} <span className="text-[10px] text-slate-400 block">{req.hari} ({req.jamJadwal})</span>
                                  </td>
                                  <td className="p-3 font-bold text-white">{req.ustadzTerjadwal}</td>
                                  <td className="p-3 font-extrabold text-amber-300">{req.ustadzPengganti}</td>
                                  <td className="p-3">
                                    <span className="font-bold text-white block">{req.mapel}</span>
                                    <span className="text-[10px] text-[#d4af37] font-mono">{req.kelas}</span>
                                  </td>
                                  <td className="p-3 text-slate-300 max-w-xs">{req.alasan}</td>
                                  <td className="p-3 text-center">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      req.status === 'Disetujui' ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50' :
                                      req.status === 'Ditolak' ? 'bg-red-950 text-red-300 border-red-500/50' :
                                      'bg-amber-950 text-amber-300 border-amber-500/50 animate-pulse'
                                    }`}>
                                      {req.status}
                                    </span>
                                  </td>
                                  <td className="p-3 text-center">
                                    {req.status === 'Menunggu' ? (
                                      <div className="flex items-center justify-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleApprovePengganti(req.id, 'Disetujui')}
                                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition shadow"
                                        >
                                          Setujui
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleApprovePengganti(req.id, 'Ditolak')}
                                          className="px-2 py-1 rounded-lg bg-red-950 hover:bg-red-900 border border-red-500/50 text-red-300 font-bold text-[11px] transition"
                                        >
                                          Tolak
                                        </button>
                                      </div>
                                    ) : (
                                      <span className="text-[11px] text-slate-400 font-mono">
                                        {req.disetujuiOleh || 'Selesai'}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={7} className="p-6 text-center text-slate-400">
                                  Belum ada pengajuan penggantian ustadz. Pengurus dapat mengajukan saat absensi ustadz pengganti diaktifkan.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SECTION 1: PENGINPUTAN STATUS KEHADIRAN GURU & RESET HARIAN TERPUSAT */}
                {activeControlSection === 'simpan_absensi' && (
                  <div className="bg-[#052216]/90 border border-[#d4af37]/30 rounded-2xl p-5 space-y-6">
                    {/* Header Bagian Penginputan Kehadiran Guru */}
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <Save className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">
                          Pusat Penginputan & Penyimpanan Kehadiran Ustadz / Guru (Manual & Terjadwal)
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          Input absensi manual guru secara langsung (Hadir, Terlambat, Izin, Sakit, Alfa, Badal) maupun input batch sesuai jadwal kelas, tersimpan real-time ke Supabase.
                        </p>
                      </div>
                    </div>

                    {/* FORM SISTEM 2: INPUT ABSENSI MANUAL GURU */}
                    <form onSubmit={handleSaveManualGuruForm} className="bg-[#03140c] border border-emerald-400/35 rounded-2xl p-4 sm:p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-emerald-500/20">
                        <div>
                          <h5 className="text-xs sm:text-sm font-extrabold text-emerald-200">
                            Form Input Absensi Manual Ustadz / Ustadzah
                          </h5>
                          <p className="text-[11px] text-emerald-300/80">
                            Pilih nama guru, kelas (1 Tsanawiyah – 3 Aliyah), jam pelajaran yang dapat diedit, status kehadiran, dan catatan.
                          </p>
                        </div>
                      </div>

                      {manualGuruNotice && (
                        <div className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                          manualGuruNotice.type === 'success'
                            ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                            : 'bg-red-950/90 border-red-400 text-red-200'
                        }`}>
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{manualGuruNotice.text}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                        <div>
                          <label className="block text-[#d4af37] font-bold mb-1">Nama Ustadz / Ustadzah *</label>
                          <input
                            list="admin-manual-guru-list"
                            value={manualGuruForm.nama}
                            onChange={(e) => {
                              const pickedName = e.target.value;
                              const foundGuru = guruList.find((g) => isTeacherNameMatch(g.nama, pickedName));
                              setManualGuruForm((prev) => ({
                                ...prev,
                                nama: pickedName,
                                mapel: foundGuru?.mapel || prev.mapel,
                              }));
                            }}
                            placeholder="Pilih atau ketik nama ustadz..."
                            className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-semibold"
                            required
                          />
                          <datalist id="admin-manual-guru-list">
                            {Array.from(new Set(guruList.map((g) => g.nama))).map((n) => (
                              <option key={n} value={n} />
                            ))}
                          </datalist>
                        </div>

                        <div>
                          <label className="block text-[#d4af37] font-bold mb-1">Kelas (1 Tsanawiyah – 3 Aliyah) *</label>
                          <select
                            value={manualGuruForm.kelas}
                            onChange={(e) => {
                              const nextKelas = e.target.value;
                              const cfg = getLevelQrConfig(settings, isAliyahClass(nextKelas) ? 'ALIYAH' : 'TSANAWIYAH');
                              const nextWindow = manualGuruForm.jamKe === 2
                                ? `${cfg.jam2KbmMulai} - ${cfg.jam2KbmSelesai}`
                                : `${cfg.jam1KbmMulai} - ${cfg.jam1KbmSelesai}`;
                              setManualGuruForm((prev) => ({
                                ...prev,
                                kelas: nextKelas,
                                jamPelajaranCustom: nextWindow,
                              }));
                            }}
                            className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                          >
                            {ALL_6_CLASSES.map((kls) => (
                              <option key={kls} value={kls}>{kls}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[#d4af37] font-bold mb-1">Tanggal *</label>
                          <input
                            type="date"
                            value={manualGuruForm.tanggal}
                            onChange={(e) => setManualGuruForm((prev) => ({ ...prev, tanggal: e.target.value }))}
                            className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-mono"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-bold mb-1">Sesi Jam Ke- *</label>
                          <select
                            value={manualGuruForm.jamKe}
                            onChange={(e) => {
                              const nextJamKe = Number(e.target.value) === 2 ? 2 : 1;
                              const cfg = getLevelQrConfig(settings, isAliyahClass(manualGuruForm.kelas) ? 'ALIYAH' : 'TSANAWIYAH');
                              const nextWindow = nextJamKe === 2
                                ? `${cfg.jam2KbmMulai} - ${cfg.jam2KbmSelesai}`
                                : `${cfg.jam1KbmMulai} - ${cfg.jam1KbmSelesai}`;
                              setManualGuruForm((prev) => ({
                                ...prev,
                                jamKe: nextJamKe,
                                jamPelajaranCustom: nextWindow,
                              }));
                            }}
                            className="w-full bg-[#052216] border border-emerald-500/40 rounded-xl p-2.5 text-white font-bold"
                          >
                            <option value={1}>Jam Ke-1</option>
                            <option value={2}>Jam Ke-2</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-bold mb-1">Jam Pelajaran (Editabel) *</label>
                          <input
                            type="text"
                            value={manualGuruForm.jamPelajaranCustom}
                            onChange={(e) => setManualGuruForm((prev) => ({ ...prev, jamPelajaranCustom: e.target.value }))}
                            placeholder="Contoh: 08:30 - 09:45 atau 19:30 - 21:00"
                            className="w-full bg-[#052216] border border-emerald-500/40 rounded-xl p-2.5 text-white font-mono"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-amber-300 font-bold mb-1">Status Kehadiran *</label>
                          <select
                            value={manualGuruForm.status}
                            onChange={(e) => setManualGuruForm((prev) => ({ ...prev, status: e.target.value as any }))}
                            className="w-full bg-[#052216] border border-amber-400/50 rounded-xl p-2.5 text-[#f3e5ab] font-extrabold"
                          >
                            <option value="Hadir">Hadir</option>
                            <option value="Terlambat">Terlambat</option>
                            <option value="Izin">Izin</option>
                            <option value="Sakit">Sakit</option>
                            <option value="Alfa">Alfa</option>
                            <option value="Badal">Badal</option>
                          </select>
                        </div>

                        {manualGuruForm.status === 'Badal' && (
                          <div>
                            <label className="block text-sky-300 font-bold mb-1">Nama Guru Badal (Pengganti) *</label>
                            <input
                              list="admin-manual-guru-list"
                              value={manualGuruForm.namaBadal}
                              onChange={(e) => setManualGuruForm((prev) => ({ ...prev, namaBadal: e.target.value }))}
                              placeholder="Nama ustadz badal yang menggantikan..."
                              className="w-full bg-[#052216] border border-sky-400/60 rounded-xl p-2.5 text-white font-bold"
                              required
                            />
                          </div>
                        )}

                        <div>
                          <label className="block text-emerald-300 font-bold mb-1">Mata Pelajaran / Kitab</label>
                          <input
                            type="text"
                            value={manualGuruForm.mapel}
                            onChange={(e) => setManualGuruForm((prev) => ({ ...prev, mapel: e.target.value }))}
                            placeholder="Opsional (otomatis dari data guru)"
                            className="w-full bg-[#052216] border border-[#d4af37]/30 rounded-xl p-2.5 text-white"
                          />
                        </div>

                        <div className={manualGuruForm.status === 'Badal' ? 'sm:col-span-2 lg:col-span-1' : 'sm:col-span-2 lg:col-span-2'}>
                          <label className="block text-emerald-300 font-bold mb-1">Catatan</label>
                          <input
                            type="text"
                            value={manualGuruForm.catatan}
                            onChange={(e) => setManualGuruForm((prev) => ({ ...prev, catatan: e.target.value }))}
                            placeholder="Contoh: Materi Bab Thaharah / Izin keperluan keluarga / Sakit demam..."
                            className="w-full bg-[#052216] border border-[#d4af37]/30 rounded-xl p-2.5 text-white"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="submit"
                          data-testid="btn-simpan-manual-absensi-guru-option"
                          className="btn-3d-gold px-5 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 shadow-lg"
                        >
                          <Save className="w-4 h-4 text-black" />
                          <span>Simpan Absensi Guru</span>
                        </button>
                      </div>
                    </form>

                    {/* Filter Kelas & Hari (Input Batch Terjadwal) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-[#03140c] p-4 rounded-xl border border-[#d4af37]/20 space-y-2">
                        <label className="text-xs font-bold text-[#d4af37] block">Pilih Angkatan Target</label>
                        <select
                          value={guruSelectedClass}
                          onChange={(e) => handleSelectGuruClass(e.target.value)}
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        >
                          {classList.map(kls => (
                            <option key={kls} value={kls}>{kls}</option>
                          ))}
                        </select>
                      </div>

                      <div className="bg-[#03140c] p-4 rounded-xl border border-[#d4af37]/20 space-y-2">
                        <label className="text-xs font-bold text-emerald-300 block">Pilih Hari Pelajaran</label>
                        <select
                          value={guruSelectedDay}
                          onChange={(e) => setGuruSelectedDay(e.target.value)}
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        >
                          {availableDays.map(d => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Tabel Input Status & Catatan Materi Pengajar */}
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <span className="text-xs font-bold text-[#d4af37]">
                          Daftar Jam Pelajaran: {guruSelectedClass} — Hari {guruSelectedDay}
                        </span>
                        <button
                          type="button"
                          onClick={handleMarkAllGuruHadir}
                          style={{ color: settings.btn_hadir_semua_color || '#ffffff' }}
                          className="btn-3d-emerald px-3 py-1.5 font-bold text-xs rounded-xl self-end"
                        >
                          ✓ Hadirkan Semua Pengajar
                        </button>
                      </div>

                      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20">
                        <table className="w-full min-w-[720px] text-left text-xs">
                          <thead className="bg-[#03180f] text-[#d4af37]">
                            <tr>
                              <th className="p-3 w-14 text-center">JAM</th>
                              <th className="p-3 w-32">WAKTU</th>
                              <th className="p-3">MATA PELAJARAN</th>
                              <th className="p-3">USTADZ / USTADZAH</th>
                              <th className="p-3 w-36">STATUS</th>
                              <th className="p-3 min-w-[180px]">CATATAN MATERI</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#d4af37]/10 bg-[#052216]">
                            {jadwalList
                              .filter(j => j.kelas === guruSelectedClass && j.hari.toUpperCase() === guruSelectedDay.toUpperCase())
                              .map((item, idx) => {
                                const key = `${item.kelas}_${item.hari}_${item.jamKe}`;
                                const current = guruAbsensiState[key] || { status: 'Hadir', catatan: '' };

                                return (
                                  <tr key={idx} className="hover:bg-[#d4af37]/5 transition">
                                    <td className="p-2.5 text-center">
                                      <span className="inline-block w-7 h-7 rounded-lg bg-[#0a301f] text-[#d4af37] font-bold border border-[#d4af37]/30 leading-7">
                                        {item.jamKe}
                                      </span>
                                    </td>
                                    <td className="p-2.5 font-mono text-white font-medium">{item.waktu}</td>
                                    <td className="p-2.5 font-bold text-white">{item.mapel}</td>
                                    <td className="p-2.5 text-[#d4af37] font-semibold">{item.nama}</td>
                                    <td className="p-2.5">
                                      <select
                                        value={current.status}
                                        onChange={(e) => setGuruAbsensiState({
                                          ...guruAbsensiState,
                                          [key]: { ...current, status: e.target.value as any }
                                        })}
                                        className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-lg p-1.5 text-xs font-bold text-[#f3e5ab] focus:outline-none"
                                      >
                                        <option value="Hadir">Hadir</option>
                                        <option value="Terlambat">Terlambat</option>
                                        <option value="Izin">Izin</option>
                                        <option value="Sakit">Sakit</option>
                                        <option value="Badal">Badal</option>
                                        <option value="Alfa">Alfa</option>
                                        <option value="Alpha">Alpha</option>
                                      </select>
                                    </td>
                                    <td className="p-2.5">
                                      <input
                                        type="text"
                                        value={current.catatan}
                                        placeholder="Catatan materi pokok..."
                                        onChange={(e) => setGuruAbsensiState({
                                          ...guruAbsensiState,
                                          [key]: { ...current, catatan: e.target.value }
                                        })}
                                        className="w-full bg-[#03140c] border border-[#d4af37]/30 rounded-lg p-1.5 text-xs text-white"
                                      />
                                    </td>
                                  </tr>
                                );
                              })}
                            {jadwalList.filter(j => j.kelas === guruSelectedClass && j.hari.toUpperCase() === guruSelectedDay.toUpperCase()).length === 0 && (
                              <tr>
                                <td colSpan={6} className="p-6 text-center text-emerald-300">
                                  Belum ada jadwal untuk {guruSelectedClass} pada {guruSelectedDay}. Tambahkan di menu 'Input Jadwal'.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          onClick={handleSaveGuruAbsensiSubmit}
                          style={{ color: settings.btn_simpan_guru_color || '#000000' }}
                          className="btn-3d-gold px-6 py-2.5 font-extrabold text-xs rounded-xl flex items-center gap-2 shadow-lg"
                        >
                          <Save className="w-4 h-4" />
                          <span>{settings.btn_simpan_guru_text || 'SIMPAN ABSENSI GURU'}</span>
                        </button>
                      </div>
                    </div>

                    {/* ALERT BROADCAST RAPAT PLENO */}
                    {rapatPlenoAlert && (
                      <div className="p-3.5 rounded-xl bg-emerald-950/90 border border-emerald-400 text-emerald-200 text-xs font-bold flex items-center gap-2 shadow-lg animate-fadeIn mt-4">
                        <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>{rapatPlenoAlert}</span>
                      </div>
                    )}

                    {/* FITUR: RAPAT PLENO DEWAN PENGURUS & EVALUASI ABSENSI (DIPINDAHKAN KE OPTION PANEL PADA FITUR ABSENSI USTADZ/USTADZAH) */}
                    <div className="card-3d-deep p-5 rounded-2xl border-2 border-red-500/60 bg-gradient-to-r from-red-950/50 via-[#180808]/80 to-red-950/50 space-y-4 mt-6 relative overflow-hidden shadow-xl">
                      {/* Top Specular Rim */}
                      <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-red-400/70 to-transparent pointer-events-none" />

                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-red-500/30">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center font-bold shadow-lg shadow-red-950/60 shrink-0">
                            <ShieldAlert className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40 text-[10px] font-bold uppercase tracking-wider">
                                {rapatPlenoData.kategori}
                              </span>
                              <span className="text-[11px] text-amber-300 font-mono font-bold">
                                {rapatPlenoData.tanggal} • {rapatPlenoData.waktu}
                              </span>
                            </div>
                            <h4 className="text-sm sm:text-base font-extrabold text-white text-gold-3d mt-1">
                              {rapatPlenoData.judul}
                            </h4>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
                          <span className="px-2.5 py-1 rounded-full bg-red-600 text-white text-[10px] font-mono uppercase font-bold shadow">
                            Wajib Hadir
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-red-100/90 leading-relaxed">
                        {rapatPlenoData.deskripsi}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <span className="text-emerald-300 flex items-center gap-1.5 font-medium">
                          📍 <b>Lokasi:</b> {rapatPlenoData.lokasi}
                        </span>
                        <span className="text-slate-300 flex items-center gap-1.5 font-medium">
                          👥 <b>Sasaran:</b> {rapatPlenoData.sasaran}
                        </span>
                      </div>

                      {/* Tombol Aksi Lengkap Rapat Pleno */}
                      <div className="pt-3 border-t border-red-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <span className="text-[11px] text-emerald-300/90">
                          ⚡ Tombol ini mengontrol jadwal rapat pleno dewan pengurus, evaluasi absensi ustadz & santri, serta menyiarkan ke seluruh portal pengurus.
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowRapatPlenoModal(true)}
                            className="px-3.5 py-2 rounded-xl bg-[#092b1a] hover:bg-[#0c3f26] border border-[#d4af37]/60 text-[#faebaa] font-bold text-xs flex items-center gap-1.5 transition shadow"
                            title="Atur jadwal dan materi evaluasi rapat pleno"
                          >
                            <Sliders className="w-3.5 h-3.5 text-[#d4af37]" />
                            <span>Atur Jadwal & Evaluasi</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleBroadcastRapatPleno}
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-black text-xs flex items-center gap-1.5 shadow-lg active:scale-95 transition"
                            title="Siarkan langsung ke seluruh Dasbor Pengurus (Wajib Hadir)"
                          >
                            <Megaphone className="w-3.5 h-3.5" />
                            <span>Siarkan ke Pengurus (Wajib Hadir)</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleExportEvaluasiRapat}
                            className="px-3.5 py-2 rounded-xl btn-3d-gold text-black font-extrabold text-xs flex items-center gap-1.5 shadow"
                            title="Cetak lembar evaluasi absensi ustadz & santri untuk rapat pleno"
                          >
                            <Printer className="w-3.5 h-3.5 text-black" />
                            <span>Cetak Lembar Evaluasi</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* SUB-BLOK: PENGATURAN MANUAL JAM PRESENSI USTADZ/USTADZAH (TSANAWIYAH & ALIYAH) */}
                    <form onSubmit={handleSaveJamPresensi} className="card-3d-deep p-5 rounded-2xl border border-[#d4af37]/40 space-y-5 mt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#d4af37]/20">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-xl bg-[#093d25] border border-[#d4af37] flex items-center justify-center text-[#d4af37] shadow">
                            <Clock className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-extrabold text-white text-gold-3d">
                              Pengaturan Manual Jam Presensi Ustadz / Ustadzah
                            </h4>
                            <p className="text-[11px] text-emerald-300">
                              Atur rentang jam presensi Tsanawiyah & Aliyah secara manual. Tombol presensi otomatis menghitung status Hadir atau Terlambat, dan tidak berfungsi di luar jam yang ditentukan.
                            </p>
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="btn-3d-gold px-5 py-2 text-black font-black text-xs rounded-xl shadow self-start sm:self-auto flex items-center gap-1.5"
                        >
                          <Save className="w-4 h-4 text-black" />
                          <span>Simpan Jam Presensi</span>
                        </button>
                      </div>

                      {jamPresensiMsg && (
                        <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-400 text-emerald-200 text-xs font-bold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                          <span>{jamPresensiMsg}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* 1. TINGKAT TSANAWIYAH */}
                        <div className="bg-[#03150d] p-4 rounded-xl border border-[#d4af37]/30 space-y-4">
                          <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-2">
                            <span className="text-xs font-black text-[#faebaa] uppercase tracking-wider flex items-center gap-1.5">
                              <GraduationCap className="w-4 h-4 text-[#d4af37]" />
                              <span>Tingkat Tsanawiyah</span>
                            </span>
                            <span className="text-[10px] text-emerald-300 font-mono">Pagi / Siang</span>
                          </div>

                          {/* Tsanawiyah Jam Ke-1 */}
                          <div className="space-y-2 bg-[#052216] p-3 rounded-lg border border-emerald-500/25">
                            <span className="text-xs font-bold text-white block">
                              Jam Ke-1 (KBM 08.30-09.45 | Scan: 08.00 - 09.45 WIB)
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs w-full max-w-full">
                              <div>
                                <label className="text-[10px] text-emerald-300 block mb-1">Mulai Buka:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_tsanawiyah_1_mulai}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_tsanawiyah_1_mulai: e.target.value })}
                                  className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-lg p-1.5 text-xs text-white font-mono"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-amber-300 block mb-1">Batas Hadir:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_tsanawiyah_1_batas_hadir}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_tsanawiyah_1_batas_hadir: e.target.value })}
                                  className="w-full bg-[#020e08] border border-amber-500/50 rounded-lg p-1.5 text-xs text-amber-300 font-bold font-mono"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-red-300 block mb-1">Selesai/Tutup:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_tsanawiyah_1_selesai}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_tsanawiyah_1_selesai: e.target.value })}
                                  className="w-full bg-[#020e08] border border-red-500/40 rounded-lg p-1.5 text-xs text-white font-mono"
                                />
                              </div>
                            </div>
                            <span className="text-[9px] text-emerald-400/80 block">
                              * Lewat pukul {jamPresensiForm.jam_tsanawiyah_1_batas_hadir} otomatis dihitung TERLAMBAT.
                            </span>
                          </div>

                          {/* Tsanawiyah Jam Ke-2 */}
                          <div className="space-y-2 bg-[#052216] p-3 rounded-lg border border-emerald-500/25">
                            <span className="text-xs font-bold text-white block">
                              Jam Ke-2 (KBM 10.15-11.30 | Scan: 09.45 - 11.30 WIB)
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs w-full max-w-full">
                              <div>
                                <label className="text-[10px] text-emerald-300 block mb-1">Mulai Buka:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_tsanawiyah_2_mulai}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_tsanawiyah_2_mulai: e.target.value })}
                                  className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-lg p-1.5 text-xs text-white font-mono"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-amber-300 block mb-1">Batas Hadir:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_tsanawiyah_2_batas_hadir}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_tsanawiyah_2_batas_hadir: e.target.value })}
                                  className="w-full bg-[#020e08] border border-amber-500/50 rounded-lg p-1.5 text-xs text-amber-300 font-bold font-mono"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-red-300 block mb-1">Selesai/Tutup:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_tsanawiyah_2_selesai}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_tsanawiyah_2_selesai: e.target.value })}
                                  className="w-full bg-[#020e08] border border-red-500/40 rounded-lg p-1.5 text-xs text-white font-mono"
                                />
                              </div>
                            </div>
                            <span className="text-[9px] text-emerald-400/80 block">
                              * Lewat pukul {jamPresensiForm.jam_tsanawiyah_2_batas_hadir} otomatis dihitung TERLAMBAT.
                            </span>
                          </div>
                        </div>

                        {/* 2. TINGKAT ALIYAH */}
                        <div className="bg-[#03150d] p-4 rounded-xl border border-[#d4af37]/30 space-y-4">
                          <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-2">
                            <span className="text-xs font-black text-[#faebaa] uppercase tracking-wider flex items-center gap-1.5">
                              <BookOpen className="w-4 h-4 text-[#d4af37]" />
                              <span>Tingkat Aliyah</span>
                            </span>
                            <span className="text-[10px] text-amber-300 font-mono">Malam Hari</span>
                          </div>

                          {/* Aliyah Jam Ke-1 */}
                          <div className="space-y-2 bg-[#052216] p-3 rounded-lg border border-emerald-500/25">
                            <span className="text-xs font-bold text-white block">
                              Jam Ke-1 (KBM 19.30-21.00 | Scan: 19.00 - 21.00 WIB)
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs w-full max-w-full">
                              <div>
                                <label className="text-[10px] text-emerald-300 block mb-1">Mulai Buka:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_aliyah_1_mulai}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_aliyah_1_mulai: e.target.value })}
                                  className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-lg p-1.5 text-xs text-white font-mono"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-amber-300 block mb-1">Batas Hadir:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_aliyah_1_batas_hadir}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_aliyah_1_batas_hadir: e.target.value })}
                                  className="w-full bg-[#020e08] border border-amber-500/50 rounded-lg p-1.5 text-xs text-amber-300 font-bold font-mono"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-red-300 block mb-1">Selesai/Tutup:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_aliyah_1_selesai}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_aliyah_1_selesai: e.target.value })}
                                  className="w-full bg-[#020e08] border border-red-500/40 rounded-lg p-1.5 text-xs text-white font-mono"
                                />
                              </div>
                            </div>
                            <span className="text-[9px] text-emerald-400/80 block">
                              * Lewat pukul {jamPresensiForm.jam_aliyah_1_batas_hadir} otomatis dihitung TERLAMBAT.
                            </span>
                          </div>

                          {/* Aliyah Jam Ke-2 */}
                          <div className="space-y-2 bg-[#052216] p-3 rounded-lg border border-emerald-500/25">
                            <span className="text-xs font-bold text-white block">
                              Jam Ke-2 (KBM 21.30-23.00 | Scan: 21.00 - 23.00 WIB)
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs w-full max-w-full">
                              <div>
                                <label className="text-[10px] text-emerald-300 block mb-1">Mulai Buka:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_aliyah_2_mulai}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_aliyah_2_mulai: e.target.value })}
                                  className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-lg p-1.5 text-xs text-white font-mono"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-amber-300 block mb-1">Batas Hadir:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_aliyah_2_batas_hadir}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_aliyah_2_batas_hadir: e.target.value })}
                                  className="w-full bg-[#020e08] border border-amber-500/50 rounded-lg p-1.5 text-xs text-amber-300 font-bold font-mono"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-red-300 block mb-1">Selesai/Tutup:</label>
                                <input
                                  type="time"
                                  value={jamPresensiForm.jam_aliyah_2_selesai}
                                  onChange={(e) => setJamPresensiForm({ ...jamPresensiForm, jam_aliyah_2_selesai: e.target.value })}
                                  className="w-full bg-[#020e08] border border-red-500/40 rounded-lg p-1.5 text-xs text-white font-mono"
                                />
                              </div>
                            </div>
                            <span className="text-[9px] text-emerald-400/80 block">
                              * Lewat pukul {jamPresensiForm.jam_aliyah_2_batas_hadir} otomatis dihitung TERLAMBAT.
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Mode Bypass Jam untuk Testing */}
                      <div className="pt-3 border-t border-[#d4af37]/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#03180f] p-3 rounded-xl border border-[#d4af37]/25">
                        <div>
                          <span className="text-xs font-bold text-white block">
                            Mode Pengujian / Simulasi Jam Presensi Bebas (Testing Mode)
                          </span>
                          <span className="text-[11px] text-emerald-300">
                            Aktifkan opsi ini jika Admin ingin menguji tombol HADIR SAJA kapan saja tanpa harus menunggu jam 08.00 / 19.00.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextState = !jamPresensiForm.bypass_jam_presensi_testing;
                            setJamPresensiForm({ ...jamPresensiForm, bypass_jam_presensi_testing: nextState });
                            onSaveSettings({ ...settings, bypass_jam_presensi_testing: nextState });
                          }}
                          className={`px-4 py-2 rounded-xl text-xs font-black transition ${
                            jamPresensiForm.bypass_jam_presensi_testing
                              ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-950/80 ring-2 ring-emerald-300'
                              : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {jamPresensiForm.bypass_jam_presensi_testing ? '✓ Mode Testing Aktif' : 'Mode Ketat Real-Time'}
                        </button>
                      </div>
                    </form>

                    {/* SUB-BLOK: SIMPAN REKAP & RESET HARIAN (DIPINDAHKAN DARI DASHBOARD UTAMA) */}
                    <div className="card-3d-deep p-5 rounded-2xl border border-[#d4af37]/40 space-y-4 mt-6">
                      <div className="flex items-center space-x-3 pb-3 border-b border-[#d4af37]/20">
                        <div className="w-9 h-9 rounded-xl bg-[#0b3824] border border-[#d4af37]/50 flex items-center justify-center text-[#d4af37] shadow">
                          <RotateCcw className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold text-white text-gold-3d">
                            Pusat Arsip: Simpan Rekap & Reset Harian
                          </h4>
                          <p className="text-[11px] text-emerald-300">
                            Tombol ini telah dipindahkan dari Dashboard Utama ke Option Panel sesuai arahan sistem.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-center w-full max-w-full">
                        <div className="bg-[#052216] p-2.5 rounded-xl border border-[#d4af37]/20 shadow-sm hover:scale-102 hover:-translate-y-0.5 hover:border-emerald-400/45 hover:shadow-[0_12px_24px_-6px_rgba(0,0,0,0.65),0_0_16px_rgba(16,185,129,0.22)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                          <span className="text-[10px] text-emerald-300 block">Santri Hadir Hari Ini</span>
                          <span className="text-base font-extrabold text-white">{stats.hadirSantri}</span>
                        </div>
                        <div className="bg-[#052216] p-2.5 rounded-xl border border-[#d4af37]/20 shadow-sm hover:scale-102 hover:-translate-y-0.5 hover:border-amber-400/45 hover:shadow-[0_12px_24px_-6px_rgba(0,0,0,0.65),0_0_16px_rgba(251,191,36,0.2)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                          <span className="text-[10px] text-amber-300 block">Santri Izin/Sakit</span>
                          <span className="text-base font-extrabold text-white">{(stats.izinSantri || 0) + (stats.sakitSantri || 0)}</span>
                        </div>
                        <div className="bg-[#052216] p-2.5 rounded-xl border border-[#d4af37]/20 shadow-sm hover:scale-102 hover:-translate-y-0.5 hover:border-red-400/45 hover:shadow-[0_12px_24px_-6px_rgba(0,0,0,0.65),0_0_16px_rgba(248,113,113,0.2)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                          <span className="text-[10px] text-red-400 block">Santri Alpha</span>
                          <span className="text-base font-extrabold text-white">{stats.alphaSantri}</span>
                        </div>
                        <div className="bg-[#052216] p-2.5 rounded-xl border border-[#d4af37]/20 shadow-sm hover:scale-102 hover:-translate-y-0.5 hover:border-[#d4af37]/50 hover:shadow-[0_12px_24px_-6px_rgba(0,0,0,0.65),0_0_16px_rgba(212,175,55,0.22)] transition-[transform,translate,scale,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                          <span className="text-[10px] text-[#d4af37] block">Pengajar Hadir</span>
                          <span className="text-base font-extrabold text-white">{stats.hadirGuru}</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 pt-3 border-t border-[#d4af37]/20">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                          <span className="text-[11px] text-emerald-200/90 font-medium">
                            📁 <b>Unduh Data Harian Langsung:</b> Anda dapat mengunduh rekapitulasi data kehadiran harian ke format Google Spreadsheet (CSV), Microsoft Word (.doc), atau Cetak / PDF resmi sebelum mereset sesi.
                          </span>
                          
                          {/* TOMBOL UNDUH DATA HARIAN LANGSUNG KE GOOGLE SPREADSHEET, WORD, PDF */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const todayStr = new Date().toISOString().split('T')[0];
                                const headers = ['TANGGAL', 'KATEGORI', 'IDENTITAS/NAMA', 'KELAS/MAPEL', 'STATUS KEHADIRAN', 'KETERANGAN'];
                                const santriRows = (absensiSantriList.length > 0 ? absensiSantriList : santriList.slice(0, 15)).map(s => [
                                  todayStr, 'SANTRI', (s as any).nama, (s as any).kelas, (s as any).status || 'Hadir', (s as any).keterangan || 'Presensi Harian'
                                ]);
                                const guruRows = (absensiGuruList.length > 0 ? absensiGuruList : guruList.slice(0, 8)).map(g => [
                                  todayStr, 'USTADZ', g.nama, g.mapel || (g as any).kelas || '-', (g as any).status || 'Hadir', (g as any).catatan || 'Jadwal Mengajar'
                                ]);
                                downloadCSV(`Rekap_Harian_${todayStr}`, headers, [...santriRows, ...guruRows]);
                              }}
                              className="px-3.5 py-2 rounded-xl bg-[#093d25] border border-[#d4af37]/60 text-[#f3e5ab] font-bold text-xs flex items-center gap-1.5 hover:bg-[#0c4e30] transition shadow"
                              title="Unduh Data Harian format Google Spreadsheet / CSV"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Google Spreadsheet</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const todayStr = new Date().toISOString().split('T')[0];
                                const headers = ['NO', 'KATEGORI', 'NAMA LENGKAP', 'KELAS / MAPEL', 'STATUS', 'KETERANGAN'];
                                const santriRows = (absensiSantriList.length > 0 ? absensiSantriList : santriList.slice(0, 15)).map((s, i) => [
                                  i + 1, 'SANTRI', (s as any).nama, (s as any).kelas, (s as any).status || 'Hadir', (s as any).keterangan || 'Presensi Harian'
                                ]);
                                const guruRows = (absensiGuruList.length > 0 ? absensiGuruList : guruList.slice(0, 8)).map((g, i) => [
                                  santriRows.length + i + 1, 'USTADZ', g.nama, g.mapel || (g as any).kelas || '-', (g as any).status || 'Hadir', (g as any).catatan || 'Jadwal Mengajar'
                                ]);
                                downloadWord(
                                  `Rekap_Harian_${todayStr}`,
                                  `REKAPITULASI DATA PRESENSI HARIAN (${todayStr})`,
                                  headers,
                                  [...santriRows, ...guruRows]
                                );
                              }}
                              className="px-3.5 py-2 rounded-xl bg-blue-950/80 border border-blue-500/50 text-blue-200 font-bold text-xs flex items-center gap-1.5 hover:bg-blue-900 transition shadow"
                              title="Unduh Dokumen Microsoft Word"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Word (.doc)</span>
                            </button>

                            <button
                              type="button"
                              onClick={printTable}
                              className="px-3.5 py-2 rounded-xl bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 font-bold text-xs flex items-center gap-1.5 hover:bg-emerald-900 transition shadow"
                              title="Cetak Dokumen atau Simpan PDF"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Cetak PDF</span>
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-[#d4af37]/15">
                          <span className="text-[11px] text-amber-200/80">
                            ⚡ Dashboard otomatis mulai dari nol saat berganti hari. Tombol di bawah dapat digunakan jika Anda ingin mereset sesi aktif secara manual sekarang:
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('Simpan rekapitulasi kehadiran hari ini dan reset formulir serta dashboard utama ke nol (0)?')) {
                                setGuruAbsensiState({});
                                setSantriAbsensiState({});
                                onSaveDashboardAndReset();
                                try {
                                  const savedG = localStorage.getItem('sim_rekap_guru_harian_history');
                                  if (savedG) setRekapGuruLog(JSON.parse(savedG));
                                  const savedS = localStorage.getItem('sim_rekap_santri_harian_history');
                                  if (savedS) setRekapSantriLog(JSON.parse(savedS));
                                } catch {}
                              }
                            }}
                            style={{ color: settings.btn_reset_harian_color || '#ffffff' }}
                            className="btn-3d-emerald px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 whitespace-nowrap shadow-lg hover:scale-102 transition"
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>{settings.btn_reset_harian_text || 'Simpan Rekap & Reset Harian ke Nol (0)'}</span>
                          </button>
                        </div>
                      </div>

                      {/* TABEL REKAPAN ABSENSI DI BAWAHNYA (RIWAYAT TERARSIP USTADZ & SANTRI) */}
                      <div className="card-3d rounded-2xl p-4 border border-[#d4af37]/30 space-y-3 mt-4 bg-[#020e08]/90">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#d4af37]/20">
                          <div className="flex items-center space-x-2">
                            <Database className="w-4 h-4 text-[#d4af37]" />
                            <h5 className="text-xs sm:text-sm font-bold text-white text-gold-3d">
                              Tabel Riwayat Rekapan Absensi (Hasil Simpan Rekap & Ganti Hari)
                            </h5>
                          </div>

                          <div className="flex items-center gap-1.5 p-1 bg-[#02110C] rounded-xl border border-emerald-400/25 text-xs">
                            <button
                              type="button"
                              onClick={() => setSelectedBulanGuru('rekap_guru')}
                              className={`px-3 py-1 rounded-lg transition-[transform,colors] duration-150 ${
                                selectedBulanGuru === 'rekap_guru' || selectedBulanGuru !== 'rekap_santri'
                                  ? 'btn-pill-gold-3d'
                                  : 'text-emerald-200 hover:text-white font-semibold'
                              }`}
                            >
                              Riwayat Ustadz ({rekapGuruLog.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedBulanGuru('rekap_santri')}
                              className={`px-3 py-1 rounded-lg transition-[transform,colors] duration-150 ${
                                selectedBulanGuru === 'rekap_santri'
                                  ? 'btn-pill-gold-3d'
                                  : 'text-emerald-200 hover:text-white font-semibold'
                              }`}
                            >
                              Riwayat Santri ({rekapSantriLog.length})
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#02110C] border border-emerald-400/25">
                          <span className="text-[11px] text-emerald-200">
                            Unduh arsip riwayat absensi <b>{selectedBulanGuru === 'rekap_santri' ? 'Santri' : 'Ustadz/Ustadzah'}</b> ke Microsoft Word (.doc) &amp; bersihkan otomatis dari Supabase.
                          </span>
                          {selectedBulanGuru === 'rekap_santri' ? (
                            <ExportWordCleanupButton
                              recordCount={combinedSantriLog.length}
                              onOpen={(scope) => openWordCleanupModal('santri', scope)}
                            />
                          ) : (
                            <GuruRekap30HariWordButton
                              totalUstadzCount={guruRekap30HariRows.length}
                              onClick={() => setShowGuruRekap30Modal(true)}
                            />
                          )}
                        </div>

                        {selectedBulanGuru !== 'rekap_santri' ? (
                          <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20">
                            <table className="w-full text-left text-xs min-w-[750px]">
                              <thead className="bg-[#03180f] text-[#d4af37]">
                                <tr>
                                  <th className="p-2.5 w-10 text-center">NO</th>
                                  <th className="p-2.5 w-28">TANGGAL</th>
                                  <th className="p-2.5">NAMA USTADZ</th>
                                  <th className="p-2.5">MAPEL / KITAB</th>
                                  <th className="p-2.5">KELAS</th>
                                  <th className="p-2.5 w-24">STATUS</th>
                                  <th className="p-2.5">CATATAN MATERI</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#d4af37]/10 bg-[#052216]/60">
                                {rekapGuruLog.slice(0, 50).map((g, idx) => (
                                  <tr key={idx} className="hover:bg-[#d4af37]/5">
                                    <td className="p-2.5 text-center font-mono text-[#d4af37]">{idx + 1}</td>
                                    <td className="p-2.5 font-mono text-stone-300">{g.tanggal}</td>
                                    <td className="p-2.5 font-bold text-white">{g.nama}</td>
                                    <td className="p-2.5 text-emerald-300 font-serif">{g.mapel}</td>
                                    <td className="p-2.5 text-slate-300">{g.kelas}</td>
                                    <td className="p-2.5">
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                        g.status === 'Hadir' ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' :
                                        g.status === 'Terlambat' ? 'bg-amber-950 text-amber-300 border border-amber-500/40' :
                                        g.status === 'Izin' ? 'bg-blue-950 text-blue-300 border border-blue-500/40' :
                                        'bg-red-950 text-red-300 border border-red-500/40'
                                      }`}>
                                        {g.status}
                                      </span>
                                    </td>
                                    <td className="p-2.5 text-slate-300">{g.catatan || '-'}</td>
                                  </tr>
                                ))}
                                {rekapGuruLog.length === 0 && (
                                  <tr>
                                    <td colSpan={7} className="p-6 text-center text-emerald-300">
                                      Belum ada riwayat rekapan absensi ustadz. Klik tombol "Simpan Rekap & Reset Harian ke Nol (0)" di atas untuk mengarsipkan sesi hari ini.
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20">
                            <table className="w-full text-left text-xs min-w-[750px]">
                              <thead className="bg-[#03180f] text-[#d4af37]">
                                <tr>
                                  <th className="p-2.5 w-10 text-center">NO</th>
                                  <th className="p-2.5 w-28">TANGGAL</th>
                                  <th className="p-2.5">NIS</th>
                                  <th className="p-2.5">NAMA SANTRI</th>
                                  <th className="p-2.5">KELAS</th>
                                  <th className="p-2.5 w-24">STATUS</th>
                                  <th className="p-2.5">KETERANGAN</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#d4af37]/10 bg-[#052216]/60">
                                {rekapSantriLog.slice(0, 50).map((s, idx) => (
                                  <tr key={idx} className="hover:bg-[#d4af37]/5">
                                    <td className="p-2.5 text-center font-mono text-[#d4af37]">{idx + 1}</td>
                                    <td className="p-2.5 font-mono text-stone-300">{s.tanggal}</td>
                                    <td className="p-2.5 font-mono text-amber-300">{s.idSantri}</td>
                                    <td className="p-2.5 font-bold text-white">{s.nama}</td>
                                    <td className="p-2.5 text-slate-300">{s.kelas}</td>
                                    <td className="p-2.5">
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                        s.status === 'Hadir' ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' :
                                        s.status === 'Izin' ? 'bg-amber-950 text-amber-300 border border-amber-500/40' :
                                        s.status === 'Sakit' ? 'bg-blue-950 text-blue-300 border border-blue-500/40' :
                                        'bg-red-950 text-red-300 border border-red-500/40'
                                      }`}>
                                        {s.status}
                                      </span>
                                    </td>
                                    <td className="p-2.5 text-slate-300">{s.keterangan || '-'}</td>
                                  </tr>
                                ))}
                                {rekapSantriLog.length === 0 && (
                                  <tr>
                                    <td colSpan={7} className="p-6 text-center text-emerald-300">
                                      Belum ada riwayat rekapan absensi santri. Klik tombol "Simpan Rekap & Reset Harian ke Nol (0)" di atas untuk mengarsipkan sesi hari ini.
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* SECTION: KELOLA BERITA TERKINI & CAPTION (EDITABLE DI OPTION PANEL) */}
                {activeControlSection === 'kelola_berita' && (
                  <div className="bg-[#052216]/90 border border-[#d4af37]/30 rounded-2xl p-5 sm:p-6 space-y-6">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <Newspaper className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm sm:text-base font-bold text-white text-gold-3d">
                          Pusat Kelola Berita Terkini & Caption Papan Informasi
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          Sesuai permintaan Anda, gambar berita, judul, caption deskripsi, dan maklumat teks berjalan di Dashboard Utama dapat diedit secara langsung melalui Option Panel ini.
                        </p>
                      </div>
                    </div>

                    {/* Preview Langsung Berita Saat Ini */}
                    <div className="card-3d-deep p-4 rounded-2xl border border-[#d4af37]/30 space-y-3">
                      <span className="text-xs font-bold text-[#d4af37] block uppercase tracking-wider">
                        Pratinjau Tampilan Berita Terkini (Live Preview):
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-12 rounded-xl overflow-hidden border border-[#d4af37]/30 bg-[#03150d]">
                        <div className="md:col-span-5 h-36 md:h-auto overflow-hidden">
                          <img
                            src={(visualForm.berita_image_url && visualForm.berita_image_url.trim()) || 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=1200&auto=format&fit=crop&q=80'}
                            alt="Preview Berita"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).setAttribute('src', 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=800&auto=format&fit=crop&q=80');
                            }}
                          />
                        </div>
                        <div className="md:col-span-7 p-4 space-y-2">
                          <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border border-emerald-300/30 font-semibold text-[9px] uppercase">
                            Layar Berita Terkini
                          </span>
                          <h5 className="font-extrabold text-white text-sm">
                            {visualForm.berita_title || 'Judul Berita'}
                          </h5>
                          <p className="text-xs text-emerald-200 line-clamp-3">
                            {visualForm.berita_deskripsi || 'Caption deskripsi berita...'}
                          </p>
                        </div>
                      </div>
                      <div className="bg-[#020e08] p-2.5 rounded-xl border border-[#d4af37]/20 text-xs text-[#f5e298] font-mono flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-red-950 text-red-300 rounded font-bold text-[10px]">MAKLUMAT:</span>
                        <span className="truncate">{visualForm.running_text_caption}</span>
                      </div>
                    </div>

                    {/* Formulir Edit Berita */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const stamped: AppSettings = {
                          ...visualForm,
                          berita_id: `WARTA-${Date.now()}`,
                          berita_updated_at: new Date().toISOString()
                        };
                        setVisualForm(stamped);
                        onSaveSettings(stamped);
                        alert('Berita Terkini, Caption, dan Teks Berjalan berhasil disimpan dan langsung tayang di Dashboard Utama!');
                      }}
                      className="space-y-4"
                    >
                      <div>
                        <label className="text-xs font-bold text-[#d4af37] block mb-1">
                          URL Link Gambar Berita Terkini:
                        </label>
                        <input
                          type="url"
                          value={visualForm.berita_image_url}
                          onChange={(e) => setVisualForm({ ...visualForm, berita_image_url: e.target.value })}
                          className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                          placeholder="https://images.unsplash.com/..."
                          required
                        />
                        <p className="text-[10px] text-emerald-400/80 mt-1">
                          Masukkan URL gambar kegiatan pondok atau foto kegiatan madrasah diniyah.
                        </p>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-[#d4af37] block mb-1">
                          Judul Berita Terkini:
                        </label>
                        <input
                          type="text"
                          value={visualForm.berita_title}
                          onChange={(e) => setVisualForm({ ...visualForm, berita_title: e.target.value })}
                          className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white font-bold"
                          placeholder="e.g. Evaluasi Perkembangan Pembelajaran & Nadzhom Santri"
                          required
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-[#d4af37] block mb-1">
                          Caption / Keterangan Berita Terkini:
                        </label>
                        <textarea
                          rows={3}
                          value={visualForm.berita_deskripsi}
                          onChange={(e) => setVisualForm({ ...visualForm, berita_deskripsi: e.target.value })}
                          className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white resize-none"
                          placeholder="Tuliskan keterangan detail maklumat atau berita pondok..."
                          required
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-[#d4af37] block mb-1">
                          Teks Berjalan Caption Maklumat (Running Text Marquee):
                        </label>
                        <textarea
                          rows={2}
                          value={visualForm.running_text_caption}
                          onChange={(e) => setVisualForm({ ...visualForm, running_text_caption: e.target.value })}
                          className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white resize-none"
                          placeholder="Maklumat penting yang akan bergerak otomatis di bawah layar berita..."
                          required
                        />
                      </div>

                      <div className="pt-3 border-t border-[#d4af37]/20 flex justify-end">
                        <button
                          type="submit"
                          className="btn-3d-gold px-6 py-2.5 text-black font-black text-xs rounded-xl flex items-center gap-2 shadow"
                        >
                          <Save className="w-4 h-4 text-black" />
                          <span>Simpan & Tayangkan Berita Terkini</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* SECTION: KELOLA NAMA & KATA SANDI LOGIN PENGURUS */}
                {activeControlSection === 'kelola_pengurus' && (
                  <div className="bg-[#052216]/90 border border-[#d4af37]/30 rounded-2xl p-5 space-y-6">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <ShieldAlert className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">
                          Kelola Akun, Nama, & Kata Sandi Login Pengurus Pondok
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          Sesuai permintaan Anda, sandi login pengurus menggunakan nama pengurus dan password yang dapat diatur/diedit secara mandiri melalui Option Panel ini.
                        </p>
                      </div>
                    </div>

                    {/* INDIKATOR KONEKSI REAL-TIME DENGAN DATA GURU PENGAJAR */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-[#031d11] via-[#052919] to-[#02140c] border-2 border-emerald-500/50 shadow-inner">
                      <div className="flex items-center gap-3">
                        <span className="relative flex h-3.5 w-3.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
                        </span>
                        <div>
                          <div className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
                            <span>Terkoneksi Real-Time dengan Data Guru Pengajar</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-mono font-bold">
                              {pengurusList.length} Akun Terkoneksi
                            </span>
                          </div>
                          <p className="text-[11px] text-emerald-300 mt-0.5">
                            Jumlah akun login pengurus ({pengurusList.length}) tersinkronisasi 1:1 secara real-time dengan data guru pengajar ({guruList.length}).
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[#d4af37] bg-black/50 px-3 py-1.5 rounded-xl border border-[#d4af37]/35 whitespace-nowrap">
                        1:1 Real-Time Synced
                      </span>
                    </div>

                    {/* Pilih Pengurus yang akan diedit */}
                    <div className="bg-[#03140c] p-4 rounded-xl border border-[#d4af37]/20 space-y-3">
                      <label className="text-xs font-bold text-[#d4af37] block">
                        Pilih Pengurus yang Ingin Diedit Sandinya:
                      </label>
                      <select
                        value={selectedPengurusId}
                        onChange={(e) => setSelectedPengurusId(e.target.value)}
                        className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                      >
                        {pengurusList.map((p, idx) => (
                          <option key={`pengurus-opt-${p.id}-${idx}`} value={p.id}>
                            {idx + 1}. {p.nama} — {p.jabatan} ({p.kelasBimbingan ? `Kelas: ${p.kelasBimbingan}` : p.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Form Edit Pengurus & Password */}
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (onUpdatePengurus && currentSelectedPengurus) {
                          onUpdatePengurus({
                            ...currentSelectedPengurus,
                            nama: pengurusEditForm.nama,
                            password: pengurusEditForm.password,
                            jabatan: pengurusEditForm.jabatan,
                            noWa: pengurusEditForm.noWa,
                            kelasBimbingan: pengurusEditForm.kelasBimbingan,
                            mapel: pengurusEditForm.mapel,
                            tugasUtama: pengurusEditForm.tugasUtama
                          });
                          alert(`Data & Kata Sandi Login untuk Pengurus "${pengurusEditForm.nama}" berhasil diperbarui! Pengurus dapat langsung login dengan nama ini dan password baru.`);
                        }
                      }}
                      className="card-3d rounded-xl p-5 space-y-4 border border-[#d4af37]/30"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-white block mb-1">
                            Nama Pengurus (Digunakan Sebagai Identitas Login):
                          </label>
                          <input
                            type="text"
                            value={pengurusEditForm.nama}
                            onChange={(e) => setPengurusEditForm({ ...pengurusEditForm, nama: e.target.value })}
                            className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                            required
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-[#d4af37] block mb-1">
                            Kata Sandi Login Pengurus (Dapat Diedit Bebas):
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              value={pengurusEditForm.password}
                              onChange={(e) => setPengurusEditForm({ ...pengurusEditForm, password: e.target.value })}
                              className="w-full bg-[#02180e] border border-[#d4af37]/50 rounded-xl p-2.5 text-xs text-[#d4af37] font-mono font-bold"
                              required
                              placeholder="Masukkan password pengurus..."
                            />
                            <span className="absolute right-3 top-2.5 text-[10px] text-emerald-400 font-mono">
                              Login Pass
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-emerald-200 block mb-1">
                            Jabatan / Tanggung Jawab:
                          </label>
                          <input
                            type="text"
                            value={pengurusEditForm.jabatan}
                            onChange={(e) => setPengurusEditForm({ ...pengurusEditForm, jabatan: e.target.value })}
                            className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                            required
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-emerald-200 block mb-1">
                            Nomor WhatsApp Pengurus:
                          </label>
                          <input
                            type="text"
                            value={pengurusEditForm.noWa}
                            onChange={(e) => setPengurusEditForm({ ...pengurusEditForm, noWa: e.target.value })}
                            className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                            required
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-emerald-200 block mb-1">
                            Kelas Bimbingan / Khidmat:
                          </label>
                          <input
                            type="text"
                            value={pengurusEditForm.kelasBimbingan}
                            onChange={(e) => setPengurusEditForm({ ...pengurusEditForm, kelasBimbingan: e.target.value })}
                            className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-emerald-200 block mb-1">
                            Mata Pelajaran yang Diampu:
                          </label>
                          <input
                            type="text"
                            value={pengurusEditForm.mapel}
                            onChange={(e) => setPengurusEditForm({ ...pengurusEditForm, mapel: e.target.value })}
                            className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-emerald-200 block mb-1">
                          Deskripsi Tugas Utama Pengurus:
                        </label>
                        <textarea
                          rows={2}
                          value={pengurusEditForm.tugasUtama}
                          onChange={(e) => setPengurusEditForm({ ...pengurusEditForm, tugasUtama: e.target.value })}
                          className="w-full bg-[#02180e] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white resize-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                        <WhatsAppDirectButton
                          phone={pengurusEditForm.noWa || currentSelectedPengurus?.noWa || currentSelectedPengurus?.noHp}
                          message={buildPengurusGreeting({
                            namaPengurus: pengurusEditForm.nama,
                            jabatan: pengurusEditForm.jabatan,
                            kelasBimbingan: pengurusEditForm.kelasBimbingan,
                          })}
                          label="💬 Hubungi WA Pengurus Ini"
                          size="sm"
                        />
                        <button
                          type="submit"
                          className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 shadow"
                        >
                          <Save className="w-4 h-4 text-black" />
                          <span>Simpan Perubahan & Sandi Pengurus</span>
                        </button>
                      </div>
                    </form>

                    {/* Tabel Seluruh Akun Pengurus */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#d4af37] font-bold block">
                          Daftar Akun Pengurus & Kredensial Login (Total: {pengurusList.length} Akun)
                        </span>
                        <span className="text-[11px] text-emerald-300 font-mono">
                          Live Auto-Sync: 1 Guru = 1 Akun Pengurus
                        </span>
                      </div>
                      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/25">
                        <table className="w-full text-xs text-left min-w-[960px]">
                          <thead className="bg-[#03140c] text-[#d4af37] border-b border-[#d4af37]/30">
                            <tr>
                              <th className="p-3 text-center w-12">No</th>
                              <th className="p-3">Nama Pengurus (Username)</th>
                              <th className="p-3">Kelas Bimbingan</th>
                              <th className="p-3">Mata Pelajaran</th>
                              <th className="p-3">Kata Sandi</th>
                              <th className="p-3">Jabatan</th>
                              <th className="p-3">No. WhatsApp</th>
                              <th className="p-3 text-center">Status Real-Time</th>
                              <th className="p-3 text-center">Aksi &amp; WhatsApp</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/70">
                            {pengurusList.map((p, idx) => (
                              <tr key={`pengurus-tr-${p.id}-${idx}`} className="hover:bg-[#d4af37]/5 transition">
                                <td className="p-3 text-center font-mono text-emerald-400 font-bold">{idx + 1}</td>
                                <td className="p-3 font-bold text-white whitespace-nowrap">{p.nama}</td>
                                <td className="p-3 text-emerald-300 whitespace-nowrap">{p.kelasBimbingan || '-'}</td>
                                <td className="p-3 text-emerald-200">{p.mapel || '-'}</td>
                                <td className="p-3 font-mono font-bold text-[#d4af37]">{p.password || 'pengurus123'}</td>
                                <td className="p-3 text-emerald-300">{p.jabatan}</td>
                                <td className="p-3 text-slate-300 font-mono whitespace-nowrap">
                                  {formatWhatsAppDisplay(p.noWa || p.noHp)}
                                </td>
                                <td className="p-3 text-center whitespace-nowrap">
                                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                                    ✓ Guru Pengajar
                                  </span>
                                </td>
                                <td className="p-3 text-center whitespace-nowrap">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <WhatsAppDirectButton
                                      phone={p.noWa || p.noHp}
                                      message={buildPengurusGreeting({
                                        namaPengurus: p.nama,
                                        jabatan: p.jabatan,
                                        kelasBimbingan: p.kelasBimbingan,
                                      })}
                                      label="💬 Hubungi WA"
                                      size="xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setSelectedPengurusId(p.id)}
                                      className="btn-pill-dark-3d px-2.5 py-1 rounded-lg text-[11px]"
                                    >
                                      Edit Sandi
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SECTION: KELOLA KALENDER AKADEMIK & NOTIFIKASI RAPAT */}
                {activeControlSection === 'kelola_kalender' && (
                  <KalenderAkademikPanel
                    kalenderList={kalenderList}
                    canEdit={true}
                    onSaveKalender={onSaveKalender}
                    onDeleteKalender={onDeleteKalender}
                    onBatchSaveKalender={onBatchSaveKalender}
                  />
                )}

                {/* SECTION: KELOLA UJIAN MUHAFADZOH, KOREKSIAN KITAB, BACA KITAB, & TAKZIRAN UJIAN */}
                {activeControlSection === 'kelola_ujian_kitab' && (
                  <OptionPanelUjianKitab
                    config={ujianExamConfig}
                    onUpdateConfig={setUjianExamConfig}
                    kurikulumList={kurikulumList}
                    santriList={santriList}
                    settings={settings}
                    onSaveSettings={onSaveSettings}
                    onUpdateSantriProfile={onUpdateSantriProfile}
                    onSaveUjianSantri={onSaveUjianSantri}
                    onOpenJadwalUjianTab={() => setActiveTab('jadwal-ujian')}
                    onOpenKartuUjianModal={(kelas) => setShowKartuUjianModalKelas(kelas || selectedNilaiKelas || '1 TSANAWIYAH')}
                    onOpenQrAmplopModal={() => setShowQrAmplopModal(true)}
                    onOpenExamQrScanner={() => setShowExamQrScannerModal(true)}
                  />
                )}

                {/* SECTION 2: INPUT MANUAL DATA SANTRI PER ANGKATAN (DENGAN GALERI & FOLDER) */}
                {activeControlSection === 'input_santri' && (
                  <div className="space-y-5">
                    {/* Hidden inputs untuk file Galeri dan Folder */}
                    <input
                      ref={singleGalleryInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleSingleGallerySelect}
                    />
                    <input
                      ref={singleFolderInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      {...({ webkitdirectory: '', directory: '' } as any)}
                      className="hidden"
                      onChange={handleSingleFolderSelect}
                    />
                    <input
                      ref={batchFolderInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      {...({ webkitdirectory: '', directory: '' } as any)}
                      className="hidden"
                      onChange={handleBatchFolderSelect}
                    />
                    <input
                      ref={batchGalleryInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleBatchGallerySelect}
                    />

                    {/* SUB-NAVIGASI TAB PILIHAN INPUT SANTRI */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-2 rounded-2xl bg-[#03170d] border border-[#d4af37]/30 shadow-inner">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInputSantriSubTab('single')}
                          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                            inputSantriSubTab === 'single'
                              ? 'btn-3d-gold text-black shadow-md'
                              : 'bg-[#052216] text-[#f3e5ab] hover:text-white border border-[#d4af37]/25'
                          }`}
                        >
                          <Users className="w-4 h-4" />
                          <span>Input Manual Satuan (Galeri / Folder / URL)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setInputSantriSubTab('batch_folder')}
                          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition relative ${
                            inputSantriSubTab === 'batch_folder'
                              ? 'btn-3d-gold text-black shadow-md'
                              : 'bg-[#052216] text-[#f3e5ab] hover:text-white border border-[#d4af37]/25'
                          }`}
                        >
                          <FolderOpen className="w-4 h-4 text-[#d4af37]" />
                          <span>Impor Cepat Massal dari Folder / Galeri</span>
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-red-600 text-white font-extrabold uppercase animate-pulse">
                            Cepat
                          </span>
                        </button>
                      </div>

                      <div className="text-[11px] text-emerald-300 font-mono hidden sm:block">
                        Total Terdaftar: <span className="text-[#d4af37] font-bold">{santriList.length}</span> Santri
                      </div>
                    </div>

                    {/* SUB-TAB 1: FORM INPUT MANUAL SATUAN DENGAN GALERI & FOLDER */}
                    {inputSantriSubTab === 'single' && (
                      <form onSubmit={handleAddSantriSubmit} className="card-3d rounded-2xl p-5 sm:p-6 space-y-6">
                        <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
                          <div className="flex items-center space-x-2.5">
                            <div className="w-8 h-8 rounded-lg bg-[#02110C] border border-emerald-400/25 text-emerald-300 flex items-center justify-center font-bold shadow">
                              <Users className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="text-sm sm:text-base font-bold text-white text-gold-3d">
                                Input Manual Data Santri Baru per Angkatan
                              </h4>
                              <p className="text-[11px] text-emerald-300">
                                Pilih foto santri langsung dari Galeri perangkat, Folder penyimpanan foto, atau tautan URL.
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] px-2.5 py-1 rounded-full bg-[#03170d] border border-[#d4af37]/40 text-[#f5e298] font-mono">
                            Mode Satuan
                          </span>
                        </div>

                        {/* BAGIAN FOTO SANTRI: PILIH DARI GALERI ATAU FOLDER DENGAN PREVIEW */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#041a10] via-[#052618] to-[#03170d] border-2 border-[#d4af37]/40 shadow-xl space-y-4">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-[#d4af37]/20 pb-2.5">
                            <div className="flex items-center gap-2">
                              <Image className="w-4 h-4 text-[#d4af37]" />
                              <span className="text-xs font-bold text-white uppercase tracking-wider">
                                Foto Profil Santri (Galeri / Folder)
                              </span>
                            </div>
                            <span className="text-[11px] text-emerald-300">
                              Format didukung: JPG, PNG, WEBP (Otomatis dikompresi ringan & tajam)
                            </span>
                          </div>

                          <div className="flex flex-col md:flex-row items-center gap-5">
                            {/* Kotak Avatar Pratinjau Foto */}
                            <div className="relative group shrink-0">
                              <div className="w-28 h-36 rounded-2xl overflow-hidden border-2 border-[#d4af37] shadow-[0_8px_25px_rgba(0,0,0,0.6)] bg-[#020e08] flex items-center justify-center relative">
                                <img
                                  src={(inputSantriForm.foto && inputSantriForm.foto.trim()) || 'https://via.placeholder.com/150x200?text=Foto+Santri'}
                                  alt="Foto Santri"
                                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  onError={(e) => {
                                    (e.target as HTMLElement).setAttribute('src', 'https://via.placeholder.com/150x200?text=Foto+Santri');
                                  }}
                                />
                                {isCompressingSinglePhoto && (
                                  <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-1.5 text-center p-2 z-10">
                                    <RefreshCw className="w-6 h-6 text-[#d4af37] animate-spin" />
                                    <span className="text-[10px] text-amber-200 font-bold">Mengompresi...</span>
                                  </div>
                                )}
                              </div>

                              {/* Badge Asal Foto */}
                              <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap">
                                {singlePhotoOrigin === 'galeri' && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-600 text-white shadow border border-emerald-400">
                                    ✓ Dari Galeri
                                  </span>
                                )}
                                {singlePhotoOrigin === 'folder' && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#02110C] text-emerald-200 shadow border border-emerald-400/35">
                                    ✓ Dari Folder
                                  </span>
                                )}
                                {singlePhotoOrigin === 'url' && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-blue-600 text-white shadow border border-blue-400">
                                    🌐 Link URL
                                  </span>
                                )}
                                {singlePhotoOrigin === 'default' && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-medium bg-zinc-800 text-zinc-300 shadow border border-zinc-600">
                                    Foto Bawaan
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Tombol-Tombol Aksi Pilih Foto */}
                            <div className="flex-1 space-y-3 w-full">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                {/* Tombol Pilih dari Galeri */}
                                <button
                                  type="button"
                                  onClick={() => singleGalleryInputRef.current?.click()}
                                  className="btn-3d-gold p-3 rounded-xl text-black font-extrabold text-xs flex items-center justify-center gap-2 shadow-md hover:scale-102 active:scale-95 transition"
                                >
                                  <Image className="w-4 h-4 text-black shrink-0" />
                                  <div className="text-left">
                                    <div className="font-extrabold leading-tight">Pilih dari Galeri</div>
                                    <div className="text-[9px] font-normal opacity-80">Foto satuan / album HP</div>
                                  </div>
                                </button>

                                {/* Tombol Pilih dari Folder */}
                                <button
                                  type="button"
                                  onClick={() => singleFolderInputRef.current?.click()}
                                  className="p-3 rounded-xl bg-gradient-to-r from-emerald-800 to-teal-800 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 border border-emerald-400/50 shadow-md hover:scale-102 active:scale-95 transition"
                                >
                                  <FolderOpen className="w-4 h-4 text-emerald-200 shrink-0" />
                                  <div className="text-left">
                                    <div className="font-extrabold leading-tight">Pilih dari Folder</div>
                                    <div className="text-[9px] font-normal text-emerald-200">Folder foto PC/Laptop</div>
                                  </div>
                                </button>

                                {/* Tombol Input URL Web */}
                                <button
                                  type="button"
                                  onClick={() => setShowUrlPhotoInput(!showUrlPhotoInput)}
                                  className="p-3 rounded-xl bg-[#03170d] hover:bg-[#072d1b] text-[#f3e5ab] font-bold text-xs flex items-center justify-center gap-2 border border-[#d4af37]/35 shadow hover:scale-102 active:scale-95 transition"
                                >
                                  <ExternalLink className="w-4 h-4 text-[#d4af37] shrink-0" />
                                  <div className="text-left">
                                    <div className="font-bold leading-tight">{showUrlPhotoInput ? 'Tutup URL Link' : 'Input via URL'}</div>
                                    <div className="text-[9px] font-normal text-emerald-300">Tautan web online</div>
                                  </div>
                                </button>
                              </div>

                              {/* Informasi File Terpilih */}
                              {singlePhotoFileName && (
                                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#020e08] border border-[#d4af37]/25 text-xs">
                                  <div className="flex items-center gap-2 truncate">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                    <span className="text-emerald-200 font-mono truncate">{singlePhotoFileName}</span>
                                    {singlePhotoFileSize && (
                                      <span className="text-[10px] text-zinc-400 shrink-0">({singlePhotoFileSize})</span>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={handleResetSinglePhoto}
                                    className="text-red-400 hover:text-red-300 text-[11px] underline shrink-0 ml-2"
                                  >
                                    Reset Foto
                                  </button>
                                </div>
                              )}

                              {/* Input URL Foto (jika dibuka) */}
                              {showUrlPhotoInput && (
                                <div className="space-y-1.5 p-3 rounded-xl bg-[#020e08] border border-blue-500/40">
                                  <label className="block text-[11px] font-semibold text-blue-300">
                                    Masukkan Link URL Foto Santri (Online)
                                  </label>
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      value={inputSantriForm.foto}
                                      onChange={(e) => {
                                        setInputSantriForm({ ...inputSantriForm, foto: e.target.value });
                                        setSinglePhotoOrigin('url');
                                        setSinglePhotoFileName('');
                                      }}
                                      className="flex-1 bg-[#0a301f] border border-blue-400/40 rounded-lg p-2 text-xs text-white"
                                      placeholder="https://images.unsplash.com/... atau tautan foto langsung"
                                    />
                                    <button
                                      type="button"
                                      onClick={handleResetSinglePhoto}
                                      className="px-3 py-1.5 rounded-lg bg-red-950 border border-red-500/40 text-red-200 text-xs font-bold hover:bg-red-900"
                                    >
                                      Reset
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* FORM FIELD DATA SANTRI */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-[#d4af37] mb-1">Angkatan / Kelas</label>
                            <select
                              value={inputSantriForm.kelas}
                              onChange={(e) => setInputSantriForm({ ...inputSantriForm, kelas: e.target.value })}
                              className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white focus:ring-1 focus:ring-[#d4af37]"
                            >
                              {classList.map(kls => (
                                <option key={kls} value={kls}>{kls}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-xs font-semibold text-[#d4af37]">Nomor Induk Santri (NIS)</label>
                              <button
                                type="button"
                                onClick={() => setInputSantriForm(prev => ({ ...prev, id: `S-${Math.floor(1000 + Math.random() * 8999)}` }))}
                                className="text-[10px] text-emerald-300 hover:text-white flex items-center gap-1"
                              >
                                <RefreshCw className="w-2.5 h-2.5" />
                                <span>Acak NIS</span>
                              </button>
                            </div>
                            <input
                              type="text"
                              value={inputSantriForm.id}
                              onChange={(e) => setInputSantriForm({ ...inputSantriForm, id: e.target.value })}
                              required
                              className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white font-mono focus:ring-1 focus:ring-[#d4af37]"
                              placeholder="Contoh: S-1008"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#d4af37] mb-1">Nama Lengkap Santri</label>
                            <input
                              type="text"
                              value={inputSantriForm.nama}
                              onChange={(e) => setInputSantriForm({ ...inputSantriForm, nama: e.target.value })}
                              required
                              className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white focus:ring-1 focus:ring-[#d4af37]"
                              placeholder="Contoh: Muhammad Ilham Rosyadi"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#d4af37] mb-1">Kamar Pondok</label>
                            <input
                              type="text"
                              value={inputSantriForm.kamar}
                              onChange={(e) => setInputSantriForm({ ...inputSantriForm, kamar: e.target.value })}
                              className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white focus:ring-1 focus:ring-[#d4af37]"
                              placeholder="Contoh: Kamar Abu Bakar 05"
                            />
                          </div>

                          <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-[#d4af37] mb-1">Alamat Asal Santri</label>
                            <input
                              type="text"
                              value={inputSantriForm.alamat}
                              onChange={(e) => setInputSantriForm({ ...inputSantriForm, alamat: e.target.value })}
                              className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white focus:ring-1 focus:ring-[#d4af37]"
                              placeholder="Contoh: Nganjuk, Jawa Timur"
                            />
                          </div>
                        </div>

                        {/* TOMBOL SIMPAN DATA SANTRI */}
                        <div className="text-right pt-3 border-t border-[#d4af37]/20 flex flex-col sm:flex-row items-center justify-between gap-3">
                          <span className="text-[11px] text-emerald-300">
                            Santri yang disimpan langsung aktif di presensi diniyah & portal wali santri.
                          </span>
                          <button
                            type="submit"
                            className="btn-3d-gold px-7 py-3 text-black font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg hover:scale-102 transition w-full sm:w-auto"
                          >
                            <PlusCircle className="w-4 h-4 text-black" />
                            <span>Simpan Data Santri Baru</span>
                          </button>
                        </div>
                      </form>
                    )}

                    {/* SUB-TAB 2: IMPOR CEPAT MASSAL DARI FOLDER / MULTI-GALERI */}
                    {inputSantriSubTab === 'batch_folder' && (
                      <div className="card-3d rounded-2xl p-5 sm:p-6 space-y-6">
                        {/* HERO HEADER */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#d4af37]/20 pb-3">
                          <div className="flex items-center space-x-2.5">
                            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold shadow">
                              <FolderOpen className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="text-sm sm:text-base font-bold text-white text-gold-3d">
                                Unggah Cepat Santri Massal dari Folder atau Galeri
                              </h4>
                              <p className="text-[11px] text-emerald-300">
                                Pilih 1 folder penuh berisi foto-foto santri atau pilih banyak foto dari galeri. Nama file otomatis menjadi NIS & Nama Santri.
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] px-2.5 py-1 rounded-full bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-mono">
                            Mode Impor Massal
                          </span>
                        </div>

                        {/* TOMBOL AKSI UTAMA MEMILIH FOLDER ATAU BANYAK FOTO GALERI */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div
                            onClick={() => batchFolderInputRef.current?.click()}
                            className="p-5 rounded-2xl bg-gradient-to-br from-[#05281a] to-[#02150d] border-2 border-dashed border-[#d4af37]/60 hover:border-[#d4af37] cursor-pointer text-center group transition transform hover:-translate-y-0.5 shadow-lg"
                          >
                            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#d4af37]/20 flex items-center justify-center text-[#d4af37] group-hover:scale-110 transition mb-3">
                              <FolderOpen className="w-6 h-6" />
                            </div>
                            <h5 className="text-sm font-bold text-white group-hover:text-[#d4af37]">
                              Pilih Folder Foto Santri (Folder Picker)
                            </h5>
                            <p className="text-[11px] text-emerald-300 mt-1">
                              Memilih satu folder di komputer/laptop yang berisi banyak foto santri sekaligus.
                            </p>
                            <span className="btn-3d-gold inline-block mt-3 px-3 py-1 rounded-lg text-xs">
                              📂 Buka Folder Foto
                            </span>
                          </div>

                          <div
                            onClick={() => batchGalleryInputRef.current?.click()}
                            className="p-5 rounded-2xl bg-gradient-to-br from-[#05281a] to-[#02150d] border-2 border-dashed border-emerald-400/60 hover:border-emerald-300 cursor-pointer text-center group transition transform hover:-translate-y-0.5 shadow-lg"
                          >
                            <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-300 group-hover:scale-110 transition mb-3">
                              <Image className="w-6 h-6" />
                            </div>
                            <h5 className="text-sm font-bold text-white group-hover:text-emerald-300">
                              Pilih Banyak Foto dari Galeri (Multi-Select)
                            </h5>
                            <p className="text-[11px] text-emerald-300 mt-1">
                              Memilih beberapa atau puluhan file gambar santri dari album/galeri perangkat Anda.
                            </p>
                            <span className="inline-block mt-3 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white">
                              🖼️ Pilih dari Galeri
                            </span>
                          </div>
                        </div>

                        {/* BAR PENGATURAN DEFAULT ANGKATAN & KAMAR UNTUK BATCH */}
                        <div className="p-4 rounded-xl bg-[#03170d] border border-[#d4af37]/25 space-y-3">
                          <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wide">
                            Pengaturan Default untuk Santri yang Diimpor:
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[11px] text-emerald-300 mb-1">Target Angkatan / Kelas</label>
                              <select
                                value={batchTargetKelas}
                                onChange={(e) => {
                                  const newKls = e.target.value;
                                  setBatchTargetKelas(newKls);
                                  setBatchImportList(prev => prev.map(item => ({ ...item, kelas: newKls })));
                                }}
                                className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                              >
                                {classList.map(kls => (
                                  <option key={kls} value={kls}>{kls}</option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] text-emerald-300 mb-1">Kamar Default</label>
                              <input
                                type="text"
                                value={batchDefaultKamar}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setBatchDefaultKamar(val);
                                  setBatchImportList(prev => prev.map(item => ({ ...item, kamar: val })));
                                }}
                                className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                                placeholder="Contoh: Kamar Abu Bakar 01"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] text-emerald-300 mb-1">Alamat Asal Default</label>
                              <input
                                type="text"
                                value={batchDefaultAlamat}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setBatchDefaultAlamat(val);
                                  setBatchImportList(prev => prev.map(item => ({ ...item, alamat: val })));
                                }}
                                className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                                placeholder="Contoh: Jawa Timur"
                              />
                            </div>
                          </div>
                        </div>

                        {/* STATUS LOADING PROSES BATCH */}
                        {isBatchProcessing && (
                          <div className="p-4 rounded-xl bg-amber-950/80 border border-amber-500/50 flex items-center gap-3">
                            <RefreshCw className="w-5 h-5 text-amber-300 animate-spin shrink-0" />
                            <div className="text-xs text-amber-200">
                              <span className="font-bold">Sedang memproses foto dari folder/galeri: </span>
                              <span>{batchProgressText}</span>
                            </div>
                          </div>
                        )}

                        {/* DAFTAR FOTO SANTRI YANG TERDETEKSI */}
                        {batchImportList.length > 0 ? (
                          <div className="space-y-3">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#020e08] border border-[#d4af37]/30">
                              <div className="flex items-center gap-3">
                                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-white">
                                  <input
                                    type="checkbox"
                                    checked={batchImportList.length > 0 && batchImportList.every(i => i.selected)}
                                    onChange={(e) => {
                                      const checked = e.target.checked;
                                      setBatchImportList(prev => prev.map(i => ({ ...i, selected: checked })));
                                    }}
                                    className="rounded border-[#d4af37] text-amber-500 focus:ring-0 w-4 h-4"
                                  />
                                  <span>Pilih Semua Foto</span>
                                </label>
                                <span className="text-xs text-emerald-300 font-mono">
                                  ({batchImportList.filter(i => i.selected).length} dari {batchImportList.length} terpilih)
                                </span>
                              </div>

                              <div className="flex items-center gap-2 w-full sm:w-auto">
                                <button
                                  type="button"
                                  onClick={() => setBatchImportList([])}
                                  className="px-3 py-1.5 rounded-lg bg-red-950/80 hover:bg-red-800 text-red-200 text-xs font-bold border border-red-500/40"
                                >
                                  Bersihkan
                                </button>
                                <button
                                  type="button"
                                  disabled={isBatchSaving || batchImportList.filter(i => i.selected).length === 0}
                                  onClick={handleBatchSaveAll}
                                  className="btn-3d-gold px-5 py-2 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 shadow disabled:opacity-50"
                                >
                                  {isBatchSaving ? (
                                    <>
                                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                      <span>Menyimpan...</span>
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>
                                        Simpan {batchImportList.filter(i => i.selected).length} Santri Terpilih
                                      </span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* TABEL SANTRI TERDETEKSI */}
                            <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/25 max-h-96 overflow-y-auto">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-[#03170d] text-[#d4af37] sticky top-0 z-10 border-b border-[#d4af37]/30">
                                  <tr>
                                    <th className="p-2.5 w-10 text-center">PILIH</th>
                                    <th className="p-2.5 w-16 text-center">FOTO</th>
                                    <th className="p-2.5 w-32">NIS</th>
                                    <th className="p-2.5">NAMA LENGKAP SANTRI</th>
                                    <th className="p-2.5 w-36">ANGKATAN</th>
                                    <th className="p-2.5">FILE ASLI</th>
                                    <th className="p-2.5 text-center w-28">AKSI</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/90">
                                  {batchImportList.map((item, idx) => (
                                    <tr key={`${item.id}-${idx}`} className="hover:bg-[#d4af37]/5 transition">
                                      <td className="p-2.5 text-center">
                                        <input
                                          type="checkbox"
                                          checked={item.selected}
                                          onChange={(e) => {
                                            const checked = e.target.checked;
                                            setBatchImportList(prev => prev.map((it, i) => i === idx ? { ...it, selected: checked } : it));
                                          }}
                                          className="rounded border-[#d4af37] text-amber-500 focus:ring-0 w-4 h-4"
                                        />
                                      </td>
                                      <td className="p-2 text-center">
                                        <div className="w-10 h-12 mx-auto rounded overflow-hidden border border-[#d4af37]/40 shadow bg-black">
                                          <img src={(item.foto && item.foto.trim()) || 'https://via.placeholder.com/70x90'} alt={item.nama} className="w-full h-full object-cover" />
                                        </div>
                                      </td>
                                      <td className="p-2.5">
                                        <input
                                          type="text"
                                          value={item.id}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setBatchImportList(prev => prev.map((it, i) => i === idx ? { ...it, id: val } : it));
                                          }}
                                          className="w-full bg-[#0a301f] border border-[#d4af37]/30 rounded-lg p-1.5 text-xs text-white font-mono"
                                        />
                                      </td>
                                      <td className="p-2.5">
                                        <input
                                          type="text"
                                          value={item.nama}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setBatchImportList(prev => prev.map((it, i) => i === idx ? { ...it, nama: val } : it));
                                          }}
                                          className="w-full bg-[#0a301f] border border-[#d4af37]/30 rounded-lg p-1.5 text-xs text-white font-bold"
                                        />
                                      </td>
                                      <td className="p-2.5 text-emerald-300 font-medium">
                                        <span className="px-2 py-1 rounded bg-[#03170d] border border-[#d4af37]/30 text-[11px]">
                                          {item.kelas}
                                        </span>
                                      </td>
                                      <td className="p-2.5 text-zinc-400 font-mono text-[10px] truncate max-w-[120px]">
                                        <div>{item.fileName}</div>
                                        <div className="text-zinc-500">{item.fileSizeStr}</div>
                                      </td>
                                      <td className="p-2.5 text-center">
                                        <div className="flex items-center justify-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => handleTransferBatchToSingle(item)}
                                            className="px-2 py-1 rounded bg-amber-950 text-amber-200 border border-amber-500/40 text-[10px] font-bold hover:bg-amber-900"
                                            title="Buka & edit detail di Form Manual Satuan"
                                          >
                                            Form
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setBatchImportList(prev => prev.filter((_, i) => i !== idx))}
                                            className="p-1 rounded bg-red-950/80 text-red-300 border border-red-500/40 hover:bg-red-800"
                                            title="Hapus dari daftar ini"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ) : (
                          <div className="p-8 rounded-2xl bg-[#020e08] border border-[#d4af37]/20 text-center space-y-3">
                            <FolderOpen className="w-10 h-10 text-[#d4af37]/60 mx-auto" />
                            <h5 className="text-sm font-bold text-white">Belum Ada Foto Santri yang Dipilih</h5>
                            <p className="text-xs text-emerald-300 max-w-md mx-auto">
                              Klik salah satu tombol di atas untuk memilih satu folder foto santri atau memilih banyak file foto dari galeri.
                            </p>
                            <div className="p-3 rounded-xl bg-[#03170d] border border-[#d4af37]/20 max-w-lg mx-auto text-left text-[11px] text-zinc-300 space-y-1 font-mono">
                              <div className="text-[#d4af37] font-bold">💡 Tips Penamaan File Foto Santri:</div>
                              <div>• <span className="text-emerald-300">S-1008 Muhammad Wildan.jpg</span> (NIS & Nama terisi otomatis)</div>
                              <div>• <span className="text-emerald-300">1025_Ahmad_Fauzi.png</span> (Otomatis menjadi NIS S-1025)</div>
                              <div>• <span className="text-emerald-300">Zaidan Nawawi.jpeg</span> (Nama terisi, NIS dibuatkan acak)</div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* MODAL PEMILIH FOTO DARI FOLDER (Jika folder berisi banyak foto pada saat input satuan) */}
                    {folderPhotoPickerModal.isOpen && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85">
                        <div className="card-3d rounded-3xl p-5 sm:p-6 max-w-3xl w-full max-h-[90vh] flex flex-col space-y-4">
                          <div className="flex items-center justify-between border-b border-[#d4af37]/25 pb-3">
                            <div className="flex items-center gap-2">
                              <FolderOpen className="w-5 h-5 text-[#d4af37]" />
                              <div>
                                <h4 className="text-sm sm:text-base font-bold text-white text-gold-3d">
                                  Pilih Foto Santri dari Folder: <span className="text-[#d4af37] font-mono">{folderPhotoPickerModal.folderName}</span>
                                </h4>
                                <p className="text-[11px] text-emerald-300">
                                  Ditemukan {folderPhotoPickerModal.photos.length} foto santri. Klik salah satu foto untuk mengisi form manual santri ini.
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setFolderPhotoPickerModal(prev => ({ ...prev, isOpen: false }))}
                              className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/80 text-zinc-300 hover:text-white flex items-center justify-center border border-white/10"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#020e08] border border-[#d4af37]/30 text-xs">
                            <span className="text-emerald-300">
                              Ingin memasukkan semua foto sekaligus?
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                // Pindahkan semua foto ke batch list
                                const newBatch = folderPhotoPickerModal.photos.map(p => ({
                                  id: p.detectedId || `S-${Math.floor(1000 + Math.random() * 8999)}`,
                                  nama: p.detectedName || p.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
                                  kelas: inputSantriForm.kelas,
                                  kamar: 'Kamar Abu Bakar 01',
                                  alamat: 'Jawa Timur',
                                  foto: p.dataUrl,
                                  fileName: p.name,
                                  fileSizeStr: p.sizeStr,
                                  selected: true
                                }));
                                setBatchImportList(prev => [...newBatch, ...prev]);
                                setFolderPhotoPickerModal(prev => ({ ...prev, isOpen: false }));
                                setInputSantriSubTab('batch_folder');
                              }}
                              className="px-3 py-1.5 rounded-lg btn-3d-gold text-black font-extrabold text-[11px]"
                            >
                              Impor Semua Foto di Folder Ini Sekaligus
                            </button>
                          </div>

                          {/* Grid Foto di dalam Folder */}
                          <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                            {folderPhotoPickerModal.photos.map((photo, pIdx) => (
                              <div
                                key={pIdx}
                                onClick={() => handleSelectPhotoFromFolderModal(photo)}
                                className="group relative rounded-xl overflow-hidden border-2 border-[#d4af37]/30 hover:border-[#d4af37] bg-[#020e08] cursor-pointer transition transform hover:-translate-y-1 hover:shadow-xl p-2 flex flex-col items-center text-center"
                              >
                                <div className="w-full h-28 rounded-lg overflow-hidden bg-black mb-2 relative">
                                  <img
                                    src={(photo.dataUrl && photo.dataUrl.trim()) || 'https://via.placeholder.com/150x200'}
                                    alt={photo.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition"
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition text-xs font-bold text-white bg-gradient-to-t from-black/80 via-transparent">
                                    Pilih Foto
                                  </div>
                                </div>
                                <span className="text-[11px] font-bold text-white line-clamp-1 w-full">
                                  {photo.detectedName || photo.name}
                                </span>
                                {photo.detectedId && (
                                  <span className="text-[10px] text-[#d4af37] font-mono font-bold">
                                    {photo.detectedId}
                                  </span>
                                )}
                                <span className="text-[9px] text-zinc-400 mt-0.5 truncate max-w-full">
                                  {photo.name}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="pt-2 border-t border-[#d4af37]/20 text-right">
                            <button
                              type="button"
                              onClick={() => setFolderPhotoPickerModal(prev => ({ ...prev, isOpen: false }))}
                              className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-bold hover:bg-zinc-700"
                            >
                              Tutup
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* DAFTAR & PENGHAPUSAN MANUAL SANTRI TIDAK MONDOK (BOYONG) - PAGINATED */}
                    <div className="card-3d rounded-2xl p-5 space-y-3.5">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <div>
                          <h5 className="text-xs sm:text-sm font-bold text-white text-gold-3d flex items-center gap-1.5">
                            <Trash2 className="w-4 h-4 text-red-400" />
                            <span>Kelola & Hapus Manual Santri yang Sudah Tidak Mondok (Boyong)</span>
                          </h5>
                          <p className="text-[11px] text-emerald-300">
                            Pilih tombol hapus pada kolom santri untuk mengeluarkan data dari database pusat.
                          </p>
                        </div>
                        <span className="text-[11px] text-[#d4af37] font-mono px-3 py-1 rounded-lg bg-[#03170d] border border-[#d4af37]/30">
                          Total: {santriList.length} Santri Terdaftar
                        </span>
                      </div>

                      {/* Search Bar Boyong */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-1">
                        <div className="relative flex-1 w-full">
                          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={boyongSearch}
                            onChange={(e) => {
                              setBoyongSearch(e.target.value);
                              setBoyongPage(1);
                            }}
                            placeholder="Cari nama atau NIS santri yang ingin dihapus/boyong..."
                            className="w-full bg-[#020e08] border border-[#d4af37]/30 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
                          />
                        </div>

                        <div className="text-xs text-zinc-400 flex items-center gap-1.5 shrink-0">
                          <span>Per Halaman:</span>
                          <select
                            value={boyongPageSize}
                            onChange={(e) => {
                              setBoyongPageSize(Number(e.target.value));
                              setBoyongPage(1);
                            }}
                            className="bg-[#020e08] border border-[#d4af37]/30 rounded-lg px-2 py-1 text-xs text-white"
                          >
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                          </select>
                        </div>
                      </div>

                      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/25 max-h-80 overflow-y-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-[#03170d] text-[#d4af37] sticky top-0 z-10 border-b border-[#d4af37]/30">
                            <tr>
                              <th className="p-2.5 w-12 text-center">NO</th>
                              <th className="p-2.5">NIS</th>
                              <th className="p-2.5">NAMA SANTRI</th>
                              <th className="p-2.5">ANGKATAN</th>
                              <th className="p-2.5">KAMAR</th>
                              <th className="p-2.5 text-center">STATUS</th>
                              <th className="p-2.5 text-center">TINDAKAN</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/80">
                            {paginatedBoyongResult.items.map((s, idx) => (
                              <tr key={`${s.id}-${idx}`} className="hover:bg-[#d4af37]/5">
                                <td className="p-2.5 text-center font-bold text-[#d4af37]">
                                  {(paginatedBoyongResult.page - 1) * paginatedBoyongResult.pageSize + idx + 1}
                                </td>
                                <td className="p-2.5 font-mono text-[#d4af37] font-bold">{s.id}</td>
                                <td className="p-2.5 font-bold text-white">{s.nama}</td>
                                <td className="p-2.5 text-emerald-300">{s.kelas}</td>
                                <td className="p-2.5 text-emerald-200/80">{s.kamar || '-'}</td>
                                <td className="p-2.5 text-center">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                                    Aktif
                                  </span>
                                </td>
                                <td className="p-2.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (window.confirm(`Konfirmasi Penghapusan Data Santri:\n\nApakah Anda yakin ingin menghapus data santri:\nNama: ${s.nama}\nNIS: ${s.id}\nKelas: ${s.kelas}\n\nData santri ini akan dihapus karena sudah tidak mondok (boyong).`)) {
                                        if (onDeleteSantri) {
                                          onDeleteSantri(s.id);
                                        }
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-red-950/80 hover:bg-red-800 border border-red-500/40 text-red-200 text-xs font-bold inline-flex items-center gap-1 transition shadow"
                                    title="Hapus santri boyong"
                                  >
                                    <Trash2 className="w-3 h-3 text-red-400" />
                                    <span>Hapus</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {paginatedBoyongResult.totalCount === 0 && (
                              <tr>
                                <td colSpan={7} className="p-6 text-center text-zinc-400">
                                  {boyongSearch ? `Tidak ada santri yang cocok dengan "${boyongSearch}".` : 'Belum ada data santri.'}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Pagination Controller Boyong */}
                      {paginatedBoyongResult.totalCount > 0 && (
                        <div className="flex items-center justify-between text-xs pt-2 border-t border-[#d4af37]/20">
                          <span className="text-zinc-400 font-mono text-[11px]">
                            Menampilkan {(paginatedBoyongResult.page - 1) * paginatedBoyongResult.pageSize + 1} - {Math.min(paginatedBoyongResult.page * paginatedBoyongResult.pageSize, paginatedBoyongResult.totalCount)} dari {paginatedBoyongResult.totalCount} santri
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={boyongPage <= 1}
                              onClick={() => setBoyongPage(prev => Math.max(1, prev - 1))}
                              className="px-2.5 py-1 rounded-lg bg-[#020e08] border border-[#d4af37]/30 text-white font-bold disabled:opacity-40"
                            >
                              Prev
                            </button>
                            <span className="px-2.5 py-1 rounded-lg bg-[#03170d] font-mono text-[#d4af37] font-bold border border-[#d4af37]/20">
                              {paginatedBoyongResult.page} / {paginatedBoyongResult.totalPages}
                            </span>
                            <button
                              type="button"
                              disabled={boyongPage >= paginatedBoyongResult.totalPages}
                              onClick={() => setBoyongPage(prev => Math.min(paginatedBoyongResult.totalPages, prev + 1))}
                              className="px-2.5 py-1 rounded-lg bg-[#020e08] border border-[#d4af37]/30 text-white font-bold disabled:opacity-40"
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* SECTION 3: INPUT MANUAL DATA GURU PER ANGKATAN */}
                {activeControlSection === 'input_guru' && (
                  <form onSubmit={handleAddGuruSubmit} className="card-3d rounded-2xl p-5 space-y-5">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <Award className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">Input Manual Data Guru Pengajar per Angkatan</h4>
                        <p className="text-[11px] text-emerald-300">Menambahkan ustadz pengajar baru khusus untuk kelas yang ditentukan</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Angkatan / Kelas</label>
                        <select
                          value={inputGuruForm.kelas}
                          onChange={(e) => setInputGuruForm({ ...inputGuruForm, kelas: e.target.value })}
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        >
                          {classList.map(kls => (
                            <option key={kls} value={kls}>{kls}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Nama Ustadz / Ustadzah</label>
                        <input
                          type="text"
                          value={inputGuruForm.nama}
                          onChange={(e) => setInputGuruForm({ ...inputGuruForm, nama: e.target.value })}
                          required
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                          placeholder="Contoh: Ustadz M. Zainul Muttaqin"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Mata Pelajaran Diampu</label>
                        <input
                          type="text"
                          value={inputGuruForm.mapel}
                          onChange={(e) => setInputGuruForm({ ...inputGuruForm, mapel: e.target.value })}
                          required
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                          placeholder="Contoh: FAROIDH / ILMU TAFSIR"
                        />
                      </div>
                    </div>

                    <div className="text-right pt-2 border-t border-[#d4af37]/20">
                      <button
                        type="submit"
                        className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 ml-auto"
                      >
                        <PlusCircle className="w-4 h-4 text-black" />
                        <span>Tambahkan Guru Pengajar</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* SECTION 4: INPUT MANUAL JADWAL PELAJARAN */}
                {activeControlSection === 'input_jadwal' && (
                  <form onSubmit={handleAddJadwalSubmit} className="card-3d rounded-2xl p-5 space-y-5">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <Calendar className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">Input Manual Jadwal Pelajaran per Angkatan</h4>
                        <p className="text-[11px] text-emerald-300">Menyusun slot jadwal hari, jam, mata pelajaran, dan pengajar</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Angkatan / Kelas</label>
                        <select
                          value={inputJadwalForm.kelas}
                          onChange={(e) => setInputJadwalForm({ ...inputJadwalForm, kelas: e.target.value })}
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        >
                          {classList.map(kls => (
                            <option key={kls} value={kls}>{kls}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Hari Pelajaran</label>
                        <select
                          value={inputJadwalForm.hari}
                          onChange={(e) => setInputJadwalForm({ ...inputJadwalForm, hari: e.target.value })}
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        >
                          <option value="SABTU">SABTU</option>
                          <option value="AHAD">AHAD</option>
                          <option value="SENIN">SENIN</option>
                          <option value="SELASA">SELASA</option>
                          <option value="RABU">RABU</option>
                          <option value="KAMIS">KAMIS</option>
                          <option value="MALAM SABTU">MALAM SABTU (Jumat Malam - Aliyah)</option>
                          <option value="MALAM AHAD">MALAM AHAD (Sabtu Malam - Aliyah)</option>
                          <option value="MALAM SENIN">MALAM SENIN (Minggu Malam - Aliyah)</option>
                          <option value="MALAM SELASA">MALAM SELASA (Senin Malam - Aliyah)</option>
                          <option value="MALAM RABU">MALAM RABU (Selasa Malam - Aliyah)</option>
                          <option value="MALAM KAMIS">MALAM KAMIS (Rabu Malam - Aliyah)</option>
                          <option value="MALAM JUMAT">MALAM JUMAT (Kamis Malam - Aliyah)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Jam Ke-</label>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={inputJadwalForm.jamKe}
                          onChange={(e) => setInputJadwalForm({ ...inputJadwalForm, jamKe: parseInt(e.target.value) || 1 })}
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Waktu Pelajaran</label>
                        <input
                          type="text"
                          value={inputJadwalForm.waktu}
                          onChange={(e) => setInputJadwalForm({ ...inputJadwalForm, waktu: e.target.value })}
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white font-mono"
                          placeholder="08.30 - 09.45"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Mata Pelajaran</label>
                        <input
                          type="text"
                          value={inputJadwalForm.mapel}
                          onChange={(e) => setInputJadwalForm({ ...inputJadwalForm, mapel: e.target.value })}
                          required
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                          placeholder="Contoh: FIQIH WATHONIYAH"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Nama Ustadz Pengampu</label>
                        <input
                          type="text"
                          list="guruListOptionPanelOptions"
                          value={inputJadwalForm.nama}
                          onChange={(e) => setInputJadwalForm({ ...inputJadwalForm, nama: e.target.value })}
                          required
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                          placeholder="Contoh: Ustadz Ahmad Shobirin"
                        />
                        <datalist id="guruListOptionPanelOptions">
                          {Array.from(new Set(guruList.map(g => g.nama).filter(Boolean))).map(nama => (
                            <option key={nama} value={nama} />
                          ))}
                        </datalist>
                      </div>
                    </div>

                    <div className="text-right pt-2 border-t border-[#d4af37]/20">
                      <button
                        type="submit"
                        className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 ml-auto"
                      >
                        <PlusCircle className="w-4 h-4 text-black" />
                        <span>Tambahkan Jadwal Pelajaran</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* SECTION: PUSAT KONTROL SELURUH TULISAN WEBSITE, BERITA, CAPTION BERGERAK & TOMBOL */}
                {activeControlSection === 'kontrol_tombol' && (
                  <form onSubmit={handleSaveVisualAndSecurity} className="card-3d rounded-2xl p-5 space-y-6">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <Settings2 className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">
                          Pusat Kontrol Seluruh Tulisan Website, Berita, Running Text & Tombol
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          Semua tulisan di website kini bisa diatur melalui Option Panel ini: judul header, portal wali, berita terkini, caption berjalan, dan teks tombol.
                        </p>
                      </div>
                    </div>

                    {/* 1. Pengaturan Seluruh Tulisan & Judul Utama Website */}
                    <div className="card-3d-deep p-4 rounded-xl space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-[#d4af37]/20">
                        <span className="text-xs font-bold text-[#d4af37]">
                          1. Pengaturan Teks Header & Judul Seluruh Fitur Website
                        </span>
                        <span className="text-[10px] text-emerald-300 font-mono">Global Content Manager</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[11px] font-bold text-white block mb-1">Judul Utama Header Website</label>
                          <input
                            type="text"
                            value={visualForm.header_title || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, header_title: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: SISTEM INFORMASI & PRESENSI MADRASAH DINIYAH"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-white block mb-1">Subtitle / Tagline Header</label>
                          <input
                            type="text"
                            value={visualForm.header_subtitle || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, header_subtitle: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: Pondok Pesantren Terpadu • Sinkronisasi Google Sheets Real-Time"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-emerald-300 block mb-1">Judul Portal Wali Santri</label>
                          <input
                            type="text"
                            value={visualForm.portal_title || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, portal_title: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: Portal Informasi & Absensi Wali Santri"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-emerald-300 block mb-1">Subtitle Portal Wali Santri</label>
                          <input
                            type="text"
                            value={visualForm.portal_subtitle || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, portal_subtitle: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: Pantau kehadiran santri & ustadz secara transparan dan akurat"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#f3e5ab] block mb-1">Judul Tab Absensi Santri</label>
                          <input
                            type="text"
                            value={visualForm.text_absensi_santri_title || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, text_absensi_santri_title: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: Absensi Santri Diniyah"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#f3e5ab] block mb-1">Judul Tab Absensi Guru</label>
                          <input
                            type="text"
                            value={visualForm.text_absensi_guru_title || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, text_absensi_guru_title: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: Absensi Ustadz / Ustadzah Pengajar"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-emerald-200 block mb-1">Judul Tab Jadwal Pelajaran</label>
                          <input
                            type="text"
                            value={visualForm.text_jadwal_title || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, text_jadwal_title: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: Jadwal Pelajaran per Angkatan"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-emerald-200 block mb-1">Judul Tab Data Santri</label>
                          <input
                            type="text"
                            value={visualForm.text_santri_title || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, text_santri_title: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: Data Santri & Foto per Angkatan"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 2. Slot Layar Berita Terkini & Caption Bergerak Sendiri */}
                    <div className="card-3d-deep p-4 rounded-xl space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-[#d4af37]/20">
                        <span className="text-xs font-bold text-[#d4af37]">
                          2. Slot Layar Berita Terkini & Caption Bergerak (Marquee Dashboard)
                        </span>
                        <span className="text-[10px] text-emerald-300 font-mono">Live Announcement Manager</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <label className="text-[11px] font-bold text-amber-300 block mb-1">
                            📢 Caption Teks Bergerak Sendiri (Running Text Maklumat Pesantren)
                          </label>
                          <textarea
                            rows={2}
                            value={visualForm.running_text_caption || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, running_text_caption: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Masukkan teks pengumuman yang akan bergerak otomatis di dashboard..."
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-white block mb-1">URL Gambar Berita Terkini</label>
                          <input
                            type="text"
                            value={visualForm.berita_image_url || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, berita_image_url: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="https://images.unsplash.com/..."
                          />
                          {visualForm.berita_image_url && visualForm.berita_image_url.trim() !== '' && (
                            <div className="mt-2 h-24 rounded-lg overflow-hidden border border-[#d4af37]/30">
                              <img src={visualForm.berita_image_url} alt="Preview Berita" className="w-full h-full object-cover" />
                            </div>
                          )}
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="text-[11px] font-bold text-white block mb-1">Judul Berita Terkini</label>
                            <input
                              type="text"
                              value={visualForm.berita_title || ''}
                              onChange={(e) => setVisualForm({ ...visualForm, berita_title: e.target.value })}
                              className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                              placeholder="Contoh: Warta Terkini Madrasah Diniyah: Penilaian Ujian Bulanan Santri & Guru"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-white block mb-1">Deskripsi Ringkas Berita</label>
                            <textarea
                              rows={2}
                              value={visualForm.berita_deskripsi || ''}
                              onChange={(e) => setVisualForm({ ...visualForm, berita_deskripsi: e.target.value })}
                              className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                              placeholder="Isi rangkuman warta berita..."
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 3. Pengaturan Teks & Warna Tulisan Tombol Utama */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Tombol Hadir Semua */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-3">
                        <span className="text-xs font-bold text-[#d4af37] block">
                          3. Tombol 'Hadir Semua' (Absensi Santri & Guru)
                        </span>
                        <div>
                          <label className="text-[10px] text-emerald-200 block mb-1">Teks Tulisan Tombol</label>
                          <input
                            type="text"
                            value={visualForm.btn_hadir_semua_text || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, btn_hadir_semua_text: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: ✓ Hadir Semua"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <label className="text-[10px] text-emerald-200 block mb-1">Warna Tulisan Tombol</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={visualForm.btn_hadir_semua_color || '#ffffff'}
                                onChange={(e) => setVisualForm({ ...visualForm, btn_hadir_semua_color: e.target.value })}
                                className="w-8 h-8 rounded border border-[#d4af37]/50 cursor-pointer bg-transparent"
                              />
                              <input
                                type="text"
                                value={visualForm.btn_hadir_semua_color || '#ffffff'}
                                onChange={(e) => setVisualForm({ ...visualForm, btn_hadir_semua_color: e.target.value })}
                                className="w-28 bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-1.5 text-xs text-white font-mono"
                              />
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] text-emerald-300 block mb-1">Pratinjau:</span>
                            <span
                              style={{ color: visualForm.btn_hadir_semua_color || '#ffffff' }}
                              className="btn-3d-emerald px-3 py-1.5 rounded-lg text-xs font-bold inline-block"
                            >
                              {visualForm.btn_hadir_semua_text || '✓ Hadir Semua'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Tombol Simpan Absensi Santri */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-3">
                        <span className="text-xs font-bold text-[#d4af37] block">
                          4. Tombol 'Simpan Absensi' (Absensi Santri)
                        </span>
                        <div>
                          <label className="text-[10px] text-emerald-200 block mb-1">Teks Tulisan Tombol</label>
                          <input
                            type="text"
                            value={visualForm.btn_simpan_absensi_santri_text || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, btn_simpan_absensi_santri_text: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: Simpan Absensi Santri"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <label className="text-[10px] text-emerald-200 block mb-1">Warna Tulisan Tombol</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={visualForm.btn_simpan_absensi_santri_color || '#000000'}
                                onChange={(e) => setVisualForm({ ...visualForm, btn_simpan_absensi_santri_color: e.target.value })}
                                className="w-8 h-8 rounded border border-[#d4af37]/50 cursor-pointer bg-transparent"
                              />
                              <input
                                type="text"
                                value={visualForm.btn_simpan_absensi_santri_color || '#000000'}
                                onChange={(e) => setVisualForm({ ...visualForm, btn_simpan_absensi_santri_color: e.target.value })}
                                className="w-28 bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-1.5 text-xs text-white font-mono"
                              />
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] text-emerald-300 block mb-1">Pratinjau:</span>
                            <span
                              style={{ color: visualForm.btn_simpan_absensi_santri_color || '#000000' }}
                              className="btn-3d-gold px-3 py-1.5 rounded-lg text-xs font-extrabold inline-block"
                            >
                              {visualForm.btn_simpan_absensi_santri_text || 'Simpan Absensi'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Tombol Simpan Absensi Guru */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-3">
                        <span className="text-xs font-bold text-[#d4af37] block">
                          5. Tombol 'Simpan Absensi Guru' (Option Panel & Tab Guru)
                        </span>
                        <div>
                          <label className="text-[10px] text-emerald-200 block mb-1">Teks Tulisan Tombol</label>
                          <input
                            type="text"
                            value={visualForm.btn_simpan_guru_text || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, btn_simpan_guru_text: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: SIMPAN ABSENSI GURU"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <label className="text-[10px] text-emerald-200 block mb-1">Warna Tulisan Tombol</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={visualForm.btn_simpan_guru_color || '#000000'}
                                onChange={(e) => setVisualForm({ ...visualForm, btn_simpan_guru_color: e.target.value })}
                                className="w-8 h-8 rounded border border-[#d4af37]/50 cursor-pointer bg-transparent"
                              />
                              <input
                                type="text"
                                value={visualForm.btn_simpan_guru_color || '#000000'}
                                onChange={(e) => setVisualForm({ ...visualForm, btn_simpan_guru_color: e.target.value })}
                                className="w-28 bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-1.5 text-xs text-white font-mono"
                              />
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] text-emerald-300 block mb-1">Pratinjau:</span>
                            <span
                              style={{ color: visualForm.btn_simpan_guru_color || '#000000' }}
                              className="btn-3d-gold px-3 py-1.5 rounded-lg text-xs font-extrabold inline-block"
                            >
                              {visualForm.btn_simpan_guru_text || 'SIMPAN ABSENSI GURU'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Tombol Simpan Rekap & Reset Harian */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-3">
                        <span className="text-xs font-bold text-[#d4af37] block">
                          6. Tombol 'Simpan Rekap & Reset Harian'
                        </span>
                        <div>
                          <label className="text-[10px] text-emerald-200 block mb-1">Teks Tulisan Tombol</label>
                          <input
                            type="text"
                            value={visualForm.btn_reset_harian_text || ''}
                            onChange={(e) => setVisualForm({ ...visualForm, btn_reset_harian_text: e.target.value })}
                            className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                            placeholder="Contoh: Simpan Rekap & Reset Harian"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <label className="text-[10px] text-emerald-200 block mb-1">Warna Tulisan Tombol</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={visualForm.btn_reset_harian_color || '#ffffff'}
                                onChange={(e) => setVisualForm({ ...visualForm, btn_reset_harian_color: e.target.value })}
                                className="w-8 h-8 rounded border border-[#d4af37]/50 cursor-pointer bg-transparent"
                              />
                              <input
                                type="text"
                                value={visualForm.btn_reset_harian_color || '#ffffff'}
                                onChange={(e) => setVisualForm({ ...visualForm, btn_reset_harian_color: e.target.value })}
                                className="w-28 bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-1.5 text-xs text-white font-mono"
                              />
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] text-emerald-300 block mb-1">Pratinjau:</span>
                            <span
                              style={{ color: visualForm.btn_reset_harian_color || '#ffffff' }}
                              className="btn-3d-emerald px-3 py-1.5 rounded-lg text-xs font-bold inline-block"
                            >
                              {visualForm.btn_reset_harian_text || 'Reset Harian'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Tombol Sinkron Sheets */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-3 md:col-span-2">
                        <span className="text-xs font-bold text-[#d4af37] block">
                          7. Tombol 'Sinkron Google Sheets' (Sidebar & Panel)
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-[10px] text-emerald-200 block mb-1">Teks Tulisan Tombol</label>
                            <input
                              type="text"
                              value={visualForm.btn_sync_sheets_text || ''}
                              onChange={(e) => setVisualForm({ ...visualForm, btn_sync_sheets_text: e.target.value })}
                              className="w-full bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-2 text-xs text-white"
                              placeholder="Contoh: Sinkron Google Sheets"
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex-1">
                              <label className="text-[10px] text-emerald-200 block mb-1">Warna Tulisan Tombol</label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={visualForm.btn_sync_sheets_color || '#d4af37'}
                                  onChange={(e) => setVisualForm({ ...visualForm, btn_sync_sheets_color: e.target.value })}
                                  className="w-8 h-8 rounded border border-[#d4af37]/50 cursor-pointer bg-transparent"
                                />
                                <input
                                  type="text"
                                  value={visualForm.btn_sync_sheets_color || '#d4af37'}
                                  onChange={(e) => setVisualForm({ ...visualForm, btn_sync_sheets_color: e.target.value })}
                                  className="w-28 bg-[#03140c] border border-[#d4af37]/40 rounded-xl p-1.5 text-xs text-white font-mono"
                                />
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-[9px] text-emerald-300 block mb-1">Pratinjau:</span>
                              <span
                                style={{ color: visualForm.btn_sync_sheets_color || '#d4af37' }}
                                className="btn-3d-dark px-3 py-1.5 rounded-lg text-xs font-bold inline-block border border-[#d4af37]/40"
                              >
                                {visualForm.btn_sync_sheets_text || 'Sinkron Sheets'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 4. Pengaturan Visibilitas / Hapus / Tambahkan Tombol */}
                    <div className="card-3d-deep p-4 rounded-xl space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-[#d4af37]/20">
                        <span className="text-xs font-bold text-[#d4af37]">
                          8. Manajemen Visibilitas Tombol (Hapus / Tampilkan Tombol)
                        </span>
                        <span className="text-[10px] text-emerald-300">Saklar Kendali Cepat</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="bg-[#052216] p-3 rounded-xl border border-[#d4af37]/20 flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-white block">Tombol Sinkron Cepat</span>
                            <span className="text-[10px] text-emerald-300/80">Di sidebar menu</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setVisualForm({ ...visualForm, show_quick_sync_button: !visualForm.show_quick_sync_button })}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                              visualForm.show_quick_sync_button !== false
                                ? 'btn-3d-emerald text-white'
                                : 'bg-red-950 text-red-300 border border-red-500/40'
                            }`}
                          >
                            {visualForm.show_quick_sync_button !== false ? 'Aktif' : 'Tersembunyi'}
                          </button>
                        </div>

                        <div className="bg-[#052216] p-3 rounded-xl border border-[#d4af37]/20 flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-white block">Tombol Reset Dashboard</span>
                            <span className="text-[10px] text-emerald-300/80">Di tab Dashboard</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setVisualForm({ ...visualForm, show_reset_dashboard_button: !visualForm.show_reset_dashboard_button })}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                              visualForm.show_reset_dashboard_button !== false
                                ? 'btn-3d-emerald text-white'
                                : 'bg-red-950 text-red-300 border border-red-500/40'
                            }`}
                          >
                            {visualForm.show_reset_dashboard_button !== false ? 'Aktif' : 'Tersembunyi'}
                          </button>
                        </div>

                        <div className="bg-[#052216] p-3 rounded-xl border border-[#d4af37]/20 flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-white block">Tombol Ekspor CSV</span>
                            <span className="text-[10px] text-emerald-300/80">Di menu rekap data</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setVisualForm({ ...visualForm, show_export_csv_button: !visualForm.show_export_csv_button })}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                              visualForm.show_export_csv_button !== false
                                ? 'btn-3d-emerald text-white'
                                : 'bg-red-950 text-red-300 border border-red-500/40'
                            }`}
                          >
                            {visualForm.show_export_csv_button !== false ? 'Aktif' : 'Tersembunyi'}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="text-right pt-2 border-t border-[#d4af37]/20">
                      <button
                        type="submit"
                        className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 ml-auto"
                      >
                        <Save className="w-4 h-4 text-black" />
                        <span>Simpan Pengaturan Seluruh Tulisan & Tombol</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* SECTION: PUSAT KONTROL MEDIA SOSIAL & WHATSAPP */}
                {activeControlSection === 'sosial_media' && (
                  <form onSubmit={handleSaveVisualAndSecurity} className="card-3d rounded-2xl p-5 space-y-5">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-[#d4af37]/20">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 via-red-500 to-amber-500 text-white flex items-center justify-center font-bold shadow-lg shrink-0">
                          <MessageCircle className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="text-sm sm:text-base font-bold text-white text-gold-3d">
                            Pengaturan Media Sosial Resmi & WhatsApp Admin
                          </h4>
                          <p className="text-[11px] text-emerald-300">
                            Input tautan akun media sosial resmi (Instagram, TikTok, YouTube, WhatsApp) secara manual untuk terhubung di halaman login, portal wali santri, dan dashboard pengurus.
                          </p>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2"
                        data-testid="save-social-links-btn"
                      >
                        <Save className="w-4 h-4 text-black" />
                        <span>Simpan Tautan Media Sosial & WA</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* 1. Instagram */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2 border border-pink-500/30 bg-[#031d13]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-pink-400">
                            <Instagram className="w-4 h-4" />
                            <span>1. Link Akun Instagram Resmi</span>
                          </div>
                          {visualForm.link_instagram && (
                            <a
                              href={visualForm.link_instagram}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded bg-pink-500/20 text-pink-300 hover:text-white text-[10px] font-bold flex items-center gap-1 transition"
                            >
                              <span>Buka</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <input
                          type="url"
                          data-testid="input-link-instagram"
                          value={visualForm.link_instagram || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, link_instagram: e.target.value })}
                          className="w-full bg-[#052216] border border-pink-500/40 rounded-xl p-2.5 text-xs text-white placeholder:text-emerald-400/30"
                          placeholder="Contoh: https://instagram.com/pesantrensalafalmaliki"
                        />
                        <p className="text-[10px] text-emerald-300/80">
                          Tautan ini akan tampil pada ikon Instagram di halaman login dan portal wali santri.
                        </p>
                      </div>

                      {/* 2. TikTok */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2 border border-sky-500/30 bg-[#031d13]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
                            <Music2 className="w-4 h-4" />
                            <span>2. Link Akun TikTok Resmi</span>
                          </div>
                          {visualForm.link_tiktok && (
                            <a
                              href={visualForm.link_tiktok}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 hover:text-white text-[10px] font-bold flex items-center gap-1 transition"
                            >
                              <span>Buka</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <input
                          type="url"
                          data-testid="input-link-tiktok"
                          value={visualForm.link_tiktok || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, link_tiktok: e.target.value })}
                          className="w-full bg-[#052216] border border-sky-500/40 rounded-xl p-2.5 text-xs text-white placeholder:text-emerald-400/30"
                          placeholder="Contoh: https://tiktok.com/@pesantrensalafalmaliki"
                        />
                        <p className="text-[10px] text-emerald-300/80">
                          Tautan video dakwah dan kreasi santri madrasah di platform TikTok.
                        </p>
                      </div>

                      {/* 3. YouTube */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2 border border-red-500/30 bg-[#031d13]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-red-400">
                            <Youtube className="w-4 h-4" />
                            <span>3. Link Channel YouTube Resmi</span>
                          </div>
                          {visualForm.link_youtube && (
                            <a
                              href={visualForm.link_youtube}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 hover:text-white text-[10px] font-bold flex items-center gap-1 transition"
                            >
                              <span>Buka</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <input
                          type="url"
                          data-testid="input-link-youtube"
                          value={visualForm.link_youtube || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, link_youtube: e.target.value })}
                          className="w-full bg-[#052216] border border-red-500/40 rounded-xl p-2.5 text-xs text-white placeholder:text-emerald-400/30"
                          placeholder="Contoh: https://youtube.com/@salafalmaliki"
                        />
                        <p className="text-[10px] text-emerald-300/80">
                          Saluran resmi kajian kitab kuning dan rekaman live streaming pengajian.
                        </p>
                      </div>

                      {/* 4. WhatsApp */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2 border border-emerald-500/30 bg-[#031d13]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                            <MessageCircle className="w-4 h-4" />
                            <span>4. Link WhatsApp / Nomor Layanan</span>
                          </div>
                          {visualForm.link_wa && (
                            <a
                              href={visualForm.link_wa.startsWith('http') ? visualForm.link_wa : `https://wa.me/${visualForm.link_wa.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 hover:text-white text-[10px] font-bold flex items-center gap-1 transition"
                            >
                              <span>Buka WA</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <input
                          type="text"
                          data-testid="input-link-wa"
                          value={visualForm.link_wa || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, link_wa: e.target.value })}
                          className="w-full bg-[#052216] border border-emerald-500/40 rounded-xl p-2.5 text-xs text-white placeholder:text-emerald-400/30"
                          placeholder="Contoh: https://wa.me/6281234567890 atau 081234567890"
                        />
                        <p className="text-[10px] text-emerald-300/80">
                          Nomor atau tautan direct chat WhatsApp untuk layanan bantuan santri dan wali santri.
                        </p>
                      </div>

                      {/* 5. Email Resmi Pesantren */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2 border border-amber-500/40 bg-[#031d13]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#fde047]">
                            <Mail className="w-4 h-4 text-[#fde047]" />
                            <span>5. Email Resmi Pesantren</span>
                          </div>
                        </div>
                        <input
                          type="email"
                          value={visualForm.email_pesantren || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, email_pesantren: e.target.value })}
                          className="w-full bg-[#052216] border border-amber-500/40 rounded-xl p-2.5 text-xs text-white placeholder:text-emerald-400/30"
                          placeholder="reksorogo1@gmail.com atau sekretariat@pesantrensalaf.id"
                        />
                        <p className="text-[10px] text-emerald-300/80">
                          Alamat email pengirim resmi untuk notifikasi syahriyah, presensi santri, surat pengumuman, dan raport.
                        </p>
                      </div>
                    </div>

                    {/* Live Preview Box */}
                    <div className="p-4 bg-[#02130b] rounded-xl border border-[#d4af37]/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#d4af37] flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview Tampilan Tombol Media Sosial di Halaman Utama:</span>
                        </span>
                        <span className="text-[10px] text-emerald-300 font-mono">Live Sync</span>
                      </div>
                      <div className="flex items-center gap-3 pt-1">
                        <a
                          href={visualForm.link_instagram || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-pill-dark-3d w-10 h-10 !p-0 rounded-full flex items-center justify-center"
                          title="Instagram"
                        >
                          <Instagram className="w-4 h-4" />
                        </a>
                        <a
                          href={visualForm.link_youtube || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-pill-dark-3d w-10 h-10 !p-0 rounded-full flex items-center justify-center"
                          title="YouTube"
                        >
                          <Youtube className="w-4 h-4" />
                        </a>
                        <a
                          href={visualForm.link_tiktok || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-pill-dark-3d w-10 h-10 !p-0 rounded-full flex items-center justify-center"
                          title="TikTok"
                        >
                          <Music2 className="w-4 h-4" />
                        </a>
                        <a
                          href={visualForm.link_wa || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-pill-dark-3d w-10 h-10 !p-0 rounded-full flex items-center justify-center"
                          title="WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                        <span className="text-xs text-slate-300 italic ml-2">
                          Klik untuk mencoba tautan yang telah diinput
                        </span>
                      </div>
                    </div>

                    <div className="text-right pt-2 border-t border-[#d4af37]/20">
                      <button
                        type="submit"
                        className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 ml-auto shadow-lg"
                      >
                        <Save className="w-4 h-4 text-black" />
                        <span>Simpan Pengaturan Media Sosial & WhatsApp</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* SECTION 5: PUSAT KONTROL VISUAL (BACKGROUND & LOGO PONDOK) */}
                {activeControlSection === 'visual_branding' && (
                  <form onSubmit={handleSaveVisualAndSecurity} className="card-3d rounded-2xl p-5 space-y-5">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <Palette className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">Pusat Kontrol Visual Aplikasi (Background & Logo)</h4>
                        <p className="text-[11px] text-emerald-300">Ubah tampilan background, logo pondok, dan identitas pesantren Anda.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-3">
                        <label className="block text-xs font-semibold text-[#d4af37]">
                          Link URL Background Aplikasi
                        </label>
                        <input
                          type="text"
                          value={visualForm.background_url || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, background_url: e.target.value })}
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                          placeholder="https://images.unsplash.com/... atau URL gambar background"
                        />
                        <p className="text-[10px] text-emerald-300/80">
                          Background ini akan diterapkan pada latar belakang seluruh aplikasi dan halaman login. Kosongkan untuk latar salaf default.
                        </p>
                      </div>

                      <div className="space-y-3">
                        <label className="block text-xs font-semibold text-[#d4af37]">
                          Link URL Logo Utama Pesantren & Madrasah (1 Bingkai Bulat Selaras)
                        </label>
                        <input
                          type="text"
                          data-testid="logo-madrasah-input"
                          value={visualForm.logo_madrasah || visualForm.logo_pondok || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, logo_madrasah: e.target.value, logo_pondok: e.target.value })}
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                          placeholder="https://... URL logo bulat pesantren (kosongkan = logo bawaan)"
                        />
                        <p className="text-[10px] text-emerald-300/80">
                          Logo bulat ini diselaraskan berbingkai emas melingkar pada seluruh header: Dashboard Admin, Dashboard Pengurus, Portal Wali Santri, dan Layar Masuk.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Nama Pondok Pesantren</label>
                        <input
                          type="text"
                          value={visualForm.nama_pondok}
                          onChange={(e) => setVisualForm({ ...visualForm, nama_pondok: e.target.value })}
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Nama Madrasah Diniyah</label>
                        <input
                          type="text"
                          value={visualForm.nama_madrasah}
                          onChange={(e) => setVisualForm({ ...visualForm, nama_madrasah: e.target.value })}
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      {/* Input Media Sosial di Visual Branding juga */}
                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">Instagram Resmi</label>
                        <input
                          type="text"
                          value={visualForm.link_instagram || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, link_instagram: e.target.value })}
                          placeholder="https://instagram.com/..."
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">TikTok Resmi</label>
                        <input
                          type="text"
                          value={visualForm.link_tiktok || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, link_tiktok: e.target.value })}
                          placeholder="https://tiktok.com/@..."
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">YouTube Resmi</label>
                        <input
                          type="text"
                          value={visualForm.link_youtube || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, link_youtube: e.target.value })}
                          placeholder="https://youtube.com/@..."
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#d4af37] mb-1">WhatsApp / No. Layanan</label>
                        <input
                          type="text"
                          value={visualForm.link_wa || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, link_wa: e.target.value })}
                          placeholder="https://wa.me/628... atau 081234567890"
                          className="w-full bg-[#0a301f] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>
                    </div>

                    {/* Preview Kotak Logo & Background */}
                    <div className="p-4 bg-[#03140c] rounded-xl border border-[#d4af37]/20 flex items-center gap-4">
                      <div className="flex items-center gap-3 shrink-0" data-testid="logo-preview">
                        <LogoFrame src={resolveLogos(visualForm).madrasah} alt="Preview Logo Madrasah" shape="round" size="md" testId="preview-logo-madrasah" />
                        <LogoFrame src={resolveLogos(visualForm).pondok} alt="Preview Logo Pondok" shape="wide" size="md" testId="preview-logo-pondok" />
                      </div>
                      <div className="overflow-hidden">
                        <span className="text-xs font-bold text-white block">Preview Visual Logo & Header</span>
                        <span className="text-[11px] text-emerald-300 block truncate">{visualForm.nama_pondok}</span>
                        <span className="text-[10px] text-[#d4af37] block truncate">{visualForm.nama_madrasah}</span>
                      </div>
                    </div>

                    <div className="text-right pt-2 border-t border-[#d4af37]/20">
                      <button
                        type="submit"
                        className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 ml-auto"
                      >
                        <Save className="w-4 h-4 text-black" />
                        <span>Simpan Perubahan Visual & Logo</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* SECTION 6: GANTI KATA SANDI (ADMIN & OPTION PANEL) */}
                {activeControlSection === 'keamanan' && (
                  <form onSubmit={handleSaveVisualAndSecurity} className="card-3d rounded-2xl p-5 space-y-5">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <Lock className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">Manajemen Kata Sandi & Keamanan Sistem</h4>
                        <p className="text-[11px] text-emerald-300">
                          Ganti kata sandi login Admin dan password proteksi Option Panel agar hanya Anda yang memiliki hak akses.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="card-3d-deep p-4 rounded-xl space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#d4af37]">
                          <KeyRound className="w-4 h-4" />
                          <span>1. Kata Sandi Login Admin Utama</span>
                        </div>
                        <p className="text-[11px] text-emerald-200/80">
                          Kata sandi ini digunakan untuk masuk saat login mode "Admin Pengurus".
                        </p>
                        <input
                          type="text"
                          value={visualForm.password_admin || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, password_admin: e.target.value })}
                          required
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white font-mono shadow-inner"
                          placeholder="Password login admin..."
                        />
                      </div>

                      <div className="card-3d-deep p-4 rounded-xl space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#d4af37]">
                          <Lock className="w-4 h-4" />
                          <span>2. Kata Sandi Proteksi Option Panel</span>
                        </div>
                        <p className="text-[11px] text-emerald-200/80">
                          Kata sandi khusus untuk membuka menu Option Panel ini.
                        </p>
                        <input
                          type="text"
                          value={visualForm.password_option_panel || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, password_option_panel: e.target.value })}
                          required
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white font-mono shadow-inner"
                          placeholder="Password proteksi Option Panel..."
                        />
                      </div>

                      {/* 3. EMAIL GOOGLE ADMIN TERDAFTAR */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-3 md:col-span-2 border border-emerald-500/40 bg-[#031d12]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#d4af37]">
                            <Mail className="w-4 h-4 text-[#d4af37]" />
                            <span>3. Email Google Administrator yang Diizinkan Login</span>
                          </div>
                          <span className="text-[10px] text-emerald-300 font-mono px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40">Filter Khusus Admin</span>
                        </div>
                        <p className="text-[11px] text-emerald-200/90 leading-relaxed">
                          Hanya akun Google dengan email yang didaftarkan di sini yang diizinkan masuk melalui tombol <b>"Masuk dengan Google (Khusus Admin)"</b> di halaman login. Akun Google yang tidak terdaftar otomatis ditolak oleh sistem demi keamanan. (Bisa mendaftarkan lebih dari 1 email, pisahkan dengan koma).
                        </p>
                        <input
                          type="text"
                          value={visualForm.email_admin || ''}
                          onChange={(e) => setVisualForm({ ...visualForm, email_admin: e.target.value })}
                          className="w-full bg-[#052216] border border-amber-500/50 rounded-xl p-2.5 text-xs text-white font-mono shadow-inner placeholder:text-emerald-500/30"
                          placeholder="contoh: reksorogo1@gmail.com, admin@pesantrensalaf.id"
                        />
                        <span className="text-[10px] text-emerald-400/80 block">
                          *Email bawaan terdaftar: reksorogo1@gmail.com. Pengurus dan Wali Santri tetap menggunakan akun login masing-masing.
                        </span>
                      </div>
                    </div>

                    <div className="text-right pt-2 border-t border-[#d4af37]/20">
                      <button
                        type="submit"
                        className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 ml-auto"
                      >
                        <Save className="w-4 h-4 text-black" />
                        <span>Simpan Perubahan Kata Sandi</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* SECTION 7: PENGATURAN PROFIL ANAK & PASSWORD WALI (NIS) */}
                {activeControlSection === 'profil_santri' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!currentSelectedSantri) return;
                      const updated: Santri = {
                        ...currentSelectedSantri,
                        nama: santriProfileEditForm.nama,
                        password: santriProfileEditForm.password,
                        namaOrangTua: santriProfileEditForm.namaOrangTua,
                        namaWaliKelas: santriProfileEditForm.namaWaliKelas,
                        noWaWaliKelas: santriProfileEditForm.noWaWaliKelas,
                        saldoUangSaku: Number(santriProfileEditForm.saldoUangSaku) || 0,
                        kamar: santriProfileEditForm.kamar,
                        alamat: santriProfileEditForm.alamat
                      };
                      if (onUpdateSantriProfile) {
                        onUpdateSantriProfile(updated);
                      }
                      alert(`Profil dan Password Wali Santri untuk "${updated.nama}" (${updated.id}) berhasil diperbarui!`);
                    }}
                    className="card-3d rounded-2xl p-5 space-y-5"
                  >
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <UserCheck className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">
                          Kelola Profil Anak & Password Wali Santri (NIS)
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          Atur NIS sebagai password wali santri secara manual, nama orang tua, wali kelas & nomor WA, serta saldo uang saku terkini.
                        </p>
                      </div>
                    </div>

                    {/* Pilih Santri yang akan diatur */}
                    <div className="bg-[#03140c] p-4 rounded-xl border border-[#d4af37]/30 space-y-2">
                      <label className="text-xs font-bold text-[#d4af37] block">
                        Pilih Santri yang Ingin Diatur Profil & Password-nya:
                      </label>
                      <select
                        value={selectedProfileSantriId}
                        onChange={(e) => setSelectedProfileSantriId(e.target.value)}
                        className="w-full bg-[#0a301f] border border-[#d4af37]/50 rounded-xl p-3 text-sm text-white font-semibold"
                      >
                        {santriList.map((s, idx) => (
                          <option key={`${s.id}-${idx}`} value={s.id}>
                            {s.nama} — NIS: {s.id} ({s.kelas})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Form Input Detail Profil & Password */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Password Wali Santri (NIS) */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2 border border-[#d4af37]/40">
                        <label className="block text-xs font-bold text-[#d4af37] flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <KeyRound className="w-4 h-4 text-[#d4af37]" />
                            <span>PASSWORD LOGIN WALI SANTRI (NIS)</span>
                          </span>
                          <span className="text-[10px] text-emerald-400 font-mono">NIS: {currentSelectedSantri?.id}</span>
                        </label>
                        <p className="text-[10px] text-emerald-200/80">
                          Sesuai permintaan Anda, NIS dijadikan sebagai password wali santri dan dapat diatur / diubah secara manual di sini.
                        </p>
                        <input
                          type="text"
                          value={santriProfileEditForm.password}
                          onChange={(e) => setSantriProfileEditForm({ ...santriProfileEditForm, password: e.target.value })}
                          required
                          className="w-full bg-[#052216] border border-[#d4af37]/60 rounded-xl p-2.5 text-sm text-white font-mono shadow-inner font-bold"
                          placeholder="Masukkan password atau gunakan NIS (contoh: S-1001)"
                        />
                      </div>

                      {/* Nama Lengkap Santri */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2">
                        <label className="block text-xs font-bold text-[#d4af37]">Nama Lengkap Santri (Username Login)</label>
                        <p className="text-[10px] text-emerald-200/80">
                          Nama santri ini yang diketik wali santri di form login portal.
                        </p>
                        <input
                          type="text"
                          value={santriProfileEditForm.nama}
                          onChange={(e) => setSantriProfileEditForm({ ...santriProfileEditForm, nama: e.target.value })}
                          required
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      {/* Nama Orang Tua / Wali */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2">
                        <label className="block text-xs font-bold text-[#d4af37]">Nama Orang Tua / Wali</label>
                        <p className="text-[10px] text-emerald-200/80">
                          Ditampilkan di kartu profil anak pada Dashboard Wali Santri.
                        </p>
                        <input
                          type="text"
                          value={santriProfileEditForm.namaOrangTua}
                          onChange={(e) => setSantriProfileEditForm({ ...santriProfileEditForm, namaOrangTua: e.target.value })}
                          placeholder="Contoh: Bpk. H. Muhammad Ridwan"
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      {/* Saldo Terkini Uang Saku */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2 border border-emerald-500/30">
                        <label className="block text-xs font-bold text-emerald-300 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Wallet className="w-4 h-4 text-emerald-400" />
                            <span>Saldo Terkini Uang Saku (Rp)</span>
                          </span>
                        </label>
                        <p className="text-[10px] text-emerald-200/80">
                          Saldo uang saku yang tampil di profil portal anak wali santri.
                        </p>
                        <input
                          type="number"
                          value={santriProfileEditForm.saldoUangSaku}
                          onChange={(e) => setSantriProfileEditForm({ ...santriProfileEditForm, saldoUangSaku: Number(e.target.value) })}
                          required
                          className="w-full bg-[#052216] border border-emerald-500/50 rounded-xl p-2.5 text-sm text-emerald-300 font-bold font-mono"
                          placeholder="Contioh: 150000"
                        />
                      </div>

                      {/* Nama Wali Kelas */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2">
                        <label className="block text-xs font-bold text-[#d4af37]">Nama Wali Kelas</label>
                        <input
                          type="text"
                          value={santriProfileEditForm.namaWaliKelas}
                          onChange={(e) => setSantriProfileEditForm({ ...santriProfileEditForm, namaWaliKelas: e.target.value })}
                          placeholder="Contoh: Ustazah Fina Nikmatul Kamelia"
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      {/* No WhatsApp Wali Kelas */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2">
                        <label className="block text-xs font-bold text-[#d4af37] flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-400" />
                          <span>No WhatsApp Wali Kelas (Langsung Chat dari Portal)</span>
                        </label>
                        <input
                          type="text"
                          value={santriProfileEditForm.noWaWaliKelas}
                          onChange={(e) => setSantriProfileEditForm({ ...santriProfileEditForm, noWaWaliKelas: e.target.value })}
                          placeholder="Contoh: 0812-3456-7890"
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white font-mono"
                        />
                      </div>

                      {/* Kamar Pondok */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2">
                        <label className="block text-xs font-bold text-[#d4af37]">Kamar Pondok</label>
                        <input
                          type="text"
                          value={santriProfileEditForm.kamar}
                          onChange={(e) => setSantriProfileEditForm({ ...santriProfileEditForm, kamar: e.target.value })}
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      {/* Alamat Asal */}
                      <div className="card-3d-deep p-4 rounded-xl space-y-2">
                        <label className="block text-xs font-bold text-[#d4af37]">Alamat Asal Santri</label>
                        <input
                          type="text"
                          value={santriProfileEditForm.alamat}
                          onChange={(e) => setSantriProfileEditForm({ ...santriProfileEditForm, alamat: e.target.value })}
                          className="w-full bg-[#052216] border border-[#d4af37]/40 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="text-right pt-3 border-t border-[#d4af37]/20 flex justify-end gap-3">
                      <button
                        type="submit"
                        className="btn-3d-gold px-7 py-3 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 shadow-xl"
                      >
                        <Save className="w-4 h-4 text-black" />
                        <span>Simpan Profil & Password Santri Ini</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* SECTION 8: MANAJEMEN SYAHRIYAH & NOTIFIKASI KETERLAMBATAN */}
                {activeControlSection === 'kelola_syahriyah' && (
                  <div className="card-3d rounded-2xl p-5 space-y-6">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <CreditCard className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">
                          Manajemen Syahriyah & Pengaturan Notifikasi Keterlambatan
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          Atur kalimat pesan peringatan keterlambatan serta catat status syahriyah santri (Lunas / Menunggak / Belum Bayar).
                        </p>
                      </div>
                    </div>

                    {/* Sub-fitur A: Pengaturan Teks Pesan Notifikasi Keterlambatan */}
                    <div className="card-3d-deep p-4 rounded-2xl border border-amber-500/40 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Pesan Notifikasi Keterlambatan Pembayaran Syahriyah (Bisa Diatur di Sini)</span>
                      </div>
                      <p className="text-[11px] text-emerald-200/80">
                        Pesan ini akan otomatis muncul sebagai banner merah/emas menyala di Dashboard Wali Santri jika santri memiliki status "Menunggak".
                      </p>
                      <textarea
                        rows={2}
                        value={visualForm.notif_keterlambatan_syahriyah || ''}
                        onChange={(e) => setVisualForm({ ...visualForm, notif_keterlambatan_syahriyah: e.target.value })}
                        className="w-full bg-[#03140c] border border-amber-500/50 rounded-xl p-3 text-xs text-white shadow-inner focus:outline-none focus:border-[#d4af37]"
                        placeholder="Masukkan pesan peringatan keterlambatan syahriyah..."
                      />
                      <div className="flex justify-between items-center pt-1">
                        <span className="text-[10px] text-amber-300/80 italic">
                          Preview teks akan langsung tayang pada akun wali santri terkait.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onSaveSettings(visualForm);
                            alert('Teks notifikasi keterlambatan syahriyah berhasil disimpan!');
                          }}
                          className="btn-3d-gold px-4 py-2 text-black font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow"
                        >
                          <Save className="w-3.5 h-3.5 text-black" />
                          <span>Simpan Pesan Notifikasi</span>
                        </button>
                      </div>
                    </div>

                    {/* Sub-fitur B: Form Catat / Tambah Syahriyah Santri */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const newRec: SyahriyahRecord = {
                          id: `SYA-${Date.now()}`,
                          idSantri: inputSyahriyahForm.idSantri,
                          bulan: inputSyahriyahForm.bulan,
                          nominal: Number(inputSyahriyahForm.nominal),
                          tanggalBayar: inputSyahriyahForm.tanggalBayar,
                          status: inputSyahriyahForm.status,
                          keterangan: inputSyahriyahForm.keterangan
                        };
                        if (onSaveSyahriyah) {
                          onSaveSyahriyah(newRec);
                        }
                        alert(`Catatan Syahriyah bulan ${newRec.bulan} untuk santri ${newRec.idSantri} berhasil disimpan dengan status "${newRec.status}"!`);
                      }}
                      className="bg-[#052216] border border-[#d4af37]/30 rounded-2xl p-4 space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-2">
                        <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wide">
                          Catat / Perbarui Pembayaran Syahriyah Santri
                        </span>
                        <span className="text-[10px] text-emerald-300">Tersimpan ke basis data lokal & Sheets</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Pilih Santri Target</label>
                          <select
                            value={inputSyahriyahForm.idSantri}
                            onChange={(e) => setInputSyahriyahForm({ ...inputSyahriyahForm, idSantri: e.target.value })}
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          >
                            {santriList.map((s, idx) => (
                              <option key={`${s.id}-${idx}`} value={s.id}>{s.nama} ({s.id})</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Bulan & Tahun Tagihan</label>
                          <input
                            type="text"
                            value={inputSyahriyahForm.bulan}
                            onChange={(e) => setInputSyahriyahForm({ ...inputSyahriyahForm, bulan: e.target.value })}
                            placeholder="Contoh: September 2026"
                            required
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Nominal Syahriyah (Rp)</label>
                          <input
                            type="number"
                            value={inputSyahriyahForm.nominal}
                            onChange={(e) => setInputSyahriyahForm({ ...inputSyahriyahForm, nominal: Number(e.target.value) })}
                            required
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Status Pembayaran</label>
                          <select
                            value={inputSyahriyahForm.status}
                            onChange={(e) => setInputSyahriyahForm({ ...inputSyahriyahForm, status: e.target.value as any })}
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                          >
                            <option value="Lunas">Lunas (Selesai)</option>
                            <option value="Menunggak">Menunggak (Memicu Notifikasi Keterlambatan)</option>
                            <option value="Belum Bayar">Belum Bayar</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Tanggal Transaksi / Bayar</label>
                          <input
                            type="date"
                            value={inputSyahriyahForm.tanggalBayar}
                            onChange={(e) => setInputSyahriyahForm({ ...inputSyahriyahForm, tanggalBayar: e.target.value })}
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Keterangan / Catatan</label>
                          <input
                            type="text"
                            value={inputSyahriyahForm.keterangan}
                            onChange={(e) => setInputSyahriyahForm({ ...inputSyahriyahForm, keterangan: e.target.value })}
                            placeholder="Contoh: Transfer Bank Syariah Indonesia"
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          />
                        </div>
                      </div>

                      <div className="text-right pt-2 border-t border-[#d4af37]/20">
                        <button
                          type="submit"
                          className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 ml-auto shadow"
                        >
                          <Save className="w-4 h-4 text-black" />
                          <span>Simpan Status Syahriyah</span>
                        </button>
                      </div>
                    </form>

                    {/* Sub-fitur C: Tabel Catatan Syahriyah Terkini */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs text-[#d4af37] font-bold">
                        <span>Daftar Riwayat Syahriyah Seluruh Santri</span>
                        <span className="text-emerald-300 font-normal">{syahriyahList.length} Catatan Pembayaran</span>
                      </div>
                      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20">
                        <table className="w-full text-left text-xs min-w-[700px]">
                          <thead className="bg-[#03140c] text-[#d4af37] border-b border-[#d4af37]/30">
                            <tr>
                              <th className="p-3">Santri Target</th>
                              <th className="p-3">Bulan</th>
                              <th className="p-3">Nominal</th>
                              <th className="p-3">Tanggal Bayar</th>
                              <th className="p-3 text-center">Status</th>
                              <th className="p-3">Keterangan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/70">
                            {syahriyahList.slice(0, 10).map((sy, idx) => {
                              const sObj = santriList.find(s => s.id === sy.idSantri);
                              return (
                                <tr key={`${sy.id}-${idx}`} className="hover:bg-[#d4af37]/5">
                                  <td className="p-3 font-bold text-white">
                                    {sObj?.nama || sy.idSantri} <span className="text-[10px] text-emerald-400 font-mono">({sy.idSantri})</span>
                                  </td>
                                  <td className="p-3 text-[#d4af37] font-semibold">{sy.bulan}</td>
                                  <td className="p-3 font-mono text-emerald-300 font-bold">Rp {sy.nominal.toLocaleString('id-ID')}</td>
                                  <td className="p-3 text-white/80">{sy.tanggalBayar || '-'}</td>
                                  <td className="p-3 text-center">
                                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold ${
                                      sy.status === 'Lunas'
                                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                                        : sy.status === 'Menunggak'
                                        ? 'bg-red-950 text-red-300 border border-red-500/40 animate-pulse'
                                        : 'bg-amber-950 text-amber-300 border border-amber-500/40'
                                    }`}>
                                      {sy.status}
                                    </span>
                                  </td>
                                  <td className="p-3 text-emerald-200">{sy.keterangan || '-'}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SECTION 9: MANAJEMEN MUTASI UANG SAKU */}
                {activeControlSection === 'kelola_uang_saku' && (
                  <div className="card-3d rounded-2xl p-5 space-y-6">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <Wallet className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">
                          Manajemen Pencatatan Mutasi Uang Saku Santri
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          Catat kiriman titipan uang masuk atau penarikan santri. Saldo terkini santri akan otomatis diperbarui dan tayang di profil anak pada dashboard wali santri.
                        </p>
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const sTarget = santriList.find(s => s.id === inputUangSakuForm.idSantri);
                        const currentBalance = sTarget?.saldoUangSaku ?? 0;
                        const nom = Number(inputUangSakuForm.nominal);
                        const newBalance = inputUangSakuForm.tipe === 'Masuk'
                          ? currentBalance + nom
                          : Math.max(0, currentBalance - nom);

                        const newRec: UangSakuRecord = {
                          id: `US-${Date.now()}`,
                          idSantri: inputUangSakuForm.idSantri,
                          tanggal: inputUangSakuForm.tanggal,
                          tipe: inputUangSakuForm.tipe,
                          nominal: nom,
                          saldoSetelah: newBalance,
                          keterangan: inputUangSakuForm.keterangan
                        };

                        if (onSaveUangSaku) {
                          onSaveUangSaku(newRec);
                        }
                        alert(`Mutasi uang saku berhasil dicatat! Saldo terkini santri "${sTarget?.nama}" sekarang Rp ${newBalance.toLocaleString('id-ID')}.`);
                      }}
                      className="bg-[#052216] border border-[#d4af37]/30 rounded-2xl p-4 space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-2">
                        <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wide">
                          Input Transaksi Uang Saku Baru
                        </span>
                        <span className="text-[10px] text-emerald-300">Auto-update saldo santri</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Pilih Santri</label>
                          <select
                            value={inputUangSakuForm.idSantri}
                            onChange={(e) => setInputUangSakuForm({ ...inputUangSakuForm, idSantri: e.target.value })}
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          >
                            {santriList.map((s, idx) => (
                              <option key={`${s.id}-${idx}`} value={s.id}>
                                {s.nama} (Saldo: Rp {(s.saldoUangSaku ?? 0).toLocaleString('id-ID')})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Jenis Transaksi</label>
                          <select
                            value={inputUangSakuForm.tipe}
                            onChange={(e) => setInputUangSakuForm({ ...inputUangSakuForm, tipe: e.target.value as any })}
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-bold"
                          >
                            <option value="Masuk">Uang Masuk (+) Kiriman Orang Tua / Titipan</option>
                            <option value="Keluar">Uang Keluar (-) Penarikan / Beli Kitab / Jajan</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Nominal Mutasi (Rp)</label>
                          <input
                            type="number"
                            value={inputUangSakuForm.nominal}
                            onChange={(e) => setInputUangSakuForm({ ...inputUangSakuForm, nominal: Number(e.target.value) })}
                            required
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white font-mono font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Tanggal Transaksi</label>
                          <input
                            type="date"
                            value={inputUangSakuForm.tanggal}
                            onChange={(e) => setInputUangSakuForm({ ...inputUangSakuForm, tanggal: e.target.value })}
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-emerald-300 font-semibold mb-1">Keterangan / Keperluan</label>
                          <input
                            type="text"
                            value={inputUangSakuForm.keterangan}
                            onChange={(e) => setInputUangSakuForm({ ...inputUangSakuForm, keterangan: e.target.value })}
                            placeholder="Contoh: Titipan orang tua via transfer / Pembelian kitab fiqih..."
                            required
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          />
                        </div>
                      </div>

                      <div className="text-right pt-2 border-t border-[#d4af37]/20">
                        <button
                          type="submit"
                          className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 ml-auto shadow"
                        >
                          <Save className="w-4 h-4 text-black" />
                          <span>Simpan Mutasi & Perbarui Saldo</span>
                        </button>
                      </div>
                    </form>

                    {/* Riwayat Mutasi Uang Saku */}
                    <div className="space-y-2">
                      <span className="text-xs text-[#d4af37] font-bold block">Riwayat Transaksi Uang Saku Terkini</span>
                      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20">
                        <table className="w-full text-left text-xs min-w-[700px]">
                          <thead className="bg-[#03140c] text-[#d4af37] border-b border-[#d4af37]/30">
                            <tr>
                              <th className="p-3">Tanggal</th>
                              <th className="p-3">Santri</th>
                              <th className="p-3">Jenis</th>
                              <th className="p-3">Nominal</th>
                              <th className="p-3">Saldo Setelah</th>
                              <th className="p-3">Keperluan / Keterangan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/70">
                            {uangSakuList.slice(0, 10).map((us, idx) => {
                              const sObj = santriList.find(s => s.id === us.idSantri);
                              return (
                                <tr key={`${us.id}-${idx}`} className="hover:bg-[#d4af37]/5">
                                  <td className="p-3 font-mono text-emerald-300">{us.tanggal}</td>
                                  <td className="p-3 font-bold text-white">{sObj?.nama || us.idSantri}</td>
                                  <td className="p-3">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                      us.tipe === 'Masuk' ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' : 'bg-red-950 text-red-300 border border-red-500/40'
                                    }`}>
                                      {us.tipe === 'Masuk' ? '+ Masuk' : '- Keluar'}
                                    </span>
                                  </td>
                                  <td className="p-3 font-mono font-bold text-white">Rp {us.nominal.toLocaleString('id-ID')}</td>
                                  <td className="p-3 font-mono text-[#d4af37] font-bold">Rp {us.saldoSetelah.toLocaleString('id-ID')}</td>
                                  <td className="p-3 text-emerald-200">{us.keterangan}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SECTION 10: MANAJEMEN KURIKULUM & KITAB PER ANGKATAN */}
                {activeControlSection === 'kelola_kurikulum' && (
                  <div className="card-3d rounded-2xl p-5 space-y-6">
                    <div className="flex items-center space-x-2 border-b border-[#d4af37]/20 pb-3">
                      <BookOpen className="w-5 h-5 text-[#d4af37]" />
                      <div>
                        <h4 className="text-sm font-bold text-white text-gold-3d">
                          Manajemen Kurikulum per Angkatan & Kitab Rujukan
                        </h4>
                        <p className="text-[11px] text-emerald-300">
                          Kelola silabus madrasah diniyah, kutubut turots per angkatan, pengarang (mu'allif), target capaian semester, dan ustadz pengampu.
                        </p>
                      </div>
                    </div>

                    {/* Form Input Kurikulum di Option Panel */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!inputKurikulumForm.mapel || !inputKurikulumForm.kitab) {
                          alert('Mata pelajaran dan nama kitab wajib diisi!');
                          return;
                        }
                        const newRec: KurikulumKitabRecord = {
                          id: `KUR-${Date.now()}`,
                          ...inputKurikulumForm
                        };
                        if (onSaveKurikulum) {
                          onSaveKurikulum(newRec);
                        }
                        setInputKurikulumForm({
                          kelas: inputKurikulumForm.kelas,
                          mapel: '',
                          kitab: '',
                          muallif: '',
                          targetSemester: '',
                          ustadzPengampu: 'Ustazah Fina Nikmatul Kamelia'
                        });
                        alert('Kurikulum dan Kitab baru berhasil ditambahkan!');
                      }}
                      className="bg-[#052216] border border-[#d4af37]/30 rounded-2xl p-4 space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-2">
                        <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wide">
                          Tambah Kurikulum & Kitab Baru
                        </span>
                        <span className="text-[10px] text-emerald-300">Tampil otomatis di bawah tabel jadwal</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Angkatan / Kelas</label>
                          <select
                            value={inputKurikulumForm.kelas}
                            onChange={(e) => setInputKurikulumForm({ ...inputKurikulumForm, kelas: e.target.value })}
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          >
                            {classList.map(kls => (
                              <option key={kls} value={kls}>{kls}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Mata Pelajaran (Fan Ilmu)</label>
                          <input
                            type="text"
                            value={inputKurikulumForm.mapel}
                            onChange={(e) => setInputKurikulumForm({ ...inputKurikulumForm, mapel: e.target.value })}
                            placeholder="Contoh: Nahwu, Fiqih, Hadits..."
                            required
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Nama Kitab Rujukan</label>
                          <input
                            type="text"
                            value={inputKurikulumForm.kitab}
                            onChange={(e) => setInputKurikulumForm({ ...inputKurikulumForm, kitab: e.target.value })}
                            placeholder="Contoh: Matan Al-Ajurrumiyyah..."
                            required
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Pengarang (Mu'allif)</label>
                          <input
                            type="text"
                            value={inputKurikulumForm.muallif}
                            onChange={(e) => setInputKurikulumForm({ ...inputKurikulumForm, muallif: e.target.value })}
                            placeholder="Contoh: Abu Abdillah Ibnu Ajurrum..."
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Target Capaian Semester</label>
                          <input
                            type="text"
                            value={inputKurikulumForm.targetSemester}
                            onChange={(e) => setInputKurikulumForm({ ...inputKurikulumForm, targetSemester: e.target.value })}
                            placeholder="Contoh: Bab Kalam s/d Bab I'rob..."
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-emerald-300 font-semibold mb-1">Ustadz Pengampu</label>
                          <select
                            value={inputKurikulumForm.ustadzPengampu}
                            onChange={(e) => setInputKurikulumForm({ ...inputKurikulumForm, ustadzPengampu: e.target.value })}
                            className="w-full bg-[#020e08] border border-[#d4af37]/40 rounded-xl p-2.5 text-white"
                          >
                            {guruList.map((g, idx) => (
                              <option key={`${g.id}-${idx}`} value={g.nama}>{g.nama} ({g.mapel})</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="text-right pt-2 border-t border-[#d4af37]/20">
                        <button
                          type="submit"
                          className="btn-3d-gold px-6 py-2.5 text-black font-extrabold text-xs rounded-xl flex items-center gap-2 ml-auto shadow"
                        >
                          <Save className="w-4 h-4 text-black" />
                          <span>Simpan Kurikulum Baru</span>
                        </button>
                      </div>
                    </form>

                    {/* Tabel Kurikulum yang sudah tersimpan */}
                    <div className="space-y-2">
                      <span className="text-xs text-[#d4af37] font-bold block">Daftar Kurikulum & Kitab per Angkatan yang Terdaftar</span>
                      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-[#d4af37]/20">
                        <table className="w-full text-left text-xs min-w-[800px]">
                          <thead className="bg-[#03140c] text-[#d4af37] border-b border-[#d4af37]/30">
                            <tr>
                              <th className="p-3">Angkatan</th>
                              <th className="p-3">Fan Ilmu</th>
                              <th className="p-3">Kitab</th>
                              <th className="p-3">Pengarang (Mu'allif)</th>
                              <th className="p-3">Target Semester</th>
                              <th className="p-3">Ustadz</th>
                              <th className="p-3 text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/70">
                            {kurikulumList.map((k, idx) => (
                              <tr key={`${k.id}-${idx}`} className="hover:bg-[#d4af37]/5">
                                <td className="p-3 font-semibold text-[#d4af37]">{k.kelas}</td>
                                <td className="p-3 text-white font-bold">{k.mapel}</td>
                                <td className="p-3 font-extrabold text-white text-sm">{k.kitab}</td>
                                <td className="p-3 text-emerald-200/90 italic">{k.muallif || '-'}</td>
                                <td className="p-3 text-white/90">{k.targetSemester || '-'}</td>
                                <td className="p-3 text-emerald-300 font-medium">{k.ustadzPengampu}</td>
                                <td className="p-3 text-center">
                                  {onDeleteKurikulum && (
                                    <button
                                      onClick={() => {
                                        if (window.confirm(`Hapus kurikulum "${k.kitab}"?`)) {
                                          onDeleteKurikulum(k.id);
                                        }
                                      }}
                                      className="p-1 rounded bg-red-950/60 hover:bg-red-900 border border-red-500/30 text-red-300"
                                      title="Hapus"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        )}
      </main>
      </div>

      {/* =========================================================================
          MODAL: ATUR JADWAL & MATERI EVALUASI RAPAT PLENO DEWAN PENGURUS
          ========================================================================= */}
      {showRapatPlenoModal && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/85">
          <div className="w-full max-w-2xl card-3d rounded-3xl p-6 sm:p-7 relative text-left max-h-[90vh] overflow-y-auto space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-red-500/30 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-red-600/90 border border-red-400 flex items-center justify-center text-white shadow">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white text-gold-3d uppercase tracking-wider">
                    Atur Rapat Pleno Dewan Pengurus & Evaluasi Absensi
                  </h3>
                  <p className="text-[11px] text-emerald-300">
                    Musyawarah koordinasi evaluasi presensi ustadz, santri, dan administrasi madrasah.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRapatPlenoModal(false)}
                className="p-2 rounded-xl bg-black/50 hover:bg-red-950 text-emerald-200 hover:text-red-300 border border-[#d4af37]/30 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Live Attendance Snapshot */}
            <div className="card-3d-deep p-4 rounded-2xl border border-[#d4af37]/30 space-y-2">
              <span className="text-[10px] font-bold text-[#d4af37] uppercase tracking-wider block">
                Ringkasan Data Presensi untuk Bahan Evaluasi Rapat:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-center text-xs w-full max-w-full">
                <div className="bg-[#052216] p-2 rounded-xl border border-emerald-500/30">
                  <span className="text-[10px] text-emerald-300 block">Santri Hadir</span>
                  <span className="font-extrabold text-white text-sm">{stats.hadirSantri || 38}</span>
                </div>
                <div className="bg-[#052216] p-2 rounded-xl border border-amber-500/30">
                  <span className="text-[10px] text-amber-300 block">Santri Izin/Sakit</span>
                  <span className="font-extrabold text-white text-sm">{(stats.izinSantri || 1) + (stats.sakitSantri || 1)}</span>
                </div>
                <div className="bg-[#052216] p-2 rounded-xl border border-red-500/30">
                  <span className="text-[10px] text-red-300 block">Santri Alpha</span>
                  <span className="font-extrabold text-white text-sm">{stats.alphaSantri || 0}</span>
                </div>
                <div className="bg-[#052216] p-2 rounded-xl border border-[#d4af37]/30">
                  <span className="text-[10px] text-[#d4af37] block">Ustadz Hadir</span>
                  <span className="font-extrabold text-white text-sm">{stats.hadirGuru || 18}</span>
                </div>
              </div>
            </div>

            {/* Form Edit Rapat Pleno */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleBroadcastRapatPleno();
                setShowRapatPlenoModal(false);
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#d4af37] mb-1">
                    Tanggal Rapat:
                  </label>
                  <input
                    type="date"
                    value={rapatPlenoData.tanggal}
                    onChange={(e) => setRapatPlenoData({ ...rapatPlenoData, tanggal: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-[#03140c] border border-[#d4af37]/40 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#d4af37] mb-1">
                    Waktu / Jam:
                  </label>
                  <input
                    type="text"
                    value={rapatPlenoData.waktu}
                    onChange={(e) => setRapatPlenoData({ ...rapatPlenoData, waktu: e.target.value })}
                    required
                    placeholder="Contoh: 20.00 WIB - Selesai"
                    className="w-full px-3 py-2 rounded-xl bg-[#03140c] border border-[#d4af37]/40 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#d4af37] mb-1">
                  Lokasi Pertemuan:
                </label>
                <input
                  type="text"
                  value={rapatPlenoData.lokasi}
                  onChange={(e) => setRapatPlenoData({ ...rapatPlenoData, lokasi: e.target.value })}
                  required
                  placeholder="Contoh: Ruang Rapat Utama & Kantor Pengurus Pesantren"
                  className="w-full px-3 py-2 rounded-xl bg-[#03140c] border border-[#d4af37]/40 text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#d4af37] mb-1">
                  Sasaran Undangan:
                </label>
                <input
                  type="text"
                  value={rapatPlenoData.sasaran}
                  onChange={(e) => setRapatPlenoData({ ...rapatPlenoData, sasaran: e.target.value })}
                  required
                  placeholder="Contoh: Seluruh Jajaran Pengurus & Asatidz"
                  className="w-full px-3 py-2 rounded-xl bg-[#03140c] border border-[#d4af37]/40 text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#d4af37] mb-1">
                  Materi Agenda / Deskripsi Musyawarah:
                </label>
                <textarea
                  rows={3}
                  value={rapatPlenoData.deskripsi}
                  onChange={(e) => setRapatPlenoData({ ...rapatPlenoData, deskripsi: e.target.value })}
                  required
                  placeholder="Musyawarah koordinasi evaluasi absensi santri, administrasi syahriyah, dan persiapan pekan ujian semester madrasah."
                  className="w-full px-3 py-2 rounded-xl bg-[#03140c] border border-[#d4af37]/40 text-white leading-relaxed"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-[#d4af37]/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleExportEvaluasiRapat}
                  className="px-4 py-2.5 rounded-xl bg-blue-950/90 border border-blue-500/50 text-blue-200 font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Unduh Bahan Rapat (.doc)</span>
                </button>

                <div className="flex flex-wrap items-center gap-2 justify-end w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setShowRapatPlenoModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-[#03140c] hover:bg-[#052216] border border-[#d4af37]/30 text-emerald-200 font-bold transition"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition"
                  >
                    <Megaphone className="w-4 h-4" />
                    <span>Simpan & Siarkan (Wajib Hadir)</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL SISTEM KENAIKAN KELAS OTOMATIS */}
      {showKenaikanKelasModal && (
        <KenaikanKelasModal
          isOpen={showKenaikanKelasModal}
          onClose={() => setShowKenaikanKelasModal(false)}
          santriList={santriList}
          settings={settings}
          onSavePromotion={(updatedList, updatedSettings) => {
            if (onBatchUpdateSantri) {
              onBatchUpdateSantri(updatedList, updatedSettings);
            } else {
              localStorage.setItem('sim_santri', JSON.stringify(updatedList));
              if (updatedSettings) {
                onSaveSettings({ ...settings, ...updatedSettings });
              }
            }
          }}
          onNotify={(msg) => {
            setRealtimeAlert({
              type: 'santri',
              title: 'Kenaikan Kelas Otomatis',
              detail: msg,
              time: new Date().toLocaleTimeString('id-ID')
            });
          }}
        />
      )}

      {/* MODAL RIWAYAT PERJALANAN KELAS SANTRI (TAHUN AJARAN → KELAS → STATUS SANTRI) */}
      {santriDetailHistory && (
        <div className="fixed inset-0 z-[10001] flex items-center justify-center p-4 bg-black/85">
          <div className="relative w-full max-w-xl card-3d rounded-3xl p-6 text-white space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-400/20">
              <div className="flex items-center gap-3">
                <div className="w-12 h-14 rounded-xl overflow-hidden bg-black border border-emerald-400/35 shrink-0">
                  <img
                    src={(santriDetailHistory.fotoThumbnail && santriDetailHistory.fotoThumbnail.trim()) || (santriDetailHistory.foto && santriDetailHistory.foto.trim()) || 'https://via.placeholder.com/60x80?text=Foto'}
                    alt={santriDetailHistory.nama}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-white">
                    {santriDetailHistory.nama}
                  </h4>
                  <span className="text-xs font-mono text-emerald-300 block">
                    NIS: {santriDetailHistory.id} • Kelas Saat Ini: {santriDetailHistory.kelas}
                  </span>
                  <span className="text-[11px] text-emerald-200/75 block">
                    Kamar: {santriDetailHistory.kamar || '-'} • Asal: {santriDetailHistory.alamat || '-'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSantriDetailHistory(null)}
                className="btn-pill-dark-3d w-8 h-8 !p-0 rounded-lg flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-200 uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-4 h-4 text-emerald-300" />
                  <span>Riwayat Perjalanan Santri dari Tahun ke Tahun:</span>
                </span>
                <span className="text-[10px] text-emerald-300/70 font-mono">
                  TAHUN AJARAN → KELAS → STATUS
                </span>
              </div>

              {/* TIMELINE RIWAYAT: TAHUN AJARAN → KELAS → STATUS SANTRI */}
              <div className="relative pl-6 space-y-3 max-h-72 overflow-y-auto before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-400/30">
                {getOrCreateSantriHistory(santriDetailHistory, settings.tahun_ajaran || '2026/2027').map((item, idx) => (
                  <div key={idx} className="relative group">
                    <div className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#02110C] shadow" />
                    
                    <div className="p-3 rounded-xl bg-[#02110C] border border-emerald-400/20 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-bold text-xs text-emerald-200">
                          Tahun Ajaran: {item.tahunAjaran}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.status === 'Naik Kelas'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                            : item.status === 'Lulus'
                            ? 'bg-emerald-900/60 text-emerald-200 border border-emerald-400/40'
                            : item.status === 'Tetap di Kelas'
                            ? 'bg-orange-950 text-orange-300 border border-orange-500/40'
                            : 'bg-blue-950 text-blue-300 border border-blue-500/40'
                        }`}>
                          {item.status}
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-white">
                        Jenjang / Kelas: <span className="text-emerald-300">{item.kelas}</span>
                      </div>

                      {item.keterangan && (
                        <p className="text-[11px] text-emerald-200/70">
                          {item.keterangan}
                        </p>
                      )}

                      <div className="text-[10px] text-emerald-300/60 font-mono pt-0.5">
                        Tercatat: {item.tanggalProses}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-right pt-2 border-t border-emerald-400/20">
              <button
                type="button"
                onClick={() => setSantriDetailHistory(null)}
                className="btn-pill-dark-3d px-4 py-2 rounded-xl text-xs"
              >
                Tutup Riwayat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDIT / SETTING DATA SANTRI */}
      {editingSantri && (
        <EditSantriModal
          isOpen={Boolean(editingSantri)}
          onClose={() => setEditingSantri(null)}
          santri={editingSantri}
          allSantriList={santriList}
          onSave={(updatedSantri, originalId) => {
            if (onUpdateSantriProfile) {
              onUpdateSantriProfile(updatedSantri, originalId);
            } else {
              const updated = santriList.map(s => s.id === originalId ? updatedSantri : s);
              localStorage.setItem('sim_santri', JSON.stringify(updated));
            }
          }}
          onNotify={(msg) => {
            setRealtimeAlert({
              type: 'santri',
              title: 'Edit Data Santri',
              detail: msg,
              time: new Date().toLocaleTimeString('id-ID')
            });
          }}
        />
      )}

      {/* MODAL INPUT / EDIT NILAI UJIAN */}
      {ujianModalTarget && (
        <ModalInputNilaiUjian
          isOpen={Boolean(ujianModalTarget)}
          onClose={() => setUjianModalTarget(null)}
          santri={ujianModalTarget.santri}
          type={ujianModalTarget.type}
          onSave={(updatedSantri) => {
            if (onUpdateSantriProfile) {
              onUpdateSantriProfile(updatedSantri);
            } else {
              const updated = santriList.map(s => s.id === updatedSantri.id ? updatedSantri : s);
              localStorage.setItem('sim_santri', JSON.stringify(updated));
            }
            if (onSaveUjianSantri) {
              onSaveUjianSantri({
                id: `UJN-${updatedSantri.id}-${Date.now()}`,
                idSantri: updatedSantri.id,
                namaSantri: updatedSantri.nama,
                kelas: updatedSantri.kelas,
                semester: settings.semester_aktif || 'Semester Ganjil 2026/2027',
                tanggal: updatedSantri.tanggalUjianKitab || new Date().toISOString().split('T')[0],
                nilaiKoreksianKitab: Number(updatedSantri.nilaiKoreksianKitab ?? 90),
                predikatKoreksianKitab: updatedSantri.predikatKoreksianKitab || 'Mumtaz',
                kitabKoreksian: updatedSantri.kitabKoreksian,
                nilaiMuhafadzoh: Number(updatedSantri.nilaiMuhafadzoh ?? 92),
                predikatMuhafadzoh: updatedSantri.predikatMuhafadzoh || 'Mumtaz',
                kitabMuhafadzoh: updatedSantri.kitabMuhafadzoh,
                nilaiBacaKitab: Number(updatedSantri.nilaiBacaKitab ?? 88),
                predikatBacaKitab: updatedSantri.predikatBacaKitab || 'Jayyid Jiddan',
                kitabBaca: updatedSantri.kitabBaca,
                ustadzPenguji: updatedSantri.ustadzPengujiKitab || 'Ust. Muhammad Ilyas'
              });
            }
          }}
          onNotify={(msg) => {
            setRealtimeAlert({
              type: 'santri',
              title: 'Nilai Ujian Santri',
              detail: msg,
              time: new Date().toLocaleTimeString('id-ID')
            });
          }}
        />
      )}

      {/* MODAL CETAK KARTU PESERTA UJIAN 2 SISI */}
      {showKartuUjianModalKelas !== null && (
        <KartuPesertaUjianPrintModal
          isOpen={showKartuUjianModalKelas !== null}
          onClose={() => setShowKartuUjianModalKelas(null)}
          initialKelas={showKartuUjianModalKelas}
          santriList={santriList}
          config={ujianExamConfig}
          kurikulumList={kurikulumList}
          settings={settings}
          onUpdateConfig={(nextCfg) => {
            void handleSaveUjianExamConfig(nextCfg);
          }}
        />
      )}

      {/* MODAL QR BELAKANG AMPLOP SOAL 6 KELAS */}
      {showQrAmplopModal && (
        <QrAmplopSoalModal
          isOpen={showQrAmplopModal}
          onClose={() => setShowQrAmplopModal(false)}
          config={ujianExamConfig}
          settings={settings}
          kurikulumList={kurikulumList}
        />
      )}

      {/* MODAL SCANNER QR UJIAN (KARTU PESERTA & AMPLOP SOAL) */}
      {showExamQrScannerModal && (
        <ExamQrScannerModal
          isOpen={showExamQrScannerModal}
          onClose={() => setShowExamQrScannerModal(false)}
          config={ujianExamConfig}
          settings={settings}
          santriList={santriList}
          kurikulumList={kurikulumList}
          nilaiList={nilaiList}
          onSaveBatchNilai={onSaveBatchNilai}
          onSaveNilai={onSaveNilai}
          onUpdateSantriProfile={onUpdateSantriProfile}
          onOpenAdminNilaiMatrix={(kelas, highlightMapel) => {
            setSelectedNilaiKelas(kelas);
            setHighlightedNilaiMapel(highlightMapel);
            setActiveTab('nilai');
            setShowExamQrScannerModal(false);
          }}
          onOpenOptionPanelExamMode={() => {
            setShowExamQrScannerModal(false);
            setActiveTab('pengaturan');
            setActiveControlSection('kelola_ujian_kitab');
          }}
        />
      )}
      {/* BACKDROP TUTUP RADIAL MENU SAAT TAP DI LUAR */}
      {showRadialMenu && (
        <div
          className="fixed inset-0 z-40 md:hidden bg-black/45"
          onClick={() => setShowRadialMenu(false)}
          aria-hidden="true"
        />
      )}

      {/* MOBILE BOTTOM TAB BAR KAPSUL 5 TOMBOL + FLOATING BUBBLE ACTIVE + RADIAL MENU 'SETTING' */}
      <nav
        style={{
          transitionProperty: 'transform, translate, scale, opacity',
          transitionDuration: '500ms',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform, translate, scale, opacity',
        }}
        className={`fixed bottom-3 inset-x-3 z-50 grid md:hidden grid-cols-5 items-center h-14 px-2 rounded-full bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.85),0_8px_20px_-6px_rgba(16,185,129,0.12)] mb-[env(safe-area-inset-bottom)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          (isMobileBarVisible || showRadialMenu || showMoreMenuSheet)
            ? 'translate-y-0 opacity-100 scale-100 pointer-events-auto'
            : 'translate-y-[140%] opacity-0 scale-95 pointer-events-none'
        }`}
        aria-label="Navigasi Bawah Admin"
      >
        {leftMobileTabs.map(tab => {
          const Icon = tab.id === 'dashboard' ? Home : tab.icon;
          const isActive = activeTab === tab.id && !showRadialMenu;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setShowRadialMenu(false);
                setShowMoreMenuSheet(false);
              }}
              style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
              className="group relative h-14 flex flex-col items-center justify-end pb-1 px-1 rounded-full select-none"
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 left-1/2 -translate-x-1/2 flex items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 ${
                  isActive
                    ? '-translate-y-7 w-12 h-12 bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[3px] border-[#02120D] shadow-[0_8px_20px_rgba(0,0,0,0.65)]'
                    : 'translate-y-0 w-8 h-8 text-emerald-300/90'
                }`}
              >
                <Icon className={isActive ? 'w-5 h-5 stroke-[2.4]' : 'w-4 h-4'} />
              </span>
              <span className={`text-[9.5px] sm:text-[10px] tracking-tight leading-tight truncate max-w-full ${isActive ? 'font-extrabold text-white' : 'font-semibold text-[#D1FAE5]/80'}`}>
                {tab.shortLabel}
              </span>
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full bg-emerald-300 mt-0.5 shrink-0 transition-opacity duration-200 ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}

        {/* POSISI 3 (TENGAH): TOMBOL 'SETTING' + RADIAL MENU MELAYANG */}
        <div
          className="relative h-14 flex flex-col items-center justify-end"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setShowRadialMenu(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setShowRadialMenu(false);
          }}
        >
          {/* RADIAL MENU SETENGAH LINGKARAN DI ATAS TOMBOL SETTING */}
          <div
            className={`absolute bottom-16 left-1/2 -translate-x-1/2 w-0 h-0 ${
              showRadialMenu ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            aria-hidden={!showRadialMenu}
          >
            {[
              {
                key: 'data-santri',
                label: 'Data Santri',
                icon: Users,
                x: -118,
                y: -16,
                circleClass: 'bg-gradient-to-b from-[#106B4E] to-[#084230] border-emerald-200/45 text-emerald-50 shadow-[0_6px_16px_rgba(0,0,0,0.55)]',
                onClick: () => {
                  setActiveTab('santri');
                  setShowRadialMenu(false);
                  setShowMoreMenuSheet(false);
                },
              },
              {
                key: 'data-ustadzah',
                label: 'Data Ustadzah',
                icon: Award,
                x: -86,
                y: -72,
                circleClass: 'bg-gradient-to-b from-[#106B4E] to-[#084230] border-emerald-200/45 text-emerald-50 shadow-[0_6px_16px_rgba(0,0,0,0.55)]',
                onClick: () => {
                  setActiveTab('guru');
                  setShowRadialMenu(false);
                  setShowMoreMenuSheet(false);
                },
              },
              {
                key: 'geofencing',
                label: 'Geofencing',
                icon: MapPin,
                x: -32,
                y: -106,
                circleClass: 'bg-gradient-to-b from-teal-700 to-teal-900 border-teal-200/45 text-emerald-50 shadow-[0_6px_16px_rgba(0,0,0,0.55)]',
                onClick: () => {
                  setActiveTab('pengaturan');
                  setActiveControlSection('geofencing_absensi' as any);
                  setShowRadialMenu(false);
                  setShowMoreMenuSheet(false);
                },
              },
              {
                key: 'option-panel',
                label: 'Option Panel',
                icon: Sliders,
                x: 32,
                y: -106,
                circleClass: 'bg-gradient-to-b from-[#106B4E] to-[#084230] border-emerald-200/45 text-emerald-50 shadow-[0_6px_16px_rgba(0,0,0,0.55)]',
                onClick: () => {
                  setActiveTab('pengaturan');
                  setShowRadialMenu(false);
                  setShowMoreMenuSheet(false);
                },
              },
              {
                key: 'semua-menu',
                label: 'Semua Menu',
                icon: Menu,
                x: 86,
                y: -72,
                circleClass: 'bg-gradient-to-b from-[#072E21] to-[#031811] border-emerald-300/35 text-emerald-100 shadow-[0_6px_16px_rgba(0,0,0,0.55)]',
                onClick: () => {
                  setShowRadialMenu(false);
                  setShowMoreMenuSheet(true);
                },
              },
              {
                key: 'keluar',
                label: 'Keluar',
                icon: LogOut,
                x: 118,
                y: -16,
                circleClass: 'bg-gradient-to-b from-rose-900/90 to-rose-950 border-rose-400/35 text-rose-100 shadow-[0_6px_16px_rgba(0,0,0,0.55)]',
                onClick: () => {
                  setShowRadialMenu(false);
                  onLogout();
                },
              },
            ].map((item, idx) => {
              const RIcon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  style={{
                    touchAction: 'manipulation',
                    WebkitTapHighlightColor: 'transparent',
                    transitionDelay: showRadialMenu ? `${idx * 40}ms` : `${(5 - idx) * 20}ms`,
                    transform: showRadialMenu
                      ? `translate(calc(-50% + ${item.x}px), calc(-50% + ${item.y}px)) scale(1)`
                      : 'translate(-50%, -50%) scale(0)',
                  }}
                  className={`mobile-radial-item absolute left-0 top-0 flex flex-col items-center gap-1 ${
                    showRadialMenu ? 'opacity-100' : 'opacity-0'
                  }`}
                  aria-label={item.label}
                >
                  <span
                    className={`w-11 h-11 rounded-full border flex items-center justify-center ${
                      showRadialMenu ? 'radial-float-bubble' : ''
                    } ${item.circleClass}`}
                    style={showRadialMenu ? { animationDelay: `${idx * 180}ms` } : undefined}
                  >
                    <RIcon className="w-5 h-5" />
                  </span>
                  <span className="text-[9px] font-bold text-white bg-[#031811] border border-emerald-300/30 px-1.5 py-0.5 rounded-md whitespace-nowrap shadow">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowRadialMenu(prev => !prev)}
            style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
            className="relative w-full h-14 flex items-center justify-center rounded-full select-none"
            aria-expanded={showRadialMenu}
            aria-label="Setting"
          >
            <span
              aria-hidden="true"
              className={`flex items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] w-14 h-14 bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[3px] border-[#02120D] ring-4 ring-[#042218] ${
                showRadialMenu || isMoreTabActive
                  ? '-translate-y-6 scale-105 shadow-[0_10px_28px_rgba(0,0,0,0.75),0_0_18px_rgba(16,185,129,0.45)]'
                  : '-translate-y-4 scale-100 shadow-[0_8px_22px_rgba(0,0,0,0.65),0_0_14px_rgba(16,185,129,0.3)]'
              }`}
            >
              {showRadialMenu ? (
                <X className="w-6 h-6 stroke-[2.7]" />
              ) : (
                <Settings className="w-6 h-6 stroke-[2.3]" />
              )}
            </span>
          </button>
        </div>

        {rightMobileTabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id && !showRadialMenu;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setShowRadialMenu(false);
                setShowMoreMenuSheet(false);
              }}
              style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
              className="group relative h-14 flex flex-col items-center justify-end pb-1 px-1 rounded-full select-none"
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 left-1/2 -translate-x-1/2 flex items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 ${
                  isActive
                    ? '-translate-y-7 w-12 h-12 bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[3px] border-[#02120D] shadow-[0_8px_20px_rgba(0,0,0,0.65)]'
                    : 'translate-y-0 w-8 h-8 text-emerald-300/90'
                }`}
              >
                <Icon className={isActive ? 'w-5 h-5 stroke-[2.4]' : 'w-4 h-4'} />
              </span>
              <span className={`text-[10px] leading-tight truncate max-w-full ${isActive ? 'font-extrabold text-white' : 'font-semibold text-[#D1FAE5]/80'}`}>
                {tab.shortLabel}
              </span>
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full bg-emerald-300 mt-0.5 shrink-0 transition-opacity duration-200 ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* BOTTOM SHEET LACI MENU LAINNYA (HP Android & iOS) */}
      {showMoreMenuSheet && (
        <div
          className="fixed inset-0 z-50 md:hidden bottom-sheet-backdrop bg-black/75 flex flex-col justify-end"
          onClick={() => setShowMoreMenuSheet(false)}
        >
          <div
            className="w-full bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 rounded-t-3xl px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] max-h-[82vh] overflow-y-auto shadow-[0_-12px_32px_rgba(0,0,0,0.8)] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-emerald-400/20 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-emerald-400" />
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                    Menu Lainnya Admin
                  </h3>
                  <p className="text-[10px] text-emerald-300/80">
                    Pilih modul manajemen & pengaturan madrasah
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMoreMenuSheet(false)}
                style={{ touchAction: 'manipulation' }}
                className="btn-pill-dark-3d min-w-[38px] min-h-[38px] !p-0 rounded-xl flex items-center justify-center"
                aria-label="Tutup Menu Lainnya"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {moreMobileTabs.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id || (tab.id === 'ujian-muhafadzoh' && activeTab === 'ujian-kitab');
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setShowMoreMenuSheet(false);
                    }}
                    style={{ touchAction: 'manipulation' }}
                    className={`min-h-[52px] px-3 py-2.5 rounded-2xl text-left flex items-center justify-between gap-2 select-none transition-[transform,colors] duration-150 ${
                      isActive
                        ? 'btn-pill-gold-3d'
                        : 'btn-pill-dark-3d'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-100' : 'text-emerald-300'}`} />
                      <span className="text-[11px] leading-tight line-clamp-2">{tab.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-400/20">
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenuSheet(false);
                  setShowResetConfirmModal(true);
                }}
                style={{ touchAction: 'manipulation' }}
                className="btn-luxury-danger min-h-[46px] rounded-xl text-xs flex items-center justify-center gap-1.5 select-none"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Rekapan (0)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenuSheet(false);
                  onLogout();
                }}
                style={{ touchAction: 'manipulation' }}
                className="btn-luxury-danger min-h-[46px] rounded-xl text-xs flex items-center justify-center gap-1.5 select-none"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar Admin</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI EXPORT WORD (.DOC) & OTOMATIS BERSIHKAN DATABASE SUPABASE */}
      <ExportWordCleanupModal
        isOpen={wordCleanupModalState.isOpen}
        onClose={() => setWordCleanupModalState((prev) => ({ ...prev, isOpen: false }))}
        targetType={wordCleanupModalState.targetType}
        initialScope={wordCleanupModalState.initialScope}
        allRecords={wordCleanupModalState.targetType === 'santri' ? combinedSantriLog : combinedGuruLog}
        classList={classList}
        santriList={santriList}
        guruList={guruList}
        bobotNilaiTelatGuru={bobotNilaiTelatGuru}
        defaultMonthLabel={
          wordCleanupModalState.targetType === 'santri' ? selectedBulanSantri : selectedBulanGuru
        }
        defaultClassFilter={wordCleanupModalState.defaultClassFilter || 'SEMUA'}
        onExecuteCleanup={handleExecuteWordExportCleanup}
        onSuccessNotify={(payload) => {
          setExportCleanupToast(payload);
          setTimeout(() => {
            setExportCleanupToast((curr) =>
              curr && curr.fileName === payload.fileName ? null : curr
            );
          }, 9000);
        }}
      />

      {/* MODAL TERISOLASI 1: EXPORT WORD REKAP 30 HARI USTADZ/USTADZAH & RESET */}
      <GuruRekap30HariWordModal
        isOpen={showGuruRekap30Modal}
        onClose={() => setShowGuruRekap30Modal(false)}
        periodeBulan={selectedBulanGuru}
        rows={guruRekap30HariRows}
        onConfirmExecute={handleExecuteGuruRekap30HariReset}
      />

      {/* MODAL TERISOLASI 2: EXPORT WORD LOG AKTIVITAS ABSENSI USTADZ/USTADZAH TERKINI & BERSIHKAN */}
      <GuruLogAktivitasWordModal
        isOpen={guruLogAktivitasModalState.isOpen}
        onClose={() => setGuruLogAktivitasModalState((prev) => ({ ...prev, isOpen: false }))}
        logs={guruLogAktivitasModalState.logs}
        filterLabel={guruLogAktivitasModalState.filterLabel}
        onConfirmExecute={handleExecuteGuruLogAktivitasClear}
      />

      {/* NOTIFIKASI SUKSES EXPORT WORD & PEMBERSIHAN SUPABASE */}
      <ExportCleanupToast
        result={exportCleanupToast}
        onDismiss={() => setExportCleanupToast(null)}
      />
    </div>
  );
};