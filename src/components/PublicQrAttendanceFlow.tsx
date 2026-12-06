import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Crosshair,
  Loader2,
  MapPin,
  QrCode,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  AbsensiGuruRecord,
  AbsensiSantriRecord,
  AppSettings,
  GuruPengajar,
  JadwalPelajaran,
  KelasMadrasah,
  Santri,
} from '../types';
import { resolveLogos } from '../brand';
import { DEFAULT_GEOFENCE_ZONE, GeofenceCheckResult, validateGeofence } from '../lib/geofencing';
import {
  buildQrTeacherAttendanceRecord,
  createDefaultHadirsForClass,
  decodeClassQrPayload,
  QrScheduleResolution,
  resolveActiveQrSchedule,
  resolveQrLessonSlot,
} from '../lib/qrAttendanceService';
import { getServerTime } from '../serverTime';

interface PublicQrAttendanceFlowProps {
  settings: AppSettings;
  santriList: Santri[];
  jadwalList: JadwalPelajaran[];
  guruList: GuruPengajar[];
  onSaveAbsensiGuru: (records: AbsensiGuruRecord[]) => Promise<void> | void;
  onSaveAbsensiSantri: (records: AbsensiSantriRecord[]) => Promise<void> | void;
  onClose: () => void;
}

type FlowStage =
  | 'scan'
  | 'verifying'
  | 'geo_rejected'
  | 'qr_invalid'
  | 'select_schedule'
  | 'santri_attendance'
  | 'done';

type SantriAttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpha';

const CAMERA_MOUNT_ID = 'qr-kelas-reader-container';
const FILE_SCAN_MOUNT_ID = 'qr-kelas-file-scanner-hidden';

