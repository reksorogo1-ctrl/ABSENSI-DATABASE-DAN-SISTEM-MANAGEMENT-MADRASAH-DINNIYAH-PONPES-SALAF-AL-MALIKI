import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Filter,
  Save,
  Search,
  X
} from 'lucide-react';
import {
  AppSettings,
  GuruPengajar,
  JadwalPelajaran,
  KurikulumKitabRecord,
  Pengurus,
  SilabusMemaknaiRecord
} from '../types';
import { ALL_6_CLASSES, normalizeKelasLabel } from '../lib/qrAttendanceService';
import { isScheduleOwnedByTeacher } from '../serverTime';

interface PengurusSilabusJadwalCardProps {
  pengurus: Pengurus;
  settings: AppSettings;
  jadwalList: JadwalPelajaran[];
  silabusList: SilabusMemaknaiRecord[];
  kurikulumList: KurikulumKitabRecord[];
  guruList?: GuruPengajar[];
  onSaveSilabus?: (rec: SilabusMemaknaiRecord) => void;
}

interface SyllabusScheduleRow {
  rowKey: string;
  jadwal: JadwalPelajaran;
  matchedSilabus?: SilabusMemaknaiRecord;
  namaKitab: string;
  targetMateri: string;
  isSelesai: boolean;
  waktuDisplay: string;
  ustadzDisplay: string;
}

