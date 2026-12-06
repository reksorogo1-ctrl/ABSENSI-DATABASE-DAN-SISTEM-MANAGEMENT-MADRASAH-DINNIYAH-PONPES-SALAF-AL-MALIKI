import {
  AbsensiGuruRecord,
  AbsensiSantriRecord,
  AppSettings,
  JadwalPelajaran,
  KelasMadrasah,
  Santri,
} from '../types';
import { getPesantrenDayInfo, getServerTime } from '../serverTime';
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

export interface QrLessonSlotInfo {
  isActive: boolean;
  activeJamKe: 1 | 2 | null;
  jam1Start: string;
  jam1End: string;
  jam2Start: string;
  jam2End: string;
  jam1Label: string;
  jam2Label: string;
  isLate: boolean;
  toleranceMinutes: number;
  todayIso: string;
  wibTimeStr: string;
  wibClockShort: string;
  calendarDayName: string;
  malamDayName: string;
  reasonText: string;
}

export function resolveQrLessonSlot(settings: AppSettings, now?: Date): QrLessonSlotInfo {
  const effectiveNow = now || getServerTime();
  const dayInfo = getPesantrenDayInfo(effectiveNow);
  const nowMinutes = dayInfo.wibDate.getUTCHours() * 60 + dayInfo.wibDate.getUTCMinutes();

  const jam1Start = (settings.qr_jam_1_mulai || '15:30').trim();
  const jam1End = (settings.qr_jam_1_selesai || '16:30').trim();
  const jam2Start = (settings.qr_jam_2_mulai || '16:30').trim();
  const jam2End = (settings.qr_jam_2_selesai || '17:30').trim();

  const j1StartMin = parseClockToMinutes(jam1Start, '15:30');
  const j1EndMin = parseClockToMinutes(jam1End, '16:30');
  const j2StartMin = parseClockToMinutes(jam2Start, '16:30');
  const j2EndMin = parseClockToMinutes(jam2End, '17:30');
  const toleranceMinutes = Math.max(0, Number(settings.toleransi_keterlambatan_menit ?? 15));

  // Jika batas selesai Jam 1 == mulai Jam 2 (contoh 16:30), prioritas setelah/tepat 16:30 masuk Jam 2
  const inJam2 = isMinuteWithinRange(nowMinutes, j2StartMin, j2EndMin);
  const inJam1 = isMinuteWithinRange(nowMinutes, j1StartMin, j1EndMin);

  let activeJamKe: 1 | 2 | null = null;
  let activeStartMin = j1StartMin;

  if (inJam2 && !(inJam1 && nowMinutes < j2StartMin)) {
    activeJamKe = 2;
    activeStartMin = j2StartMin;
  } else if (inJam1) {
    activeJamKe = 1;
    activeStartMin = j1StartMin;
  }

  let isLate = false;
  if (activeJamKe !== null) {
    let diff = nowMinutes - activeStartMin;
    if (diff < 0) diff += 24 * 60;
    isLate = diff > toleranceMinutes;
  }

  const reasonText =
    activeJamKe === 1
      ? `Aktif pada Jam Pelajaran 1 (${jam1Start} - ${jam1End} WIB)`
      : activeJamKe === 2
      ? `Aktif pada Jam Pelajaran 2 (${jam2Start} - ${jam2End} WIB)`
      : `Di luar rentang Jam 1 (${jam1Start}-${jam1End}) & Jam 2 (${jam2Start}-${jam2End} WIB)`;

  return {
    isActive: activeJamKe !== null,
    activeJamKe,
    jam1Start,
    jam1End,
    jam2Start,
    jam2End,
    jam1Label: `${jam1Start} - ${jam1End}`,
    jam2Label: `${jam2Start} - ${jam2End}`,
    isLate,
    toleranceMinutes,
    todayIso: dayInfo.todayIso,
    wibTimeStr: `${dayInfo.wibClockShort} WIB`,
    wibClockShort: dayInfo.wibClockShort,
    calendarDayName: dayInfo.calendarDayName,
    malamDayName: dayInfo.malamDayName,
    reasonText,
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
  const slot = resolveQrLessonSlot(settings, now);
  const isAliyah = kelas.toUpperCase().includes('ALIYAH');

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

export function buildQrTeacherAttendanceRecord(params: {
  kelas: KelasMadrasah;
  slot: QrLessonSlotInfo;
  schedule?: JadwalPelajaran | null;
  manualNama?: string;
  manualMapel?: string;
  jamKeOverride?: 1 | 2;
  geoCheck?: GeofenceCheckResult | null;
  userLat?: number | null;
  userLng?: number | null;
}): AbsensiGuruRecord {
  const { kelas, slot, schedule, manualNama, manualMapel, jamKeOverride, geoCheck, userLat, userLng } = params;
  const resolvedJamKe = jamKeOverride || Number(schedule?.jamKe || slot.activeJamKe || 1);
  const resolvedNama = (schedule?.nama || schedule?.ustadz || manualNama || 'Ustadz Pengajar').trim();
  const resolvedMapel = (schedule?.mapel || manualMapel || 'Pelajaran Diniyah').trim();
  const jamLabel = resolvedJamKe === 2 ? slot.jam2Label : slot.jam1Label;
  const isAliyah = kelas.toUpperCase().includes('ALIYAH');
  const resolvedHari = schedule?.hari || (isAliyah ? slot.malamDayName : slot.calendarDayName);

  const recId = `QR-${slot.todayIso}-${kelas.replace(/\s+/g, '')}-J${resolvedJamKe}-${Date.now()}`;
  const geoNote = geoCheck
    ? `${geoCheck.statusText} (${geoCheck.distanceMeters}m dari pusat zona)`
    : 'Geofencing Nonaktif/Bypass';

  return {
    id: recId,
    recordId: recId,
    absensiId: recId,
    jadwalId: schedule?.id || `QR-${kelas}-J${resolvedJamKe}-${resolvedHari}`,
    ustadzTerjadwalId: schedule?.ustadzId,
    ustadzTerjadwalNama: resolvedNama,
    ustadzAktualNama: resolvedNama,
    tipeAbsensi: 'Normal',
    tanggal: slot.todayIso,
    nama: resolvedNama,
    mapel: resolvedMapel,
    kelas,
    status: slot.isLate ? 'Terlambat' : 'Hadir',
    catatan: `Absen QR Kelas Terpadu (${kelas} • Jam Ke-${resolvedJamKe} • ${geoNote})`,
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
    sumber: 'QR_KELAS',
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