export const PublicQrAttendanceFlow: React.FC<PublicQrAttendanceFlowProps> = ({
  settings,
  santriList,
  jadwalList,
  guruList,
  onSaveAbsensiGuru,
  onSaveAbsensiSantri,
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

  // Schedule & Attendance state
  const [scannedKelas, setScannedKelas] = useState<KelasMadrasah | null>(null);
  const [resolution, setResolution] = useState<QrScheduleResolution | null>(null);
  const [recordedTeacher, setRecordedTeacher] = useState<AbsensiGuruRecord | null>(null);
  const [selectedScheduleIdx, setSelectedScheduleIdx] = useState<number>(0);
  const [manualJamKe, setManualJamKe] = useState<1 | 2>(1);
  const [manualTeacherName, setManualTeacherName] = useState<string>('');
  const [manualMapel, setManualMapel] = useState<string>('');

  // Santri class attendance state
  const [santriRecords, setSantriRecords] = useState<AbsensiSantriRecord[]>([]);
  const [santriSearch, setSantriSearch] = useState<string>('');
  const [isSavingSantri, setIsSavingSantri] = useState<boolean>(false);

  const logos = resolveLogos(settings);
  const logoSrc = logos.pondok || logos.madrasah;
  const geoEnabled = settings.geofencing_enabled !== false;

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

      // Validasi Jam Pelajaran 1 / 2 + Pencocokan Jadwal Kelas di Supabase
      const res = resolveActiveQrSchedule({
        kelas,
        jadwalList,
        santriList,
        settings,
        now: getServerTime(),
      });
      setResolution(res);

      // Happy path otomatis: Jam 1 atau Jam 2 sedang aktif DAN ditemukan 1 jadwal persis untuk kelas ini
      if (res.slot.isActive && res.exactMatches.length === 1) {
        const matched = res.exactMatches[0];
        const teacherRec = buildQrTeacherAttendanceRecord({
          kelas,
          slot: res.slot,
          schedule: matched,
          geoCheck: check,
          userLat: lat,
          userLng: lng,
        });

        await Promise.resolve(onSaveAbsensiGuru([teacherRec]));
        setRecordedTeacher(teacherRec);
        setSantriRecords(
          createDefaultHadirsForClass({
            santriInClass: res.santriInClass,
            kelas,
            tanggal: res.slot.todayIso,
            wibClockShort: res.slot.wibClockShort,
            mapel: teacherRec.mapel,
            ustadzNama: teacherRec.nama,
            jamKe: teacherRec.jamKe,
          })
        );
        setStage('santri_attendance');
        return;
      }

      // Jika di luar rentang jam atau ada >1 / 0 jadwal: tampilkan konfirmasi jadwal singkat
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
      setStage('select_schedule');
    },
    [gpsCoords, geoEnabled, readCurrentGps, settings, jadwalList, santriList, guruList, onSaveAbsensiGuru]
  );

  const handleDecodedQrText = useCallback(
    async (decodedText: string) => {
      if (isHandlingScanRef.current) return;
      isHandlingScanRef.current = true;
      setLastDecodedRaw(decodedText);

      // Matikan kamera secepatnya agar perangkat mobile ringan dan tidak memicu scan ganda
      await stopCameraSafely();

      const parsed = decodeClassQrPayload(decodedText);
      if (!parsed.valid || !parsed.kelas) {
        setStage('qr_invalid');
        isHandlingScanRef.current = false;
        return;
      }

      await runGeofenceAndScheduleCheck(parsed.kelas, true);
      isHandlingScanRef.current = false;
    },
    [stopCameraSafely, runGeofenceAndScheduleCheck]
  );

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
      geoCheck,
      userLat: gpsCoords?.lat ?? null,
      userLng: gpsCoords?.lng ?? null,
    });

    await Promise.resolve(onSaveAbsensiGuru([teacherRec]));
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
                {settings.nama_madrasah || 'Madrasah Diniyah Al-Maliki'} • Tanpa Login
              </div>
              <h1 className="text-sm sm:text-lg font-extrabold text-white truncate">
                Scan QR Kelas (Absen Pengajar &amp; Santri)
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

        {/* STAGE 1: SCAN QR CODE */}
        {stage === 'scan' && (
          <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-3xl p-5 sm:p-6 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)] space-y-5">
            {/* Info Rentang Jam Pelajaran 1 & 2 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                  liveSlot.activeJamKe === 1
                    ? 'bg-emerald-950/75 border-emerald-400/60'
                    : 'bg-[#02110C] border-emerald-400/20'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Jam Pelajaran 1</div>
                    <div className="text-xs font-mono text-emerald-300 tabular-nums">
                      {liveSlot.jam1Label} WIB
                    </div>
                  </div>
                </div>
                {liveSlot.activeJamKe === 1 && (
                  <span className="text-[11px] font-extrabold text-emerald-300 uppercase">Aktif</span>
                )}
              </div>

              <div
                className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                  liveSlot.activeJamKe === 2
                    ? 'bg-emerald-950/75 border-emerald-400/60'
                    : 'bg-[#02110C] border-emerald-400/20'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Jam Pelajaran 2</div>
                    <div className="text-xs font-mono text-emerald-300 tabular-nums">
                      {liveSlot.jam2Label} WIB
                    </div>
                  </div>
                </div>
                {liveSlot.activeJamKe === 2 && (
                  <span className="text-[11px] font-extrabold text-emerald-300 uppercase">Aktif</span>
                )}
              </div>
            </div>

            {/* Area Kamera Scanner */}
            <div className="max-w-md mx-auto w-full space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-[#02110C] border-2 border-emerald-400/35 min-h-[290px] flex flex-col items-center justify-center">
                <div id={CAMERA_MOUNT_ID} className="w-full" />

                {cameraStatus === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#02110C]/90 text-emerald-200 p-4 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
                    <span className="text-xs font-semibold">Menyiapkan kamera scanner QR Kelas...</span>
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

              <div className="text-center text-xs text-emerald-200/85">
                Arahkan kamera ke Kartu QR Code yang tertempel di dinding kelas (1 Tsanawiyah – 3 Aliyah).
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
              Kode QR yang dipindai (<code className="font-mono">{lastDecodedRaw || '-'}</code>) bukan merupakan Kartu QR resmi salah satu dari 6 Kelas Madrasah Diniyah.
            </p>
            <button
              type="button"
              onClick={() => setStage('scan')}
              className="btn-pill-gold-3d min-h-[44px] px-5 py-2.5 rounded-xl text-xs inline-flex items-center gap-2"
            >
              <QrCode className="w-4 h-4" />
              <span>Scan Ulang QR Kelas</span>
            </button>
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

        {/* STAGE 2C: PILIH / KONFIRMASI JADWAL PENGAJAR (JIKA DI LUAR JAM ATAU >1 JADWAL) */}
        {stage === 'select_schedule' && resolution && scannedKelas && (
          <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-3xl p-5 sm:p-6 space-y-5 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.85)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-emerald-400/20">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  GPS Valid • Kelas {scannedKelas}
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Konfirmasi Sesi Mengajar Ustadz / Ustadzah
                </h2>
                <p className="text-xs text-emerald-200/80 mt-0.5">{resolution.slot.reasonText}</p>
              </div>
              <span className="text-xs font-mono text-emerald-200 bg-[#02110C] px-3 py-1.5 rounded-xl border border-emerald-400/25 self-start sm:self-center">
                {resolution.slot.todayIso}
              </span>
            </div>

            {(() => {
              const pool =
                resolution.exactMatches.length > 0
                  ? resolution.exactMatches
                  : resolution.todayClassSchedules.length > 0
                  ? resolution.todayClassSchedules
                  : resolution.allClassSchedules;

              return (
                <div className="space-y-4">
                  {pool.length > 0 ? (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-emerald-200 block">
                        Pilih Jadwal Pelajaran Kelas {scannedKelas} ({resolution.exactMatches.length > 0 ? 'Cocok Hari & Jam Ini' : resolution.todayClassSchedules.length > 0 ? 'Jadwal Hari Ini' : 'Semua Jadwal Kelas'}):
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
                      Belum ada slot jadwal terdaftar untuk kelas {scannedKelas}. Silakan pilih Jam &amp; Nama Pengajar di bawah.
                    </div>
                  )}

                  {/* Override / Verifikasi Manual Nama Pengajar, Mapel & Jam Ke */}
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
                        <option value={1}>Jam Ke-1 ({resolution.slot.jam1Label} WIB)</option>
                        <option value={2}>Jam Ke-2 ({resolution.slot.jam2Label} WIB)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
                        Nama Ustadz / Pengajar
                      </label>
                      <input
                        type="text"
                        value={manualTeacherName}
                        onChange={(e) => setManualTeacherName(e.target.value)}
                        placeholder="Nama Pengajar..."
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
                <span>Catat Hadir Mengajar &amp; Buka Absensi Santri</span>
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
      </div>
    </div>
  );
};