function normalizeMapelTokens(str?: string): string[] {
  return (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

function hasMapelOverlap(a?: string, b?: string): boolean {
  const na = (a || '').toLowerCase().trim();
  const nb = (b || '').toLowerCase().trim();
  if (!na || !nb) return false;
  if (na.includes(nb) || nb.includes(na)) return true;
  const tokensA = normalizeMapelTokens(na);
  const tokensB = normalizeMapelTokens(nb);
  return tokensA.some((t) => tokensB.includes(t));
}

function isSilabusCompleted(status?: string): boolean {
  const s = (status || '').toLowerCase().trim();
  return s === 'selesai diajarkan' || s === 'khatam / tercapai' || s === 'selesai';
}

function safeKelasLabel(raw?: string): string {
  return normalizeKelasLabel(raw || '') || (raw || '').trim().toUpperCase() || '1 TSANAWIYAH';
}

export const PengurusSilabusJadwalCard: React.FC<PengurusSilabusJadwalCardProps> = ({
  pengurus,
  settings,
  jadwalList,
  silabusList,
  kurikulumList,
  guruList = [],
  onSaveSilabus
}) => {
  const [scopeFilter, setScopeFilter] = useState<'saya' | 'semua'>('saya');
  const [kelasFilter, setKelasFilter] = useState<string>('SEMUA');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingRowKey, setEditingRowKey] = useState<string | null>(null);
  const [draftMateri, setDraftMateri] = useState<string>('');
  const [draftKitab, setDraftKitab] = useState<string>('');
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const activeSemester = useMemo(() => {
    const sem = (settings.semester_aktif || '').toLowerCase();
    return sem.includes('2') || sem.includes('genap') ? 'Semester 2' : 'Semester 1';
  }, [settings.semester_aktif]);

  const myJadwalCount = useMemo(
    () => jadwalList.filter((j) => isScheduleOwnedByTeacher(j, pengurus, guruList)).length,
    [jadwalList, pengurus, guruList]
  );

  const rows = useMemo<SyllabusScheduleRow[]>(() => {
    const baseSchedules =
      scopeFilter === 'saya'
        ? jadwalList.filter((j) => isScheduleOwnedByTeacher(j, pengurus, guruList))
        : jadwalList;

    const filteredByKelas = baseSchedules.filter((j) => {
      if (kelasFilter !== 'SEMUA' && normalizeKelasLabel(j.kelas) !== normalizeKelasLabel(kelasFilter)) {
        return false;
      }
      return true;
    });

    const mapped = filteredByKelas.map((j, idx) => {
      const normKelas = safeKelasLabel(j.kelas);
      const jamKeNum = Number(j.jamKe) === 2 ? 2 : 1;
      const jadwalId =
        j.id || `JDW-${normKelas.replace(/\s+/g, '')}-${(j.hari || '').replace(/\s+/g, '')}-${jamKeNum}-${idx}`;

      const isAliyahRow = normKelas.includes('ALIYAH');
      const waktuDisplay =
        j.waktu ||
        (isAliyahRow
          ? jamKeNum === 1
            ? `${settings.qr_aliyah_1_kbm_mulai || '19:30'} - ${settings.qr_aliyah_1_kbm_selesai || '21:00'}`
            : `${settings.qr_aliyah_2_kbm_mulai || '21:30'} - ${settings.qr_aliyah_2_kbm_selesai || '23:00'}`
          : jamKeNum === 1
          ? `${settings.qr_tsanawiyah_1_kbm_mulai || '08:30'} - ${settings.qr_tsanawiyah_1_kbm_selesai || '09:45'}`
          : `${settings.qr_tsanawiyah_2_kbm_mulai || '10:15'} - ${settings.qr_tsanawiyah_2_kbm_selesai || '11:30'}`);

      // 1. Cari kecocokan di tabel Silabus Supabase (prioritas: jadwalId -> kelas+kitab/mapel+ustadz)
      const matchedSilabus =
        silabusList.find((s) => s.jadwalId && j.id && s.jadwalId === j.id) ||
        silabusList.find(
          (s) =>
            s.jadwalId === jadwalId ||
            (normalizeKelasLabel(s.kelas) === normKelas &&
              (!s.semester || s.semester === activeSemester) &&
              (hasMapelOverlap(s.namaKitab, j.mapel) || hasMapelOverlap(s.keterangan, j.mapel)))
        ) ||
        silabusList.find(
          (s) =>
            normalizeKelasLabel(s.kelas) === normKelas &&
            (hasMapelOverlap(s.namaKitab, j.mapel) || hasMapelOverlap(s.targetMateri, j.mapel))
        );

      // 2. Cari kecocokan di Kurikulum Kitab untuk Nama Kitab & Target Materi
      const matchedKurikulum =
        kurikulumList.find(
          (k) =>
            normalizeKelasLabel(k.kelas) === normKelas &&
            (hasMapelOverlap(k.mapel, j.mapel) || hasMapelOverlap(k.kitab, j.mapel))
        ) || undefined;

      const namaKitab =
        matchedSilabus?.namaKitab?.trim() ||
        matchedKurikulum?.kitab?.trim() ||
        j.mapel ||
        'Kitab Kurikulum Madrasah';

      const targetMateri =
        matchedSilabus?.targetMateri?.trim() ||
        matchedSilabus?.materiSaatIni?.trim() ||
        matchedSilabus?.batasAkhir?.trim() ||
        matchedKurikulum?.targetSemester?.trim() ||
        'Target Bab Semester Aktif';

      const ustadzDisplay = j.nama || j.ustadz || matchedSilabus?.ustadzPengampu || pengurus.nama;

      return {
        rowKey: jadwalId,
        jadwal: { ...j, id: jadwalId },
        matchedSilabus,
        namaKitab,
        targetMateri,
        isSelesai: isSilabusCompleted(matchedSilabus?.status),
        waktuDisplay,
        ustadzDisplay
      };
    });

    if (!searchQuery.trim()) return mapped;
    const q = searchQuery.toLowerCase().trim();
    return mapped.filter(
      (r) =>
        r.jadwal.mapel.toLowerCase().includes(q) ||
        r.namaKitab.toLowerCase().includes(q) ||
        r.targetMateri.toLowerCase().includes(q) ||
        r.jadwal.hari.toLowerCase().includes(q) ||
        r.jadwal.kelas.toLowerCase().includes(q) ||
        r.ustadzDisplay.toLowerCase().includes(q)
    );
  }, [
    scopeFilter,
    jadwalList,
    pengurus,
    guruList,
    kelasFilter,
    settings.qr_tsanawiyah_1_kbm_mulai,
    settings.qr_tsanawiyah_1_kbm_selesai,
    settings.qr_tsanawiyah_2_kbm_mulai,
    settings.qr_tsanawiyah_2_kbm_selesai,
    settings.qr_aliyah_1_kbm_mulai,
    settings.qr_aliyah_1_kbm_selesai,
    settings.qr_aliyah_2_kbm_mulai,
    settings.qr_aliyah_2_kbm_selesai,
    silabusList,
    kurikulumList,
    activeSemester,
    searchQuery
  ]);

  const selesaiCount = useMemo(() => rows.filter((r) => r.isSelesai).length, [rows]);
  const belumCount = rows.length - selesaiCount;

  const showSaveToast = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(null), 2600);
  };

  const handleToggleStatus = (row: SyllabusScheduleRow) => {
    if (!onSaveSilabus) return;
    const nextCompleted = !row.isSelesai;
    const normKelas = safeKelasLabel(row.jadwal.kelas);
    const existing = row.matchedSilabus;

    const payload: SilabusMemaknaiRecord = {
      id: existing?.id || `SLB-JDW-${row.rowKey}`,
      namaKitab: row.namaKitab,
      kelas: normKelas,
      tingkatan: normKelas.includes('ALIYAH') ? 'Aliyah' : 'Tsanawiyah',
      semester: existing?.semester || activeSemester,
      mulai: existing?.mulai || 'Bab Awal Kurikulum',
      batasAkhir: existing?.batasAkhir || row.targetMateri,
      materiSaatIni: existing?.materiSaatIni || row.targetMateri,
      targetMateri: row.targetMateri,
      ustadzPengampu: row.ustadzDisplay,
      status: nextCompleted ? 'Selesai Diajarkan' : 'Belum Diajarkan',
      keterangan: existing?.keterangan || `Mapel ${row.jadwal.mapel} (${row.jadwal.hari} Jam Ke-${row.jadwal.jamKe})`,
      jadwalId: row.jadwal.id,
      hariJadwal: row.jadwal.hari,
      jamJadwal: row.waktuDisplay
    };

    onSaveSilabus(payload);
    showSaveToast(
      nextCompleted
        ? `Status "${row.namaKitab}" diperbarui menjadi Selesai Diajarkan di Supabase.`
        : `Status "${row.namaKitab}" dikembalikan ke Belum Diajarkan di Supabase.`
    );
  };

  const handleSaveInlineTarget = (row: SyllabusScheduleRow) => {
    if (!onSaveSilabus) return;
    const normKelas = safeKelasLabel(row.jadwal.kelas);
    const existing = row.matchedSilabus;
    const nextKitab = draftKitab.trim() || row.namaKitab;
    const nextMateri = draftMateri.trim() || row.targetMateri;

    const payload: SilabusMemaknaiRecord = {
      id: existing?.id || `SLB-JDW-${row.rowKey}`,
      namaKitab: nextKitab,
      kelas: normKelas,
      tingkatan: normKelas.includes('ALIYAH') ? 'Aliyah' : 'Tsanawiyah',
      semester: existing?.semester || activeSemester,
      mulai: existing?.mulai || 'Bab Awal Kurikulum',
      batasAkhir: nextMateri,
      materiSaatIni: nextMateri,
      targetMateri: nextMateri,
      ustadzPengampu: row.ustadzDisplay,
      status: row.isSelesai ? 'Selesai Diajarkan' : existing?.status || 'Belum Diajarkan',
      keterangan: existing?.keterangan || `Mapel ${row.jadwal.mapel} (${row.jadwal.hari} Jam Ke-${row.jadwal.jamKe})`,
      jadwalId: row.jadwal.id,
      hariJadwal: row.jadwal.hari,
      jamJadwal: row.waktuDisplay
    };

    onSaveSilabus(payload);
    setEditingRowKey(null);
    showSaveToast(`Target materi & kitab "${nextKitab}" tersimpan ke Supabase.`);
  };

  return (
    <section
      aria-label="Tabel Silabus Pelajaran Terkoneksi Jadwal"
      data-pengurus-reveal
      className="card-3d rounded-2xl sm:rounded-3xl p-4 sm:p-5 lg:p-6 bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8),0_8px_20px_-6px_rgba(16,185,129,0.1)] space-y-4"
    >
      {/* Header & Ringkasan */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-emerald-400/20">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#02110C] border border-emerald-300/35 flex items-center justify-center text-emerald-300 shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-white">
              Tabel Silabus Pelajaran (Terkoneksi Jadwal)
            </h3>
            <p className="text-[11px] text-emerald-200/80">
              Terhubung real-time dengan Jadwal Mengajar &amp; Silabus di Supabase · {activeSemester}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-emerald-200/90 shrink-0">
          <span>Total: <strong className="text-white">{rows.length}</strong> Sesi</span>
          <span aria-hidden="true" className="text-emerald-500/60">·</span>
          <span>Selesai: <strong className="text-emerald-300">{selesaiCount}</strong></span>
          <span aria-hidden="true" className="text-emerald-500/60">·</span>
          <span>Belum: <strong className="text-amber-300">{belumCount}</strong></span>
        </div>
      </div>

      {savedToast && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-950/90 border border-emerald-400/45 text-emerald-100 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* Bar Filter Jadwal & Kelas */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#02110C]/85 border border-emerald-400/20 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#041d15] rounded-xl border border-emerald-400/20">
          <button
            type="button"
            onClick={() => setScopeFilter('saya')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              scopeFilter === 'saya'
                ? 'bg-gradient-to-b from-[#106B4E] to-[#084230] text-white border border-emerald-300/35 shadow'
                : 'text-emerald-200/80 hover:text-white'
            }`}
          >
            Jadwal Saya ({myJadwalCount})
          </button>
          <button
            type="button"
            onClick={() => setScopeFilter('semua')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              scopeFilter === 'semua'
                ? 'bg-gradient-to-b from-[#106B4E] to-[#084230] text-white border border-emerald-300/35 shadow'
                : 'text-emerald-200/80 hover:text-white'
            }`}
          >
            Semua Jadwal ({jadwalList.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 md:max-w-lg">
          <div className="relative flex items-center sm:w-48 shrink-0">
            <Filter className="w-3.5 h-3.5 text-emerald-300 absolute left-3 pointer-events-none" />
            <select
              value={kelasFilter}
              onChange={(e) => setKelasFilter(e.target.value)}
              aria-label="Filter Kelas Silabus"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#041d15] border border-emerald-400/30 text-white text-xs font-semibold outline-none"
            >
              <option value="SEMUA">Semua Kelas (6 Kelas)</option>
              {ALL_6_CLASSES.map((kls) => (
                <option key={kls} value={kls}>
                  {kls}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-emerald-300/75 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari mapel, kitab, atau target bab..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#041d15] border border-emerald-400/30 text-white text-xs placeholder:text-emerald-200/45 outline-none focus:border-emerald-300/60"
            />
          </div>
        </div>
      </div>

      {/* Tabel Silabus Terkoneksi Jadwal */}
      <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-emerald-400/25 bg-[#02110C]/90">
        <table className="w-full min-w-[860px] text-xs text-left border-separate border-spacing-0">
          <thead className="bg-[#031811] text-emerald-200 uppercase text-[11px] font-bold tracking-wider">
            <tr>
              <th className="px-4 py-3 border-b border-emerald-400/25 whitespace-nowrap">
                Hari &amp; Jam Ke-1/2
              </th>
              <th className="px-4 py-3 border-b border-emerald-400/25 whitespace-nowrap">
                Kelas
              </th>
              <th className="px-4 py-3 border-b border-emerald-400/25">
                Mata Pelajaran / Fan
              </th>
              <th className="px-4 py-3 border-b border-emerald-400/25">
                Nama Kitab
              </th>
              <th className="px-4 py-3 border-b border-emerald-400/25">
                Target Materi / Bab Silabus
              </th>
              <th className="px-4 py-3 border-b border-emerald-400/25 text-center whitespace-nowrap">
                Status Capaian
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-400/15">
            {rows.length > 0 ? (
              rows.map((row) => {
                const isEditing = editingRowKey === row.rowKey;
                return (
                  <tr key={row.rowKey} className="hover:bg-emerald-950/35 transition-colors duration-150">
                    <td className="px-4 py-3 whitespace-nowrap align-top">
                      <div className="font-bold text-white">{row.jadwal.hari}</div>
                      <div className="text-[11px] font-mono tabular-nums text-emerald-300 mt-0.5">
                        Jam Ke-{row.jadwal.jamKe} · {row.waktuDisplay}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap align-top">
                      <span className="font-bold text-emerald-100">
                        {normalizeKelasLabel(row.jadwal.kelas)}
                      </span>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="font-bold text-white">{row.jadwal.mapel}</div>
                      {scopeFilter === 'semua' && (
                        <div className="text-[11px] text-emerald-300/80 mt-0.5">
                          {row.ustadzDisplay}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      {isEditing ? (
                        <input
                          type="text"
                          value={draftKitab}
                          onChange={(e) => setDraftKitab(e.target.value)}
                          className="w-full min-w-[160px] px-2.5 py-1.5 rounded-lg bg-[#041d15] border border-emerald-300/45 text-white text-xs font-semibold outline-none"
                          placeholder="Nama kitab..."
                        />
                      ) : (
                        <span className="font-serif font-bold text-emerald-200">
                          {row.namaKitab}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top max-w-[280px]">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={draftMateri}
                            onChange={(e) => setDraftMateri(e.target.value)}
                            className="w-full min-w-[170px] px-2.5 py-1.5 rounded-lg bg-[#041d15] border border-emerald-300/45 text-white text-xs outline-none"
                            placeholder="Target materi / bab..."
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveInlineTarget(row)}
                            title="Simpan Target Materi"
                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shrink-0"
                          >
                            <Save className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingRowKey(null)}
                            title="Batal"
                            className="p-1.5 rounded-lg bg-[#072E21] hover:bg-rose-900/60 text-emerald-200 shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-emerald-100/90 leading-relaxed">
                            {row.targetMateri}
                          </span>
                          {onSaveSilabus && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRowKey(row.rowKey);
                                setDraftKitab(row.namaKitab);
                                setDraftMateri(row.targetMateri);
                              }}
                              title="Edit Target Materi / Kitab"
                              className="p-1 rounded-md text-emerald-300/75 hover:text-white hover:bg-[#072E21] shrink-0 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-center whitespace-nowrap align-top">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(row)}
                        disabled={!onSaveSilabus}
                        className={`min-h-[34px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer active:translate-y-[1px] ${
                          row.isSelesai
                            ? 'bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[2px] border-[#02120D] shadow-[0_4px_12px_rgba(16,185,129,0.2)]'
                            : 'bg-[#072E21] hover:bg-[#0B3F2E] text-amber-200 border border-amber-400/35'
                        }`}
                      >
                        {row.isSelesai ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                            <span>Selesai Diajarkan</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span>Belum Diajarkan</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-emerald-200/75 space-y-2">
                  <p className="text-xs font-semibold">
                    {scopeFilter === 'saya'
                      ? `Belum ditemukan jadwal mengajar untuk ${pengurus.nama} pada filter ini.`
                      : 'Tidak ada jadwal pelajaran yang cocok dengan pencarian atau filter kelas.'}
                  </p>
                  {scopeFilter === 'saya' && jadwalList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setScopeFilter('semua');
                        setKelasFilter('SEMUA');
                      }}
                      className="mt-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 text-xs font-bold border border-emerald-300/30 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Lihat Semua Jadwal Madrasah
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
