import React, { useMemo, useState } from 'react';
import { Printer, Settings, X, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  AbsensiSantriRecord,
  AppSettings,
  KurikulumKitabRecord,
  MasterWaliKelasRecord,
  Santri,
} from '../types';
import {
  computeSantriAbsenceCounts,
  mergeRaportArabConfig,
  OFFICIAL_LOGO_MADRASAH_RAPORT,
  OFFICIAL_LOGO_PONDOK_RAPORT,
  OFFICIAL_TTD_PENGASUH_RAPORT,
  resolveArabicMapel,
  toArabicIndicDigits,
  translateKelasToArabic,
} from '../lib/arabicRaportService';
import { Santri5BarometerEvaluation } from '../lib/kenaikanBarometerService';
import { resolveWaliKelasForClass } from '../lib/waliKelasService';

interface ArabicRaportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  santri: Santri | null;
  classStudents: Santri[];
  onSelectSantri: (s: Santri) => void;
  kurikulumList: KurikulumKitabRecord[];
  semester: string;
  settings: AppSettings;
  absensiSantriList: AbsensiSantriRecord[];
  getStudentScore: (santriId: string, mapelName: string) => number;
  metrics: { total: number; avg: number; predikat: string; count: number };
  rank: number;
  barometerEval?: Santri5BarometerEvaluation | null;
  waliKelasList?: MasterWaliKelasRecord[];
  onOpenRaportEditor?: () => void;
}

