import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  FileCheck2,
  Lock,
  Package,
  Power,
  QrCode,
  RotateCcw,
  Save,
  ShieldCheck
} from 'lucide-react';
import {
  AppSettings,
  HariUjian,
  JadwalUjianKelasConfig,
  KurikulumKitabRecord,
  UjianExamGlobalConfig
} from '../types';
import {
  KELAS_MADRASAH_LIST,
  buildDefaultJadwalUjianForKelas,
  getJadwalUjianForKelas
} from '../lib/ujianExamHelpers';

interface TabJadwalUjianAdminProps {
  config: UjianExamGlobalConfig;
  settings: AppSettings;
  kurikulumList: KurikulumKitabRecord[];
  onSaveExamConfig: (next: UjianExamGlobalConfig) => Promise<void> | void;
  onSaveSettings?: (next: AppSettings) => void;
  onOpenPrintKartuModal: (kelas: string) => void;
  onOpenQrAmplopModal: () => void;
  onOpenExamScannerModal: () => void;
}

export const TabJadwalUjianAdmin: React.FC<TabJadwalUjianAdminProps> = ({
  config,
  settings,
  kurikulumList,
  onSaveExamConfig,
  onSaveSettings,
  onOpenPrintKartuModal,
  onOpenQrAmplopModal,
  onOpenExamScannerModal
}) => {
  const [selectedKelas, setSelectedKelas] = useState<string>(KELAS_MADRASAH_LIST[0]);
  const [isSaving, setIsSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const isModeAktif = config.modeUjianAktif !== false && settings.mode_ujian_aktif !== false;

  const currentClassJadwal = useMemo(
    () => getJadwalUjianForKelas(config, selectedKelas, kurikulumList),
    [config, selectedKelas, kurikulumList]
  );

  const subjectSuggestions = useMemo(() => {
    const norm = selectedKelas.trim().toUpperCase();
    return Array.from(
      new Set(
        kurikulumList
          .filter((k) => (k.kelas || '').trim().toUpperCase() === norm)
          .map((k) => k.mapel.trim())
          .filter(Boolean)
      )
    );
  }, [kurikulumList, selectedKelas]);

  const commitConfig = async (next: UjianExamGlobalConfig, msg?: string) => {
    setIsSaving(true);
    try {
      await Promise.resolve(
        onSaveExamConfig({
          ...next,
          updatedAt: new Date().toISOString(),
          updatedBy: 'Admin Madrasah'
        })
      );
      setSavedMsg(msg || `Jadwal & Pengaturan Ujian kelas ${selectedKelas} tersimpan ke Supabase.`);
      window.setTimeout(() => setSavedMsg(null), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleModeUjian = async () => {
    const nextState = !isModeAktif;
    const nextConfig: UjianExamGlobalConfig = {
      ...config,
      modeUjianAktif: nextState
    };
    if (onSaveSettings) {
      onSaveSettings({
        ...settings,
        mode_ujian_aktif: nextState
      });
    }
    await commitConfig(
      nextConfig,
      nextState
        ? 'Mode Ujian Tahunan DIAKTIFKAN (ON). Scan QR Kartu Ujian & Amplop Soal kini terbuka.'
        : 'Mode Ujian Tahunan DINONAKTIFKAN (OFF). Pemindai QR ujian terkunci aman hingga tahun ajaran berikutnya.'
    );
  };

  const updateClassSchedule = (updater: (prev: JadwalUjianKelasConfig) => JadwalUjianKelasConfig) => {
    const updatedClass = updater(currentClassJadwal);
    const nextMap = {
      ...(config.jadwalUjianPerKelas || {}),
      [selectedKelas]: updatedClass
    };
    commitConfig({
      ...config,
      jadwalUjianPerKelas: nextMap
    });
  };

  const updateSlotLocal = (
    hari: HariUjian,
    field: 'jam1Waktu' | 'jam1Mapel' | 'jam2Waktu' | 'jam2Mapel',
    value: string
  ) => {
    const nextRows = currentClassJadwal.jadwalTulis.map((row) =>
      row.hari === hari ? { ...row, [field]: value } : row
    );
    const nextMap = {
      ...(config.jadwalUjianPerKelas || {}),
      [selectedKelas]: {
        ...currentClassJadwal,
        jadwalTulis: nextRows
      }
    };
    onSaveExamConfig({
      ...config,
      jadwalUjianPerKelas: nextMap
    });
  };

  const updateDateLocal = (
    field: 'tanggalMuhafadzoh' | 'tanggalKoreksian' | 'tanggalBacaKitab',
    value: string
  ) => {
    const nextMap = {
      ...(config.jadwalUjianPerKelas || {}),
      [selectedKelas]: {
        ...currentClassJadwal,
        [field]: value
      }
    };
    onSaveExamConfig({
      ...config,
      jadwalUjianPerKelas: nextMap
    });
  };

  return (
    <div className="space-y-5">
      {savedMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-950/90 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* KARTU SAKELAR UTAMA MODE UJIAN + AKSI CEPAT */}
      <div className="card-3d rounded-3xl p-5 border border-emerald-400/30 space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border shrink-0 ${
                isModeAktif
                  ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                  : 'bg-rose-950 border-rose-400 text-rose-300'
              }`}
            >
              {isModeAktif ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white">
                  Manajemen Ujian Tahunan &amp; Jadwal 6 Kelas
                </h2>
                <span
                  className={`text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded border ${
                    isModeAktif
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-400/50'
                      : 'bg-rose-950 text-rose-300 border-rose-400/50'
                  }`}
                >
                  {isModeAktif ? 'MODE UJIAN: ON' : 'MODE UJIAN: OFF'}
                </span>
              </div>
              <p className="text-xs text-emerald-200/80 mt-1">
                Atur jadwal ujian tulis (Senin–Sabtu) &amp; tanggal ujian lisan per kelas, cetak Kartu Peserta Ujian 2 sisi, cetak QR Amplop Soal, dan kontrol sakelar Mode Ujian.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleModeUjian}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 border cursor-pointer transition ${
                isModeAktif
                  ? 'bg-emerald-700 hover:bg-emerald-600 border-emerald-300 text-white'
                  : 'bg-rose-800 hover:bg-rose-700 border-rose-300 text-white'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>{isModeAktif ? 'Nonaktifkan Mode Ujian (OFF)' : 'Aktifkan Mode Ujian (ON)'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenExamScannerModal}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                isModeAktif ? 'btn-3d-gold' : 'btn-pill-dark-3d opacity-85'
              }`}
            >
              {isModeAktif ? <QrCode className="w-4 h-4" /> : <Lock className="w-4 h-4 text-rose-300" />}
              <span>Scan QR Ujian (Kartu / Amplop)</span>
            </button>
          </div>
        </div>

        {/* BAR AKSI CETAK */}
        <div className="pt-3 border-t border-emerald-400/20 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenPrintKartuModal(selectedKelas)}
              className="btn-3d-emerald px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Cetak Kartu Peserta Ujian ({selectedKelas})</span>
            </button>

            <button
              type="button"
              onClick={onOpenQrAmplopModal}
              className="btn-luxury-teal px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <Package className="w-4 h-4" />
              <span>Cetak QR Amplop Soal (6 Kelas)</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => commitConfig(config, `Seluruh jadwal & pengaturan ujian tersimpan ke Supabase.`)}
            className="btn-3d-gold px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Menyimpan...' : 'Simpan Jadwal ke Supabase'}</span>
          </button>
        </div>
      </div>

      {/* PEMILIHAN 6 KELAS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {KELAS_MADRASAH_LIST.map((kelas) => {
          const isSelected = selectedKelas === kelas;
          return (
            <button
              key={kelas}
              type="button"
              onClick={() => setSelectedKelas(kelas)}
              className={`py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-tight transition ${
                isSelected ? 'btn-pill-gold-3d' : 'btn-pill-dark-3d'
              }`}
            >
              {kelas}
            </button>
          );
        })}
      </div>

      {/* TANGGAL JADWAL UJIAN LISAN / PRAKTIK (TERKONEKSI KE TAB MUHAFADZOH, KOREKSIAN, BACA KITAB & KARTU) */}
      <div className="card-3d rounded-2xl p-4 sm:p-5 border border-emerald-400/25 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-400/20 pb-2.5">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black text-white">
              Jadwal Pelaksanaan Ujian Lisan &amp; Praktik — {selectedKelas}
            </h3>
          </div>
          <span className="text-[11px] text-emerald-300">
            Tersinkron otomatis ke Kartu Peserta &amp; banner atas Tab Ujian
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-[#02110C] border border-emerald-400/25 space-y-1.5">
            <label className="block text-[11px] font-bold text-emerald-200">
              Tanggal Ujian Muhafadzoh:
            </label>
            <input
              type="date"
              value={currentClassJadwal.tanggalMuhafadzoh}
              onChange={(e) => updateDateLocal('tanggalMuhafadzoh', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#041D15] border border-emerald-400/35 text-white text-xs font-mono tabular-nums"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#02110C] border border-emerald-400/25 space-y-1.5">
            <label className="block text-[11px] font-bold text-emerald-200">
              Tanggal Koreksian Kitab:
            </label>
            <input
              type="date"
              value={currentClassJadwal.tanggalKoreksian}
              onChange={(e) => updateDateLocal('tanggalKoreksian', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#041D15] border border-emerald-400/35 text-white text-xs font-mono tabular-nums"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#02110C] border border-emerald-400/25 space-y-1.5">
            <label className="block text-[11px] font-bold text-emerald-200">
              Tanggal Ujian Baca Kitab:
            </label>
            <input
              type="date"
              value={currentClassJadwal.tanggalBacaKitab}
              onChange={(e) => updateDateLocal('tanggalBacaKitab', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#041D15] border border-emerald-400/35 text-white text-xs font-mono tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* TABEL JADWAL UJIAN TULIS (SENIN - SABTU, JAM 1 & JAM 2) */}
      <div className="card-3d rounded-2xl border border-emerald-400/25 overflow-hidden">
        <div className="px-4 py-3 bg-[#072E21] border-b border-emerald-400/20 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-white">
              Jadwal Ujian Tulis Semester (Senin – Sabtu) — {selectedKelas}
            </h3>
            <p className="text-[11px] text-emerald-200/80">
              Ubah jam ujian &amp; mata pelajaran tiap hari. Otomatis dipakai di Kartu Peserta Ujian &amp; Scan QR Amplop Soal.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateClassSchedule(() => buildDefaultJadwalUjianForKelas(selectedKelas, kurikulumList))
            }
            className="btn-pill-dark-3d px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Bawaan Kelas Ini</span>
          </button>
        </div>

        <datalist id={`mapel-datalist-${selectedKelas}`}>
          {subjectSuggestions.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>

        <div className="w-full max-w-full overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[760px]">
            <thead className="bg-[#03140c] text-emerald-200">
              <tr>
                <th className="p-3 w-28">Hari</th>
                <th className="p-3">Jam Ujian Ke-1 (Waktu)</th>
                <th className="p-3">Mata Pelajaran Jam Ke-1</th>
                <th className="p-3">Jam Ujian Ke-2 (Waktu)</th>
                <th className="p-3">Mata Pelajaran Jam Ke-2</th>
              </tr>
            </thead>
            <tbody>
              {currentClassJadwal.jadwalTulis.map((row) => (
                <tr key={row.hari} className="border-t border-white/5">
                  <td className="p-3 font-black text-emerald-200">{row.hari}</td>
                  <td className="p-2.5">
                    <input
                      type="text"
                      value={row.jam1Waktu}
                      onChange={(e) => updateSlotLocal(row.hari, 'jam1Waktu', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#02110C] border border-emerald-400/30 text-white font-mono text-xs"
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="text"
                      list={`mapel-datalist-${selectedKelas}`}
                      value={row.jam1Mapel}
                      onChange={(e) => updateSlotLocal(row.hari, 'jam1Mapel', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#02110C] border border-emerald-400/35 text-amber-200 font-bold text-xs"
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="text"
                      value={row.jam2Waktu}
                      onChange={(e) => updateSlotLocal(row.hari, 'jam2Waktu', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#02110C] border border-emerald-400/30 text-white font-mono text-xs"
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="text"
                      list={`mapel-datalist-${selectedKelas}`}
                      value={row.jam2Mapel}
                      onChange={(e) => updateSlotLocal(row.hari, 'jam2Mapel', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#02110C] border border-emerald-400/35 text-amber-200 font-bold text-xs"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
