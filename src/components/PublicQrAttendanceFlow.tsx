import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Crosshair,
  FileText,
  Loader2,
  Lock,
  MapPin,
  QrCode,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Upload,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  AbsensiGuruRecord,
  AbsensiSantriRecord,
  AppSettings,
  BacaKitabRecord,
  GuruPengajar,
  IzinMengajarRequest,
  JadwalPelajaran,
  KelasMadrasah,
  KoreksianKitabRecord,
  KoreksianStatus,
  KurikulumKitabRecord,
  MuhafadzohSemesterRecord,
  NilaiUjianRecord,
  Santri,
  UjianExamGlobalConfig,
} from '../types';
import { resolveLogos } from '../brand';
import {
  loadMasterDataFromFirestore,
  saveMasterDataToFirestore,
  subscribeMasterDataFromFirestore,
} from '../firebase';
import { DEFAULT_GEOFENCE_ZONE, GeofenceCheckResult, validateGeofence } from '../lib/geofencing';
import {
  buildQrTeacherAttendanceRecord,
  createDefaultHadirsForClass,
  decodeClassQrPayload,
  isAliyahClass,
  QrScheduleResolution,
  resolveActiveQrSchedule,
  resolveApprovedIzinForSchedule,
  resolveQrLessonSlot,
} from '../lib/qrAttendanceService';
import {
  createDefaultUjianConfig,
  decodeEnvelopeQrPayload,
  decodeSantriExamQrPayload,
  getBacaKitabRuleForKelas,
  getCurrentIndonesianExamDay,
  getJadwalUjianForKelas,
  getTargetForKelas,
  mergeUjianConfigWithDefaults,
} from '../lib/ujianExamHelpers';
import { getServerTime } from '../serverTime';

interface PublicQrAttendanceFlowProps {
  settings: AppSettings;
  santriList: Santri[];
  jadwalList: JadwalPelajaran[];
  guruList: GuruPengajar[];
  kurikulumList?: KurikulumKitabRecord[];
  nilaiList?: NilaiUjianRecord[];
  izinList?: IzinMengajarRequest[];
  defaultPengurusNama?: string;
  onSaveAbsensiGuru: (records: AbsensiGuruRecord[]) => Promise<void> | void;
  onSaveAbsensiSantri: (records: AbsensiSantriRecord[]) => Promise<void> | void;
  onSaveNilai?: (record: NilaiUjianRecord) => void;
  onSaveBatchNilai?: (records: NilaiUjianRecord[]) => void;
  onUpdateSantriProfile?: (updated: Santri) => void;
  onClose: () => void;
}

type FlowStage =
  | 'scan'
  | 'verifying'
  | 'geo_rejected'
  | 'qr_outside_hours'
  | 'qr_invalid'
  | 'exam_locked'
  | 'select_schedule'
  | 'santri_attendance'
  | 'santri_exam_grading'
  | 'envelope_exam_grading'
  | 'done';

type SantriAttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpha';

const CAMERA_MOUNT_ID = 'qr-kelas-reader-container';
const FILE_SCAN_MOUNT_ID = 'qr-kelas-file-scanner-hidden';

