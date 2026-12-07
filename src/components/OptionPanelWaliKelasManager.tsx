import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Phone,
  RefreshCw,
  Save,
  Settings2,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  AppSettings,
  GuruPengajar,
  KelasMadrasah,
  MasterWaliKelasRecord,
  Pengurus,
} from '../types';
import { ALL_6_CLASSES } from '../lib/qrAttendanceService';
import {
  lookupTeacherWaNumber,
  normalizeWaliKelasList,
} from '../lib/waliKelasService';
import {
  buildWaliKelasGreeting,
  formatWhatsAppDisplay,
  formatWhatsAppNumber,
} from '../lib/whatsappHelper';
import { WhatsAppDirectButton } from './WhatsAppDirectButton';

function readWaliSignatureAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 420;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png', 0.9));
      };
      img.onerror = () => resolve(String(reader.result || ''));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Gagal membaca gambar tanda tangan.'));
    reader.readAsDataURL(file);
  });
}

interface OptionPanelWaliKelasManagerProps {
  waliKelasList: MasterWaliKelasRecord[];
  guruList: GuruPengajar[];
  pengurusList: Pengurus[];
  settings: AppSettings;
  onSaveWaliKelasList: (
    nextList: MasterWaliKelasRecord[]
  ) => Promise<{ success: boolean; syncedDirectTable: boolean }> | void;
}

