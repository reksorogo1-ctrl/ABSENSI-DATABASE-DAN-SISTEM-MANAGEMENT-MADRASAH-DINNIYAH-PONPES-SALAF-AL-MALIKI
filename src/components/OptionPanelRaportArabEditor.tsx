import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FileText,
  GraduationCap,
  PenTool,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppSettings, KurikulumKitabRecord, RaportArabConfig } from '../types';
import { ALL_6_CLASSES } from '../lib/qrAttendanceService';
import {
  collectKurikulumMapelsForClass,
  DEFAULT_KENAIKAN_THRESHOLDS,
  mergeRaportArabConfig,
  normalizeKelasKey,
  normalizeMapelKey,
  OFFICIAL_LOGO_MADRASAH_RAPORT,
  OFFICIAL_LOGO_PONDOK_RAPORT,
  resolveArabicMapel,
} from '../lib/arabicRaportService';

interface OptionPanelRaportArabEditorProps {
  settings: AppSettings;
  kurikulumList: KurikulumKitabRecord[];
  onSaveSettings: (settings: AppSettings) => void;
}

function readSignatureImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar tanda tangan.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tanda tangan tidak valid.'));
      img.onload = () => {
        const maxWidth = 420;
        const maxHeight = 200;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const OptionPanelRaportArabEditor: React.FC<OptionPanelRaportArabEditorProps> = ({
  settings,
  kurikulumList,
  onSaveSettings,
}) => {
  const [draft, setDraft] = useState<RaportArabConfig>(() => mergeRaportArabConfig(settings));
  const [selectedKelas, setSelectedKelas] = useState<string>(ALL_6_CLASSES[0]);
  const [mapelSearch, setMapelSearch] = useState<string>('');
  const [customMapelName, setCustomMapelName] = useState<string>('');
  const [customFanArab, setCustomFanArab] = useState<string>('');
  const [customKitabArab, setCustomKitabArab] = useState<string>('');
  const [saveBanner, setSaveBanner] = useState<string>('');

  useEffect(() => {
    setDraft(mergeRaportArabConfig(settings));
  }, [settings]);

  const activeClassKey = normalizeKelasKey(selectedKelas);

  const mapelEntries = useMemo(
    () => collectKurikulumMapelsForClass(kurikulumList, draft, selectedKelas),
    [kurikulumList, draft, selectedKelas]
  );

  const filteredMapels = useMemo(() => {
    const q = mapelSearch.trim().toLowerCase();
    if (!q) return mapelEntries;
    return mapelEntries.filter((m) => {
      const resolved = resolveArabicMapel(m.mapelLabel, m.kitabSample, draft, selectedKelas);
      return (
        m.mapelLabel.toLowerCase().includes(q) ||
        m.kitabSample.toLowerCase().includes(q) ||
        resolved.fanArab.includes(q) ||
        resolved.kitabArab.includes(q)
      );
    });
  }, [mapelEntries, mapelSearch, draft, selectedKelas]);

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const nextSettings: AppSettings = {
      ...settings,
      raport_arab_config: draft,
    };
    onSaveSettings(nextSettings);
    setSaveBanner(
      'Format Kop Surat, Pemetaan Fan/Kitab Per Kelas, Ambang Batas Kenaikan, & TTD tersimpan ke Supabase!'
    );
    window.setTimeout(() => setSaveBanner(''), 5000);
  };

  const handleUploadPengasuhTtd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readSignatureImageAsDataUrl(file);
      setDraft((prev) => ({ ...prev, pengasuhTtdUrl: dataUrl }));
    } catch {
      // Abaikan file tidak valid
    }
  };

  const handleUploadWaliTtd = async (kelas: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readSignatureImageAsDataUrl(file);
      setDraft((prev) => ({
        ...prev,
        waliKelasMap: {
          ...prev.waliKelasMap,
          [kelas]: {
            nama: prev.waliKelasMap[kelas]?.nama || 'Wali Kelas',
            ttdUrl: dataUrl,
          },
        },
      }));
    } catch {
      // Abaikan file tidak valid
    }
  };

  const handleUpdateClassMapelMapping = (
    key: string,
    field: 'fanArab' | 'kitabArab',
    value: string,
    fallbackLabel: string,
    fallbackKitab: string
  ) => {
    setDraft((prev) => {
      const prevClassMap = prev.mapelArabByClass?.[activeClassKey] || {};
      const existing =
        prevClassMap[key] || resolveArabicMapel(fallbackLabel, fallbackKitab, prev, selectedKelas);
      return {
        ...prev,
        mapelArabByClass: {
          ...(prev.mapelArabByClass || {}),
          [activeClassKey]: {
            ...prevClassMap,
            [key]: {
              ...existing,
              [field]: value,
            },
          },
        },
      };
    });
  };

  const handleAddCustomMapelForClass = () => {
    const key = normalizeMapelKey(customMapelName);
    if (!key) return;
    setDraft((prev) => {
      const prevClassMap = prev.mapelArabByClass?.[activeClassKey] || {};
      return {
        ...prev,
        mapelArabByClass: {
          ...(prev.mapelArabByClass || {}),
          [activeClassKey]: {
            ...prevClassMap,
            [key]: {
              fanArab: customFanArab.trim() || customMapelName.trim(),
              kitabArab: customKitabArab.trim() || '-',
            },
          },
        },
      };
    });
    setCustomMapelName('');
    setCustomFanArab('');
    setCustomKitabArab('');
  };

  const handleResetClassMapping = () => {
    setDraft((prev) => {
      const nextByClass = { ...(prev.mapelArabByClass || {}) };
      delete nextByClass[activeClassKey];
      return {
        ...prev,
        mapelArabByClass: nextByClass,
      };
    });
  };

  const thresholds = draft.kenaikanThresholds || DEFAULT_KENAIKAN_THRESHOLDS;

  return (
    <form
      onSubmit={handleSave}
      data-testid="option-panel-raport-arab-editor"
      className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-2xl p-4 sm:p-6 space-y-6 shadow-[0_16px_36px_-10px_rgba(0,0,0,0.7)]"
    >
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-400/20">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#106B4E] to-[#084230] border border-emerald-200/35 flex items-center justify-center text-emerald-50 shrink-0 shadow">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-white">
              Format Raport &amp; Pemetaan Kitab Arab
            </h4>
            <p className="text-[11px] text-emerald-200/80 mt-0.5">
              Atur kop surat resmi, pemetaan Fan &amp; Kitab Arab per angkatan (6 kelas), ambang batas kelulusan 5 barometer, serta tanda tangan Pengasuh &amp; Wali Kelas (tersimpan real-time ke Supabase).
            </p>
          </div>
        </div>

        <button
          type="submit"
          data-testid="btn-save-raport-arab-config"
          className="btn-pill-gold-3d min-h-[42px] px-5 py-2 rounded-xl text-xs flex items-center gap-2 whitespace-nowrap self-start sm:self-center"
        >
          <Save className="w-4 h-4" />
          <span>Simpan Format Raport Arab</span>
        </button>
      </div>

      {saveBanner && (
        <div
          role="status"
          className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-400/45 text-emerald-100 text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveBanner}</span>
        </div>
      )}

      {/* BAGIAN 1: KOP SURAT & SEMESTER ARAB */}
      <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-4 space-y-4">
        <h5 className="text-xs font-extrabold text-emerald-200 uppercase tracking-wider border-b border-emerald-400/15 pb-2">
          1. Teks Kop Surat, Tahun Ajaran &amp; Semester Arab
        </h5>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Nama Lembaga Bahasa Arab (Kop Atas)
            </label>
            <input
              type="text"
              dir="rtl"
              value={draft.namaLembagaArab}
              onChange={(e) => setDraft({ ...draft, namaLembagaArab: e.target.value })}
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-base font-bold text-white"
              style={{ fontFamily: "'Amiri', serif" }}
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Nama Lembaga Latin (Kop Tengah)
            </label>
            <input
              type="text"
              value={draft.namaLembagaLatin}
              onChange={(e) => setDraft({ ...draft, namaLembagaLatin: e.target.value })}
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs font-bold text-white"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Alamat Lengkap Kop Surat
            </label>
            <input
              type="text"
              value={draft.alamatKop}
              onChange={(e) => setDraft({ ...draft, alamatKop: e.target.value })}
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Website / Email / Kontak Kop (Opsional)
            </label>
            <input
              type="text"
              value={draft.websiteEmailKop || ''}
              onChange={(e) => setDraft({ ...draft, websiteEmailKop: e.target.value })}
              placeholder="Contoh: www.almaliki.ponpes.id • info@almaliki.ponpes.id"
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Judul Utama Raport Arab
            </label>
            <input
              type="text"
              dir="rtl"
              value={draft.judulRaportArab}
              onChange={(e) => setDraft({ ...draft, judulRaportArab: e.target.value })}
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-base font-bold text-white"
              style={{ fontFamily: "'Amiri', serif" }}
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Subjudul Semester 1 (Ganjil) Arab
            </label>
            <input
              type="text"
              dir="rtl"
              value={draft.subjudulSemester1Arab}
              onChange={(e) => setDraft({ ...draft, subjudulSemester1Arab: e.target.value })}
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-sm text-white"
              style={{ fontFamily: "'Amiri', serif" }}
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Subjudul Semester 2 (Genap) Arab
            </label>
            <input
              type="text"
              dir="rtl"
              value={draft.subjudulSemester2Arab}
              onChange={(e) => setDraft({ ...draft, subjudulSemester2Arab: e.target.value })}
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-sm text-white"
              style={{ fontFamily: "'Amiri', serif" }}
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Tahun Ajaran Arab
            </label>
            <input
              type="text"
              dir="rtl"
              value={draft.tahunAjaranArab || ''}
              onChange={(e) => setDraft({ ...draft, tahunAjaranArab: e.target.value })}
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-sm text-white"
              style={{ fontFamily: "'Amiri', serif" }}
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Kota &amp; Tanggal Tanda Tangan (Opsional)
            </label>
            <input
              type="text"
              dir="rtl"
              value={draft.kotaTanggalTtdArab || ''}
              onChange={(e) => setDraft({ ...draft, kotaTanggalTtdArab: e.target.value })}
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-sm text-white"
              style={{ fontFamily: "'Amiri', serif" }}
            />
          </div>

          {/* Pengaturan 2 Logo Resmi Kop Surat (Kanan & Kiri) */}
          <div className="md:col-span-2 pt-3 border-t border-emerald-400/15 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-200">
                2 Logo Resmi Kop Surat Raport Arab (Kanan &amp; Kiri Simetris)
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    logoMadrasahUrl: OFFICIAL_LOGO_MADRASAH_RAPORT,
                    logoPondokUrl: OFFICIAL_LOGO_PONDOK_RAPORT,
                  })
                }
                className="btn-pill-dark-3d min-h-[32px] px-3 rounded-lg text-[11px] flex items-center gap-1.5"
              >
                <RotateCcw className="w-3 h-3 text-emerald-300" />
                <span>Reset 2 Logo Resmi</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#041D15] border border-emerald-400/25 flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg bg-white p-1 border border-stone-300 shrink-0 flex items-center justify-center">
                  <img
                    src={draft.logoMadrasahUrl || OFFICIAL_LOGO_MADRASAH_RAPORT}
                    alt="Logo 1 Madrasah Diniyah Almaliki"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <label className="text-[11px] font-bold text-emerald-200 block">
                    Logo 1 (Madrasah Diniyah Almaliki — Sisi Kanan)
                  </label>
                  <input
                    type="text"
                    value={draft.logoMadrasahUrl || ''}
                    onChange={(e) => setDraft({ ...draft, logoMadrasahUrl: e.target.value })}
                    placeholder={OFFICIAL_LOGO_MADRASAH_RAPORT}
                    className="w-full min-h-[36px] bg-[#02110C] border border-emerald-400/35 rounded-lg px-2.5 text-[11px] text-white"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#041D15] border border-emerald-400/25 flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg bg-white p-1 border border-stone-300 shrink-0 flex items-center justify-center">
                  <img
                    src={draft.logoPondokUrl || OFFICIAL_LOGO_PONDOK_RAPORT}
                    alt="Logo 2 Pondok Pesantren Almaliki Pekalongan"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <label className="text-[11px] font-bold text-emerald-200 block">
                    Logo 2 (Pondok Pesantren Almaliki — Sisi Kiri)
                  </label>
                  <input
                    type="text"
                    value={draft.logoPondokUrl || ''}
                    onChange={(e) => setDraft({ ...draft, logoPondokUrl: e.target.value })}
                    placeholder={OFFICIAL_LOGO_PONDOK_RAPORT}
                    className="w-full min-h-[36px] bg-[#02110C] border border-emerald-400/35 rounded-lg px-2.5 text-[11px] text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BAGIAN 2: TANDA TANGAN PENGASUH (المدير) & 6 WALI KELAS (المدرّس) */}
      <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-4 space-y-4">
        <h5 className="text-xs font-extrabold text-emerald-200 uppercase tracking-wider border-b border-emerald-400/15 pb-2 flex items-center gap-2">
          <PenTool className="w-4 h-4 text-emerald-400" />
          <span>2. Tanda Tangan Pengasuh (المدير) &amp; Wali Kelas 6 Kelas (المدرّس)</span>
        </h5>

        {/* Pengasuh Pondok (المدير) */}
        <div className="p-4 rounded-xl bg-[#041D15] border border-emerald-400/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-white">
              Pengasuh Pondok (المدير) — Kolom Tanda Tangan Kiri
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="text-[11px] text-emerald-200 block mb-1">Nama Pengasuh</label>
              <input
                type="text"
                value={draft.pengasuhNama}
                onChange={(e) => setDraft({ ...draft, pengasuhNama: e.target.value })}
                className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-3 text-xs text-white font-semibold"
              />
            </div>

            <div>
              <label className="text-[11px] text-emerald-200 block mb-1">URL Gambar TTD Pengasuh</label>
              <input
                type="text"
                value={draft.pengasuhTtdUrl || ''}
                onChange={(e) => setDraft({ ...draft, pengasuhTtdUrl: e.target.value })}
                placeholder="https://... atau Upload PNG di kanan"
                className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-3 text-xs text-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="btn-pill-dark-3d min-h-[40px] px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap flex-1 justify-center">
                <Upload className="w-3.5 h-3.5 text-emerald-300" />
                <span>Upload Gambar TTD</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadPengasuhTtd}
                  className="hidden"
                />
              </label>
              {draft.pengasuhTtdUrl && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, pengasuhTtdUrl: '' })}
                  className="min-h-[40px] px-2.5 rounded-xl bg-rose-950 border border-rose-500/45 text-rose-200 text-xs"
                  title="Hapus Tanda Tangan"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {draft.pengasuhTtdUrl && (
            <div className="bg-white rounded-xl p-2 inline-flex items-center gap-3 border border-stone-300">
              <img
                src={draft.pengasuhTtdUrl}
                alt="Preview TTD Pengasuh"
                className="max-h-14 object-contain"
              />
              <span className="text-[11px] font-bold text-black pr-2">{draft.pengasuhNama}</span>
            </div>
          )}
        </div>

        {/* 6 Wali Kelas (المدرّس) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {ALL_6_CLASSES.map((kelas) => {
            const w = draft.waliKelasMap[kelas] || { nama: '', ttdUrl: '' };
            return (
              <div
                key={kelas}
                className="p-3.5 rounded-xl bg-[#041D15] border border-emerald-400/20 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-emerald-300">
                    Wali Kelas (المدرّس) • {kelas}
                  </span>
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={w.nama}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        waliKelasMap: {
                          ...prev.waliKelasMap,
                          [kelas]: { ...w, nama: e.target.value },
                        },
                      }))
                    }
                    placeholder={`Nama Wali Kelas ${kelas}...`}
                    className="w-full min-h-[38px] bg-[#02110C] border border-emerald-400/30 rounded-xl px-3 text-xs text-white font-semibold"
                  />

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={w.ttdUrl || ''}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          waliKelasMap: {
                            ...prev.waliKelasMap,
                            [kelas]: { ...w, ttdUrl: e.target.value },
                          },
                        }))
                      }
                      placeholder="URL gambar TTD atau upload..."
                      className="flex-1 min-w-0 min-h-[38px] bg-[#02110C] border border-emerald-400/30 rounded-xl px-3 text-xs text-white"
                    />
                    <label className="btn-pill-dark-3d min-h-[38px] px-3 rounded-xl text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0">
                      <Upload className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadWaliTtd(kelas, e)}
                        className="hidden"
                      />
                    </label>
                    {w.ttdUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            waliKelasMap: {
                              ...prev.waliKelasMap,
                              [kelas]: { ...w, ttdUrl: '' },
                            },
                          }))
                        }
                        className="min-h-[38px] px-2.5 rounded-xl bg-rose-950 border border-rose-500/45 text-rose-200"
                        title="Hapus TTD"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {w.ttdUrl && (
                    <div className="bg-white rounded-lg p-1.5 inline-block border border-stone-300">
                      <img src={w.ttdUrl} alt={`TTD ${kelas}`} className="max-h-11 object-contain" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* BAGIAN 3: PEMETAAN FAN (الفنون) & KITAB (الكتب الدراسية) BAHASA ARAB EDITABEL PER KELAS */}
      <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pb-2 border-b border-emerald-400/15">
          <div>
            <h5 className="text-xs font-extrabold text-emerald-200 uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-400" />
              <span>3. Pemetaan Nama Fan (الفنون) &amp; Kitab (الكتب الدراسية) Per Kelas</span>
            </h5>
            <p className="text-[11px] text-emerald-300/75 mt-0.5">
              Daftar pelajaran mengikuti kolom aktif di tabel Nilai Ujian kelas terpilih dan dicetak 100% sinkron pada Raport Arab.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-emerald-300/70 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={mapelSearch}
                onChange={(e) => setMapelSearch(e.target.value)}
                placeholder="Cari mapel kelas ini..."
                className="min-h-[36px] pl-8 pr-3 rounded-xl bg-[#041D15] border border-emerald-400/30 text-xs text-white w-44"
              />
            </div>

            <button
              type="button"
              onClick={handleResetClassMapping}
              className="btn-pill-dark-3d min-h-[36px] px-3 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-300" />
              <span>Reset Kelas Ini</span>
            </button>
          </div>
        </div>

        {/* Selector 6 Kelas / Angkatan */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {ALL_6_CLASSES.map((cls) => {
            const isSelected = normalizeKelasKey(cls) === activeClassKey;
            const countClassMapels = kurikulumList.filter(
              (k) => normalizeKelasKey(k.kelas) === normalizeKelasKey(cls)
            ).length;
            return (
              <button
                key={cls}
                type="button"
                data-testid={`raport-arab-class-tab-${cls.replace(/\s+/g, '_')}`}
                onClick={() => setSelectedKelas(cls)}
                className={`px-2.5 py-2 rounded-xl text-xs flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  isSelected ? 'btn-pill-gold-3d' : 'btn-pill-dark-3d'
                }`}
              >
                <span className="font-bold whitespace-nowrap">{cls}</span>
                <span className="text-[10px] opacity-85 tabular-nums">{countClassMapels} Mapel</span>
              </button>
            );
          })}
        </div>

        {/* Header Kolom Pemetaan */}
        <div className="hidden md:grid grid-cols-12 gap-2.5 px-2.5 text-[11px] font-bold text-emerald-300/80 uppercase tracking-wider">
          <div className="col-span-4">Mata Pelajaran (Tabel Ujian {selectedKelas})</div>
          <div className="col-span-3 text-right" dir="rtl">الفنون (Nama Fan Arab)</div>
          <div className="col-span-5 text-right" dir="rtl">الكتب الدراسية (Nama Kitab Arab)</div>
        </div>

        <div className="max-h-[380px] overflow-y-auto space-y-2 pr-1">
          {filteredMapels.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#041D15] border border-emerald-400/20 text-center text-xs text-emerald-200/75">
              Belum ada mata pelajaran aktif untuk kelas <strong>{selectedKelas}</strong>.
            </div>
          ) : (
            filteredMapels.map((entry) => {
              const current = resolveArabicMapel(
                entry.mapelLabel,
                entry.kitabSample,
                draft,
                selectedKelas
              );
              const hasClassOverride = Boolean(draft.mapelArabByClass?.[activeClassKey]?.[entry.key]);

              return (
                <div
                  key={`${activeClassKey}-${entry.key}`}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center p-2.5 rounded-xl bg-[#041D15] border border-emerald-400/15"
                >
                  <div className="md:col-span-4 min-w-0">
                    <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                      <span>{entry.mapelLabel}</span>
                      {hasClassOverride && (
                        <span className="text-[10px] text-emerald-300 font-semibold">• Khusus Kelas</span>
                      )}
                    </div>
                    {entry.kitabSample && (
                      <div className="text-[10px] text-emerald-300/75 truncate">{entry.kitabSample}</div>
                    )}
                  </div>

                  <div className="md:col-span-3">
                    <input
                      type="text"
                      dir="rtl"
                      value={current.fanArab}
                      onChange={(e) =>
                        handleUpdateClassMapelMapping(
                          entry.key,
                          'fanArab',
                          e.target.value,
                          entry.mapelLabel,
                          entry.kitabSample
                        )
                      }
                      placeholder="الفنون..."
                      className="w-full min-h-[36px] bg-[#02110C] border border-emerald-400/30 rounded-lg px-2.5 text-sm font-bold text-white"
                      style={{ fontFamily: "'Amiri', serif" }}
                    />
                  </div>

                  <div className="md:col-span-5">
                    <input
                      type="text"
                      dir="rtl"
                      value={current.kitabArab}
                      onChange={(e) =>
                        handleUpdateClassMapelMapping(
                          entry.key,
                          'kitabArab',
                          e.target.value,
                          entry.mapelLabel,
                          entry.kitabSample
                        )
                      }
                      placeholder="الكتب الدراسية..."
                      className="w-full min-h-[36px] bg-[#02110C] border border-emerald-400/30 rounded-lg px-2.5 text-sm text-white"
                      style={{ fontFamily: "'Amiri', serif" }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Tambah Pemetaan Mapel Baru untuk Kelas Terpilih */}
        <div className="pt-2 border-t border-emerald-400/15 grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
          <div className="md:col-span-4">
            <input
              type="text"
              value={customMapelName}
              onChange={(e) => setCustomMapelName(e.target.value)}
              placeholder={`Mapel tambahan (${selectedKelas})...`}
              className="w-full min-h-[38px] bg-[#041D15] border border-emerald-400/30 rounded-xl px-3 text-xs text-white"
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="text"
              dir="rtl"
              value={customFanArab}
              onChange={(e) => setCustomFanArab(e.target.value)}
              placeholder="الفنون (Arab)..."
              className="w-full min-h-[38px] bg-[#041D15] border border-emerald-400/30 rounded-xl px-3 text-sm text-white"
              style={{ fontFamily: "'Amiri', serif" }}
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="text"
              dir="rtl"
              value={customKitabArab}
              onChange={(e) => setCustomKitabArab(e.target.value)}
              placeholder="الكتب (Arab)..."
              className="w-full min-h-[38px] bg-[#041D15] border border-emerald-400/30 rounded-xl px-3 text-sm text-white"
              style={{ fontFamily: "'Amiri', serif" }}
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleAddCustomMapelForClass}
              className="btn-pill-dark-3d w-full min-h-[38px] px-3 rounded-xl text-xs flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-300" />
              <span>Tambah</span>
            </button>
          </div>
        </div>
      </div>

      {/* BAGIAN 4: AMBANG BATAS KELULUSAN & KENAIKAN SANTRI (5 BAROMETER REAL-TIME) */}
      <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-emerald-400/15">
          <h5 className="text-xs font-extrabold text-emerald-200 uppercase tracking-wider flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-emerald-400" />
            <span>4. Ambang Batas Keputusan Kenaikan Santri (5 Barometer)</span>
          </h5>
          <span className="text-[11px] text-emerald-300/80">
            Skor Koreksian: Tam = 90 · Naqis + Her = 50 · Naqis tanpa Her = 0
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="p-3.5 rounded-xl bg-[#041D15] border border-emerald-500/35 space-y-1.5">
            <label className="text-xs font-bold text-emerald-300 block">
              Minimal Skor Gabungan NAIK KELAS (Hijau)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              data-testid="input-threshold-naik-kelas"
              value={thresholds.minSkorNaikKelas}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  kenaikanThresholds: {
                    ...thresholds,
                    minSkorNaikKelas: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  },
                }))
              }
              className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/40 rounded-xl px-3 text-sm font-mono font-bold text-emerald-300 tabular-nums"
            />
            <p className="text-[11px] text-emerald-200/75">
              Skor gabungan ≥ nilai ini &amp; keaktifan memenuhi syarat berstatus NAIK KELAS.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#041D15] border border-amber-500/35 space-y-1.5">
            <label className="text-xs font-bold text-amber-300 block">
              Minimal Skor NAIK BERSYARAT (Kuning)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              data-testid="input-threshold-naik-bersyarat"
              value={thresholds.minSkorNaikBersyarat}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  kenaikanThresholds: {
                    ...thresholds,
                    minSkorNaikBersyarat: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  },
                }))
              }
              className="w-full min-h-[40px] bg-[#02110C] border border-amber-400/40 rounded-xl px-3 text-sm font-mono font-bold text-amber-300 tabular-nums"
            />
            <p className="text-[11px] text-emerald-200/75">
              Di bawah batas ini otomatis berstatus TIDAK NAIK (Merah).
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#041D15] border border-emerald-400/25 space-y-1.5">
            <label className="text-xs font-bold text-emerald-200 block">
              Minimal Keaktifan Absensi 6 Bulan (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              data-testid="input-threshold-keaktifan"
              value={thresholds.minKeaktifanPersen}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  kenaikanThresholds: {
                    ...thresholds,
                    minKeaktifanPersen: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  },
                }))
              }
              className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-3 text-sm font-mono font-bold text-white tabular-nums"
            />
            <p className="text-[11px] text-emerald-200/75">
              Jika keaktifan 6 bulan di bawah batas ini saat sesi absensi ada, status turun menjadi NAIK BERSYARAT.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
};
