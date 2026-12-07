import {
  AbsensiSantriRecord,
  BacaKitabRecord,
  KoreksianKitabRecord,
  KoreksianStatus,
  MuhafadzohSemesterRecord,
  RaportKenaikanThresholds,
  Santri,
  UjianExamGlobalConfig,
} from '../types';
import { DEFAULT_KENAIKAN_THRESHOLDS } from './arabicRaportService';
import { getTargetForKelas } from './ujianExamHelpers';

export type KeputusanKenaikanStatus = 'NAIK KELAS' | 'NAIK BERSYARAT' | 'TIDAK NAIK';

export interface Santri5BarometerEvaluation {
  santriId: string;
  // 1. Keaktifan / Absensi 6 Bulan
  hadir6Bln: number;
  izin6Bln: number;
  sakit6Bln: number;
  alpha6Bln: number;
  totalSesi6Bln: number;
  keaktifanPersen: number;

  // 2. Muhafadzoh
  muhafadzohScore: number;
  muhafadzohStatusText: string;

  // 3. Baca Kitab
  bacaKitabScore: number;

  // 4. Koreksian Kitab
  koreksianRawStatus: KoreksianStatus;
  koreksianSudahHer: boolean;
  koreksianSkor: 90 | 50 | 0;
  koreksianLabel: string;
  koreksianArab: string;

  // 5. Rata-Rata Ujian & Persentase
  examAvg: number;
  examPersen: number;

  // Agregat & Keputusan Akhir
  skorGabungan: number;
  activeBarometerCount: 4 | 5;
  keputusan: KeputusanKenaikanStatus;
  keputusanArab: string;
}

export function parseFlexibleAttendanceDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const trimmed = String(dateStr).trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    const parsed = new Date(y, m, d, 12, 0, 0);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]) - 1;
    const y = Number(dmyMatch[3]);
    const parsed = new Date(y, m, d, 12, 0, 0);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  const fallback = new Date(trimmed);
  return isNaN(fallback.getTime()) ? null : fallback;
}

export function compute6MonthSantriAttendance(
  santri: Santri,
  absensiList: AbsensiSantriRecord[],
  referenceDate: Date = new Date()
): {
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
  totalSesi: number;
  keaktifanPersen: number;
} {
  const targetId = (santri.id || '').trim().toLowerCase();
  const targetName = (santri.nama || '').trim().toLowerCase();

  const refMs = referenceDate.getTime();
  const sixMonthsMs = 183 * 24 * 60 * 60 * 1000;
  const minMs = refMs - sixMonthsMs;
  const maxMs = refMs + 7 * 24 * 60 * 60 * 1000;

  let hadir = 0;
  let izin = 0;
  let sakit = 0;
  let alpha = 0;

  const seenKeys = new Set<string>();

  (absensiList || []).forEach((rec) => {
    if (!rec) return;
    const recId = (rec.idSantri || '').trim().toLowerCase();
    const recName = (rec.nama || '').trim().toLowerCase();
    if (recId !== targetId && recName !== targetName) return;

    const parsedDate = parseFlexibleAttendanceDate(rec.tanggal);
    if (parsedDate) {
      const tMs = parsedDate.getTime();
      if (tMs < minMs || tMs > maxMs) return;
    }

    const dedupKey = `${rec.tanggal || ''}_${recId || recName}`;
    if (seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);

    if (rec.status === 'Hadir') hadir++;
    else if (rec.status === 'Izin') izin++;
    else if (rec.status === 'Sakit') sakit++;
    else if (rec.status === 'Alpha') alpha++;
  });

  const totalSesi = hadir + izin + sakit + alpha;
  const keaktifanPersen =
    totalSesi > 0 ? Math.min(100, Math.round((hadir / totalSesi) * 100)) : 0;

  return { hadir, izin, sakit, alpha, totalSesi, keaktifanPersen };
}

function findLatestStudentRecord<T extends { idSantri: string; tahunAjaran?: string; updatedAt?: string }>(
  records: T[],
  santri: Santri
): T | undefined {
  const targetId = (santri.id || '').trim().toLowerCase();
  const tahunAktif = (santri.tahunAjaranAktif || santri.tahunAjaran || '2026/2027').trim();
  const matching = (records || []).filter(
    (r) => (r.idSantri || '').trim().toLowerCase() === targetId
  );
  if (matching.length === 0) return undefined;

  const exactYear = matching.find((r) => (r.tahunAjaran || '').trim() === tahunAktif);
  if (exactYear) return exactYear;

  return [...matching].sort((a, b) =>
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  )[0];
}

