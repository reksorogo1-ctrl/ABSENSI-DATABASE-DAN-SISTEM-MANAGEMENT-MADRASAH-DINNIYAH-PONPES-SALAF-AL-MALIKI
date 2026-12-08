import {
  AbsensiGuruRecord,
  AbsensiSantriRecord,
  AppSettings,
  IzinMengajarRequest,
  JadwalPelajaran,
  KelasMadrasah,
  Santri,
} from '../types';
import { getPesantrenDayInfo, getServerTime, isTeacherNameMatch } from '../serverTime';
import { GeofenceCheckResult } from './geofencing';

export const ALL_6_CLASSES: readonly KelasMadrasah[] = [
  '1 TSANAWIYAH',
  '2 TSANAWIYAH',
  '3 TSANAWIYAH',
  '1 ALIYAH',
  '2 ALIYAH',
  '3 ALIYAH',
] as const;

export const QR_PAYLOAD_PREFIX = 'ALMALIKI_QR_KELAS::';

export function isAliyahClass(kelas?: string): boolean {
  return (kelas || '').toUpperCase().includes('ALIYAH');
}

export function encodeClassQrPayload(kelas: KelasMadrasah): string {
  return `${QR_PAYLOAD_PREFIX}${kelas}`;
}

export function normalizeKelasLabel(raw: string): KelasMadrasah | null {
  const cleaned = (raw || '')
    .toUpperCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return null;

  for (const kls of ALL_6_CLASSES) {
    if (cleaned === kls || cleaned.replace(/\s+/g, '') === kls.replace(/\s+/g, '')) {
      return kls;
    }
  }

  return null;
}

export function decodeClassQrPayload(rawText: string): {
  valid: boolean;
  kelas?: KelasMadrasah;
  raw: string;
} {
  const raw = (rawText || '').trim();
  if (!raw) return { valid: false, raw };

  // 1. Format resmi: ALMALIKI_QR_KELAS::1 TSANAWIYAH
  if (raw.toUpperCase().startsWith(QR_PAYLOAD_PREFIX)) {
    const candidate = raw.slice(QR_PAYLOAD_PREFIX.length);
    const kelas = normalizeKelasLabel(candidate);
    if (kelas) return { valid: true, kelas, raw };
  }

  // 2. Format JSON: { "kelas": "1 TSANAWIYAH" }
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const parsed = JSON.parse(raw);
      const candidate = parsed?.kelas || parsed?.class || parsed?.className || '';
      const kelas = normalizeKelasLabel(String(candidate));
      if (kelas) return { valid: true, kelas, raw };
    } catch {
      // Abaikan JSON tidak valid
    }
  }

  // 3. Format URL parameter: ...?kelas=1%20TSANAWIYAH
  if (raw.includes('kelas=')) {
    try {
      const url = raw.startsWith('http') ? new URL(raw) : new URL(`https://almaliki.local/?${raw.split('?')[1] || raw}`);
      const candidate = url.searchParams.get('kelas') || '';
      const kelas = normalizeKelasLabel(candidate);
      if (kelas) return { valid: true, kelas, raw };
    } catch {
      // Abaikan URL parse error
    }
  }

  // 4. Nama kelas langsung: "1 TSANAWIYAH", "2 ALIYAH", dll.
  const directKelas = normalizeKelasLabel(raw);
  if (directKelas) return { valid: true, kelas: directKelas, raw };

  return { valid: false, raw };
}

export function parseClockToMinutes(clockStr: string | undefined, fallbackClock: string): number {
  const target = (clockStr || fallbackClock || '').trim();
  const match = target.match(/^(\d{1,2})[:.](\d{1,2})/);
  if (!match) {
    const fb = fallbackClock.match(/^(\d{1,2})[:.](\d{1,2})/);
    if (!fb) return 0;
    return Number(fb[1]) * 60 + Number(fb[2]);
  }
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return h * 60 + m;
}

function isMinuteWithinRange(nowMin: number, startMin: number, endMin: number): boolean {
  if (endMin >= startMin) {
    return nowMin >= startMin && nowMin <= endMin;
  }
  // Mendukung rentang lintas tengah malam (misal 23:00 - 00:30)
  return nowMin >= startMin || nowMin <= endMin;
}