export const OptionPanelWaliKelasManager: React.FC<OptionPanelWaliKelasManagerProps> = ({
  waliKelasList,
  guruList,
  pengurusList,
  settings,
  onSaveWaliKelasList,
}) => {
  const [draft, setDraft] = useState<MasterWaliKelasRecord[]>(() =>
    normalizeWaliKelasList(waliKelasList, { guruList, pengurusList, settings })
  );
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string>('');

  useEffect(() => {
    setDraft(normalizeWaliKelasList(waliKelasList, { guruList, pengurusList, settings }));
  }, [waliKelasList, guruList, pengurusList, settings]);

  const teacherOptions = useMemo(() => {
    const map = new Map<string, { nama: string; noWa: string; info: string }>();
    pengurusList.forEach((p) => {
      const name = (p.nama || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          nama: name,
          noWa: formatWhatsAppNumber(p.noWa || p.noHp),
          info: p.jabatan || p.kelasBimbingan || 'Pengurus',
        });
      }
    });
    guruList.forEach((g) => {
      const name = (g.nama || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          nama: name,
          noWa: formatWhatsAppNumber(g.noWa),
          info: g.kelas || 'Asatidz',
        });
      } else if (!existing.noWa && g.noWa) {
        existing.noWa = formatWhatsAppNumber(g.noWa);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.nama.localeCompare(b.nama));
  }, [guruList, pengurusList]);

  const updateRow = (
    kelas: KelasMadrasah,
    patch: Partial<MasterWaliKelasRecord>
  ) => {
    setSaveFeedback('');
    setDraft((prev) =>
      prev.map((row) =>
        row.kelas === kelas
          ? { ...row, ...patch, updatedAt: new Date().toISOString() }
          : row
      )
    );
  };

  const handleSelectTeacher = (kelas: KelasMadrasah, selectedName: string) => {
    if (!selectedName) return;
    const matchedOpt = teacherOptions.find(
      (t) => t.nama.toLowerCase() === selectedName.toLowerCase()
    );
    const resolvedWa =
      matchedOpt?.noWa || lookupTeacherWaNumber(selectedName, guruList, pengurusList);

    setDraft((prev) =>
      prev.map((row) =>
        row.kelas === kelas
          ? {
              ...row,
              namaWaliKelas: selectedName,
              noWa: resolvedWa || row.noWa,
              updatedAt: new Date().toISOString(),
            }
          : row
      )
    );
    setSaveFeedback('');
  };

  const handleUploadTtd = async (
    kelas: KelasMadrasah,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readWaliSignatureAsDataUrl(file);
      updateRow(kelas, { ttdUrl: dataUrl });
    } catch {
      // Abaikan jika gagal membaca berkas
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setSaveFeedback('');
    try {
      const cleanedDraft = draft.map((row) => ({
        ...row,
        namaWaliKelas: row.namaWaliKelas.trim(),
        noWa: formatWhatsAppNumber(row.noWa),
        ttdUrl: row.ttdUrl.trim(),
        updatedAt: new Date().toISOString(),
      }));
      await Promise.resolve(onSaveWaliKelasList(cleanedDraft));
      setSaveFeedback(
        'Master Wali Kelas (1 Tsanawiyah – 3 Aliyah) berhasil disimpan ke Supabase dan disinkronkan ke Raport Bahasa Arab, Portal Wali Santri, serta header tabel kelas.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/25 border-b-2 border-r border-black/80 rounded-2xl p-5 space-y-5 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8)]">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-emerald-400/20">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#02110C] border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0 shadow">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-white">
              Pengaturan Master Wali Kelas (1 Tsanawiyah – 3 Aliyah)
            </h4>
            <p className="text-[11px] text-emerald-200/85 mt-0.5">
              Tersimpan ke database Supabase (<span className="font-mono text-emerald-300">madin_wali_kelas</span>) &amp; tersinkronisasi otomatis ke Portal Wali Santri, Tab Data Santri, Jadwal, Absensi Santri, Nilai Ujian, dan Tanda Tangan Raport Bahasa Arab.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving}
          className="btn-pill-gold-3d px-5 py-2.5 text-xs font-black flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
        >
          {saving ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Menyimpan ke Supabase...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Simpan Master Wali Kelas (6 Kelas)</span>
            </>
          )}
        </button>
      </div>

      {saveFeedback && (
        <div className="p-3.5 rounded-xl bg-emerald-950/90 border border-emerald-400/45 text-emerald-100 text-xs flex items-center gap-2.5 shadow">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveFeedback}</span>
        </div>
      )}

      {/* TABEL / KARTU EDITABLE 6 KELAS BERURUTAN */}
      <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-emerald-400/25 bg-[#02110C]/85 shadow-inner">
        <table className="w-full min-w-[980px] text-left text-xs border-collapse">
          <thead className="bg-[#041D15] text-emerald-300 border-b border-emerald-400/25 uppercase text-[11px] tracking-wider">
            <tr>
              <th className="p-3 w-10 text-center">No</th>
              <th className="p-3 w-40">Kelas</th>
              <th className="p-3 min-w-[260px]">Nama Wali Kelas (Pilih Ustadz / Ketik Manual)</th>
              <th className="p-3 min-w-[200px]">Nomor WhatsApp Aktif</th>
              <th className="p-3 min-w-[250px]">URL / Upload Tanda Tangan (TTD)</th>
              <th className="p-3 w-36 text-center">Tes Chat WA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-400/15">
            {ALL_6_CLASSES.map((kelas, idx) => {
              const row = draft.find((d) => d.kelas === kelas) || {
                kelas,
                namaWaliKelas: '',
                noWa: '',
                ttdUrl: '',
              };
              const cleanedPreview = formatWhatsAppNumber(row.noWa);
              return (
                <tr key={kelas} className="hover:bg-emerald-950/30 transition align-top">
                  <td className="p-3 text-center font-mono font-bold text-emerald-400 pt-4">
                    {idx + 1}
                  </td>
                  <td className="p-3 pt-4">
                    <span className="inline-block px-2.5 py-1 rounded-lg bg-[#072E21] border border-emerald-400/35 text-emerald-200 font-extrabold whitespace-nowrap">
                      {kelas}
                    </span>
                  </td>
                  <td className="p-3 space-y-1.5">
                    <select
                      value={
                        teacherOptions.some(
                          (t) => t.nama.toLowerCase() === row.namaWaliKelas.trim().toLowerCase()
                        )
                          ? teacherOptions.find(
                              (t) => t.nama.toLowerCase() === row.namaWaliKelas.trim().toLowerCase()
                            )?.nama || ''
                          : ''
                      }
                      onChange={(e) => handleSelectTeacher(kelas, e.target.value)}
                      className="w-full min-h-[36px] bg-[#041D15] border border-emerald-400/30 rounded-xl px-2.5 text-[11px] text-emerald-200 focus:outline-none focus:border-emerald-300"
                    >
                      <option value="">-- Pilih dari Daftar Ustadz/Ustadzah --</option>
                      {teacherOptions.map((opt) => (
                        <option key={opt.nama} value={opt.nama}>
                          {opt.nama} ({opt.info})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={row.namaWaliKelas}
                      onChange={(e) => updateRow(kelas, { namaWaliKelas: e.target.value })}
                      placeholder={`Ketik manual nama Wali Kelas ${kelas}...`}
                      className="w-full min-h-[38px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-3 text-xs text-white font-semibold focus:outline-none focus:border-emerald-300"
                    />
                  </td>
                  <td className="p-3 space-y-1.5">
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={row.noWa}
                        onChange={(e) => updateRow(kelas, { noWa: e.target.value })}
                        placeholder="Contoh: 081234567890"
                        className="w-full min-h-[38px] bg-[#02110C] border border-emerald-400/35 rounded-xl pl-8 pr-3 text-xs text-white font-mono focus:outline-none focus:border-emerald-300"
                      />
                    </div>
                    <div className="text-[10px] font-mono text-emerald-300/80">
                      Format WA: {cleanedPreview ? `+${cleanedPreview}` : 'Belum diisi'}
                    </div>
                  </td>
                  <td className="p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={row.ttdUrl}
                        onChange={(e) => updateRow(kelas, { ttdUrl: e.target.value })}
                        placeholder="URL gambar TTD atau upload..."
                        className="flex-1 min-w-0 min-h-[38px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-2.5 text-xs text-white focus:outline-none focus:border-emerald-300"
                      />
                      <label className="btn-pill-dark-3d min-h-[38px] px-2.5 rounded-xl text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0">
                        <Upload className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleUploadTtd(kelas, e)}
                          className="hidden"
                        />
                      </label>
                      {row.ttdUrl && (
                        <button
                          type="button"
                          onClick={() => updateRow(kelas, { ttdUrl: '' })}
                          className="min-h-[38px] px-2 rounded-xl bg-rose-950 border border-rose-500/45 text-rose-200 hover:bg-rose-900"
                          title="Hapus TTD"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {row.ttdUrl && (
                      <div className="bg-white rounded-lg p-1 inline-block border border-emerald-300/40">
                        <img
                          src={row.ttdUrl}
                          alt={`TTD ${kelas}`}
                          className="max-h-10 object-contain"
                        />
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-center pt-4">
                    <WhatsAppDirectButton
                      phone={row.noWa}
                      message={buildWaliKelasGreeting({
                        namaWaliKelas: row.namaWaliKelas || `Wali Kelas ${kelas}`,
                        kelas,
                      })}
                      label="💬 Hubungi WA"
                      size="xs"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface WaliKelasMonitoringTableProps {
  waliKelasList: MasterWaliKelasRecord[];
  onOpenEditor?: () => void;
}

export const WaliKelasMonitoringTable: React.FC<WaliKelasMonitoringTableProps> = ({
  waliKelasList,
  onOpenEditor,
}) => {
  const normalized = normalizeWaliKelasList(waliKelasList);

  return (
    <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/25 border-b-2 border-r border-black/80 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.75)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-400/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-white">
              Daftar Wali Kelas Resmi (1 Tsanawiyah – 3 Aliyah)
            </h4>
            <p className="text-[11px] text-emerald-200/80">
              Tersinkronisasi langsung dengan Master Wali Kelas, Portal Wali Santri, dan Raport Bahasa Arab.
            </p>
          </div>
        </div>

        {onOpenEditor && (
          <button
            type="button"
            onClick={onOpenEditor}
            className="btn-pill-dark-3d px-3.5 py-2 text-xs flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Settings2 className="w-3.5 h-3.5 text-emerald-300" />
            <span>Atur Wali Kelas di Option Panel</span>
          </button>
        )}
      </div>

      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-emerald-400/25 bg-[#02110C]/85">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead className="bg-[#041D15] text-emerald-300 border-b border-emerald-400/25 uppercase text-[11px]">
            <tr>
              <th className="p-3 w-12 text-center">No</th>
              <th className="p-3 w-40">Kelas</th>
              <th className="p-3">Nama Wali Kelas</th>
              <th className="p-3">No. WhatsApp Aktif</th>
              <th className="p-3 text-center">Tanda Tangan Raport</th>
              <th className="p-3 w-40 text-center">Hubungi Langsung</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-400/15">
            {normalized.map((w, idx) => (
              <tr key={w.kelas} className="hover:bg-emerald-950/35 transition">
                <td className="p-3 text-center font-mono font-bold text-emerald-400">{idx + 1}</td>
                <td className="p-3">
                  <span className="px-2.5 py-1 rounded-lg bg-[#072E21] border border-emerald-400/30 text-emerald-200 font-extrabold whitespace-nowrap">
                    {w.kelas}
                  </span>
                </td>
                <td className="p-3 font-bold text-white">{w.namaWaliKelas || '-'}</td>
                <td className="p-3 font-mono text-emerald-200 whitespace-nowrap">
                  {formatWhatsAppDisplay(w.noWa)}
                </td>
                <td className="p-3 text-center">
                  {w.ttdUrl ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                      ✓ TTD Tersedia
                    </span>
                  ) : (
                    <span className="text-[11px] text-emerald-200/50 italic">Belum diunggah</span>
                  )}
                </td>
                <td className="p-3 text-center">
                  <WhatsAppDirectButton
                    phone={w.noWa}
                    message={buildWaliKelasGreeting({
                      namaWaliKelas: w.namaWaliKelas || `Wali Kelas ${w.kelas}`,
                      kelas: w.kelas,
                    })}
                    label="💬 Hubungi WA"
                    size="xs"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