export const ArabicRaportPrintModal: React.FC<ArabicRaportPrintModalProps> = ({
  isOpen,
  onClose,
  santri,
  classStudents,
  onSelectSantri,
  kurikulumList,
  semester,
  settings,
  absensiSantriList,
  getStudentScore,
  metrics,
  rank,
  barometerEval,
  waliKelasList = [],
  onOpenRaportEditor,
}) => {
  const [useArabicNumerals, setUseArabicNumerals] = useState<boolean>(true);

  const config = useMemo(() => mergeRaportArabConfig(settings), [settings]);
  const logoMadrasahSrc = config.logoMadrasahUrl || OFFICIAL_LOGO_MADRASAH_RAPORT;
  const logoPondokSrc = config.logoPondokUrl || OFFICIAL_LOGO_PONDOK_RAPORT;

  const absenceCounts = useMemo(() => {
    if (!santri) return { izin: 0, alpha: 0, sakit: 0, hadir: 0 };
    return computeSantriAbsenceCounts(santri, absensiSantriList);
  }, [santri, absensiSantriList]);

  if (!isOpen || !santri) return null;

  const currentIdx = classStudents.findIndex((s) => s.id === santri.id);
  const prevSantri = currentIdx > 0 ? classStudents[currentIdx - 1] : null;
  const nextSantri = currentIdx >= 0 && currentIdx < classStudents.length - 1 ? classStudents[currentIdx + 1] : null;

  const formatNum = (val: number | string) =>
    useArabicNumerals ? toArabicIndicDigits(val) : String(val);

  const resolvedMasterWali = resolveWaliKelasForClass({
    kelas: santri.kelas,
    waliKelasList,
    settings,
    fallbackNama: santri.namaWaliKelas,
    fallbackNoWa: santri.noWaWaliKelas,
  });

  const waliInfo = {
    nama: resolvedMasterWali.namaWaliKelas || config.waliKelasMap?.[santri.kelas]?.nama || santri.namaWaliKelas || 'Wali Kelas',
    ttdUrl: resolvedMasterWali.ttdUrl || config.waliKelasMap?.[santri.kelas]?.ttdUrl || '',
  };

  const isSemester2 = semester.toLowerCase().includes('2') || semester.toLowerCase().includes('genap');
  const subtitleArab = isSemester2 ? config.subjudulSemester2Arab : config.subjudulSemester1Arab;

  // Fallback jika barometerEval tidak dikirim langsung
  const evalSummary = barometerEval || {
    hadir6Bln: absenceCounts.hadir,
    izin6Bln: absenceCounts.izin,
    sakit6Bln: absenceCounts.sakit,
    alpha6Bln: absenceCounts.alpha,
    totalSesi6Bln:
      absenceCounts.hadir + absenceCounts.izin + absenceCounts.sakit + absenceCounts.alpha,
    keaktifanPersen:
      absenceCounts.hadir + absenceCounts.izin + absenceCounts.sakit + absenceCounts.alpha > 0
        ? Math.round(
            (absenceCounts.hadir /
              (absenceCounts.hadir +
                absenceCounts.izin +
                absenceCounts.sakit +
                absenceCounts.alpha)) *
              100
          )
        : 0,
    muhafadzohScore: Number(santri.nilaiMuhafadzoh ?? 90),
    bacaKitabScore: Number(santri.nilaiBacaKitab ?? 88),
    koreksianArab:
      (santri.predikatKoreksianKitab || '').toLowerCase().includes('naqis') ||
      Number(santri.nilaiKoreksianKitab ?? 90) < 70
        ? 'ناقص'
        : 'تام',
    examPersen: Number(metrics.avg || 0),
    keputusanArab:
      metrics.avg >= 75
        ? 'ترقى إلى الفصل التالي'
        : metrics.avg >= 60
        ? 'ترقى بشرط'
        : 'يبقى في فصله',
  };

  const handlePrintPdf = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    document.body.classList.add('arabic-raport-printing-mode');
    const cleanup = () => {
      document.body.classList.remove('arabic-raport-printing-mode');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1500);
    }, 80);
  };

  return (
    <div
      data-testid="arabic-raport-print-modal"
      className="fixed inset-0 z-[10050] bg-black/85 flex items-start justify-center p-2 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[840px] rounded-3xl p-3 sm:p-5 space-y-4 my-2 sm:my-4"
        style={{ maxWidth: 'min(96vw, 860px)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOOLBAR PRATINJAU (DISEMBUNYIKAN SAAT PRINT PDF) */}
        <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-emerald-400/20">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs sm:text-sm font-extrabold text-white">
              Pratinjau Cetak Raport Bahasa Arab (PDF)
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!prevSantri}
                onClick={() => prevSantri && onSelectSantri(prevSantri)}
                className="btn-pill-dark-3d min-h-[34px] px-2 py-1 rounded-lg text-xs disabled:opacity-40"
                title="Santri Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-mono text-emerald-200 px-2 tabular-nums">
                {currentIdx >= 0 ? `${currentIdx + 1}/${classStudents.length}` : santri.nama}
              </span>
              <button
                type="button"
                disabled={!nextSantri}
                onClick={() => nextSantri && onSelectSantri(nextSantri)}
                className="btn-pill-dark-3d min-h-[34px] px-2 py-1 rounded-lg text-xs disabled:opacity-40"
                title="Santri Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setUseArabicNumerals((prev) => !prev)}
              className="btn-pill-dark-3d min-h-[38px] px-3 py-1.5 rounded-xl text-xs whitespace-nowrap"
            >
              {useArabicNumerals ? 'Angka: Arab (٨٥)' : 'Angka: Latin (85)'}
            </button>

            {onOpenRaportEditor && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRaportEditor();
                }}
                className="btn-pill-dark-3d min-h-[38px] px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-emerald-300" />
                <span>Edit Kop, Mapel &amp; TTD</span>
              </button>
            )}

            <button
              type="button"
              data-testid="btn-trigger-print-arabic-raport"
              onClick={handlePrintPdf}
              className="btn-pill-gold-3d min-h-[40px] px-4 py-2 rounded-xl text-xs flex items-center gap-2 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="btn-pill-dark-3d min-h-[38px] px-3 py-1.5 rounded-xl text-xs flex items-center gap-1 whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* KERTAS A4 PUTIH BERSIH RESMI (RTL BAHASA ARAB) */}
        <div className="w-full overflow-x-auto pb-1">
          <div
            id="arabic-raport-print-sheet"
            dir="rtl"
            className="bg-white text-black mx-auto w-full min-w-[640px] max-w-[780px] p-5 sm:p-7 rounded-lg shadow-2xl border border-stone-300"
            style={{
              fontFamily: "'Amiri', 'Traditional Arabic', 'Times New Roman', serif",
            }}
          >
            {/* 1. KOP SURAT RESMI + 2 LOGO SIMETRIS + GARIS GANDA */}
            <div className="pb-2 mb-2.5 border-b-[3px] border-black relative">
              <div className="flex items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-black">
                {/* Logo 1 di sisi kanan (RTL child 1): Logo Madrasah Diniyah Almaliki */}
                <div className="w-[72px] h-[72px] sm:w-[82px] sm:h-[82px] shrink-0 flex items-center justify-center bg-white">
                  <img
                    src={logoMadrasahSrc}
                    alt="Logo Madrasah Diniyah Al-Maliki"
                    className="w-full h-full object-contain block"
                  />
                </div>

                {/* Teks Kop Tengah */}
                <div className="flex-1 text-center space-y-0.5 px-1 sm:px-2">
                  <div
                    className="text-xl sm:text-2xl font-bold leading-snug text-black"
                    style={{ fontFamily: "'Amiri', 'Traditional Arabic', serif" }}
                  >
                    {config.namaLembagaArab}
                  </div>
                  <div
                    dir="ltr"
                    className="text-sm sm:text-base font-extrabold tracking-wider text-black uppercase"
                    style={{ fontFamily: "'Playfair Display', 'Times New Roman', serif" }}
                  >
                    {config.namaLembagaLatin}
                  </div>
                  <div
                    dir="ltr"
                    className="text-[11px] sm:text-xs text-black leading-snug"
                    style={{ fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}
                  >
                    {config.alamatKop}
                  </div>
                  {config.websiteEmailKop && (
                    <div
                      dir="ltr"
                      className="text-[10.5px] text-neutral-800"
                      style={{ fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}
                    >
                      {config.websiteEmailKop}
                    </div>
                  )}
                </div>

                {/* Logo 2 di sisi kiri (RTL child 3): Logo Pondok Pesantren Almaliki Pekalongan */}
                <div className="w-[72px] h-[72px] sm:w-[82px] sm:h-[82px] shrink-0 flex items-center justify-center bg-white">
                  <img
                    src={logoPondokSrc}
                    alt="Logo Pondok Pesantren Al-Maliki Pekalongan"
                    className="w-full h-full object-contain block"
                  />
                </div>
              </div>
            </div>

            {/* 2. JUDUL TENGAH & SUBJUDUL SEMESTER */}
            <div className="text-center space-y-0.5 mb-3">
              <h2 className="text-xl sm:text-2xl font-bold text-black underline underline-offset-4">
                {config.judulRaportArab}
              </h2>
              <div className="text-sm sm:text-base font-bold text-black pt-0.5">
                {subtitleArab}
              </div>
              {config.tahunAjaranArab && (
                <div className="text-xs sm:text-sm font-semibold text-black">
                  السنة الدراسية : {config.tahunAjaranArab}
                </div>
              )}
            </div>

            {/* 3. BLOK BIODATA SANTRI KANAN (RTL) */}
            <div className="mb-3 text-sm sm:text-[15px] text-black font-semibold space-y-0.5">
              <div className="flex items-baseline gap-2">
                <span className="w-20 inline-block font-bold">الاسم</span>
                <span>:</span>
                <span className="font-bold">{santri.nama}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="w-20 inline-block font-bold">الفصل</span>
                <span>:</span>
                <span>{translateKelasToArabic(santri.kelas)}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="w-20 inline-block font-bold">العنوان</span>
                <span>:</span>
                <span>{santri.alamat || '-'}</span>
              </div>
            </div>

            {/* 4. TABEL NILAI MATA PELAJARAN BAHASA ARAB (4 KOLOM RTL — SINKRON KOLOM UJIAN & MAPEL PER KELAS) */}
            <table className="w-full border-collapse border border-black text-black mb-2.5">
              <thead>
                <tr>
                  <th className="w-12 text-center font-bold">النمرة</th>
                  <th className="w-[28%] text-center font-bold">الفنون</th>
                  <th className="w-[46%] text-center font-bold">الكتب الدراسية</th>
                  <th className="w-24 text-center font-bold">ارقام الدرجات</th>
                </tr>
              </thead>
              <tbody>
                {kurikulumList.map((mapelItem, idx) => {
                  const arab = resolveArabicMapel(
                    mapelItem.mapel,
                    mapelItem.kitab,
                    config,
                    santri.kelas
                  );
                  const score = getStudentScore(santri.id, mapelItem.mapel);
                  return (
                    <tr key={mapelItem.id || idx}>
                      <td className="text-center font-bold">{formatNum(idx + 1)}</td>
                      <td className="text-right font-bold">{arab.fanArab}</td>
                      <td className="text-right">{arab.kitabArab}</td>
                      <td className="text-center font-bold">{formatNum(score)}</td>
                    </tr>
                  );
                })}

                {/* BARIS REKAPITULASI NILAI OTOMATIS */}
                <tr>
                  <td colSpan={3} className="text-right font-bold bg-stone-100">
                    جمل ارقام الدرجات الدراسية
                  </td>
                  <td className="text-center font-bold bg-stone-100">{formatNum(metrics.total)}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="text-right font-bold">
                    المتوسط
                  </td>
                  <td className="text-center font-bold">{formatNum(metrics.avg)}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="text-right font-bold">
                    الدرجات
                  </td>
                  <td className="text-center font-bold">
                    {formatNum(rank)} من {formatNum(classStudents.length)}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* 5. BLOK RINGKAS: KETIDAKHADIRAN (ايام التأخر) & RINGKASAN 5 BAROMETER EVALUASI KENAIKAN */}
            <div className="grid grid-cols-12 gap-3 mb-3.5 items-start">
              {/* KANAN (RTL col 1): ايام التأخر */}
              <div className="col-span-4">
                <table className="w-full border-collapse border border-black text-black">
                  <thead>
                    <tr>
                      <th colSpan={2} className="text-center font-bold">
                        ايام التأخر
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="w-2/3 text-right font-bold">باذن</td>
                      <td className="w-1/3 text-center font-bold">
                        {formatNum(evalSummary.izin6Bln)}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-right font-bold">بغيره</td>
                      <td className="text-center font-bold">
                        {formatNum(evalSummary.alpha6Bln)}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-right font-bold">بمرض</td>
                      <td className="text-center font-bold">
                        {formatNum(evalSummary.sakit6Bln)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* KIRI (RTL col 2): RINGKASAN 5 BAROMETER & KEPUTUSAN KENAIKAN KELAS */}
              <div className="col-span-8">
                <table
                  data-testid="arabic-raport-5-barometer-table"
                  className="w-full border-collapse border border-black text-black"
                >
                  <thead>
                    <tr>
                      <th colSpan={4} className="text-center font-bold">
                        التقييم التراكمي والنتيجة (خلاصة المعايير الخمسة)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="text-right font-bold w-[26%]">المحافظة</td>
                      <td className="text-center font-bold w-[24%]">
                        {formatNum(evalSummary.muhafadzohScore)}
                      </td>
                      <td className="text-right font-bold w-[26%]">قرأة الكتب</td>
                      <td className="text-center font-bold w-[24%]">
                        {formatNum(evalSummary.bacaKitabScore)}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-right font-bold">تفتيش الكتب</td>
                      <td className="text-center font-bold">{evalSummary.koreksianArab}</td>
                      <td className="text-right font-bold">نسبة الحضور</td>
                      <td className="text-center font-bold">
                        {evalSummary.totalSesi6Bln > 0
                          ? `${formatNum(evalSummary.keaktifanPersen)}٪`
                          : '—'}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-right font-bold">النسبة المئوية</td>
                      <td className="text-center font-bold">
                        {formatNum(evalSummary.examPersen)}٪
                      </td>
                      <td className="text-right font-bold">النتيجة</td>
                      <td className="text-center font-bold">{evalSummary.keputusanArab}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 6. KOLOM TANDA TANGAN GANDA (KANAN: المدرّس / KIRI: المدير) */}
            {config.kotaTanggalTtdArab && (
              <div className="text-left text-xs font-semibold mb-1.5 pl-6">
                {config.kotaTanggalTtdArab}
              </div>
            )}

            <div className="grid grid-cols-2 gap-8 pt-1 text-center text-sm text-black">
              {/* KANAN (Anak pertama pada dir="rtl"): المدرّس (Wali Kelas) */}
              <div className="flex flex-col items-center justify-between min-h-[104px]">
                <div className="font-bold text-base">المدرّس</div>
                <div className="h-14 flex items-center justify-center my-1">
                  {waliInfo.ttdUrl ? (
                    <img
                      src={waliInfo.ttdUrl}
                      alt={`Tanda Tangan ${waliInfo.nama}`}
                      style={{ mixBlendMode: 'multiply' }}
                      className="max-h-14 max-w-[160px] object-contain"
                    />
                  ) : null}
                </div>
                <div className="font-bold underline underline-offset-4">
                  {waliInfo.nama || '........................'}
                </div>
              </div>

              {/* KIRI (Anak kedua pada dir="rtl"): المدير (Pengasuh Pondok) */}
              <div className="flex flex-col items-center justify-between min-h-[104px]">
                <div className="font-bold text-base">المدير</div>
                <div className="h-14 flex items-center justify-center my-1">
                  <img
                    src={config.pengasuhTtdUrl || OFFICIAL_TTD_PENGASUH_RAPORT}
                    alt={`Tanda Tangan ${config.pengasuhNama}`}
                    style={{ mixBlendMode: 'multiply' }}
                    className="max-h-14 max-w-[170px] object-contain"
                  />
                </div>
                <div className="font-bold underline underline-offset-4">
                  {config.pengasuhNama || 'Romo KH. M. Saifuddin Amirin'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

