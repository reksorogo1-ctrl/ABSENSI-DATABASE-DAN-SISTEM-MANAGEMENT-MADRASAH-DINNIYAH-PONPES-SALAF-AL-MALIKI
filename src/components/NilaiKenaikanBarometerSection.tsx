import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sliders,
  GraduationCap,
} from 'lucide-react';
import { RaportKenaikanThresholds, Santri } from '../types';
import { Santri5BarometerEvaluation } from '../lib/kenaikanBarometerService';

interface NilaiKenaikanBarometerSectionProps {
  selectedKelas: string;
  selectedSemester: string;
  santriList: Santri[];
  evaluationsMap: Map<string, Santri5BarometerEvaluation>;
  thresholds: RaportKenaikanThresholds;
  onPrintArabicRaport: (santri: Santri) => void;
  onOpenThresholdSettings: () => void;
}

export const NilaiKenaikanBarometerSection: React.FC<NilaiKenaikanBarometerSectionProps> = ({
  selectedKelas,
  selectedSemester,
  santriList,
  evaluationsMap,
  thresholds,
  onPrintArabicRaport,
  onOpenThresholdSettings,
}) => {
  const counts = santriList.reduce(
    (acc, s) => {
      const ev = evaluationsMap.get(s.id);
      if (ev?.keputusan === 'NAIK KELAS') acc.naik++;
      else if (ev?.keputusan === 'NAIK BERSYARAT') acc.bersyarat++;
      else if (ev?.keputusan === 'TIDAK NAIK') acc.tidak++;
      return acc;
    },
    { naik: 0, bersyarat: 0, tidak: 0 }
  );

  return (
    <div
      data-testid="tabel-status-kenaikan-5-barometer"
      className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-3xl p-4 sm:p-6 space-y-4 shadow-[0_16px_36px_-10px_rgba(0,0,0,0.7)]"
    >
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 pb-3 border-b border-emerald-400/20">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#106B4E] to-[#084230] border border-emerald-200/35 flex items-center justify-center text-emerald-50 shrink-0 shadow">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-base sm:text-lg font-extrabold text-white">
              Evaluasi &amp; Status Kenaikan Santri (Real-Time 6 Bulan)
            </h4>
            <p className="text-xs text-emerald-200/85 mt-0.5">
              Kelas {selectedKelas} · {selectedSemester} · Sinkron otomatis dari Absensi 6 Bulan, Muhafadzoh, Baca Kitab, Koreksian Kitab (Tam=90, Naqis+Her=50, Naqis=0), &amp; Rata-Rata Ujian.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="text-xs font-mono tabular-nums text-emerald-100 bg-[#02110C] border border-emerald-400/25 rounded-xl px-3 py-1.5 flex items-center gap-2.5">
            <span className="text-emerald-300 font-bold">Naik: {counts.naik}</span>
            <span className="text-emerald-500/50">·</span>
            <span className="text-amber-300 font-bold">Bersyarat: {counts.bersyarat}</span>
            <span className="text-emerald-500/50">·</span>
            <span className="text-rose-300 font-bold">Tidak Naik: {counts.tidak}</span>
          </div>

          <button
            type="button"
            onClick={onOpenThresholdSettings}
            className="btn-pill-dark-3d min-h-[38px] px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5 text-emerald-300" />
            <span>Atur Ambang Batas ({thresholds.minSkorNaikKelas} / {thresholds.minSkorNaikBersyarat})</span>
          </button>
        </div>
      </div>

      {/* Tabel 5 Barometer (2D Sticky Lock: Atas & Kiri Solid Anti-Tembus) */}
      <div className="w-full max-w-full max-h-[62vh] overflow-auto rounded-xl border border-emerald-400/25 relative isolate">
        <table className="nilai-2d-sticky-table w-full text-left text-xs border-separate border-spacing-0 min-w-[1060px]">
          <thead>
            <tr>
              <th className="nilai-sticky-col-header py-2.5 px-2.5 font-bold min-w-[190px] sm:min-w-[230px] max-w-[240px] sticky top-0 left-0 z-40 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[6px_4px_12px_rgba(0,0,0,0.8)] text-left">
                <div className="flex items-center gap-2">
                  <span className="w-5 text-center text-emerald-300/80 font-mono text-[10px]">NO</span>
                  <span className="text-[10px] uppercase tracking-wide text-emerald-200">
                    FOTO &amp; NAMA SANTRI
                  </span>
                </div>
              </th>
              <th className="nilai-sticky-top-header py-2.5 px-2.5 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center text-[10px]">
                1. ABSENSI 6 BLN (H/I/S/A) &amp; KEAKTIFAN
              </th>
              <th className="nilai-sticky-top-header py-2.5 px-2 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center text-[10px]">
                2. MUHAFADZOH
              </th>
              <th className="nilai-sticky-top-header py-2.5 px-2 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center text-[10px]">
                3. BACA KITAB
              </th>
              <th className="nilai-sticky-top-header py-2.5 px-2 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center text-[10px]">
                4. KOREKSIAN KITAB
              </th>
              <th className="nilai-sticky-top-header py-2.5 px-2 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center text-[10px]">
                5. RATA² UJIAN (%)
              </th>
              <th className="nilai-sticky-top-header py-2.5 px-2 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center text-[10px]">
                SKOR GABUNGAN
              </th>
              <th className="nilai-sticky-top-header py-2.5 px-2.5 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-r border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center text-[10px]">
                KEPUTUSAN AKHIR
              </th>
              <th className="nilai-sticky-top-header py-2.5 px-2.5 font-bold sticky top-0 z-30 bg-[#072E21] border-b border-emerald-400/30 shadow-[0_4px_10px_rgba(0,0,0,0.7)] text-center text-[10px]">
                RAPORT ARAB (PDF)
              </th>
            </tr>
          </thead>

          <tbody className="bg-[#031811]">
            {santriList.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-emerald-200/75 border-b border-emerald-500/15">
                  Tidak ada santri untuk kelas <strong>{selectedKelas}</strong>.
                </td>
              </tr>
            ) : (
              santriList.map((santri, idx) => {
                const ev = evaluationsMap.get(santri.id);
                if (!ev) return null;

                return (
                  <tr
                    key={`barometer-row-${santri.id}`}
                    data-testid={`barometer-row-${santri.id}`}
                    className="hover:bg-[#06281c] transition-colors"
                  >
                    {/* Sticky Left Column (Solid Opaque bg-[#041D15]) */}
                    <td className="nilai-sticky-col-cell py-2 px-2.5 sticky left-0 z-20 min-w-[190px] sm:min-w-[230px] max-w-[240px] bg-[#041D15] border-r border-emerald-400/30 border-b border-emerald-500/15 shadow-[6px_0_15px_rgba(0,0,0,0.85)]">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold text-emerald-200/80 w-5 text-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="w-7 h-7 rounded-full overflow-hidden bg-emerald-950 border border-emerald-400/45 flex items-center justify-center text-[10px] font-bold text-emerald-200 shrink-0">
                          {santri.fotoThumbnail || santri.foto ? (
                            <img
                              src={santri.fotoThumbnail || santri.foto}
                              alt={santri.nama}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{santri.nama.charAt(0)}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="font-bold text-white text-xs block truncate">
                            {santri.nama}
                          </span>
                          <span className="text-[10px] text-emerald-300/80 font-mono block truncate">
                            NIS: {santri.id}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* 1. Absensi 6 Bulan & Keaktifan */}
                    <td className="p-2 text-center border-r border-emerald-400/15 border-b border-emerald-500/15 font-mono tabular-nums">
                      {ev.totalSesi6Bln > 0 ? (
                        <div className="space-y-0.5">
                          <div className="font-extrabold text-sm text-white">
                            {ev.keaktifanPersen}%
                          </div>
                          <div className="text-[10px] text-emerald-200/80">
                            H:{ev.hadir6Bln} · I:{ev.izin6Bln} · S:{ev.sakit6Bln} · A:{ev.alpha6Bln}
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-emerald-200/65">
                          0 Sesi (Belum diabsen)
                        </div>
                      )}
                    </td>

                    {/* 2. Muhafadzoh */}
                    <td className="p-2 text-center border-r border-emerald-400/15 border-b border-emerald-500/15 font-mono tabular-nums">
                      <div className="font-extrabold text-sm text-white">
                        {ev.muhafadzohScore}
                      </div>
                      <div
                        className={`text-[10px] font-sans font-semibold ${
                          ev.muhafadzohStatusText === 'Rodi'
                            ? 'text-rose-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        {ev.muhafadzohStatusText}
                      </div>
                    </td>

                    {/* 3. Baca Kitab */}
                    <td className="p-2 text-center border-r border-emerald-400/15 border-b border-emerald-500/15 font-mono tabular-nums">
                      <div className="font-extrabold text-sm text-white">
                        {ev.bacaKitabScore}
                      </div>
                      <div className="text-[10px] text-emerald-200/75 font-sans">Qira'atul Kutub</div>
                    </td>

                    {/* 4. Koreksian Kitab */}
                    <td className="p-2 text-center border-r border-emerald-400/15 border-b border-emerald-500/15 tabular-nums">
                      <div
                        className={`font-mono font-extrabold text-sm ${
                          ev.koreksianSkor === 90
                            ? 'text-emerald-300'
                            : ev.koreksianSkor === 50
                            ? 'text-amber-300'
                            : 'text-rose-300'
                        }`}
                      >
                        {ev.koreksianSkor}
                      </div>
                      <div className="text-[10px] text-emerald-100/85 font-semibold">
                        {ev.koreksianLabel}
                      </div>
                    </td>

                    {/* 5. Rata-Rata Ujian & Persentase */}
                    <td className="p-2 text-center border-r border-emerald-400/15 border-b border-emerald-500/15 font-mono tabular-nums">
                      <div className="font-extrabold text-sm text-cyan-300">
                        {ev.examPersen}%
                      </div>
                      <div className="text-[10px] text-emerald-200/75 font-sans">
                        Rata² {ev.examAvg}
                      </div>
                    </td>

                    {/* Skor Gabungan */}
                    <td className="p-2 text-center border-r border-emerald-400/15 border-b border-emerald-500/15 font-mono tabular-nums">
                      <div className="font-black text-base text-white">{ev.skorGabungan}</div>
                      <div className="text-[10px] text-emerald-300/75 font-sans">
                        {ev.activeBarometerCount} Barometer
                      </div>
                    </td>

                    {/* Keputusan Akhir */}
                    <td className="p-2 text-center border-r border-emerald-400/15 border-b border-emerald-500/15">
                      {ev.keputusan === 'NAIK KELAS' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-900/85 border border-emerald-400/50 text-emerald-200 text-[11px] font-extrabold whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                          <span>NAIK KELAS</span>
                        </span>
                      ) : ev.keputusan === 'NAIK BERSYARAT' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-900/85 border border-amber-400/50 text-amber-200 text-[11px] font-extrabold whitespace-nowrap">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span>NAIK BERSYARAT</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-900/85 border border-rose-400/50 text-rose-200 text-[11px] font-extrabold whitespace-nowrap">
                          <XCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                          <span>TIDAK NAIK</span>
                        </span>
                      )}
                    </td>

                    {/* Tombol Cetak Raport Arab (PDF) */}
                    <td className="p-2 text-center border-b border-emerald-500/15">
                      <button
                        type="button"
                        data-testid={`btn-cetak-raport-arab-${santri.id}`}
                        onClick={() => onPrintArabicRaport(santri)}
                        className="btn-pill-gold-3d min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <span>🖨️ Cetak Raport Arab (PDF)</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