function normalizeDayString(val: string | undefined): string {
  return (val || '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export interface LevelQrScheduleConfig {
  level: 'TSANAWIYAH' | 'ALIYAH';
  jam1ScanMulai: string;
  jam1TepatAkhir: string;
  jam1KbmMulai: string;
  jam1KbmSelesai: string;
  jam2ScanMulai: string;
  jam2TepatAkhir: string;
  jam2KbmMulai: string;
  jam2KbmSelesai: string;
}

export function getLevelQrConfig(
  settings: AppSettings,
  level: 'TSANAWIYAH' | 'ALIYAH'
): LevelQrScheduleConfig {
  if (level === 'ALIYAH') {
    return {
      level: 'ALIYAH',
      jam1ScanMulai: (settings.qr_aliyah_1_scan_mulai || settings.jam_aliyah_1_mulai || '19:00').trim(),
      jam1TepatAkhir: (settings.qr_aliyah_1_tepat_akhir || settings.jam_aliyah_1_batas_hadir || '19:15').trim(),
      jam1KbmMulai: (settings.qr_aliyah_1_kbm_mulai || '19:30').trim(),
      jam1KbmSelesai: (settings.qr_aliyah_1_kbm_selesai || settings.jam_aliyah_1_selesai || '21:00').trim(),
      jam2ScanMulai: (settings.qr_aliyah_2_scan_mulai || settings.jam_aliyah_2_mulai || '21:00').trim(),
      jam2TepatAkhir: (settings.qr_aliyah_2_tepat_akhir || settings.jam_aliyah_2_batas_hadir || '21:30').trim(),
      jam2KbmMulai: (settings.qr_aliyah_2_kbm_mulai || '21:30').trim(),
      jam2KbmSelesai: (settings.qr_aliyah_2_kbm_selesai || settings.jam_aliyah_2_selesai || '23:00').trim(),
    };
  }

  return {
    level: 'TSANAWIYAH',
    jam1ScanMulai: (settings.qr_tsanawiyah_1_scan_mulai || settings.jam_tsanawiyah_1_mulai || '08:00').trim(),
    jam1TepatAkhir: (settings.qr_tsanawiyah_1_tepat_akhir || settings.jam_tsanawiyah_1_batas_hadir || '08:15').trim(),
    jam1KbmMulai: (settings.qr_tsanawiyah_1_kbm_mulai || '08:30').trim(),
    jam1KbmSelesai: (settings.qr_tsanawiyah_1_kbm_selesai || settings.jam_tsanawiyah_1_selesai || '09:45').trim(),
    jam2ScanMulai: (settings.qr_tsanawiyah_2_scan_mulai || settings.jam_tsanawiyah_2_mulai || '09:45').trim(),
    jam2TepatAkhir: (settings.qr_tsanawiyah_2_tepat_akhir || settings.jam_tsanawiyah_2_batas_hadir || '10:15').trim(),
    jam2KbmMulai: (settings.qr_tsanawiyah_2_kbm_mulai || '10:15').trim(),
    jam2KbmSelesai: (settings.qr_tsanawiyah_2_kbm_selesai || settings.jam_tsanawiyah_2_selesai || '11:30').trim(),
  };
}

export interface QrLessonSlotInfo {
  level: 'TSANAWIYAH' | 'ALIYAH' | 'BOTH';
  isActive: boolean;
  activeJamKe: 1 | 2 | null;
  jam1Start: string;
  jam1End: string;
  jam2Start: string;
  jam2End: string;
  jam1ScanStart: string;
  jam1TepatAkhir: string;
  jam2ScanStart: string;
  jam2TepatAkhir: string;
  jam1Label: string;
  jam2Label: string;
  kbm1Label: string;
  kbm2Label: string;
  scan1Label: string;
  scan2Label: string;
  isLate: boolean;
  toleranceMinutes: number;
  todayIso: string;
  wibTimeStr: string;
  wibClockShort: string;
  calendarDayName: string;
  malamDayName: string;
  reasonText: string;
  tsanawiyahSlot?: QrLessonSlotInfo;
  aliyahSlot?: QrLessonSlotInfo;
}

function buildSingleLevelSlot(
  settings: AppSettings,
  level: 'TSANAWIYAH' | 'ALIYAH',
  effectiveNow: Date
): QrLessonSlotInfo {
  const dayInfo = getPesantrenDayInfo(effectiveNow);
  const nowMinutes = dayInfo.wibDate.getUTCHours() * 60 + dayInfo.wibDate.getUTCMinutes();
  const cfg = getLevelQrConfig(settings, level);

  const j1ScanStartMin = parseClockToMinutes(cfg.jam1ScanMulai, level === 'ALIYAH' ? '19:00' : '08:00');
  const j1TepatAkhirMin = parseClockToMinutes(cfg.jam1TepatAkhir, level === 'ALIYAH' ? '19:15' : '08:15');
  const j1ScanEndMin = parseClockToMinutes(cfg.jam1KbmSelesai, level === 'ALIYAH' ? '21:00' : '09:45');

  const j2ScanStartMin = parseClockToMinutes(cfg.jam2ScanMulai, level === 'ALIYAH' ? '21:00' : '09:45');
  const j2TepatAkhirMin = parseClockToMinutes(cfg.jam2TepatAkhir, level === 'ALIYAH' ? '21:30' : '10:15');
  const j2ScanEndMin = parseClockToMinutes(cfg.jam2KbmSelesai, level === 'ALIYAH' ? '23:00' : '11:30');

  const inJam2 = isMinuteWithinRange(nowMinutes, j2ScanStartMin, j2ScanEndMin);
  const inJam1 = isMinuteWithinRange(nowMinutes, j1ScanStartMin, j1ScanEndMin);

  let activeJamKe: 1 | 2 | null = null;
  let activeTepatEndMin = j1TepatAkhirMin;

  // Tepat pada menit transisi (09:45 Tsanawiyah atau 21:00 Aliyah), prioritas masuk Jam Ke-2
  if (inJam2 && !(inJam1 && nowMinutes < j2ScanStartMin)) {
    activeJamKe = 2;
    activeTepatEndMin = j2TepatAkhirMin;
  } else if (inJam1) {
    activeJamKe = 1;
    activeTepatEndMin = j1TepatAkhirMin;
  }

  let isLate = false;
  if (activeJamKe !== null) {
    isLate = nowMinutes > activeTepatEndMin;
  }

  const labelJenjang = level === 'ALIYAH' ? 'Aliyah' : 'Tsanawiyah';
  const kbm1Label = `${cfg.jam1KbmMulai} - ${cfg.jam1KbmSelesai}`;
  const kbm2Label = `${cfg.jam2KbmMulai} - ${cfg.jam2KbmSelesai}`;
  const scan1Label = `${cfg.jam1ScanMulai} - ${cfg.jam1KbmSelesai} (Tepat <= ${cfg.jam1TepatAkhir})`;
  const scan2Label = `${cfg.jam2ScanMulai} - ${cfg.jam2KbmSelesai} (Tepat <= ${cfg.jam2TepatAkhir})`;

  const reasonText =
    activeJamKe === 1
      ? `${labelJenjang} Jam Ke-1 (KBM ${kbm1Label} | Tepat Waktu ${cfg.jam1ScanMulai}-${cfg.jam1TepatAkhir} WIB)`
      : activeJamKe === 2
      ? `${labelJenjang} Jam Ke-2 (KBM ${kbm2Label} | Tepat Waktu ${cfg.jam2ScanMulai}-${cfg.jam2TepatAkhir} WIB)`
      : `Di luar jam scan ${labelJenjang}: Jam 1 (${cfg.jam1ScanMulai}-${cfg.jam1KbmSelesai}) & Jam 2 (${cfg.jam2ScanMulai}-${cfg.jam2KbmSelesai} WIB)`;

  return {
    level,
    isActive: activeJamKe !== null,
    activeJamKe,
    jam1Start: cfg.jam1KbmMulai,
    jam1End: cfg.jam1KbmSelesai,
    jam2Start: cfg.jam2KbmMulai,
    jam2End: cfg.jam2KbmSelesai,
    jam1ScanStart: cfg.jam1ScanMulai,
    jam1TepatAkhir: cfg.jam1TepatAkhir,
    jam2ScanStart: cfg.jam2ScanMulai,
    jam2TepatAkhir: cfg.jam2TepatAkhir,
    jam1Label: kbm1Label,
    jam2Label: kbm2Label,
    kbm1Label,
    kbm2Label,
    scan1Label,
    scan2Label,
    isLate,
    toleranceMinutes: Math.max(0, activeJamKe === 2 ? j2TepatAkhirMin - j2ScanStartMin : j1TepatAkhirMin - j1ScanStartMin),
    todayIso: dayInfo.todayIso,
    wibTimeStr: `${dayInfo.wibClockShort} WIB`,
    wibClockShort: dayInfo.wibClockShort,
    calendarDayName: dayInfo.calendarDayName,
    malamDayName: dayInfo.malamDayName,
    reasonText,
  };
}

export function resolveQrLessonSlot(
  settings: AppSettings,
  now?: Date,
  kelas?: KelasMadrasah | string
): QrLessonSlotInfo {
  const effectiveNow = now || getServerTime();

  if (kelas) {
    const level: 'TSANAWIYAH' | 'ALIYAH' = isAliyahClass(kelas) ? 'ALIYAH' : 'TSANAWIYAH';
    const single = buildSingleLevelSlot(settings, level, effectiveNow);
    return {
      ...single,
      tsanawiyahSlot: level === 'TSANAWIYAH' ? single : buildSingleLevelSlot(settings, 'TSANAWIYAH', effectiveNow),
      aliyahSlot: level === 'ALIYAH' ? single : buildSingleLevelSlot(settings, 'ALIYAH', effectiveNow),
    };
  }

  const tsanawiyahSlot = buildSingleLevelSlot(settings, 'TSANAWIYAH', effectiveNow);
  const aliyahSlot = buildSingleLevelSlot(settings, 'ALIYAH', effectiveNow);
  const activeSlot = aliyahSlot.isActive
    ? aliyahSlot
    : tsanawiyahSlot.isActive
    ? tsanawiyahSlot
    : tsanawiyahSlot;

  const isAnyActive = tsanawiyahSlot.isActive || aliyahSlot.isActive;
  const dualReason = isAnyActive
    ? activeSlot.reasonText
    : `Di luar jam scan resmi. Tsanawiyah: Jam 1 (${tsanawiyahSlot.jam1ScanStart}-${tsanawiyahSlot.jam1End}), Jam 2 (${tsanawiyahSlot.jam2ScanStart}-${tsanawiyahSlot.jam2End}) | Aliyah: Jam 1 (${aliyahSlot.jam1ScanStart}-${aliyahSlot.jam1End}), Jam 2 (${aliyahSlot.jam2ScanStart}-${aliyahSlot.jam2End}) WIB`;

  return {
    ...activeSlot,
    level: aliyahSlot.isActive ? 'ALIYAH' : tsanawiyahSlot.isActive ? 'TSANAWIYAH' : 'BOTH',
    isActive: isAnyActive,
    reasonText: dualReason,
    tsanawiyahSlot,
    aliyahSlot,
  };
}

export interface QrScheduleResolution {
  kelas: KelasMadrasah;
  slot: QrLessonSlotInfo;
  exactMatches: JadwalPelajaran[];
  todayClassSchedules: JadwalPelajaran[];
  allClassSchedules: JadwalPelajaran[];
  santriInClass: Santri[];
}

export function resolveActiveQrSchedule(params: {
  kelas: KelasMadrasah;
  jadwalList: JadwalPelajaran[];
  santriList: Santri[];
  settings: AppSettings;
  now?: Date;
}): QrScheduleResolution {
  const { kelas, jadwalList, santriList, settings, now } = params;
  const slot = resolveQrLessonSlot(settings, now, kelas);
  const isAliyah = isAliyahClass(kelas);

  const classSchedules = jadwalList.filter(
    (j) => normalizeKelasLabel(j.kelas) === kelas
  );

  const calDay = normalizeDayString(slot.calendarDayName);
  const malDay = normalizeDayString(slot.malamDayName);
  const primaryDay = isAliyah ? malDay : calDay;
  const secondaryDay = isAliyah ? calDay : malDay;

  const matchesDay = (jadwalHari: string): boolean => {
    const clean = normalizeDayString(jadwalHari);
    if (!clean) return false;
    if (clean === primaryDay || clean === secondaryDay) return true;
    const strippedJadwal = clean.replace(/^MALAM\s+/, '');
    const strippedPrimary = primaryDay.replace(/^MALAM\s+/, '');
    return strippedJadwal === strippedPrimary;
  };

  const todayClassSchedules = classSchedules
    .filter((j) => matchesDay(j.hari))
    .sort((a, b) => Number(a.jamKe || 0) - Number(b.jamKe || 0));

  const exactMatches =
    slot.activeJamKe !== null
      ? todayClassSchedules.filter((j) => Number(j.jamKe) === slot.activeJamKe)
      : [];

  const allClassSchedules = [...classSchedules].sort((a, b) => {
    const hA = normalizeDayString(a.hari);
    const hB = normalizeDayString(b.hari);
    if (hA !== hB) return hA.localeCompare(hB);
    return Number(a.jamKe || 0) - Number(b.jamKe || 0);
  });

  const santriInClass = santriList
    .filter((s) => normalizeKelasLabel(s.kelas) === kelas)
    .sort((a, b) => a.nama.localeCompare(b.nama));

  return {
    kelas,
    slot,
    exactMatches,
    todayClassSchedules,
    allClassSchedules,
    santriInClass,
  };
}

export function resolveApprovedIzinForSchedule(params: {
  izinList?: IzinMengajarRequest[];
  tanggal: string;
  teacherName?: string;
  kelas?: string;
  jamKe?: number | string;
}): { matched: IzinMengajarRequest; status: 'Izin' | 'Sakit' } | null {
  const { izinList, tanggal, teacherName, kelas, jamKe } = params;
  if (!izinList || izinList.length === 0 || !teacherName) return null;

  const cleanKelas = kelas ? normalizeKelasLabel(kelas) || kelas.toUpperCase().trim() : '';
  const targetJam = jamKe !== undefined && jamKe !== null ? Number(jamKe) : null;

  const matched = izinList.find((req) => {
    if (!req || req.status !== 'Disetujui') return false;
    if ((req.tanggal || '').slice(0, 10) !== tanggal.slice(0, 10)) return false;
    if (!isTeacherNameMatch(req.namaUstadz, teacherName)) return false;

    if (cleanKelas && req.kelas) {
      const reqKelas = normalizeKelasLabel(req.kelas) || req.kelas.toUpperCase().trim();
      if (reqKelas !== cleanKelas) return false;
    }

    if (targetJam && req.jamKe) {
      if (Number(req.jamKe) !== targetJam) return false;
    }

    return true;
  });

  if (!matched) return null;
  const isSakit =
    matched.jenisIzin === 'Sakit' ||
    /\b(sakit|demam|rawat|opname|kesehatan|udzur sakit|meriang)\b/i.test(matched.alasan || '');

  return {
    matched,
    status: isSakit ? 'Sakit' : 'Izin',
  };
}

export function buildQrTeacherAttendanceRecord(params: {
  kelas: KelasMadrasah;
  slot: QrLessonSlotInfo;
  schedule?: JadwalPelajaran | null;
  manualNama?: string;
  manualMapel?: string;
  jamKeOverride?: 1 | 2;
  roleMode?: 'Asli' | 'Badal';
  badalNama?: string;
  geoCheck?: GeofenceCheckResult | null;
  userLat?: number | null;
  userLng?: number | null;
}): AbsensiGuruRecord {
  const {
    kelas,
    slot,
    schedule,
    manualNama,
    manualMapel,
    jamKeOverride,
    roleMode = 'Asli',
    badalNama,
    geoCheck,
    userLat,
    userLng,
  } = params;
  const resolvedJamKe = jamKeOverride || Number(schedule?.jamKe || slot.activeJamKe || 1);
  const scheduledAsliNama = (schedule?.nama || schedule?.ustadz || manualNama || 'Ustadz Pengajar').trim();
  const cleanBadalNama = (badalNama || '').trim();
  const isBadal = roleMode === 'Badal' && Boolean(cleanBadalNama);
  const resolvedAktualNama = isBadal ? cleanBadalNama : scheduledAsliNama;
  const resolvedMapel = (schedule?.mapel || manualMapel || 'Pelajaran Diniyah').trim();
  const jamLabel = resolvedJamKe === 2 ? slot.kbm2Label : slot.kbm1Label;
  const isAliyah = isAliyahClass(kelas);
  const resolvedHari = schedule?.hari || (isAliyah ? slot.malamDayName : slot.calendarDayName);

  const recId = `QR-${slot.todayIso}-${kelas.replace(/\s+/g, '')}-J${resolvedJamKe}-${isBadal ? 'BDL-' : ''}${Date.now()}`;
  const geoNote = geoCheck
    ? `${geoCheck.statusText} (${geoCheck.distanceMeters}m dari pusat zona)`
    : 'Geofencing Nonaktif/Bypass';

  const statusValue: AbsensiGuruRecord['status'] = isBadal
    ? 'Badal'
    : slot.isLate
    ? 'Terlambat'
    : 'Hadir';

  const catatanValue = isBadal
    ? `Badal (Pengganti dari ${scheduledAsliNama}) • ${kelas} Jam Ke-${resolvedJamKe} (${slot.isLate ? 'Lewat batas tepat waktu' : 'Tepat Waktu'} • ${geoNote})`
    : `Absen QR Kelas Terpadu (${kelas} • Jam Ke-${resolvedJamKe} • ${geoNote})`;

  return {
    id: recId,
    recordId: recId,
    absensiId: recId,
    jadwalId: schedule?.id || `QR-${kelas}-J${resolvedJamKe}-${resolvedHari}`,
    ustadzTerjadwalId: schedule?.ustadzId,
    ustadzTerjadwalNama: scheduledAsliNama,
    ustadzAktualNama: resolvedAktualNama,
    ustadzPengganti: isBadal ? cleanBadalNama : undefined,
    badalUntukNama: isBadal ? scheduledAsliNama : undefined,
    tipeAbsensi: isBadal ? 'Pengganti' : 'Normal',
    tanggal: slot.todayIso,
    nama: resolvedAktualNama,
    mapel: resolvedMapel,
    kelas,
    status: statusValue,
    catatan: catatanValue,
    hari: resolvedHari,
    jamKe: resolvedJamKe,
    jamJadwal: schedule?.waktu || `${jamLabel} WIB`,
    jamAbsen: `${slot.wibClockShort} WIB`,
    waktu: `${slot.wibClockShort} WIB`,
    latitude: userLat ?? undefined,
    longitude: userLng ?? undefined,
    akurasiGps: geoCheck?.accuracyMeters,
    jarak: geoCheck?.distanceMeters,
    zona: geoCheck?.zoneName,
    statusPersetujuan: 'Langsung',
    timestampServer: new Date().toISOString(),
    waktuPencatatan: `${slot.wibClockShort} WIB`,
    sumber: isBadal ? 'QR_KELAS_BADAL' : 'QR_KELAS',
  };
}

export function createDefaultHadirsForClass(params: {
  santriInClass: Santri[];
  kelas: KelasMadrasah;
  tanggal: string;
  wibClockShort: string;
  mapel: string;
  ustadzNama: string;
  jamKe: number | string;
}): AbsensiSantriRecord[] {
  const { santriInClass, kelas, tanggal, wibClockShort, mapel, ustadzNama, jamKe } = params;
  return santriInClass.map((s) => ({
    recordId: `QR-S-${tanggal}-${s.id}`,
    tanggal,
    idSantri: s.id,
    nama: s.nama,
    kelas,
    status: 'Hadir',
    keterangan: `Hadir (${mapel} • Jam Ke-${jamKe} • ${ustadzNama})`,
    waktu: `${wibClockShort} WIB`,
    waktuPencatatan: `${wibClockShort} WIB`,
    sumber: 'QR_KELAS',
  }));
}
