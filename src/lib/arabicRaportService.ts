import {
  AbsensiSantriRecord,
  AppSettings,
  KurikulumKitabRecord,
  RaportArabConfig,
  Santri,
} from '../types';
import { ALL_6_CLASSES } from './qrAttendanceService';

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicIndicDigits(value: number | string): string {
  return String(value)
    .replace(/\./g, '٫')
    .replace(/\d/g, (d) => ARABIC_INDIC_DIGITS[Number(d)] ?? d);
}

export function normalizeMapelKey(mapel: string): string {
  return (mapel || '')
    .toLowerCase()
    .replace(/['`’]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const DEFAULT_MAPEL_ARAB_MAP: Record<string, { fanArab: string; kitabArab: string }> = {
  nahwu: { fanArab: 'النحو', kitabArab: 'متن الأجرومية / نظم العمريطي' },
  'nahwu & shorof': { fanArab: 'النحو والصرف', kitabArab: 'ألفية ابن مالك' },
  'nahwu lanjutan': { fanArab: 'النحو', kitabArab: 'ألفية ابن مالك (الجزء الثاني)' },
  'alfiyah khataman': { fanArab: 'النحو والصرف', kitabArab: 'ألفية ابن مالك (الختام)' },
  shorof: { fanArab: 'الصرف', kitabArab: 'الأمثلة التصريفية / الكيلاني' },
  "shorof & i'lal": { fanArab: 'الصرف والاعلال', kitabArab: 'قواعد الاعلال ونظم المقصود' },
  ilmu_ilal: { fanArab: 'الاعلال', kitabArab: 'قواعد الاعلال' },
  "i'lal": { fanArab: 'الاعلال', kitabArab: 'قواعد الاعلال' },
  fiqih: { fanArab: 'الفقه', kitabArab: 'مبادئ الفقهية / فتح القريب' },
  'fiqih madzhab': { fanArab: 'الفقه', kitabArab: 'فتح القريب المجيب (الجزء الثاني)' },
  "fiqih madzhab syafi'i": { fanArab: 'الفقه', kitabArab: 'فتح الوهاب بشرح منهج الطلاب' },
  'fiqih lanjutan': { fanArab: 'الفقه', kitabArab: 'فتح الوهاب (الجزء الثاني)' },
  'ushul fiqh': { fanArab: 'أصول الفقه', kitabArab: 'الورقات / مبادئ الأولية' },
  'ushul fiqh lanjutan': { fanArab: 'أصول الفقه', kitabArab: 'جمع الجوامع' },
  "qawa'id fiqhiyyah": { fanArab: 'القواعد الفقهية', kitabArab: 'الفرائد البهية / الأشباه والنظائر' },
  tauhid: { fanArab: 'التوحيد', kitabArab: 'عقيدة العوام / كفاية العوام' },
  'tauhid & aqidah': { fanArab: 'التوحيد', kitabArab: 'كفاية العوام السنوسية' },
  tajwid: { fanArab: 'التجويد', kitabArab: 'تحفة الأطفال / الجزرية' },
  'tajwid al-quran': { fanArab: 'التجويد', kitabArab: 'المقدمة الجزرية' },
  akhlaq: { fanArab: 'علم الاخلاق', kitabArab: 'الأخلاق للبنين / تعليم المتعلم' },
  'akhlaq & tasawuf': { fanArab: 'علم الاخلاق والتصوف', kitabArab: 'كفاية الأتقياء ومنهاج الأصفياء' },
  tasawuf: { fanArab: 'التصوف', kitabArab: 'بداية الهداية ومنهاج العابدين' },
  'tasawuf & hikmah': { fanArab: 'التصوف والحكمة', kitabArab: 'الحكم العطائية' },
  hadits: { fanArab: 'حديث', kitabArab: 'الأربعين النووية / بلوغ المرام' },
  'hadits ahkam': { fanArab: 'حديث', kitabArab: 'رياض الصالحين وبلوغ المرام' },
  'hadits shahih': { fanArab: 'حديث', kitabArab: 'صحيح البخاري' },
  'mustholahul hadits': { fanArab: 'مصطلح الحديث', kitabArab: 'المنظومة البيقونية' },
  'tarikh islam': { fanArab: 'التاريخ', kitabArab: 'خلاصة نور اليقين' },
  tarikh: { fanArab: 'التاريخ', kitabArab: 'خلاصة نور اليقين' },
  'bahasa arab': { fanArab: 'اللغة العربية', kitabArab: 'دروس اللغة العربية / تمرينات اللغة' },
  "bahasa arab & i'rab": { fanArab: 'الأداب والاعراب', kitabArab: 'شذور الذهب' },
  'pegon & khot': { fanArab: 'الأداب والخط', kitabArab: 'المفتاح للبيقون وقواعد الخط' },
  adab: { fanArab: 'الأداب', kitabArab: 'الأخلاق والأداب' },
  balaghah: { fanArab: 'البلاغة', kitabArab: 'الجوهر المكنون' },
  'balaghah dasar': { fanArab: 'البلاغة', kitabArab: 'دروس البلاغة' },
  "balaghah & 'arudh": { fanArab: 'البلاغة والعروض', kitabArab: 'عقود الجمان والعروض' },
  'tafsir al-quran': { fanArab: 'التفسير', kitabArab: 'تفسير الجلالين' },
  'tafsir ahkam': { fanArab: 'التفسير', kitabArab: 'روائع البيان تفسير آيات الأحكام' },
  'mantiq (logika islam)': { fanArab: 'علم المنطق', kitabArab: 'السلم المنورق' },
  'mantiq & falsafah': { fanArab: 'علم المنطق', kitabArab: 'تهذيب المنطق والكلام' },
  'ilmu falak': { fanArab: 'علم الفلك', kitabArab: 'سلم النيرين' },
  'falak & hisab': { fanArab: 'علم الفلك والحساب', kitabArab: 'الدرر السنية في الفلك' },
  'faraidh (mawarits)': { fanArab: 'الفرائض', kitabArab: 'متن الرحبية في المواريث' },
  'qiraatul kutub': { fanArab: 'قرأة الكتب', kitabArab: 'فتح القريب / الكتب السلفية' },
  muhafadzoh: { fanArab: 'المحافظة', kitabArab: 'النظم المقرر' },
};

export const OFFICIAL_LOGO_MADRASAH_RAPORT =
  'https://cdn.phototourl.com/anon/2026-12-07-9d2f972f-1c93-457e-b670-69b8f7e8b82a.jpg';
export const OFFICIAL_LOGO_PONDOK_RAPORT =
  'https://cdn.phototourl.com/anon/2026-12-07-8f80b749-2bbe-4f62-898c-122465887f1a.jpg';
export const OFFICIAL_TTD_PENGASUH_RAPORT =
  'https://cdn.phototourl.com/anon/2026-12-07-749e56f3-cb05-4ad6-b0a6-81a9eb0ce09d.jpg';

export const DEFAULT_RAPORT_ARAB_CONFIG: RaportArabConfig = {
  namaLembagaArab: 'المعهد الاسلامي السلفي المالكي',
  namaLembagaLatin: 'PONDOK PESANTREN SALAF AL MALIKI',
  alamatKop: 'Jl. Pelita 3 Gg. KH. Amirin No. 53, Jenggot, Kec. Pekalongan Selatan, Kota Pekalongan, 51133',
  websiteEmailKop: 'Pekalongan • Jawa Tengah',
  logoMadrasahUrl: OFFICIAL_LOGO_MADRASAH_RAPORT,
  logoPondokUrl: OFFICIAL_LOGO_PONDOK_RAPORT,
  judulRaportArab: 'كشف الدرجات الدراسية',
  subjudulSemester1Arab: 'فصل الدراسية الاولية — المدرسة المعهد السلفى المالكي',
  subjudulSemester2Arab: 'فصل الدراسية الثانية — المدرسة المعهد السلفى المالكي',
  tahunAjaranArab: '١٤٤٧ - ١٤٤٨ هـ / ٢٠٢٦ - ٢٠٢٧ م',
  kotaTanggalTtdArab: 'بيكالونجان، ............',
  pengasuhNama: 'Romo KH. M. Saifuddin Amirin',
  pengasuhTtdUrl: OFFICIAL_TTD_PENGASUH_RAPORT,
  waliKelasMap: {
    '1 TSANAWIYAH': { nama: 'Ustazah Fina Nikmatul Kamelia', ttdUrl: '' },
    '2 TSANAWIYAH': { nama: 'Ustadz Ahmad Shobirin', ttdUrl: '' },
    '3 TSANAWIYAH': { nama: 'Ustadz Yasir', ttdUrl: '' },
    '1 ALIYAH': { nama: 'Ustadz Mizan Khoirul', ttdUrl: '' },
    '2 ALIYAH': { nama: 'Ustadz Sulaiman', ttdUrl: '' },
    '3 ALIYAH': { nama: 'Ustadz Munawar', ttdUrl: '' },
  },
  mapelArabMap: DEFAULT_MAPEL_ARAB_MAP,
  mapelArabByClass: {},
  kenaikanThresholds: {
    minSkorNaikKelas: 75,
    minSkorNaikBersyarat: 60,
    minKeaktifanPersen: 60,
  },
};

export const DEFAULT_KENAIKAN_THRESHOLDS = {
  minSkorNaikKelas: 75,
  minSkorNaikBersyarat: 60,
  minKeaktifanPersen: 60,
};

export function normalizeKelasKey(kelas: string): string {
  return (kelas || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

export function mergeRaportArabConfig(settings: AppSettings): RaportArabConfig {
  const custom = settings.raport_arab_config;
  const waliKelasMap: RaportArabConfig['waliKelasMap'] = { ...DEFAULT_RAPORT_ARAB_CONFIG.waliKelasMap };
  ALL_6_CLASSES.forEach((cls) => {
    const def = DEFAULT_RAPORT_ARAB_CONFIG.waliKelasMap[cls] || { nama: 'Wali Kelas', ttdUrl: '' };
    const override = custom?.waliKelasMap?.[cls];
    waliKelasMap[cls] = {
      nama: override?.nama?.trim() ? override.nama : def.nama,
      ttdUrl: override?.ttdUrl || def.ttdUrl || '',
    };
  });

  const mergedByClass: NonNullable<RaportArabConfig['mapelArabByClass']> = {};
  if (custom?.mapelArabByClass && typeof custom.mapelArabByClass === 'object') {
    Object.entries(custom.mapelArabByClass).forEach(([clsKey, mapObj]) => {
      if (mapObj && typeof mapObj === 'object') {
        mergedByClass[normalizeKelasKey(clsKey)] = { ...mapObj };
      }
    });
  }

  return {
    namaLembagaArab: custom?.namaLembagaArab || DEFAULT_RAPORT_ARAB_CONFIG.namaLembagaArab,
    namaLembagaLatin: custom?.namaLembagaLatin || DEFAULT_RAPORT_ARAB_CONFIG.namaLembagaLatin,
    alamatKop: custom?.alamatKop || DEFAULT_RAPORT_ARAB_CONFIG.alamatKop,
    websiteEmailKop: custom?.websiteEmailKop ?? DEFAULT_RAPORT_ARAB_CONFIG.websiteEmailKop,
    logoMadrasahUrl:
      custom?.logoMadrasahUrl?.trim() || DEFAULT_RAPORT_ARAB_CONFIG.logoMadrasahUrl,
    logoPondokUrl:
      custom?.logoPondokUrl?.trim() || DEFAULT_RAPORT_ARAB_CONFIG.logoPondokUrl,
    judulRaportArab: custom?.judulRaportArab || DEFAULT_RAPORT_ARAB_CONFIG.judulRaportArab,
    subjudulSemester1Arab: custom?.subjudulSemester1Arab || DEFAULT_RAPORT_ARAB_CONFIG.subjudulSemester1Arab,
    subjudulSemester2Arab: custom?.subjudulSemester2Arab || DEFAULT_RAPORT_ARAB_CONFIG.subjudulSemester2Arab,
    tahunAjaranArab: custom?.tahunAjaranArab || DEFAULT_RAPORT_ARAB_CONFIG.tahunAjaranArab,
    kotaTanggalTtdArab: custom?.kotaTanggalTtdArab || DEFAULT_RAPORT_ARAB_CONFIG.kotaTanggalTtdArab,
    pengasuhNama: custom?.pengasuhNama || DEFAULT_RAPORT_ARAB_CONFIG.pengasuhNama,
    pengasuhTtdUrl: custom?.pengasuhTtdUrl?.trim() || DEFAULT_RAPORT_ARAB_CONFIG.pengasuhTtdUrl,
    waliKelasMap,
    mapelArabMap: {
      ...DEFAULT_MAPEL_ARAB_MAP,
      ...(custom?.mapelArabMap || {}),
    },
    mapelArabByClass: mergedByClass,
    kenaikanThresholds: {
      minSkorNaikKelas:
        typeof custom?.kenaikanThresholds?.minSkorNaikKelas === 'number'
          ? custom.kenaikanThresholds.minSkorNaikKelas
          : DEFAULT_KENAIKAN_THRESHOLDS.minSkorNaikKelas,
      minSkorNaikBersyarat:
        typeof custom?.kenaikanThresholds?.minSkorNaikBersyarat === 'number'
          ? custom.kenaikanThresholds.minSkorNaikBersyarat
          : DEFAULT_KENAIKAN_THRESHOLDS.minSkorNaikBersyarat,
      minKeaktifanPersen:
        typeof custom?.kenaikanThresholds?.minKeaktifanPersen === 'number'
          ? custom.kenaikanThresholds.minKeaktifanPersen
          : DEFAULT_KENAIKAN_THRESHOLDS.minKeaktifanPersen,
    },
  };
}

export function resolveArabicMapel(
  mapel: string,
  kitabFallback: string | undefined,
  config: RaportArabConfig,
  kelas?: string
): { fanArab: string; kitabArab: string } {
  const key = normalizeMapelKey(mapel);

  // 1. Cek pemetaan khusus Per Kelas terlebih dahulu
  if (kelas) {
    const classKey = normalizeKelasKey(kelas);
    const classOverride = config.mapelArabByClass?.[classKey]?.[key];
    if (classOverride && (classOverride.fanArab || classOverride.kitabArab)) {
      return {
        fanArab: classOverride.fanArab || mapel,
        kitabArab: classOverride.kitabArab || kitabFallback || '-',
      };
    }
  }

  // 2. Cek pemetaan global
  const direct = config.mapelArabMap[key];
  if (direct && (direct.fanArab || direct.kitabArab)) {
    return {
      fanArab: direct.fanArab || mapel,
      kitabArab: direct.kitabArab || kitabFallback || '-',
    };
  }

  // 3. Pencocokan kata kunci agar tetap akurat untuk nama mapel baru
  if (key.includes('hadit')) return { fanArab: 'حديث', kitabArab: kitabFallback || 'الأربعين النووية' };
  if (key.includes('fiq')) return { fanArab: 'الفقه', kitabArab: kitabFallback || 'فتح القريب' };
  if (key.includes('akhlaq')) return { fanArab: 'علم الاخلاق', kitabArab: kitabFallback || 'الأخلاق للبنين' };
  if (key.includes('tajwid')) return { fanArab: 'التجويد', kitabArab: kitabFallback || 'تحفة الأطفال' };
  if (key.includes('tarikh') || key.includes('sejarah')) return { fanArab: 'التاريخ', kitabArab: kitabFallback || 'خلاصة نور اليقين' };
  if (key.includes('nahwu')) return { fanArab: 'النحو', kitabArab: kitabFallback || 'متن الأجرومية' };
  if (key.includes('ilal')) return { fanArab: 'الاعلال', kitabArab: kitabFallback || 'قواعد الاعلال' };
  if (key.includes('shorof') || key.includes('sharaf')) return { fanArab: 'الصرف', kitabArab: kitabFallback || 'الأمثلة التصريفية' };
  if (key.includes('tauhid') || key.includes('aqidah')) return { fanArab: 'التوحيد', kitabArab: kitabFallback || 'عقيدة العوام' };
  if (key.includes('adab') || key.includes('pegon') || key.includes('khot')) return { fanArab: 'الأداب', kitabArab: kitabFallback || 'الأداب' };
  if (key.includes('baca') || key.includes('qira')) return { fanArab: 'قرأة الكتب', kitabArab: kitabFallback || 'فتح القريب' };
  if (key.includes('muhafadzoh') || key.includes('hafalan') || key.includes('nadzhom')) return { fanArab: 'المحافظة', kitabArab: kitabFallback || 'النظم المقرر' };
  if (key.includes('arab')) return { fanArab: 'اللغة العربية', kitabArab: kitabFallback || 'دروس اللغة العربية' };
  if (key.includes('tafsir')) return { fanArab: 'التفسير', kitabArab: kitabFallback || 'تفسير الجلالين' };
  if (key.includes('balagh')) return { fanArab: 'البلاغة', kitabArab: kitabFallback || 'الجوهر المكنون' };
  if (key.includes('mantiq')) return { fanArab: 'علم المنطق', kitabArab: kitabFallback || 'السلم المنورق' };

  return {
    fanArab: mapel || '-',
    kitabArab: kitabFallback || '-',
  };
}

export function translateKelasToArabic(kelas: string): string {
  const clean = (kelas || '').toUpperCase().trim();
  switch (clean) {
    case '1 TSANAWIYAH':
      return 'الأول الثانوية (١ ثانوية)';
    case '2 TSANAWIYAH':
      return 'الثاني الثانوية (٢ ثانوية)';
    case '3 TSANAWIYAH':
      return 'الثالث الثانوية (٣ ثانوية)';
    case '1 ALIYAH':
      return 'الأول العالية (١ عالية)';
    case '2 ALIYAH':
      return 'الثاني العالية (٢ عالية)';
    case '3 ALIYAH':
      return 'الثالث العالية (٣ عالية)';
    default:
      return kelas;
  }
}

export function computeSantriAbsenceCounts(
  santri: Santri,
  absensiList: AbsensiSantriRecord[]
): { izin: number; alpha: number; sakit: number; hadir: number } {
  let izin = 0;
  let alpha = 0;
  let sakit = 0;
  let hadir = 0;

  const targetId = (santri.id || '').trim().toLowerCase();
  const targetName = (santri.nama || '').trim().toLowerCase();

  absensiList.forEach((rec) => {
    const recId = (rec.idSantri || '').trim().toLowerCase();
    const recName = (rec.nama || '').trim().toLowerCase();
    if (recId !== targetId && recName !== targetName) return;

    if (rec.status === 'Izin') izin++;
    else if (rec.status === 'Alpha') alpha++;
    else if (rec.status === 'Sakit') sakit++;
    else if (rec.status === 'Hadir') hadir++;
  });

  return { izin, alpha, sakit, hadir };
}

export function collectAllKurikulumMapels(
  kurikulumList: KurikulumKitabRecord[],
  config: RaportArabConfig
): Array<{ key: string; mapelLabel: string; kitabSample: string }> {
  const seen = new Map<string, { key: string; mapelLabel: string; kitabSample: string }>();

  kurikulumList.forEach((item) => {
    const key = normalizeMapelKey(item.mapel);
    if (key && !seen.has(key)) {
      seen.set(key, {
        key,
        mapelLabel: item.mapel,
        kitabSample: item.kitab || '',
      });
    }
  });

  Object.keys(config.mapelArabMap || {}).forEach((k) => {
    const key = normalizeMapelKey(k);
    if (key && !seen.has(key)) {
      seen.set(key, {
        key,
        mapelLabel: k.replace(/\b\w/g, (c) => c.toUpperCase()),
        kitabSample: '',
      });
    }
  });

  return Array.from(seen.values());
}

export function collectKurikulumMapelsForClass(
  kurikulumList: KurikulumKitabRecord[],
  config: RaportArabConfig,
  kelas: string
): Array<{ key: string; mapelLabel: string; kitabSample: string }> {
  const targetKelas = normalizeKelasKey(kelas);
  const seen = new Map<string, { key: string; mapelLabel: string; kitabSample: string }>();

  kurikulumList
    .filter((item) => normalizeKelasKey(item.kelas) === targetKelas)
    .forEach((item) => {
      const key = normalizeMapelKey(item.mapel);
      if (key && !seen.has(key)) {
        seen.set(key, {
          key,
          mapelLabel: item.mapel,
          kitabSample: item.kitab || '',
        });
      }
    });

  const classMap = config.mapelArabByClass?.[targetKelas] || {};
  Object.keys(classMap).forEach((k) => {
    const key = normalizeMapelKey(k);
    if (key && !seen.has(key)) {
      seen.set(key, {
        key,
        mapelLabel: k.replace(/\b\w/g, (c) => c.toUpperCase()),
        kitabSample: '',
      });
    }
  });

  return Array.from(seen.values());
}
