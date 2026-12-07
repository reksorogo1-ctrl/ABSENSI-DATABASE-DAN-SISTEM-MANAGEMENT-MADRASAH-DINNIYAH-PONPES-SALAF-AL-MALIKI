import React, { useMemo, useState, useEffect } from 'react';
import { Award, CheckCircle2, Filter, Save, Search } from 'lucide-react';
import { KurikulumKitabRecord, NilaiUjianRecord, Santri } from '../types';
import { ALL_6_CLASSES } from '../lib/qrAttendanceService';

interface PengurusNilaiUjianQuickInputProps {
  santriList: Santri[];
  nilaiList: NilaiUjianRecord[];
  kurikulumList: KurikulumKitabRecord[];
  onSaveBatchNilai?: (records: NilaiUjianRecord[]) => void;
}

export const PengurusNilaiUjianQuickInput: React.FC<PengurusNilaiUjianQuickInputProps> = ({
  santriList,
  nilaiList,
  kurikulumList,
  onSaveBatchNilai
}) => {
  const [selectedKelas, setSelectedKelas] = useState<string>(ALL_6_CLASSES[0]);
  const [selectedSemester, setSelectedSemester] = useState<string>('Semester 1 (Ganjil)');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [draftScores, setDraftScores] = useState<Record<string, Record<string, string>>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const mapelList = useMemo(() => {
    const normalizeKelas = (k?: string) => (k || '').trim().toUpperCase();
    const targetK = normalizeKelas(selectedKelas);
    const items = kurikulumList
      .filter((k) => normalizeKelas(k.kelas) === targetK)
      .map((k) => k.mapel.trim())
      .filter(Boolean);
    const unique = Array.from(new Set(items));
    if (unique.length > 0) return unique;
    return ['Nahwu', 'Shorof', 'Fiqih', 'Tauhid', 'Akhlaq', 'Hadits', 'Tarikh'];
  }, [kurikulumList, selectedKelas]);

  const classSantris = useMemo(() => {
    const targetK = selectedKelas.trim().toUpperCase();
    return santriList.filter((s) => {
      if ((s.kelas || '').trim().toUpperCase() !== targetK) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return s.nama.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
      }
      return true;
    });
  }, [santriList, selectedKelas, searchQuery]);

  useEffect(() => {
    const nextDraft: Record<string, Record<string, string>> = {};
    classSantris.forEach((s) => {
      nextDraft[s.id] = {};
      mapelList.forEach((mapel) => {
        const existing = nilaiList.find(
          (n) =>
            n.idSantri === s.id &&
            n.pelajaran.trim().toLowerCase() === mapel.trim().toLowerCase() &&
            n.semester === selectedSemester
        );
        nextDraft[s.id][mapel] = existing !== undefined ? String(existing.nilai) : '';
      });
    });
    setDraftScores(nextDraft);
  }, [classSantris, mapelList, nilaiList, selectedSemester]);

  const handleScoreChange = (santriId: string, mapel: string, val: string) => {
    const clean = val.replace(/[^0-9]/g, '');
    const bounded = clean === '' ? '' : String(Math.min(100, Math.max(0, Number(clean))));
    setDraftScores((prev) => ({
      ...prev,
      [santriId]: {
        ...(prev[santriId] || {}),
        [mapel]: bounded
      }
    }));
  };

  const commitScores = (targetSantriIds?: string[]) => {
    if (!onSaveBatchNilai) return;
    const recordsToSave: NilaiUjianRecord[] = [];
    const targetList = targetSantriIds
      ? classSantris.filter((s) => targetSantriIds.includes(s.id))
      : classSantris;

    targetList.forEach((s) => {
      const row = draftScores[s.id] || {};
      mapelList.forEach((mapel) => {
        const raw = row[mapel];
        if (raw === undefined || raw === '') return;
        const num = Math.min(100, Math.max(0, Number(raw)));
        if (isNaN(num)) return;
        const existing = nilaiList.find(
          (n) =>
            n.idSantri === s.id &&
            n.pelajaran.trim().toLowerCase() === mapel.trim().toLowerCase() &&
            n.semester === selectedSemester
        );
        recordsToSave.push({
          idRow: existing?.idRow,
          idSantri: s.id,
          nama: s.nama,
          kelas: s.kelas,
          pelajaran: mapel,
          nilai: num,
          semester: selectedSemester
        });
      });
    });

    if (recordsToSave.length > 0) {
      onSaveBatchNilai(recordsToSave);
      setSavedNotice(`Tersimpan real-time ke Supabase (${recordsToSave.length} nilai).`);
      window.setTimeout(() => setSavedNotice(null), 2600);
    }
  };

  return (
    <div className="space-y-5">
      {savedNotice && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-950/90 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* HEADER RINGKAS */}
      <div className="card-3d rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 bg-gradient-to-b from-[#072E21] to-[#031811]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#106B4E] to-[#084230] border border-emerald-300/40 flex items-center justify-center text-emerald-50 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-white">Input Nilai Ujian</h2>
            <p className="text-xs text-emerald-200/80">
              Pilih kelas lalu masukkan nilai per mata pelajaran — sinkron real-time ke Supabase.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => commitScores()}
          className="px-4 py-2 rounded-xl bg-gradient-to-b from-[#106B4E] to-[#084230] hover:from-[#127958] hover:to-[#0a4e39] border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[2px] border-[#02120D] text-emerald-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Simpan Semua Nilai</span>
        </button>
      </div>

      {/* FILTER BAR RINGKAS */}
      <div className="card-3d-glass p-4 rounded-2xl border border-emerald-400/25 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-200 border-b border-white/10 pb-2">
          <Filter className="w-4 h-4 text-emerald-400" />
          <span>Filter Kelas & Semester</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-zinc-300 mb-1">Kelas:</label>
            <select
              value={selectedKelas}
              onChange={(e) => setSelectedKelas(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#03150c] border border-emerald-400/35 text-white text-xs font-semibold"
            >
              {ALL_6_CLASSES.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-300 mb-1">Semester:</label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#03150c] border border-emerald-400/35 text-white text-xs font-semibold"
            >
              <option value="Semester 1 (Ganjil)">Semester 1 (Ganjil)</option>
              <option value="Semester 2 (Genap)">Semester 2 (Genap)</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-300 mb-1">Cari Santri:</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nama / NIS..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#03150c] border border-emerald-400/35 text-white text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* TABEL INPUT MANUAL NILAI UJIAN */}
      <div className="card-3d rounded-2xl border border-emerald-400/25 overflow-hidden bg-[#020e08]/95">
        <div className="px-4 py-3 bg-[#052216] border-b border-emerald-400/20 flex items-center justify-between">
          <span className="text-xs font-black text-emerald-100">
            Kelas {selectedKelas} ({classSantris.length} Santri)
          </span>
          <span className="text-[11px] font-mono tabular-nums text-emerald-300">
            {mapelList.length} Mata Pelajaran
          </span>
        </div>

        <div className="w-full max-w-full max-h-[65vh] overflow-auto relative">
          <table className="w-full text-xs text-left border-separate border-spacing-0 min-w-[680px]">
            <thead>
              <tr>
                <th className="sticky top-0 left-0 z-40 bg-[#072E21] text-emerald-200 p-3 border-b border-r border-emerald-400/30 shadow-[6px_4px_12px_rgba(0,0,0,0.65)] min-w-[180px]">
                  No & Nama Santri
                </th>
                {mapelList.map((m) => (
                  <th
                    key={m}
                    className="sticky top-0 z-30 bg-[#072E21] text-emerald-200 p-3 text-center border-b border-emerald-400/25 min-w-[92px]"
                  >
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {classSantris.length === 0 ? (
                <tr>
                  <td colSpan={mapelList.length + 1} className="p-6 text-center text-zinc-400">
                    Tidak ada santri di kelas {selectedKelas}.
                  </td>
                </tr>
              ) : (
                classSantris.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-white/[0.03] transition">
                    <td className="sticky left-0 z-20 bg-[#041D15] p-3 border-b border-r border-emerald-400/30 shadow-[6px_0_15px_rgba(0,0,0,0.65)]">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono tabular-nums font-bold text-emerald-300 w-5 shrink-0">
                          {idx + 1}.
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate max-w-[140px]">{s.nama}</div>
                          <div className="text-[10px] font-mono text-zinc-400">{s.id}</div>
                        </div>
                      </div>
                    </td>
                    {mapelList.map((m) => {
                      const val = draftScores[s.id]?.[m] ?? '';
                      return (
                        <td key={`${s.id}-${m}`} className="p-2 text-center border-b border-white/5">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={3}
                            value={val}
                            placeholder="-"
                            onChange={(e) => handleScoreChange(s.id, m, e.target.value)}
                            onBlur={() => commitScores([s.id])}
                            className="w-16 px-2 py-1.5 rounded-lg bg-[#03150c] border border-emerald-400/35 focus:border-emerald-300 text-center font-mono tabular-nums font-bold text-white text-xs outline-none"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