const SantriPhotoAvatar: React.FC<{ santri: Santri }> = ({ santri }) => {
  const [imgError, setImgError] = useState(false);
  const rawFoto = (
    santri.foto ||
    (santri as unknown as { foto_url?: string }).foto_url ||
    santri.fotoThumbnail ||
    ''
  ).trim();
  const initials = (santri.nama || 'S')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'S';

  if (!rawFoto || imgError) {
    return (
      <div
        aria-hidden="true"
        className="w-10 h-10 rounded-xl border border-emerald-400/40 bg-emerald-950/90 flex items-center justify-center text-xs font-black text-emerald-200 shrink-0 select-none"
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={rawFoto}
      alt={santri.nama}
      onError={() => setImgError(true)}
      className="w-10 h-10 rounded-xl object-cover border border-emerald-400/40 shrink-0 bg-[#041D15]"
    />
  );
};

export const PublicQrAttendanceFlow: React.FC<PublicQrAttendanceFlowProps> = ({
  settings,
  santriList,
  jadwalList,
  guruList,
  kurikulumList = [],
  nilaiList = [],
  izinList = [],
  defaultPengurusNama = '',
  onSaveAbsensiGuru,
  onSaveAbsensiSantri,
  onSaveNilai,
  onSaveBatchNilai,
  onUpdateSantriProfile,
  onClose,
}) => {
  const [stage, setStage] = useState<FlowStage>('scan');
  const [nowClock, setNowClock] = useState<Date>(() => getServerTime());

  // Kamera QR state
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isHandlingScanRef = useRef<boolean>(false);
  const [cameraStatus, setCameraStatus] = useState<'starting' | 'active' | 'error'>('starting');
  const [cameraError, setCameraError] = useState<string>('');
  const [cameraRestartTick, setCameraRestartTick] = useState<number>(0);

  // GPS & Geofencing state
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number; accuracy: number; capturedAt: number } | null>(null);
  const [gpsError, setGpsError] = useState<string>('');
  const [geoCheck, setGeoCheck] = useState<GeofenceCheckResult | null>(null);
  const [lastDecodedRaw, setLastDecodedRaw] = useState<string>('');
  const [manualQrInput, setManualQrInput] = useState<string>('');

  // Schedule & Attendance state
  const [scannedKelas, setScannedKelas] = useState<KelasMadrasah | null>(null);
  const [resolution, setResolution] = useState<QrScheduleResolution | null>(null);
  const [recordedTeacher, setRecordedTeacher] = useState<AbsensiGuruRecord | null>(null);
  const [selectedScheduleIdx, setSelectedScheduleIdx] = useState<number>(0);
  const [manualJamKe, setManualJamKe] = useState<1 | 2>(1);
  const [manualTeacherName, setManualTeacherName] = useState<string>('');
  const [manualMapel, setManualMapel] = useState<string>('');
  const [attendanceRoleMode, setAttendanceRoleMode] = useState<'Asli' | 'Badal'>('Asli');
  const [badalTeacherName, setBadalTeacherName] = useState<string>(defaultPengurusNama || '');
  const [badalFormError, setBadalFormError] = useState<string>('');

  // Santri class attendance state
  const [santriRecords, setSantriRecords] = useState<AbsensiSantriRecord[]>([]);
  const [santriSearch, setSantriSearch] = useState<string>('');
  const [isSavingSantri, setIsSavingSantri] = useState<boolean>(false);

  // Smart Exam Config & Grading States (Kartu Ujian & Amplop Soal)
  const [ujianConfig, setUjianConfig] = useState<UjianExamGlobalConfig>(() =>
    createDefaultUjianConfig(kurikulumList)
  );
  const [examNotice, setExamNotice] = useState<string | null>(null);
  const [examSaving, setExamSaving] = useState<boolean>(false);
  const [lockedQrLabel, setLockedQrLabel] = useState<string>('');

  // Tipe 2: Kartu Peserta Ujian Santri
  const [scannedExamSantri, setScannedExamSantri] = useState<Santri | null>(null);
  const [activeOralTab, setActiveOralTab] = useState<'muhafadzoh' | 'baca' | 'koreksian'>('muhafadzoh');
  const [cardMuhafadzohStatus, setCardMuhafadzohStatus] = useState<'JAYYID' | 'RODI'>('JAYYID');
  const [cardBacaNilai, setCardBacaNilai] = useState<number>(88);
  const [cardKoreksianStatus, setCardKoreksianStatus] = useState<KoreksianStatus>('Tam');

  // Tipe 3: QR Belakang Amplop Soal
  const [envelopeKelas, setEnvelopeKelas] = useState<string>('1 TSANAWIYAH');
  const [envelopeMapel, setEnvelopeMapel] = useState<string>('');
  const [envelopeSemester, setEnvelopeSemester] = useState<string>(
    settings.semester_aktif?.toLowerCase().includes('2') || settings.semester_aktif?.toLowerCase().includes('genap')
      ? 'Semester 2'
      : 'Semester 1'
  );
  const [envelopeScores, setEnvelopeScores] = useState<Record<string, string>>({});
  const [envelopeSearch, setEnvelopeSearch] = useState<string>('');

  const logos = resolveLogos(settings);
  const logoSrc = logos.pondok || logos.madrasah;
  const geoEnabled = settings.geofencing_enabled !== false;
  const isModeUjianAktif = ujianConfig.modeUjianAktif !== false && settings.mode_ujian_aktif !== false;

  // Muat & subscribe real-time 'ujian_config' dari Supabase agar status ON/OFF selalu sinkron
  useEffect(() => {
    let active = true;
    loadMasterDataFromFirestore<Partial<UjianExamGlobalConfig>>('ujian_config')
      .then((loaded) => {
        if (!active || !loaded) return;
        setUjianConfig(mergeUjianConfigWithDefaults(loaded, kurikulumList));
      })
      .catch(() => {});

    const unsub = subscribeMasterDataFromFirestore<Partial<UjianExamGlobalConfig>>('ujian_config', (loaded) => {
      if (!active || !loaded) return;
      setUjianConfig(mergeUjianConfigWithDefaults(loaded, kurikulumList));
    });

    return () => {
      active = false;
      unsub();
    };
  }, [kurikulumList]);

  // Update clock tiap 15 detik agar sinkron real-time dengan Jam 1 & Jam 2
  useEffect(() => {
    const t = window.setInterval(() => {
      setNowClock(getServerTime());
    }, 15000);
    return () => window.clearInterval(t);
  }, []);

  const liveSlot = useMemo(() => resolveQrLessonSlot(settings, nowClock), [settings, nowClock]);

  const stopCameraSafely = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
    } catch {
      // Abaikan error stop jika kamera sudah berhenti
    }
    try {
      await Promise.resolve(instance.clear());
    } catch {
      // Abaikan error clear DOM
    }
  }, []);

  const readCurrentGps = useCallback((): Promise<{ lat: number; lng: number; accuracy: number }> => {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new Error('Perangkat atau browser ini tidak mendukung GPS Geolocation.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          };
          setGpsCoords({ ...coords, capturedAt: Date.now() });
          setGpsError('');
          resolve(coords);
        },
        (err) => {
          const msg =
            err.code === 1
              ? 'Izin lokasi GPS ditolak. Aktifkan izin lokasi browser lalu coba lagi.'
              : err.code === 3
              ? 'Sinyal GPS timeout. Pastikan GPS HP aktif di area terbuka lalu coba lagi.'
              : `Gagal membaca koordinat GPS (${err.message}).`;
          setGpsError(msg);
          reject(new Error(msg));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
      );
    });
  }, []);

  // Pra-muat GPS saat membuka layar scan
  useEffect(() => {
    if (geoEnabled && stage === 'scan') {
      readCurrentGps().catch(() => {});
    }
  }, [geoEnabled, stage, readCurrentGps]);

  const runGeofenceAndScheduleCheck = useCallback(
    async (kelas: KelasMadrasah, forceFreshGps = false) => {
      setStage('verifying');
      setScannedKelas(kelas);

      let lat: number | null = gpsCoords?.lat ?? null;
      let lng: number | null = gpsCoords?.lng ?? null;
      let acc: number | null = gpsCoords?.accuracy ?? null;

      if (geoEnabled) {
        const isStale = !gpsCoords || forceFreshGps || Date.now() - gpsCoords.capturedAt > 20000;
        if (isStale) {
          try {
            const fresh = await readCurrentGps();
            lat = fresh.lat;
            lng = fresh.lng;
            acc = fresh.accuracy;
          } catch {
            // Biarkan validateGeofence menangani koordinat kosong / error GPS
          }
        }
      }

      const check = validateGeofence(lat, lng, acc, {
        enabled: settings.geofencing_enabled,
        zoneName: settings.geofencing_zone_name || DEFAULT_GEOFENCE_ZONE.zoneName,
        latitude: settings.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude,
        longitude: settings.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude,
        radiusMeters: settings.geofencing_radius_meters ?? DEFAULT_GEOFENCE_ZONE.radiusMeters,
        maxGpsAccuracy: settings.geofencing_max_gps_accuracy ?? DEFAULT_GEOFENCE_ZONE.maxGpsAccuracy,
      });
      setGeoCheck(check);

      if (!check.isValid) {
        setStage('geo_rejected');
        return;
      }

      // Validasi Jam Pelajaran 1 / 2 Tsanawiyah vs Aliyah + Pencocokan Jadwal Kelas di Supabase
      const res = resolveActiveQrSchedule({
        kelas,
        jadwalList,
        santriList,
        settings,
        now: getServerTime(),
      });
      setResolution(res);

      // Di luar batas jam scan resmi untuk jenjang kelas tersebut -> Kunci / Nonaktif (kecuali Mode Testing)
      if (!res.slot.isActive && !settings.bypass_jam_presensi_testing) {
        setStage('qr_outside_hours');
        return;
      }

      // Selalu arahkan ke konfirmasi jadwal agar pengajar memilih Pengampu Asli vs Badal (Pengganti)
      const candidatePool =
        res.exactMatches.length > 0
          ? res.exactMatches
          : res.todayClassSchedules.length > 0
          ? res.todayClassSchedules
          : res.allClassSchedules;

      setSelectedScheduleIdx(0);
      setManualJamKe(res.slot.activeJamKe || (Number(candidatePool[0]?.jamKe) === 2 ? 2 : 1));
      setManualTeacherName(candidatePool[0]?.nama || guruList[0]?.nama || '');
      setManualMapel(candidatePool[0]?.mapel || '');
      setAttendanceRoleMode('Asli');
      setBadalTeacherName(defaultPengurusNama || '');
      setBadalFormError('');
      setStage('select_schedule');
    },
    [gpsCoords, geoEnabled, readCurrentGps, settings, jadwalList, santriList, guruList, defaultPengurusNama]
  );

  const envelopeSubjects = useMemo(() => {
    const sched = getJadwalUjianForKelas(ujianConfig, envelopeKelas, kurikulumList);
    const list: string[] = [];
    if (envelopeMapel.trim()) list.push(envelopeMapel.trim());
    sched.jadwalTulis.forEach((slot) => {
      if (slot.jam1Mapel.trim()) list.push(slot.jam1Mapel.trim());
      if (slot.jam2Mapel.trim()) list.push(slot.jam2Mapel.trim());
    });
    kurikulumList
      .filter((k) => k.kelas.trim().toUpperCase() === envelopeKelas.trim().toUpperCase())
      .forEach((k) => {
        if (k.mapel.trim()) list.push(k.mapel.trim());
      });
    return Array.from(new Set(list));
  }, [ujianConfig, envelopeKelas, envelopeMapel, kurikulumList]);

  const envelopeClassSantri = useMemo(() => {
    const norm = envelopeKelas.trim().toUpperCase();
    return santriList.filter((s) => {
      if ((s.kelas || '').trim().toUpperCase() !== norm) return false;
      if (envelopeSearch.trim()) {
        const q = envelopeSearch.toLowerCase();
        return s.nama.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
      }
      return true;
    });
  }, [santriList, envelopeKelas, envelopeSearch]);

  useEffect(() => {
    if (stage !== 'envelope_exam_grading' || !envelopeMapel) return;
    const draft: Record<string, string> = {};
    const targetNorm = envelopeKelas.trim().toUpperCase();
    santriList
      .filter((s) => (s.kelas || '').trim().toUpperCase() === targetNorm)
      .forEach((s) => {
        const existing = nilaiList.find(
          (n) =>
            n.idSantri === s.id &&
            n.pelajaran.trim().toLowerCase() === envelopeMapel.trim().toLowerCase() &&
            n.semester.toLowerCase().includes(envelopeSemester.toLowerCase().includes('2') ? '2' : '1')
        );
        draft[s.id] = existing !== undefined ? String(existing.nilai) : '';
      });
    setEnvelopeScores(draft);
  }, [stage, envelopeKelas, envelopeMapel, envelopeSemester, santriList, nilaiList]);

  const openExamSantriCard = useCallback((santri: Santri) => {
    setScannedExamSantri(santri);
    setActiveOralTab('muhafadzoh');
    setCardMuhafadzohStatus(santri.kategoriMhf === 'RODI' ? 'RODI' : 'JAYYID');
    setCardBacaNilai(Number(santri.nilaiBacaKitab ?? 88));
    const isNaqish =
      (santri.predikatKoreksianKitab || '').toLowerCase().includes('naqish') ||
      (santri.predikatKoreksianKitab || '').toLowerCase().includes('naqis') ||
      Number(santri.nilaiKoreksianKitab ?? 90) < 70;
    setCardKoreksianStatus(isNaqish ? 'Naqish' : 'Tam');
    setExamNotice(null);
    setStage('santri_exam_grading');
  }, []);

  const openEnvelopeExamGrading = useCallback(
    (kelas: string, mapelOverride?: string | null) => {
      const sched = getJadwalUjianForKelas(ujianConfig, kelas, kurikulumList);
      const todayIndo = getCurrentIndonesianExamDay(getServerTime());
      const todayRow = sched.jadwalTulis.find((r) => r.hari === todayIndo) || sched.jadwalTulis[0];
      const serverNow = getServerTime();
      const totalMins = serverNow.getHours() * 60 + serverNow.getMinutes();
      const autoMapel =
        totalMins >= 16 * 60 + 30 ? todayRow?.jam2Mapel || todayRow?.jam1Mapel : todayRow?.jam1Mapel;

      setEnvelopeKelas(kelas);
      setEnvelopeMapel((mapelOverride && mapelOverride.trim()) || autoMapel || 'Nahwu');
      setEnvelopeSearch('');
      setExamNotice(null);
      setStage('envelope_exam_grading');
    },
    [ujianConfig, kurikulumList]
  );

  const handleDecodedQrText = useCallback(
    async (decodedText: string) => {
      if (isHandlingScanRef.current) return;
      isHandlingScanRef.current = true;
      setLastDecodedRaw(decodedText);

      // Matikan kamera secepatnya agar perangkat mobile ringan dan tidak memicu scan ganda
      await stopCameraSafely();

      // TIPE 1: QR Dinding Kelas (KELAS-...) -> Tetap aktif kapan pun (meski Mode Ujian OFF)
      const parsedKelas = decodeClassQrPayload(decodedText);
      if (parsedKelas.valid && parsedKelas.kelas) {
        await runGeofenceAndScheduleCheck(parsedKelas.kelas, true);
        isHandlingScanRef.current = false;
        return;
      }

      // Cek Mode Ujian Real-Time untuk Tipe 2 & Tipe 3
      let modeUjianActiveLive = isModeUjianAktif;
      try {
        const latestUjianCfg = await loadMasterDataFromFirestore<Partial<UjianExamGlobalConfig>>('ujian_config');
        if (latestUjianCfg) {
          const merged = mergeUjianConfigWithDefaults(latestUjianCfg, kurikulumList);
          setUjianConfig(merged);
          modeUjianActiveLive = merged.modeUjianAktif !== false && settings.mode_ujian_aktif !== false;
        }
      } catch {
        // fallback ke state lokal jika offline sesaat
      }

      // TIPE 2: QR Kartu Peserta Ujian Santri (SANTRI-[ID])
      const parsedSantriCard = decodeSantriExamQrPayload(decodedText);
      if (parsedSantriCard.valid && parsedSantriCard.santriId) {
        if (!modeUjianActiveLive) {
          setLockedQrLabel('QR Kartu Peserta Ujian Santri');
          setStage('exam_locked');
          isHandlingScanRef.current = false;
          return;
        }
        const target = santriList.find(
          (s) => s.id.trim().toUpperCase() === parsedSantriCard.santriId!.trim().toUpperCase()
        );
        if (target) {
          openExamSantriCard(target);
        } else {
          setStage('qr_invalid');
        }
        isHandlingScanRef.current = false;
        return;
      }

      // TIPE 3: QR Belakang Amplop Soal (AMPLOP|[KELAS]|[MAPEL] atau format lama AMPLOP-UJIAN-...)
      const parsedEnvelope = decodeEnvelopeQrPayload(decodedText);
      if (parsedEnvelope.valid && parsedEnvelope.kelas) {
        if (!modeUjianActiveLive) {
          setLockedQrLabel('QR Belakang Amplop Soal Ujian');
          setStage('exam_locked');
          isHandlingScanRef.current = false;
          return;
        }
        openEnvelopeExamGrading(parsedEnvelope.kelas, parsedEnvelope.mapel);
        isHandlingScanRef.current = false;
        return;
      }

      setStage('qr_invalid');
      isHandlingScanRef.current = false;
    },
    [
      stopCameraSafely,
      runGeofenceAndScheduleCheck,
      isModeUjianAktif,
      kurikulumList,
      settings.mode_ujian_aktif,
      santriList,
      openExamSantriCard,
      openEnvelopeExamGrading,
    ]
  );

  const handleSaveExamSantriScores = async (scanNextAfterSave: boolean) => {
    if (!scannedExamSantri) return;
    setExamSaving(true);
    try {
      const tahun = scannedExamSantri.tahunAjaranAktif || scannedExamSantri.tahunAjaran || '2026/2027';
      const targetCfg = getTargetForKelas(ujianConfig, scannedExamSantri.kelas);
      const bacaRule = getBacaKitabRuleForKelas(ujianConfig, scannedExamSantri.kelas);
      const isJayyid = cardMuhafadzohStatus === 'JAYYID';
      const mhfScore = isJayyid ? 100 : 40;
      const koreksianScore = cardKoreksianStatus === 'Tam' ? 90 : 50;

      const existingMhf =
        (await loadMasterDataFromFirestore<MuhafadzohSemesterRecord[]>('ujian_muhafadzoh_records')) || [];
      const newMhf: MuhafadzohSemesterRecord = {
        id: `${scannedExamSantri.id}__${tahun}`,
        idSantri: scannedExamSantri.id,
        namaSantri: scannedExamSantri.nama,
        kelas: scannedExamSantri.kelas,
        tahunAjaran: tahun,
        hafalanGanjil: isJayyid ? targetCfg.targetGanjil : 0,
        hafalanGenap: isJayyid ? targetCfg.targetGenap : 0,
        statusGanjil: cardMuhafadzohStatus,
        statusGenap: cardMuhafadzohStatus,
        updatedAt: new Date().toISOString(),
      };
      await saveMasterDataToFirestore('ujian_muhafadzoh_records', [
        newMhf,
        ...existingMhf.filter((r) => !(r.idSantri === scannedExamSantri.id && r.tahunAjaran === tahun)),
      ]);

      const existingBk =
        (await loadMasterDataFromFirestore<BacaKitabRecord[]>('ujian_baca_kitab_records')) || [];
      const bkPredikat =
        cardBacaNilai >= 90
          ? 'Mumtaz (Fashih & Paham Tarkib)'
          : cardBacaNilai >= bacaRule.nilaiRataRataMinimal
          ? 'Jayyid (Memenuhi Standar)'
          : 'Di Bawah Rata-Rata (Wajib Takziran)';
      const newBk: BacaKitabRecord = {
        id: `${scannedExamSantri.id}__${tahun}`,
        idSantri: scannedExamSantri.id,
        namaSantri: scannedExamSantri.nama,
        kelas: scannedExamSantri.kelas,
        tahunAjaran: tahun,
        kitab: scannedExamSantri.kitabBaca || bacaRule.kitabStandar,
        nilai: cardBacaNilai,
        predikat: bkPredikat,
        tanggal: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString(),
      };
      await saveMasterDataToFirestore('ujian_baca_kitab_records', [
        newBk,
        ...existingBk.filter((r) => !(r.idSantri === scannedExamSantri.id && r.tahunAjaran === tahun)),
      ]);

      const existingKor =
        (await loadMasterDataFromFirestore<KoreksianKitabRecord[]>('ujian_koreksian_records')) || [];
      const newKor: KoreksianKitabRecord = {
        id: `${scannedExamSantri.id}__${tahun}`,
        idSantri: scannedExamSantri.id,
        namaSantri: scannedExamSantri.nama,
        kelas: scannedExamSantri.kelas,
        tahunAjaran: tahun,
        kitab: scannedExamSantri.kitabKoreksian || 'Kitab Kurikulum Kelas',
        statusKoreksian: cardKoreksianStatus,
        nilaiAngka: koreksianScore,
        tanggal: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString(),
      };
      await saveMasterDataToFirestore('ujian_koreksian_records', [
        newKor,
        ...existingKor.filter((r) => !(r.idSantri === scannedExamSantri.id && r.tahunAjaran === tahun)),
      ]);

      if (onUpdateSantriProfile) {
        onUpdateSantriProfile({
          ...scannedExamSantri,
          kategoriMhf: cardMuhafadzohStatus,
          nilaiMuhafadzoh: mhfScore,
          predikatMuhafadzoh: isJayyid ? 'Jayyid (Lulus)' : 'Rodi (Perlu Mengulang)',
          nilaiBacaKitab: cardBacaNilai,
          predikatBacaKitab: bkPredikat,
          nilaiKoreksianKitab: koreksianScore,
          predikatKoreksianKitab:
            cardKoreksianStatus === 'Tam' ? 'Tam (90 - Makna Komplit)' : 'Naqis Her (50 - Makna Kurang)',
          tanggalUjianKitab: new Date().toISOString().slice(0, 10),
        });
      }

      const savedMsg = `Nilai ${scannedExamSantri.nama} (Muhafadzoh ${cardMuhafadzohStatus}, Baca Kitab ${cardBacaNilai}, Koreksian ${cardKoreksianStatus} ${koreksianScore}) tersimpan ke Supabase.`;
      setExamNotice(savedMsg);

      if (scanNextAfterSave) {
        setScannedExamSantri(null);
        setStage('scan');
      }
    } finally {
      setExamSaving(false);
    }
  };

  const handleSaveEnvelopeExamScores = () => {
    const norm = envelopeKelas.trim().toUpperCase();
    const records: NilaiUjianRecord[] = [];
    santriList
      .filter((s) => (s.kelas || '').trim().toUpperCase() === norm)
      .forEach((s) => {
        const raw = envelopeScores[s.id];
        if (raw === undefined || raw === '') return;
        const val = Math.max(0, Math.min(100, Number(raw)));
        if (isNaN(val)) return;
        records.push({
          idSantri: s.id,
          nama: s.nama,
          kelas: s.kelas,
          pelajaran: envelopeMapel,
          nilai: val,
          semester: envelopeSemester,
        });
      });

    if (records.length === 0) {
      setExamNotice('Isi minimal satu nilai santri sebelum menyimpan.');
      return;
    }

    if (onSaveBatchNilai) {
      onSaveBatchNilai(records);
    } else if (onSaveNilai) {
      records.forEach((r) => onSaveNilai(r));
    }

    setExamNotice(`Berhasil menyimpan ${records.length} nilai ${envelopeMapel} (${envelopeKelas}) ke Supabase!`);
  };

  // Inisialisasi & Cleanup Kamera Html5Qrcode saat stage === 'scan'
  useEffect(() => {
    if (stage !== 'scan') {
      stopCameraSafely();
      return;
    }

    let cancelled = false;
    isHandlingScanRef.current = false;
    setCameraStatus('starting');
    setCameraError('');

    const startScanner = async () => {
      try {
        const container = document.getElementById(CAMERA_MOUNT_ID);
        if (!container || cancelled) return;

        const scanner = new Html5Qrcode(CAMERA_MOUNT_ID);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 230, height: 230 },
            aspectRatio: 1,
          },
          (decodedText) => {
            handleDecodedQrText(decodedText);
          },
          () => {
            // Frame gagal decode diabaikan
          }
        );

        if (cancelled) {
          await stopCameraSafely();
          return;
        }
        setCameraStatus('active');
      } catch (err: any) {
        if (!cancelled) {
          setCameraStatus('error');
          setCameraError(
            err?.message ||
              'Tidak dapat mengakses kamera perangkat. Pastikan izin kamera diizinkan atau gunakan unggah gambar QR.'
          );
        }
      }
    };

    const timer = window.setTimeout(startScanner, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      stopCameraSafely();
    };
  }, [stage, cameraRestartTick, handleDecodedQrText, stopCameraSafely]);

  const handleQrFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    await stopCameraSafely();
    try {
      const fileScanner = new Html5Qrcode(FILE_SCAN_MOUNT_ID);
      const decodedText = await fileScanner.scanFile(file, false);
      await Promise.resolve(fileScanner.clear()).catch(() => {});
      await handleDecodedQrText(decodedText);
    } catch {
      setLastDecodedRaw(file.name);
      setStage('qr_invalid');
    }
  };

  const handleConfirmScheduleAndOpenSantri = async () => {
    if (!scannedKelas || !resolution) return;

    if (attendanceRoleMode === 'Badal' && !badalTeacherName.trim()) {
      setBadalFormError('Masukkan Nama Guru Badal (Pengganti) terlebih dahulu.');
      return;
    }
    setBadalFormError('');

    const candidatePool =
      resolution.exactMatches.length > 0
        ? resolution.exactMatches
        : resolution.todayClassSchedules.length > 0
        ? resolution.todayClassSchedules
        : resolution.allClassSchedules;

    const picked = candidatePool[selectedScheduleIdx] || null;
    const teacherRec = buildQrTeacherAttendanceRecord({
      kelas: scannedKelas,
      slot: resolution.slot,
      schedule: picked,
      manualNama: manualTeacherName || picked?.nama,
      manualMapel: manualMapel || picked?.mapel,
      jamKeOverride: manualJamKe,
      roleMode: attendanceRoleMode,
      badalNama: badalTeacherName,
      geoCheck,
      userLat: gpsCoords?.lat ?? null,
      userLng: gpsCoords?.lng ?? null,
    });

    const recordsToSave: AbsensiGuruRecord[] = [teacherRec];

    // Jika Badal, JANGAN otomatis menandai pengampu asli sebagai Alpha!
    // Cek hanya jika pengampu asli memiliki pengajuan Izin/Sakit yang disetujui Admin pada jadwal ini.
    if (attendanceRoleMode === 'Badal' && teacherRec.ustadzTerjadwalNama) {
      const approvedIzin = resolveApprovedIzinForSchedule({
        izinList,
        tanggal: resolution.slot.todayIso,
        teacherName: teacherRec.ustadzTerjadwalNama,
        kelas: scannedKelas,
        jamKe: teacherRec.jamKe,
      });

      if (approvedIzin) {
        const asliRecId = `QR-IZIN-${resolution.slot.todayIso}-${scannedKelas.replace(/\s+/g, '')}-J${teacherRec.jamKe}-${Date.now()}`;
        recordsToSave.push({
          id: asliRecId,
          recordId: asliRecId,
          absensiId: asliRecId,
          jadwalId: teacherRec.jadwalId,
          ustadzTerjadwalId: teacherRec.ustadzTerjadwalId,
          ustadzTerjadwalNama: teacherRec.ustadzTerjadwalNama,
          ustadzAktualNama: teacherRec.nama,
          ustadzPengganti: teacherRec.nama,
          tipeAbsensi: 'Izin',
          tanggal: resolution.slot.todayIso,
          nama: teacherRec.ustadzTerjadwalNama,
          mapel: teacherRec.mapel,
          kelas: scannedKelas,
          status: approvedIzin.status,
          alasanIzin: approvedIzin.matched.alasan,
          catatan: `${approvedIzin.status} disetujui Admin (${approvedIzin.matched.alasan}) • Dibadalkan oleh ${teacherRec.nama}`,
          hari: teacherRec.hari,
          jamKe: teacherRec.jamKe,
          jamJadwal: teacherRec.jamJadwal,
          waktu: teacherRec.waktu,
          statusPersetujuan: 'Disetujui',
          timestampServer: new Date().toISOString(),
          waktuPencatatan: `${resolution.slot.wibClockShort} WIB`,
          sumber: 'QR_KELAS_IZIN_SYNC',
        });
      }
    }

    await Promise.resolve(onSaveAbsensiGuru(recordsToSave));
    setRecordedTeacher(teacherRec);
    setSantriRecords(
      createDefaultHadirsForClass({
        santriInClass: resolution.santriInClass,
        kelas: scannedKelas,
        tanggal: resolution.slot.todayIso,
        wibClockShort: resolution.slot.wibClockShort,
        mapel: teacherRec.mapel,
        ustadzNama: teacherRec.nama,
        jamKe: teacherRec.jamKe,
      })
    );
    setStage('santri_attendance');
  };

  const handleUpdateSantriStatus = (idSantri: string, status: SantriAttendanceStatus) => {
    setSantriRecords((prev) =>
      prev.map((rec) => {
        if (rec.idSantri !== idSantri) return rec;
        const baseMeta = recordedTeacher
          ? `${recordedTeacher.mapel} • Jam Ke-${recordedTeacher.jamKe} • ${recordedTeacher.nama}`
          : 'QR Kelas';
        return {
          ...rec,
          status,
          keterangan: `${status} (${baseMeta})`,
        };
      })
    );
  };

  const handleSetAllSantriHadir = () => {
    setSantriRecords((prev) =>
      prev.map((rec) => ({
        ...rec,
        status: 'Hadir',
        keterangan: recordedTeacher
          ? `Hadir (${recordedTeacher.mapel} • Jam Ke-${recordedTeacher.jamKe} • ${recordedTeacher.nama})`
          : 'Hadir (QR Kelas)',
      }))
    );
  };

  const handleSaveSantriClassAttendance = async () => {
    setIsSavingSantri(true);
    try {
      await Promise.resolve(onSaveAbsensiSantri(santriRecords));
      setStage('done');
    } finally {
      setIsSavingSantri(false);
    }
  };

  const handleBackToLogin = async () => {
    await stopCameraSafely();
    onClose();
  };

  const filteredSantriRecords = useMemo(() => {
    const q = santriSearch.trim().toLowerCase();
    if (!q) return santriRecords;
    return santriRecords.filter(
      (r) => r.nama.toLowerCase().includes(q) || r.idSantri.toLowerCase().includes(q)
    );
  }, [santriRecords, santriSearch]);

  const santriCounts = useMemo(() => {
    let Hadir = 0;
    let Izin = 0;
    let Sakit = 0;
    let Alpha = 0;
    santriRecords.forEach((r) => {
      if (r.status === 'Hadir') Hadir++;
      else if (r.status === 'Izin') Izin++;
      else if (r.status === 'Sakit') Sakit++;
      else if (r.status === 'Alpha') Alpha++;
    });
    return { Hadir, Izin, Sakit, Alpha, total: santriRecords.length };
  }, [santriRecords]);

  const liveDistanceInfo = useMemo(() => {
    if (!geoEnabled || !gpsCoords) return null;
    return validateGeofence(gpsCoords.lat, gpsCoords.lng, gpsCoords.accuracy, {
      enabled: settings.geofencing_enabled,
      zoneName: settings.geofencing_zone_name || DEFAULT_GEOFENCE_ZONE.zoneName,
      latitude: settings.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude,
      longitude: settings.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude,
      radiusMeters: settings.geofencing_radius_meters ?? DEFAULT_GEOFENCE_ZONE.radiusMeters,
      maxGpsAccuracy: settings.geofencing_max_gps_accuracy ?? DEFAULT_GEOFENCE_ZONE.maxGpsAccuracy,
    });
  }, [geoEnabled, gpsCoords, settings]);

  return (
    <div
      data-testid="public-qr-attendance-flow"
      className="min-h-[100dvh] w-full bg-[#042218] text-[#D1FAE5] relative overflow-x-hidden flex flex-col"
    >
      {/* Background Radial Glow Konsisten Matte Cyber-Emerald */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_20%,rgba(16,185,129,0.14),transparent_65%)]"
      />

      {/* Element Tersembunyi untuk Scan File Gambar QR */}
      <div id={FILE_SCAN_MOUNT_ID} className="hidden" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6 flex-1 flex flex-col gap-5">
        {/* TOP HEADER */}
        <header className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-3xl p-4 sm:p-5 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={logoSrc}
              alt="Logo Pesantren"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-contain border border-emerald-300/40 bg-[#02110C] p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/85 truncate">
                {settings.nama_madrasah || 'Madrasah Diniyah Al-Maliki'} • Smart QR Scanner
              </div>
              <h1 className="text-sm sm:text-lg font-extrabold text-white truncate">
                Scan QR Kelas, Kartu Ujian &amp; Amplop Soal
              </h1>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-[#02110C] border border-emerald-400/25 text-xs font-mono text-emerald-200 tabular-nums">
              {liveSlot.wibClockShort} WIB •{' '}
              {liveSlot.activeJamKe ? `Jam Ke-${liveSlot.activeJamKe}` : 'Di Luar Jam 1-2'}
            </div>
            <button
              type="button"
              data-testid="btn-qr-back-login"
              onClick={handleBackToLogin}
              className="btn-pill-dark-3d min-h-[42px] px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          </div>
        </header>

        {examNotice && stage === 'scan' && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-950/90 border border-emerald-400/50 text-emerald-100 text-xs font-bold flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{examNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setExamNotice(null)}
              className="text-emerald-300 hover:text-white text-[11px] font-bold shrink-0"
            >
              Tutup
            </button>
          </div>
        )}

        {/* STAGE 1: SCAN QR CODE */}
        {stage === 'scan' && (
          <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-3xl p-5 sm:p-6 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)] space-y-5">
            {/* Status 3 Mode Deteksi Otomatis & Masa Ujian */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#02110C] border border-emerald-400/25 text-[11px]">
              <div className="flex flex-wrap items-center gap-2 text-emerald-200/90">
                <span className="font-bold text-white">Deteksi Otomatis 3 QR:</span>
                <span>1. Dinding Kelas</span>
                <span>•</span>
                <span>2. Kartu Ujian Santri</span>
                <span>•</span>
                <span>3. Amplop Soal</span>
              </div>
              <span
                className={`font-extrabold px-2.5 py-0.5 rounded-lg border ${
                  isModeUjianAktif
                    ? 'bg-emerald-950 border-emerald-400/50 text-emerald-300'
                    : 'bg-rose-950 border-rose-400/45 text-rose-200'
                }`}
              >
                {isModeUjianAktif ? 'Mode Ujian: AKTIF (ON)' : 'Mode Ujian: NONAKTIF (Hanya Absen Kelas)'}
              </span>
            </div>

            {/* Info Rentang Jam KBM & Aturan Scan Barcode Tsanawiyah vs Aliyah */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Jenjang Tsanawiyah */}
              <div
                className={`p-3.5 rounded-2xl border space-y-1.5 ${
                  liveSlot.tsanawiyahSlot?.isActive
                    ? 'bg-emerald-950/75 border-emerald-400/60'
                    : 'bg-[#02110C] border-emerald-400/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-xs font-extrabold text-white">Tsanawiyah (1–3)</span>
                  </div>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                      liveSlot.tsanawiyahSlot?.isActive
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                        : 'bg-slate-900 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {liveSlot.tsanawiyahSlot?.isActive
                      ? `Jam ${liveSlot.tsanawiyahSlot.activeJamKe} Aktif`
                      : 'Tutup'}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-emerald-300/90 tabular-nums space-y-0.5">
                  <div>
                    J1: {liveSlot.tsanawiyahSlot?.kbm1Label} (Scan {liveSlot.tsanawiyahSlot?.jam1ScanStart}–{liveSlot.tsanawiyahSlot?.jam1TepatAkhir})
                  </div>
                  <div>
                    J2: {liveSlot.tsanawiyahSlot?.kbm2Label} (Scan {liveSlot.tsanawiyahSlot?.jam2ScanStart}–{liveSlot.tsanawiyahSlot?.jam2TepatAkhir})
                  </div>
                </div>
              </div>

              {/* Jenjang Aliyah */}
              <div
                className={`p-3.5 rounded-2xl border space-y-1.5 ${
                  liveSlot.aliyahSlot?.isActive
                    ? 'bg-emerald-950/75 border-amber-400/60'
                    : 'bg-[#02110C] border-[#d4af37]/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#d4af37] shrink-0" />
                    <span className="text-xs font-extrabold text-[#faebaa]">Aliyah (1–3)</span>
                  </div>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                      liveSlot.aliyahSlot?.isActive
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                        : 'bg-slate-900 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {liveSlot.aliyahSlot?.isActive
                      ? `Jam ${liveSlot.aliyahSlot.activeJamKe} Aktif`
                      : 'Tutup'}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-amber-200/90 tabular-nums space-y-0.5">
                  <div>
                    J1: {liveSlot.aliyahSlot?.kbm1Label} (Scan {liveSlot.aliyahSlot?.jam1ScanStart}–{liveSlot.aliyahSlot?.jam1TepatAkhir})
                  </div>
                  <div>
                    J2: {liveSlot.aliyahSlot?.kbm2Label} (Scan {liveSlot.aliyahSlot?.jam2ScanStart}–{liveSlot.aliyahSlot?.jam2TepatAkhir})
                  </div>
                </div>
              </div>
            </div>

            {/* Area Kamera Scanner */}
            <div className="max-w-md mx-auto w-full space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-[#02110C] border-2 border-emerald-400/35 min-h-[290px] flex flex-col items-center justify-center">
                <div id={CAMERA_MOUNT_ID} className="w-full" />

                {cameraStatus === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#02110C]/90 text-emerald-200 p-4 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
                    <span className="text-xs font-semibold">Menyiapkan kamera Smart QR Scanner...</span>
                  </div>
                )}

                {cameraStatus === 'error' && (
                  <div className="p-6 text-center space-y-3">
                    <Camera className="w-10 h-10 text-amber-400 mx-auto" />
                    <p className="text-xs text-emerald-100/90 leading-relaxed">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => setCameraRestartTick((n) => n + 1)}
                      className="btn-pill-dark-3d min-h-[42px] px-4 py-2 rounded-xl text-xs inline-flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4 text-emerald-300" />
                      <span>Coba Aktifkan Kamera Ulang</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="text-center text-xs text-emerald-200/85 leading-relaxed">
                Arahkan kamera ke <b>QR Dinding Kelas</b> (Absen KBM), <b>QR Kartu Peserta Ujian Santri</b>, atau <b>QR Belakang Amplop Soal</b> — sistem otomatis mengenali tujuan Anda.
              </div>

              {/* Opsi Scan dari Foto QR jika kamera terhalang */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <label className="btn-pill-dark-3d min-h-[44px] px-4 py-2 rounded-xl text-xs inline-flex items-center gap-2 cursor-pointer whitespace-nowrap">
                  <Upload className="w-4 h-4 text-emerald-300" />
                  <span>Scan dari Foto / Gambar QR</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQrFileUpload}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => readCurrentGps().catch(() => {})}
                  className="btn-pill-dark-3d min-h-[44px] px-4 py-2 rounded-xl text-xs inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Crosshair className="w-4 h-4 text-emerald-300" />
                  <span>Perbarui Sinyal GPS</span>
                </button>
              </div>

              {/* Input Kode QR Manual (Cadangan jika kamera tidak dipakai) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (manualQrInput.trim()) {
                    void handleDecodedQrText(manualQrInput.trim());
                  }
                }}
                className="flex gap-2 pt-1"
              >
                <input
                  type="text"
                  value={manualQrInput}
                  onChange={(e) => setManualQrInput(e.target.value)}
                  placeholder="Atau tempel kode QR (KELAS-... / SANTRI-... / AMPLOP|...)"
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#02110C] border border-emerald-400/25 text-xs font-mono text-white placeholder:text-emerald-200/40"
                />
                <button
                  type="submit"
                  className="btn-pill-dark-3d px-4 min-h-[40px] rounded-xl text-xs font-bold shrink-0"
                >
                  Buka
                </button>
              </form>
            </div>

            {/* Status GPS Geofencing Real-Time */}
            <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">
                    {geoEnabled
                      ? `Geofencing Madrasah Aktif (Radius Maks. ${
                          settings.geofencing_radius_meters ?? DEFAULT_GEOFENCE_ZONE.radiusMeters
                        } meter)`
                      : 'Geofencing Madrasah Nonaktif'}
                  </div>
                  <div className="text-[11px] text-emerald-200/80 mt-0.5">
                    {!geoEnabled
                      ? 'Validasi jarak GPS sedang dinonaktifkan oleh Admin.'
                      : gpsError
                      ? gpsError
                      : liveDistanceInfo
                      ? `Jarak perangkat saat ini: ${liveDistanceInfo.distanceMeters}m (${liveDistanceInfo.statusText}, akurasi ±${Math.round(liveDistanceInfo.accuracyMeters)}m)`
                      : 'Mengukur koordinat GPS perangkat Anda...'}
                  </div>
                </div>
              </div>
              {liveDistanceInfo && geoEnabled && (
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border shrink-0 self-start sm:self-center ${
                    liveDistanceInfo.isValid
                      ? 'bg-emerald-950 border-emerald-400/45 text-emerald-200'
                      : 'bg-rose-950 border-rose-400/45 text-rose-200'
                  }`}
                >
                  {liveDistanceInfo.statusText}
                </span>
              )}
            </div>
          </div>
        )}

        {/* STAGE 2: MEMVERIFIKASI */}
        {stage === 'verifying' && (
          <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-3xl p-8 text-center space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-emerald-400 mx-auto" />
            <h2 className="text-base sm:text-lg font-extrabold text-white">
              Memvalidasi Geofencing &amp; Jadwal Kelas {scannedKelas}...
            </h2>
            <p className="text-xs text-emerald-200/80">
              Memeriksa radius lokasi GPS, hari &amp; rentang jam mengajar aktif di server Supabase.
            </p>
          </div>
        )}

        {/* STAGE 2A: QR TIDAK VALID */}
        {stage === 'qr_invalid' && (
          <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-rose-400/40 border-b-2 border-r border-black/80 rounded-3xl p-6 sm:p-8 text-center space-y-4">
            <XCircle className="w-12 h-12 text-rose-400 mx-auto" />
            <h2 className="text-lg font-extrabold text-white">QR Code Tidak Dikenali</h2>
            <p className="text-xs text-rose-200/90 max-w-md mx-auto leading-relaxed">
              Kode QR yang dipindai (<code className="font-mono">{lastDecodedRaw || '-'}</code>) bukan merupakan QR Kelas, Kartu Peserta Ujian Santri, maupun QR Amplop Soal Madrasah Diniyah.
            </p>
            <button
              type="button"
              onClick={() => setStage('scan')}
              className="btn-pill-gold-3d min-h-[44px] px-5 py-2.5 rounded-xl text-xs inline-flex items-center gap-2"
            >
              <QrCode className="w-4 h-4" />
              <span>Scan Ulang QR</span>
            </button>
          </div>
        )}

        {/* STAGE 2A-LOCKED: MASA UJIAN SEDANG NONAKTIF (OFF) */}
        {stage === 'exam_locked' && (
          <div
            data-testid="qr-exam-locked"
            className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-amber-400/45 border-b-2 border-r border-black/80 rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)]"
          >
            <div className="w-16 h-16 rounded-2xl bg-rose-950/90 border border-rose-400/45 mx-auto flex items-center justify-center text-rose-300">
              <Lock className="w-8 h-8" />
            </div>
            <div className="space-y-2 max-w-lg mx-auto">
              <h2 className="text-lg sm:text-xl font-black text-white">
                Sesi Ujian Sedang Ditutup oleh Admin
              </h2>
              <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">
                Anda memindai <b>{lockedQrLabel || 'QR Ujian'}</b>, namun sakelar <b>Masa Ujian Tahunan (Mode Ujian)</b> di Option Panel Admin saat ini berstatus <b>OFF (Nonaktif)</b>.
              </p>
              <p className="text-xs text-emerald-200/80 leading-relaxed">
                Kartu Peserta Ujian dan QR Belakang Amplop Soal aman tersimpan untuk periode ujian aktif, sedangkan pemindaian <b>QR Dinding Kelas (Absensi KBM Harian)</b> tetap berjalan normal.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStage('scan')}
                className="btn-pill-gold-3d min-h-[46px] px-5 py-2.5 rounded-xl text-xs inline-flex items-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                <span>Scan QR Lain</span>
              </button>
              <button
                type="button"
                onClick={handleBackToLogin}
                className="btn-pill-dark-3d min-h-[46px] px-5 py-2.5 rounded-xl text-xs inline-flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Login</span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2B: DITOLAK GEOFENCING */}
        {stage === 'geo_rejected' && geoCheck && (
          <div
            data-testid="qr-geofence-rejected"
            className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-rose-400/45 border-b-2 border-r border-black/80 rounded-3xl p-6 sm:p-8 space-y-5"
          >
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-rose-950 border border-rose-400/50 flex items-center justify-center text-rose-300">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white">
                Absensi Ditolak: Lokasi di Luar Radius Madrasah
              </h2>
              <p className="text-xs text-rose-200/90 max-w-lg leading-relaxed">{geoCheck.message}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
              <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-3">
                <span className="text-[10px] uppercase text-emerald-300/75 block">Kelas Terpindai</span>
                <span className="text-sm font-extrabold text-white">{scannedKelas}</span>
              </div>
              <div className="bg-[#02110C] border border-rose-400/35 rounded-2xl p-3">
                <span className="text-[10px] uppercase text-rose-300/80 block">Jarak Anda Saat Ini</span>
                <span className="text-sm font-mono font-extrabold text-rose-300 tabular-nums">
                  {geoCheck.hasLocation ? `${geoCheck.distanceMeters} meter` : 'GPS Tidak Terbaca'}
                </span>
              </div>
              <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-3">
                <span className="text-[10px] uppercase text-emerald-300/75 block">Batas Radius Maks.</span>
                <span className="text-sm font-mono font-extrabold text-emerald-300 tabular-nums">
                  {geoCheck.radiusMeters} meter
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => scannedKelas && runGeofenceAndScheduleCheck(scannedKelas, true)}
                className="btn-pill-gold-3d min-h-[44px] px-5 py-2.5 rounded-xl text-xs flex items-center gap-2"
              >
                <Crosshair className="w-4 h-4" />
                <span>Cek Ulang Lokasi GPS</span>
              </button>
              <button
                type="button"
                onClick={() => setStage('scan')}
                className="btn-pill-dark-3d min-h-[44px] px-5 py-2.5 rounded-xl text-xs flex items-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                <span>Scan Ulang QR</span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2B-2: DI LUAR JAM SCAN RESMI TSANAWIYAH / ALIYAH */}
        {stage === 'qr_outside_hours' && resolution && scannedKelas && (
          <div
            data-testid="qr-outside-hours"
            className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-amber-400/45 border-b-2 border-r border-black/80 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)]"
          >
            <div className="w-16 h-16 rounded-2xl bg-amber-950/85 border border-amber-400/50 mx-auto flex items-center justify-center text-amber-300">
              <Clock className="w-8 h-8" />
            </div>
            <div className="space-y-2 max-w-lg mx-auto">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Barcode Kelas Terkunci di Luar Jam Mengajar
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white">
                QR Kelas {scannedKelas} Tidak Aktif Saat Ini ({resolution.slot.wibClockShort} WIB)
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                {resolution.slot.reasonText}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto text-left">
              <div className="bg-[#02110C] border border-emerald-400/25 rounded-2xl p-3.5">
                <div className="text-[11px] font-bold text-emerald-300">
                  Jam Ke-1 ({isAliyahClass(scannedKelas) ? 'Aliyah' : 'Tsanawiyah'})
                </div>
                <div className="text-xs font-mono font-bold text-white mt-1">
                  KBM: {resolution.slot.kbm1Label} WIB
                </div>
                <div className="text-[11px] text-emerald-200/80 mt-0.5">
                  Tepat Waktu: {resolution.slot.jam1ScanStart}–{resolution.slot.jam1TepatAkhir} WIB (Terlambat s/d {resolution.slot.jam1End})
                </div>
              </div>
              <div className="bg-[#02110C] border border-emerald-400/25 rounded-2xl p-3.5">
                <div className="text-[11px] font-bold text-emerald-300">
                  Jam Ke-2 ({isAliyahClass(scannedKelas) ? 'Aliyah' : 'Tsanawiyah'})
                </div>
                <div className="text-xs font-mono font-bold text-white mt-1">
                  KBM: {resolution.slot.kbm2Label} WIB
                </div>
                <div className="text-[11px] text-emerald-200/80 mt-0.5">
                  Tepat Waktu: {resolution.slot.jam2ScanStart}–{resolution.slot.jam2TepatAkhir} WIB (Terlambat s/d {resolution.slot.jam2End})
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStage('scan')}
                className="btn-pill-gold-3d min-h-[44px] px-5 py-2.5 rounded-xl text-xs flex items-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                <span>Scan QR Lain</span>
              </button>
              <button
                type="button"
                onClick={handleBackToLogin}
                className="btn-pill-dark-3d min-h-[44px] px-5 py-2.5 rounded-xl text-xs flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2C: KONFIRMASI JADWAL + PILIHAN PENGAMPU ASLI VS BADAL (PENGGANTI) */}
        {stage === 'select_schedule' && resolution && scannedKelas && (
          <div
            data-testid="qr-select-schedule-stage"
            className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-3xl p-5 sm:p-6 space-y-5 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-emerald-400/20">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  GPS Valid • Kelas {scannedKelas} • {resolution.slot.isLate ? 'Status: Terlambat' : 'Status: Tepat Waktu'}
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Konfirmasi Pengajar: Pengampu Asli atau Badal (Pengganti)
                </h2>
                <p className="text-xs text-emerald-200/80 mt-0.5">{resolution.slot.reasonText}</p>
              </div>
              <span className="text-xs font-mono text-emerald-200 bg-[#02110C] px-3 py-1.5 rounded-xl border border-emerald-400/25 self-start sm:self-center">
                {isAliyahClass(scannedKelas) ? resolution.slot.malamDayName : resolution.slot.calendarDayName} • {resolution.slot.todayIso}
              </span>
            </div>

            {(() => {
              const pool =
                resolution.exactMatches.length > 0
                  ? resolution.exactMatches
                  : resolution.todayClassSchedules.length > 0
                  ? resolution.todayClassSchedules
                  : resolution.allClassSchedules;

              const pickedJadwal = pool[selectedScheduleIdx] || null;
              const scheduledAsliName = (manualTeacherName || pickedJadwal?.nama || 'Belum Terjadwal').trim();

              return (
                <div className="space-y-4">
                  {/* Ringkasan Jadwal Terbaca Otomatis */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#02110C] p-3.5 rounded-2xl border border-emerald-400/25 text-xs">
                    <div>
                      <span className="text-[10px] text-emerald-300/75 uppercase block">Hari &amp; Tanggal</span>
                      <span className="font-bold text-white block mt-0.5">
                        {pickedJadwal?.hari || (isAliyahClass(scannedKelas) ? resolution.slot.malamDayName : resolution.slot.calendarDayName)} • {resolution.slot.todayIso}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-300/75 uppercase block">Kelas &amp; Sesi</span>
                      <span className="font-bold text-white block mt-0.5">
                        {scannedKelas} • Jam Ke-{manualJamKe}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-300/75 uppercase block">Mata Pelajaran</span>
                      <span className="font-bold text-amber-200 block mt-0.5">
                        {manualMapel || pickedJadwal?.mapel || '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-300/75 uppercase block">Pengampu Asli</span>
                      <span className="font-bold text-emerald-300 block mt-0.5">
                        {scheduledAsliName}
                      </span>
                    </div>
                  </div>

                  {/* Pilihan Asli vs Badal */}
                  <div className="bg-[#02110C] p-4 rounded-2xl border border-[#d4af37]/30 space-y-3">
                    <label className="text-xs font-extrabold text-[#faebaa] block">
                      Apakah Anda Mengajar Sebagai Pengampu Asli atau Badal (Pengganti)?
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        data-testid="btn-role-pengampu-asli"
                        onClick={() => {
                          setAttendanceRoleMode('Asli');
                          setBadalFormError('');
                        }}
                        className={`min-h-[52px] px-4 py-3 rounded-xl border text-left transition cursor-pointer ${
                          attendanceRoleMode === 'Asli'
                            ? 'bg-emerald-800/80 border-emerald-300 text-white shadow-lg'
                            : 'bg-[#041D15] border-emerald-400/20 text-emerald-200/80 hover:border-emerald-300/50'
                        }`}
                      >
                        <div className="text-xs font-black">Pengampu Asli</div>
                        <div className="text-[11px] opacity-85 mt-0.5 truncate">
                          Mengajar sesuai jadwal: {scheduledAsliName}
                        </div>
                      </button>

                      <button
                        type="button"
                        data-testid="btn-role-badal-pengganti"
                        onClick={() => {
                          setAttendanceRoleMode('Badal');
                          setBadalFormError('');
                        }}
                        className={`min-h-[52px] px-4 py-3 rounded-xl border text-left transition cursor-pointer ${
                          attendanceRoleMode === 'Badal'
                            ? 'bg-amber-800/75 border-amber-300 text-white shadow-lg'
                            : 'bg-[#041D15] border-amber-400/25 text-amber-100/80 hover:border-amber-300/60'
                        }`}
                      >
                        <div className="text-xs font-black">Badal (Pengganti)</div>
                        <div className="text-[11px] opacity-85 mt-0.5">
                          Menggantikan {scheduledAsliName} sementara
                        </div>
                      </button>
                    </div>

                    {attendanceRoleMode === 'Badal' && (
                      <div className="pt-2 border-t border-amber-400/20 space-y-2">
                        <label className="text-xs font-bold text-amber-200 block">
                          Nama Guru Badal (Pengganti) *
                        </label>
                        <input
                          type="text"
                          list="qr-badal-guru-list"
                          data-testid="input-nama-guru-badal"
                          value={badalTeacherName}
                          onChange={(e) => {
                            setBadalTeacherName(e.target.value);
                            if (badalFormError) setBadalFormError('');
                          }}
                          placeholder="Ketik atau pilih Nama Ustadz / Ustadzah Badal..."
                          className="w-full min-h-[44px] bg-[#041D15] border border-amber-400/45 rounded-xl px-3.5 text-xs font-bold text-white focus:outline-none focus:border-amber-300"
                        />
                        <datalist id="qr-badal-guru-list">
                          {guruList.map((g, idx) => (
                            <option key={`${g.nama}-${idx}`} value={g.nama} />
                          ))}
                        </datalist>
                        {badalFormError && (
                          <p className="text-[11px] font-bold text-rose-300">{badalFormError}</p>
                        )}
                        <p className="text-[11px] text-emerald-200/80 leading-relaxed">
                          Tercatat sebagai <b>Badal (Pengganti dari {scheduledAsliName})</b>. Status pengampu asli tidak ditandai Alpha (tetap kosong untuk dicek Admin, atau otomatis Izin/Sakit jika pengajuan izinnya sudah disetujui Admin).
                        </p>
                      </div>
                    )}
                  </div>

                  {pool.length > 0 ? (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-emerald-200 block">
                        Daftar Slot Jadwal Kelas {scannedKelas} ({resolution.exactMatches.length > 0 ? 'Cocok Hari & Jam Ini' : resolution.todayClassSchedules.length > 0 ? 'Jadwal Hari Ini' : 'Semua Jadwal Kelas'}):
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {pool.map((j, idx) => {
                          const isPicked = selectedScheduleIdx === idx;
                          return (
                            <button
                              key={j.id || `${j.hari}-${j.jamKe}-${idx}`}
                              type="button"
                              onClick={() => {
                                setSelectedScheduleIdx(idx);
                                setManualJamKe(Number(j.jamKe) === 2 ? 2 : 1);
                                setManualTeacherName(j.nama || '');
                                setManualMapel(j.mapel || '');
                              }}
                              className={`p-3.5 rounded-2xl border text-left transition-colors min-h-[56px] ${
                                isPicked
                                  ? 'bg-emerald-900/70 border-emerald-300/70 text-white'
                                  : 'bg-[#02110C] border-emerald-400/20 text-emerald-100 hover:border-emerald-300/45'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-emerald-300">
                                <span>
                                  {j.hari} • Jam Ke-{j.jamKe}
                                </span>
                                <span>{j.waktu}</span>
                              </div>
                              <div className="text-sm font-extrabold text-white mt-0.5">{j.mapel}</div>
                              <div className="text-xs text-emerald-200/90">{j.nama}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-[#02110C] border border-emerald-400/20 text-xs text-emerald-200">
                      Belum ada slot jadwal terdaftar untuk kelas {scannedKelas}. Lengkapi jam &amp; nama pengajar di bawah.
                    </div>
                  )}

                  {/* Override / Verifikasi Manual Nama Pengajar Asli, Mapel & Jam Ke */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#02110C] p-4 rounded-2xl border border-emerald-400/20">
                    <div>
                      <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
                        Jam Pelajaran
                      </label>
                      <select
                        value={manualJamKe}
                        onChange={(e) => setManualJamKe(Number(e.target.value) === 2 ? 2 : 1)}
                        className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 text-xs text-white"
                      >
                        <option value={1}>Jam Ke-1 ({resolution.slot.kbm1Label} WIB)</option>
                        <option value={2}>Jam Ke-2 ({resolution.slot.kbm2Label} WIB)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
                        Nama Pengampu Asli
                      </label>
                      <input
                        type="text"
                        value={manualTeacherName}
                        onChange={(e) => setManualTeacherName(e.target.value)}
                        placeholder="Nama Pengampu Asli..."
                        className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
                        Mata Pelajaran / Kitab
                      </label>
                      <input
                        type="text"
                        value={manualMapel}
                        onChange={(e) => setManualMapel(e.target.value)}
                        placeholder="Nama Kitab / Mapel..."
                        className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-emerald-400/20">
              <button
                type="button"
                onClick={() => setStage('scan')}
                className="btn-pill-dark-3d min-h-[44px] px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
              >
                <QrCode className="w-4 h-4" />
                <span>Scan Ulang QR</span>
              </button>

              <button
                type="button"
                data-testid="btn-confirm-qr-teacher"
                onClick={handleConfirmScheduleAndOpenSantri}
                className="btn-pill-gold-3d min-h-[46px] px-5 py-2.5 rounded-xl text-xs flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                <span>
                  {attendanceRoleMode === 'Badal'
                    ? 'Simpan Badal & Buka Absensi Santri'
                    : 'Catat Hadir Mengajar & Buka Absensi Santri'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: HALAMAN ABSENSI SANTRI OTOMATIS TERFILTER KELAS QR */}
        {stage === 'santri_attendance' && scannedKelas && recordedTeacher && (
          <div
            data-testid="qr-santri-attendance-stage"
            className="space-y-4 pb-8"
          >
            {/* Banner Konfirmasi Otomatis Kehadiran Pengajar */}
            <div className="bg-emerald-950/85 border border-emerald-400/45 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-extrabold text-emerald-200 uppercase tracking-wide">
                    Absensi Pengajar Otomatis Tercatat ke Supabase
                  </div>
                  <div className="text-sm font-extrabold text-white mt-0.5">
                    {recordedTeacher.nama} — {recordedTeacher.mapel}
                  </div>
                  <div className="text-[11px] text-emerald-200/85 mt-0.5 tabular-nums">
                    Kelas {scannedKelas} • Jam Ke-{recordedTeacher.jamKe} ({recordedTeacher.jamJadwal}) • Status:{' '}
                    <b>{recordedTeacher.status}</b> • Pukul {recordedTeacher.jamAbsen}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-xl bg-[#02110C] border border-emerald-400/35 text-emerald-300 self-start sm:self-center shrink-0">
                {geoCheck?.isValid && geoCheck.hasLocation
                  ? `GPS ${geoCheck.distanceMeters}m`
                  : 'QR Terverifikasi'}
              </span>
            </div>

            {/* Kartu Utama Absensi Santri Kelas Terkait */}
            <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-3xl p-4 sm:p-6 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-400/20">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-emerald-400" />
                    <span>Absensi Santri Kelas {scannedKelas}</span>
                  </h2>
                  <p className="text-xs text-emerald-200/80 mt-0.5">
                    Seluruh santri kelas {scannedKelas} otomatis disetel <b>Hadir</b>. Ketuk tombol status pada santri yang berhalangan (Izin / Sakit / Alpha).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSetAllSantriHadir}
                  className="btn-pill-dark-3d min-h-[40px] px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 self-start sm:self-center whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>Set Semua Hadir</span>
                </button>
              </div>

              {/* Ringkasan Hitungan Cepat */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="bg-[#02110C] border border-emerald-400/25 rounded-2xl p-2.5">
                  <span className="text-[10px] uppercase text-emerald-300 block font-bold">Hadir</span>
                  <span className="text-lg font-mono font-black text-emerald-300 tabular-nums">
                    {santriCounts.Hadir}
                  </span>
                </div>
                <div className="bg-[#02110C] border border-sky-400/25 rounded-2xl p-2.5">
                  <span className="text-[10px] uppercase text-sky-300 block font-bold">Izin</span>
                  <span className="text-lg font-mono font-black text-sky-300 tabular-nums">
                    {santriCounts.Izin}
                  </span>
                </div>
                <div className="bg-[#02110C] border border-amber-400/25 rounded-2xl p-2.5">
                  <span className="text-[10px] uppercase text-amber-300 block font-bold">Sakit</span>
                  <span className="text-lg font-mono font-black text-amber-300 tabular-nums">
                    {santriCounts.Sakit}
                  </span>
                </div>
                <div className="bg-[#02110C] border border-rose-400/25 rounded-2xl p-2.5">
                  <span className="text-[10px] uppercase text-rose-300 block font-bold">Alpha</span>
                  <span className="text-lg font-mono font-black text-rose-300 tabular-nums">
                    {santriCounts.Alpha}
                  </span>
                </div>
              </div>

              {/* Pencarian Santri */}
              <div className="relative">
                <Search className="w-4 h-4 text-emerald-300/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={santriSearch}
                  onChange={(e) => setSantriSearch(e.target.value)}
                  placeholder={`Cari nama atau NIS santri di ${scannedKelas}...`}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-2xl bg-[#02110C] border border-emerald-400/25 text-xs text-white placeholder:text-emerald-200/40 focus:outline-none focus:border-emerald-300"
                />
              </div>

              {/* Daftar Santri Kelas Terkait */}
              <div className="space-y-2.5">
                {filteredSantriRecords.length === 0 ? (
                  <div className="p-6 text-center text-xs text-emerald-200/70 bg-[#02110C] rounded-2xl border border-emerald-400/15">
                    Tidak ada santri ditemukan untuk kelas {scannedKelas}.
                  </div>
                ) : (
                  filteredSantriRecords.map((rec, idx) => (
                    <div
                      key={rec.idSantri}
                      className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-[#041D15] border border-emerald-400/25 flex items-center justify-center text-xs font-mono font-bold text-emerald-300 shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-white truncate">
                            {rec.nama}
                          </div>
                          <div className="text-[11px] font-mono text-emerald-300/80">
                            NIS: {rec.idSantri} • {rec.kelas}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5 shrink-0">
                        {(['Hadir', 'Izin', 'Sakit', 'Alpha'] as const).map((statusOpt) => {
                          const active = rec.status === statusOpt;
                          let activeStyle =
                            'bg-gradient-to-b from-[#106B4E] to-[#084230] border-emerald-300/60 text-white';
                          if (statusOpt === 'Izin') {
                            activeStyle = 'bg-sky-700 border-sky-300/60 text-white';
                          } else if (statusOpt === 'Sakit') {
                            activeStyle = 'bg-amber-700 border-amber-300/60 text-white';
                          } else if (statusOpt === 'Alpha') {
                            activeStyle = 'bg-rose-700 border-rose-300/60 text-white';
                          }

                          return (
                            <button
                              key={statusOpt}
                              type="button"
                              onClick={() => handleUpdateSantriStatus(rec.idSantri, statusOpt)}
                              style={{ touchAction: 'manipulation' }}
                              className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors whitespace-nowrap ${
                                active
                                  ? activeStyle
                                  : 'bg-[#041D15] border-emerald-400/15 text-emerald-200/75 hover:text-white'
                              }`}
                            >
                              {statusOpt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Tombol Simpan Absensi Kelas */}
              <div className="pt-3 border-t border-emerald-400/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="text-xs text-emerald-200/85 tabular-nums">
                  Total disiapkan: <b>{santriCounts.total} santri</b> ({santriCounts.Hadir} Hadir,{' '}
                  {santriCounts.Izin} Izin, {santriCounts.Sakit} Sakit, {santriCounts.Alpha} Alpha)
                </div>

                <button
                  type="button"
                  data-testid="btn-save-qr-santri-class"
                  disabled={isSavingSantri}
                  onClick={handleSaveSantriClassAttendance}
                  className="btn-pill-gold-3d min-h-[48px] px-6 py-3 rounded-2xl text-sm flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {isSavingSantri ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Simpan Absensi Kelas {scannedKelas}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 4: SELESAI */}
        {stage === 'done' && scannedKelas && recordedTeacher && (
          <div
            data-testid="qr-attendance-done"
            className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/35 border-b-2 border-r border-black/80 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)]"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-900/70 border-2 border-emerald-300/60 mx-auto flex items-center justify-center text-emerald-200">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-white">
                Absensi Pengajar &amp; Santri Tersimpan!
              </h2>
              <p className="text-xs sm:text-sm text-emerald-200/90 max-w-lg mx-auto leading-relaxed">
                Kehadiran <b>{recordedTeacher.nama}</b> ({recordedTeacher.mapel}) serta rekap absensi{' '}
                <b>{santriCounts.total} santri</b> kelas <b>{scannedKelas}</b> telah tersimpan ke database pusat Supabase.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-xl mx-auto">
              <div className="bg-[#02110C] border border-emerald-400/25 rounded-xl p-2.5">
                <span className="text-[10px] text-emerald-300 block">Hadir</span>
                <span className="text-base font-mono font-bold text-white tabular-nums">
                  {santriCounts.Hadir}
                </span>
              </div>
              <div className="bg-[#02110C] border border-sky-400/25 rounded-xl p-2.5">
                <span className="text-[10px] text-sky-300 block">Izin</span>
                <span className="text-base font-mono font-bold text-white tabular-nums">
                  {santriCounts.Izin}
                </span>
              </div>
              <div className="bg-[#02110C] border border-amber-400/25 rounded-xl p-2.5">
                <span className="text-[10px] text-amber-300 block">Sakit</span>
                <span className="text-base font-mono font-bold text-white tabular-nums">
                  {santriCounts.Sakit}
                </span>
              </div>
              <div className="bg-[#02110C] border border-rose-400/25 rounded-xl p-2.5">
                <span className="text-[10px] text-rose-300 block">Alpha</span>
                <span className="text-base font-mono font-bold text-white tabular-nums">
                  {santriCounts.Alpha}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setRecordedTeacher(null);
                  setScannedKelas(null);
                  setResolution(null);
                  setSantriRecords([]);
                  setStage('scan');
                }}
                className="btn-pill-dark-3d min-h-[46px] px-5 py-2.5 rounded-xl text-xs flex items-center gap-2"
              >
                <QrCode className="w-4 h-4 text-emerald-300" />
                <span>Scan QR Kelas Lain</span>
              </button>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="btn-pill-gold-3d min-h-[46px] px-6 py-2.5 rounded-xl text-xs flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Selesai &amp; Kembali ke Login</span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3B (TIPE 2): PENILAIAN UJIAN LISAN / PRAKTIK DARI QR KARTU PESERTA SANTRI */}
        {stage === 'santri_exam_grading' && scannedExamSantri && (
          <div
            data-testid="qr-santri-exam-grading-stage"
            className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/35 border-b-2 border-r border-black/80 rounded-3xl p-5 sm:p-6 space-y-5 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)]"
          >
            {examNotice && (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-950 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{examNotice}</span>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/30 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <SantriPhotoAvatar santri={scannedExamSantri} />
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
                    Kartu Peserta Ujian Santri Terdeteksi
                  </span>
                  <h2 className="text-lg font-black text-white truncate">{scannedExamSantri.nama}</h2>
                  <p className="text-xs font-mono text-emerald-200 tabular-nums">
                    NIS / No. Peserta: {scannedExamSantri.id} • Kelas {scannedExamSantri.kelas}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStage('scan')}
                className="btn-pill-dark-3d min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold"
              >
                Scan QR Lain
              </button>
            </div>

            {/* 3 Tab Penilaian Cepat */}
            <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#02110C] border border-emerald-400/25">
              <button
                type="button"
                onClick={() => setActiveOralTab('muhafadzoh')}
                className={`min-h-[44px] py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  activeOralTab === 'muhafadzoh'
                    ? 'bg-emerald-700 text-white shadow'
                    : 'text-emerald-200/80 hover:text-white'
                }`}
              >
                Muhafadzoh
              </button>
              <button
                type="button"
                onClick={() => setActiveOralTab('baca')}
                className={`min-h-[44px] py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  activeOralTab === 'baca'
                    ? 'bg-emerald-700 text-white shadow'
                    : 'text-emerald-200/80 hover:text-white'
                }`}
              >
                Baca Kitab
              </button>
              <button
                type="button"
                onClick={() => setActiveOralTab('koreksian')}
                className={`min-h-[44px] py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  activeOralTab === 'koreksian'
                    ? 'bg-emerald-700 text-white shadow'
                    : 'text-emerald-200/80 hover:text-white'
                }`}
              >
                Koreksian Kitab
              </button>
            </div>

            {activeOralTab === 'muhafadzoh' && (
              <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/25 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-emerald-200 uppercase">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Penilaian Ujian Muhafadzoh (Jayyid / Rodi)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCardMuhafadzohStatus('JAYYID')}
                    className={`min-h-[52px] py-3.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 border cursor-pointer transition ${
                      cardMuhafadzohStatus === 'JAYYID'
                        ? 'bg-emerald-700 border-emerald-300 text-white shadow-lg'
                        : 'bg-[#041D15] border-emerald-400/25 text-emerald-200 hover:bg-[#072E21]'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4" />
                    <span>JAYYID (Baik · 100 / Lulus)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardMuhafadzohStatus('RODI')}
                    className={`min-h-[52px] py-3.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 border cursor-pointer transition ${
                      cardMuhafadzohStatus === 'RODI'
                        ? 'bg-rose-800 border-rose-300 text-white shadow-lg'
                        : 'bg-[#041D15] border-rose-400/25 text-rose-200 hover:bg-rose-950/60'
                    }`}
                  >
                    <ThumbsDown className="w-4 h-4" />
                    <span>RODI (Kurang · 40 / Mengulang)</span>
                  </button>
                </div>
              </div>
            )}

            {activeOralTab === 'baca' && (
              <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/25 space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-black text-emerald-200 uppercase">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                  <span>Nilai Ujian Baca Kitab (0 - 100)</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={cardBacaNilai}
                  onChange={(e) =>
                    setCardBacaNilai(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                  }
                  className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-[#041D15] border border-emerald-400/40 text-white font-mono tabular-nums font-black text-lg"
                />
              </div>
            )}

            {activeOralTab === 'koreksian' && (
              <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/25 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-emerald-200 uppercase">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>Status Koreksian Kitab (Tam 90 / Naqis Her 50)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCardKoreksianStatus('Tam')}
                    className={`min-h-[52px] py-3.5 px-4 rounded-xl text-xs font-black border cursor-pointer ${
                      cardKoreksianStatus === 'Tam'
                        ? 'bg-emerald-700 border-emerald-300 text-white shadow-lg'
                        : 'bg-[#041D15] border-emerald-400/25 text-emerald-200'
                    }`}
                  >
                    TAM (90 — Makna Komplit)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardKoreksianStatus('Naqish')}
                    className={`min-h-[52px] py-3.5 px-4 rounded-xl text-xs font-black border cursor-pointer ${
                      cardKoreksianStatus === 'Naqish'
                        ? 'bg-rose-800 border-rose-300 text-white shadow-lg'
                        : 'bg-[#041D15] border-amber-400/25 text-amber-200'
                    }`}
                  >
                    NAQIS HER (50 — Wajib Perbaikan)
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-emerald-400/20">
              <button
                type="button"
                disabled={examSaving}
                onClick={() => void handleSaveExamSantriScores(false)}
                className="btn-pill-dark-3d min-h-[46px] px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Simpan</span>
              </button>
              <button
                type="button"
                disabled={examSaving}
                data-testid="btn-save-and-scan-next-santri"
                onClick={() => void handleSaveExamSantriScores(true)}
                className="btn-pill-gold-3d min-h-[46px] px-6 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
              >
                {examSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
                <span>Simpan &amp; Scan Berikutnya</span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3C (TIPE 3): INPUT NILAI UJIAN SEMESTER DARI QR BELAKANG AMPLOP SOAL */}
        {stage === 'envelope_exam_grading' && (
          <div
            data-testid="qr-envelope-exam-grading-stage"
            className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/35 border-b-2 border-r border-black/80 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)]"
          >
            {examNotice && (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-950 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{examNotice}</span>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 block">
                  QR Belakang Amplop Soal Terdeteksi
                </span>
                <h2 className="text-base sm:text-lg font-black text-white">
                  Input Nilai Ujian Semester — {envelopeKelas} ({envelopeMapel})
                </h2>
                <p className="text-xs text-emerald-200/80 mt-0.5">
                  Daftar santri difilter otomatis untuk kelas <b>{envelopeKelas}</b> dengan kolom nilai <b>{envelopeMapel}</b> disorot.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStage('scan')}
                className="btn-pill-dark-3d min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold self-start sm:self-center shrink-0"
              >
                Scan QR Lain
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-[#02110C] border border-emerald-400/20">
              <div>
                <label className="block text-[11px] font-bold text-emerald-200 mb-1">
                  Mata Pelajaran (Otomatis dari QR):
                </label>
                <select
                  value={envelopeMapel}
                  onChange={(e) => setEnvelopeMapel(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#041D15] border border-amber-400/45 text-amber-300 text-xs font-black"
                >
                  {envelopeSubjects.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-emerald-200 mb-1">Semester:</label>
                <select
                  value={envelopeSemester}
                  onChange={(e) => setEnvelopeSemester(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#041D15] border border-emerald-400/35 text-white text-xs font-bold"
                >
                  <option value="Semester 1">Semester 1 (Ganjil)</option>
                  <option value="Semester 2">Semester 2 (Genap)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-emerald-200 mb-1">Cari Santri:</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-emerald-300/75 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={envelopeSearch}
                    onChange={(e) => setEnvelopeSearch(e.target.value)}
                    placeholder="Nama / NIS..."
                    className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl bg-[#041D15] border border-emerald-400/35 text-white text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-400/25 overflow-hidden bg-[#02110C]">
              <div className="max-h-[48vh] overflow-auto">
                <table className="w-full text-xs text-left border-separate border-spacing-0">
                  <thead className="sticky top-0 bg-[#072E21] z-10">
                    <tr>
                      <th className="p-3 w-12 text-center border-b border-emerald-400/25 text-emerald-200">No</th>
                      <th className="p-3 border-b border-emerald-400/25 text-white">Nama &amp; NIS Santri</th>
                      <th className="p-3 text-center border-b border-amber-400/45 w-40 bg-amber-950/55 text-amber-300 font-black">
                        Nilai: {envelopeMapel}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {envelopeClassSantri.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="p-6 text-center text-emerald-200/70">
                          Tidak ada santri ditemukan di kelas {envelopeKelas}.
                        </td>
                      </tr>
                    ) : (
                      envelopeClassSantri.map((s, idx) => (
                        <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                          <td className="p-3 text-center font-mono tabular-nums text-emerald-300 font-bold border-b border-emerald-400/10">
                            {idx + 1}
                          </td>
                          <td className="p-3 border-b border-emerald-400/10">
                            <div className="flex items-center gap-3 min-w-0">
                              <SantriPhotoAvatar santri={s} />
                              <div className="min-w-0">
                                <div className="font-bold text-white truncate">{s.nama}</div>
                                <div className="text-[10px] font-mono text-emerald-300/75 tabular-nums">{s.id}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-2.5 text-center bg-amber-950/20 border-b border-emerald-400/10">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={envelopeScores[s.id] ?? ''}
                              placeholder="0-100"
                              onChange={(e) => {
                                const raw = e.target.value;
                                const bounded =
                                  raw === '' ? '' : String(Math.max(0, Math.min(100, Number(raw) || 0)));
                                setEnvelopeScores((prev) => ({ ...prev, [s.id]: bounded }));
                              }}
                              className="w-24 min-h-[40px] px-2 py-1.5 rounded-lg bg-[#041D15] border border-amber-400/55 text-center font-mono tabular-nums font-black text-white text-sm focus:outline-none focus:border-amber-300"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-emerald-400/20">
              <span className="text-xs text-emerald-200/80 tabular-nums">
                Total santri ditampilkan: <b>{envelopeClassSantri.length}</b> santri
              </span>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setStage('scan')}
                  className="btn-pill-dark-3d min-h-[46px] px-4 py-2.5 rounded-xl text-xs flex items-center gap-2"
                >
                  <QrCode className="w-4 h-4 text-emerald-300" />
                  <span>Scan Amplop Lain</span>
                </button>
                <button
                  type="button"
                  data-testid="btn-save-envelope-exam-scores"
                  onClick={handleSaveEnvelopeExamScores}
                  className="btn-pill-gold-3d min-h-[46px] px-6 py-2.5 rounded-xl text-xs font-black flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Nilai {envelopeMapel} ke Supabase</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