export function computeSantri5Barometer(params: {
  santri: Santri;
  semester: string;
  examAvg: number;
  absensiList: AbsensiSantriRecord[];
  muhafadzohRecords: MuhafadzohSemesterRecord[];
  bacaKitabRecords: BacaKitabRecord[];
  koreksianRecords: KoreksianKitabRecord[];
  ujianConfig: UjianExamGlobalConfig;
  thresholds?: RaportKenaikanThresholds;
  referenceDate?: Date;
}): Santri5BarometerEvaluation {
  const {
    santri,
    semester,
    examAvg,
    absensiList,
    muhafadzohRecords,
    bacaKitabRecords,
    koreksianRecords,
    ujianConfig,
    thresholds,
    referenceDate,
  } = params;

  const th = {
    minSkorNaikKelas: thresholds?.minSkorNaikKelas ?? DEFAULT_KENAIKAN_THRESHOLDS.minSkorNaikKelas,
    minSkorNaikBersyarat:
      thresholds?.minSkorNaikBersyarat ?? DEFAULT_KENAIKAN_THRESHOLDS.minSkorNaikBersyarat,
    minKeaktifanPersen:
      thresholds?.minKeaktifanPersen ?? DEFAULT_KENAIKAN_THRESHOLDS.minKeaktifanPersen,
  };

  // 1. Keaktifan 6 Bulan
  const abs = compute6MonthSantriAttendance(santri, absensiList, referenceDate);

  // 2. Muhafadzoh
  const targetCfg = getTargetForKelas(ujianConfig, santri.kelas);
  const mhfRec = findLatestStudentRecord(muhafadzohRecords, santri);
  const isSemester2 = semester.toLowerCase().includes('2') || semester.toLowerCase().includes('genap');
  const isSemester1 = semester.toLowerCase().includes('1') || semester.toLowerCase().includes('ganjil');

  let muhafadzohScore: number;
  let muhafadzohStatusText: string;
  if (mhfRec) {
    const resolvedStatusGanjil: 'JAYYID' | 'RODI' =
      mhfRec.statusGanjil ||
      (mhfRec.hafalanGanjil >= targetCfg.targetGanjil ? 'JAYYID' : 'RODI');
    const resolvedStatusGenap: 'JAYYID' | 'RODI' =
      mhfRec.statusGenap ||
      (mhfRec.hafalanGenap >= targetCfg.targetGenap ? 'JAYYID' : 'RODI');

    if (isSemester1) {
      muhafadzohScore = resolvedStatusGanjil === 'JAYYID' ? 100 : 40;
      muhafadzohStatusText =
        resolvedStatusGanjil === 'JAYYID'
          ? 'Jayyid'
          : mhfRec.statusHerGanjil === 'Lulus Her'
          ? 'Lulus Her'
          : 'Rodi';
    } else if (isSemester2) {
      muhafadzohScore = resolvedStatusGenap === 'JAYYID' ? 100 : 40;
      muhafadzohStatusText =
        resolvedStatusGenap === 'JAYYID'
          ? 'Jayyid'
          : mhfRec.statusHerGenap === 'Lulus Her'
          ? 'Lulus Her'
          : 'Rodi';
    } else {
      const bothJayyid = resolvedStatusGanjil === 'JAYYID' && resolvedStatusGenap === 'JAYYID';
      muhafadzohScore =
        resolvedStatusGanjil === 'JAYYID' && resolvedStatusGenap === 'JAYYID'
          ? 100
          : resolvedStatusGanjil === 'RODI' && resolvedStatusGenap === 'RODI'
          ? 40
          : 70;
      muhafadzohStatusText = bothJayyid ? 'Jayyid' : 'Rodi';
    }
  } else if (santri.kategoriMhf === 'JAYYID') {
    muhafadzohScore = 100;
    muhafadzohStatusText = 'Jayyid';
  } else if (santri.kategoriMhf === 'RODI') {
    muhafadzohScore = 40;
    muhafadzohStatusText = 'Rodi';
  } else {
    muhafadzohScore = Math.max(0, Math.min(100, Math.round(Number(santri.nilaiMuhafadzoh ?? 100))));
    muhafadzohStatusText = muhafadzohScore < 70 ? 'Rodi' : 'Jayyid';
  }

  // 3. Baca Kitab
  const bkRec = findLatestStudentRecord(bacaKitabRecords, santri);
  const bacaKitabScore = Math.max(
    0,
    Math.min(100, Math.round(bkRec ? Number(bkRec.nilai) : Number(santri.nilaiBacaKitab ?? 88)))
  );

  // 4. Koreksian Kitab (Tam = 90, Naqis + Her = 50, Naqis tanpa Her = 0)
  const korRec = findLatestStudentRecord(koreksianRecords, santri);
  const koreksianRawStatus: KoreksianStatus =
    korRec?.statusKoreksian ||
    ((santri.predikatKoreksianKitab || '').toLowerCase().includes('naqish') ||
    (santri.predikatKoreksianKitab || '').toLowerCase().includes('naqis') ||
    (santri.predikatKoreksianKitab || '').toLowerCase().includes('kurang') ||
    Number(santri.nilaiKoreksianKitab ?? 90) < 70
      ? 'Naqish'
      : 'Tam');

  const statusHer = korRec?.statusHer || 'Belum Her';
  const koreksianSudahHer = koreksianRawStatus === 'Naqish' && statusHer === 'Lulus Her';

  let koreksianSkor: 90 | 50 | 0;
  let koreksianLabel: string;
  let koreksianArab: string;

  if (koreksianRawStatus === 'Tam') {
    koreksianSkor = 90;
    koreksianLabel = 'Tam';
    koreksianArab = 'تام';
  } else if (koreksianSudahHer) {
    koreksianSkor = 50;
    koreksianLabel = 'Naqis (Her)';
    koreksianArab = 'ناقص (بديل)';
  } else {
    koreksianSkor = 0;
    koreksianLabel = statusHer === 'Sedang Her' ? 'Naqis (Proses Her)' : 'Naqis (Tanpa Her)';
    koreksianArab = 'ناقص';
  }

  // 5. Rata-rata Ujian & Persentase
  const safeExamAvg = Math.max(0, Math.min(100, Number(examAvg || 0)));
  const examPersen = Number(safeExamAvg.toFixed(1));

  // Hitung Skor Gabungan 5 Barometer
  const activeBarometerCount: 4 | 5 = abs.totalSesi > 0 ? 5 : 4;
  const rawGabungan =
    abs.totalSesi > 0
      ? (abs.keaktifanPersen + muhafadzohScore + bacaKitabScore + koreksianSkor + examPersen) / 5
      : (muhafadzohScore + bacaKitabScore + koreksianSkor + examPersen) / 4;
  const skorGabungan = Number(rawGabungan.toFixed(1));

  // Keputusan Akhir Otomatis
  let keputusan: KeputusanKenaikanStatus;
  let keputusanArab: string;

  const attendancePass = abs.totalSesi === 0 || abs.keaktifanPersen >= th.minKeaktifanPersen;

  if (skorGabungan >= th.minSkorNaikKelas && attendancePass) {
    keputusan = 'NAIK KELAS';
    keputusanArab = 'ترقى إلى الفصل التالي';
  } else if (skorGabungan >= th.minSkorNaikBersyarat) {
    keputusan = 'NAIK BERSYARAT';
    keputusanArab = 'ترقى بشرط';
  } else {
    keputusan = 'TIDAK NAIK';
    keputusanArab = 'يبقى في فصله';
  }

  return {
    santriId: santri.id,
    hadir6Bln: abs.hadir,
    izin6Bln: abs.izin,
    sakit6Bln: abs.sakit,
    alpha6Bln: abs.alpha,
    totalSesi6Bln: abs.totalSesi,
    keaktifanPersen: abs.keaktifanPersen,
    muhafadzohScore,
    muhafadzohStatusText,
    bacaKitabScore,
    koreksianRawStatus,
    koreksianSudahHer,
    koreksianSkor,
    koreksianLabel,
    koreksianArab,
    examAvg: safeExamAvg,
    examPersen,
    skorGabungan,
    activeBarometerCount,
    keputusan,
    keputusanArab,
  };
}
