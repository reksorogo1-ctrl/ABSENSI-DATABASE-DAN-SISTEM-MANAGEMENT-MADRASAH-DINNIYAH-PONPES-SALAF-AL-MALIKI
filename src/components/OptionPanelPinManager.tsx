import React, { useMemo, useState, useEffect } from 'react';
import {
  KeyRound, ShieldCheck, Users, UserCheck, Save, Sparkles,
  Search, MessageCircle, Eye, EyeOff, RefreshCw, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { AppSettings, Pengurus, Santri } from '../types';

interface OptionPanelPinManagerProps {
  settings: AppSettings;
  santriList: Santri[];
  pengurusList: Pengurus[];
  onSaveSettings: (settings: AppSettings) => void;
  onUpdateSantriProfile?: (updatedSantri: Santri, oldId?: string) => void;
  onBatchUpdateSantri?: (updatedList: Santri[]) => void;
  onUpdatePengurus?: (pengurus: Pengurus) => void;
  onBatchUpdatePengurus?: (updatedList: Pengurus[]) => void;
}

const isSixDigitPin = (val?: string): boolean => /^\d{6}$/.test((val || '').trim());

const randomSixDigits = (): string => {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
};

const generateUniquePin = (usedPins: Set<string>): string => {
  for (let i = 0; i < 500; i++) {
    const candidate = randomSixDigits();
    if (!usedPins.has(candidate)) {
      usedPins.add(candidate);
      return candidate;
    }
  }
  // Fallback sequential scan
  for (let n = 100000; n <= 999999; n++) {
    const c = String(n);
    if (!usedPins.has(c)) {
      usedPins.add(c);
      return c;
    }
  }
  return randomSixDigits();
};

const formatWaLink = (rawPhone: string | undefined, message: string): string => {
  const encoded = encodeURIComponent(message);
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (digits.length >= 9) {
    const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    return `https://wa.me/${intl}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
};

export const OptionPanelPinManager: React.FC<OptionPanelPinManagerProps> = ({
  settings,
  santriList,
  pengurusList,
  onSaveSettings,
  onUpdateSantriProfile,
  onBatchUpdateSantri,
  onUpdatePengurus,
  onBatchUpdatePengurus,
}) => {
  const [adminPinInput, setAdminPinInput] = useState<string>(settings.pin_admin || '123456');
  const [showAdminPin, setShowAdminPin] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Draft map for individual inline PIN edits
  const [pengurusPinDrafts, setPengurusPinDrafts] = useState<Record<string, string>>({});
  const [santriPinDrafts, setSantriPinDrafts] = useState<Record<string, string>>({});

  const [pengurusSearch, setPengurusSearch] = useState<string>('');
  const [santriSearch, setSantriSearch] = useState<string>('');
  const [santriKelasFilter, setSantriKelasFilter] = useState<string>('SEMUA');
  const [santriPinStatusFilter, setSantriPinStatusFilter] = useState<'all' | 'set' | 'unset'>('all');
  const [santriPage, setSantriPage] = useState<number>(1);
  const PAGE_SIZE = 20;

  useEffect(() => {
    setAdminPinInput(settings.pin_admin || '123456');
  }, [settings.pin_admin]);

  useEffect(() => {
    const pMap: Record<string, string> = {};
    pengurusList.forEach(p => {
      pMap[p.id] = p.pin || '';
    });
    setPengurusPinDrafts(pMap);
  }, [pengurusList]);

  useEffect(() => {
    const sMap: Record<string, string> = {};
    santriList.forEach(s => {
      sMap[s.id] = s.pin || '';
    });
    setSantriPinDrafts(sMap);
  }, [santriList]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setStatusNotice({ type, text });
    window.setTimeout(() => {
      setStatusNotice(prev => (prev?.text === text ? null : prev));
    }, 4500);
  };

  // Global set of all active 6-digit PINs across roles to prevent collisions
  const collectUsedPins = (excludeKey?: string): Set<string> => {
    const set = new Set<string>();
    const adminPin = (settings.pin_admin || '123456').trim();
    if (excludeKey !== 'admin' && isSixDigitPin(adminPin)) {
      set.add(adminPin);
    }
    pengurusList.forEach(p => {
      if (excludeKey !== `pengurus:${p.id}` && isSixDigitPin(p.pin)) {
        set.add(p.pin!.trim());
      }
    });
    santriList.forEach(s => {
      if (excludeKey !== `santri:${s.id}` && isSixDigitPin(s.pin)) {
        set.add(s.pin!.trim());
      }
    });
    return set;
  };

  const handleSaveAdminPin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = adminPinInput.replace(/\D/g, '').slice(0, 6);
    if (!isSixDigitPin(clean)) {
      showToast('err', 'PIN Admin wajib terdiri dari tepat 6 digit angka.');
      return;
    }
    const used = collectUsedPins('admin');
    if (used.has(clean)) {
      showToast('err', 'PIN tersebut sudah digunakan oleh Pengurus atau Walisantri. Gunakan kombinasi 6 digit unik.');
      return;
    }
    onSaveSettings({ ...settings, pin_admin: clean });
    showToast('ok', 'PIN Admin 6 digit berhasil disimpan & disinkronkan ke Supabase.');
  };

  const handleSaveSinglePengurusPin = (pengurus: Pengurus) => {
    const clean = (pengurusPinDrafts[pengurus.id] || '').replace(/\D/g, '').slice(0, 6);
    if (!isSixDigitPin(clean)) {
      showToast('err', `PIN untuk ${pengurus.nama} harus tepat 6 digit angka.`);
      return;
    }
    const used = collectUsedPins(`pengurus:${pengurus.id}`);
    if (used.has(clean)) {
      showToast('err', `PIN ${clean} sudah dipakai akun lain. Pilih angka 6 digit unik.`);
      return;
    }
    if (onUpdatePengurus) {
      onUpdatePengurus({ ...pengurus, pin: clean });
      showToast('ok', `PIN 6 digit untuk ${pengurus.nama} berhasil disimpan ke Supabase.`);
    }
  };

  const handleAutoGeneratePengurusPins = () => {
    const used = collectUsedPins();
    let generatedCount = 0;
    const updatedList = pengurusList.map(p => {
      if (isSixDigitPin(p.pin)) return p;
      generatedCount += 1;
      return { ...p, pin: generateUniquePin(used) };
    });

    if (generatedCount === 0) {
      showToast('ok', 'Semua akun Pengurus sudah memiliki PIN 6 digit yang valid.');
      return;
    }

    if (onBatchUpdatePengurus) {
      onBatchUpdatePengurus(updatedList);
    } else if (onUpdatePengurus) {
      updatedList.forEach(p => onUpdatePengurus(p));
    }
    showToast('ok', `${generatedCount} PIN 6 digit unik berhasil dibuat untuk Pengurus & disimpan ke Supabase.`);
  };

  const handleSaveSingleSantriPin = (santri: Santri) => {
    const clean = (santriPinDrafts[santri.id] || '').replace(/\D/g, '').slice(0, 6);
    if (!isSixDigitPin(clean)) {
      showToast('err', `PIN Walisantri untuk ${santri.nama} harus tepat 6 digit angka.`);
      return;
    }
    const used = collectUsedPins(`santri:${santri.id}`);
    if (used.has(clean)) {
      showToast('err', `PIN ${clean} sudah digunakan santri/pengurus lain. Pilih angka 6 digit unik.`);
      return;
    }
    if (onUpdateSantriProfile) {
      onUpdateSantriProfile({ ...santri, pin: clean });
      showToast('ok', `PIN Walisantri untuk ${santri.nama} (${santri.id}) berhasil disimpan ke Supabase.`);
    }
  };

  const handleAutoGenerateSantriPins = () => {
    const used = collectUsedPins();
    let generatedCount = 0;
    const updatedList = santriList.map(s => {
      if (isSixDigitPin(s.pin)) return s;
      generatedCount += 1;
      return { ...s, pin: generateUniquePin(used) };
    });

    if (generatedCount === 0) {
      showToast('ok', 'Seluruh santri sudah memiliki PIN 6 digit unik.');
      return;
    }

    if (onBatchUpdateSantri) {
      onBatchUpdateSantri(updatedList);
    } else if (onUpdateSantriProfile) {
      updatedList.forEach(s => onUpdateSantriProfile(s));
    }
    showToast('ok', `${generatedCount} PIN 6 digit unik Walisantri berhasil dibuat & disinkronkan real-time ke Supabase.`);
  };

  const kelasOptions = useMemo(() => {
    const set = new Set<string>();
    santriList.forEach(s => {
      if (s.kelas) set.add(s.kelas);
    });
    return ['SEMUA', ...Array.from(set)];
  }, [santriList]);

  const filteredPengurus = useMemo(() => {
    const q = pengurusSearch.trim().toLowerCase();
    if (!q) return pengurusList;
    return pengurusList.filter(
      p =>
        p.nama.toLowerCase().includes(q) ||
        (p.jabatan || '').toLowerCase().includes(q) ||
        (p.mapel || '').toLowerCase().includes(q)
    );
  }, [pengurusList, pengurusSearch]);

  const filteredSantri = useMemo(() => {
    const q = santriSearch.trim().toLowerCase();
    return santriList.filter(s => {
      if (santriKelasFilter !== 'SEMUA' && s.kelas !== santriKelasFilter) return false;
      const hasPin = isSixDigitPin(s.pin);
      if (santriPinStatusFilter === 'set' && !hasPin) return false;
      if (santriPinStatusFilter === 'unset' && hasPin) return false;
      if (!q) return true;
      return (
        s.nama.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.kelas || '').toLowerCase().includes(q)
      );
    });
  }, [santriList, santriSearch, santriKelasFilter, santriPinStatusFilter]);

  const totalSantriPages = Math.max(1, Math.ceil(filteredSantri.length / PAGE_SIZE));
  const pagedSantri = useMemo(() => {
    const safePage = Math.min(santriPage, totalSantriPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSantri.slice(start, start + PAGE_SIZE);
  }, [filteredSantri, santriPage, totalSantriPages]);

  const santriWithPinCount = useMemo(() => santriList.filter(s => isSixDigitPin(s.pin)).length, [santriList]);
  const pengurusWithPinCount = useMemo(() => pengurusList.filter(p => isSixDigitPin(p.pin)).length, [pengurusList]);

  return (
    <div className="card-3d rounded-2xl p-4 sm:p-6 space-y-6" data-testid="option-panel-pin-manager">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d4af37]/25 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/25 to-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300 shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-black text-white text-gold-3d">
              Pengaturan PIN Akses 6 Digit (RBAC)
            </h4>
            <p className="text-[11px] text-emerald-300">
              Atur PIN login 6 digit untuk Admin, Pengurus, dan Walisantri. Tersinkron real-time ke Supabase.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-[#03150F] border border-emerald-400/30 text-emerald-300">
            Pengurus ber-PIN: {pengurusWithPinCount}/{pengurusList.length}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#03150F] border border-amber-300/30 text-amber-300">
            Walisantri ber-PIN: {santriWithPinCount}/{santriList.length}
          </span>
        </div>
      </div>

      {/* Status Banner */}
      {statusNotice && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
            statusNotice.type === 'ok'
              ? 'bg-emerald-950/85 border-emerald-400/50 text-emerald-200'
              : 'bg-red-950/85 border-red-400/50 text-red-200'
          }`}
        >
          {statusNotice.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{statusNotice.text}</span>
        </div>
      )}

      {/* 1. PIN ADMIN (6 DIGIT) */}
      <form
        onSubmit={handleSaveAdminPin}
        className="card-3d-deep rounded-2xl p-4 sm:p-5 border border-amber-300/35 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-300" />
            <h5 className="text-xs sm:text-sm font-black text-amber-300 uppercase tracking-wide">
              1. PIN Login Administrator (6 Digit)
            </h5>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#03150F] border border-amber-300/30 text-amber-200">
            Default: 123456
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <input
              type={showAdminPin ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              data-testid="admin-pin-input"
              value={adminPinInput}
              onChange={(e) => setAdminPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6 digit angka"
              className="w-full bg-[#03150F] border border-amber-300/40 rounded-xl px-4 py-2.5 pr-10 text-sm font-mono font-bold tracking-[0.3em] text-white focus:outline-none focus:border-amber-300"
            />
            <button
              type="button"
              onClick={() => setShowAdminPin(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-300 hover:text-amber-300"
              aria-label="Lihat atau sembunyikan PIN Admin"
            >
              {showAdminPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const used = collectUsedPins('admin');
              setAdminPinInput(generateUniquePin(used));
              setShowAdminPin(true);
            }}
            style={{ touchAction: 'manipulation' }}
            className="px-3.5 py-2.5 rounded-xl bg-[#072B20] border border-emerald-400/30 text-emerald-200 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-[transform,color,background-color] duration-150"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Acak PIN</span>
          </button>

          <button
            type="submit"
            data-testid="save-admin-pin-btn"
            style={{ touchAction: 'manipulation' }}
            className="btn-3d-gold px-5 py-2.5 rounded-xl text-black font-extrabold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-[transform] duration-150"
          >
            <Save className="w-3.5 h-3.5 text-black" />
            <span>Simpan PIN Admin</span>
          </button>
        </div>
      </form>

      {/* 2. PIN PENGURUS / USTADZ (6 DIGIT) */}
      <div className="card-3d-deep rounded-2xl p-4 sm:p-5 border border-emerald-400/25 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-300" />
            <div>
              <h5 className="text-xs sm:text-sm font-black text-white uppercase tracking-wide">
                2. PIN Akses Pengurus / Dewan Asatidz ({pengurusList.length})
              </h5>
              <p className="text-[11px] text-emerald-300/80">
                Setiap pengurus memiliki PIN 6 digit unik untuk masuk cepat ke Dashboard Pengurus.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="auto-generate-pengurus-pin-btn"
            onClick={handleAutoGeneratePengurusPins}
            style={{ touchAction: 'manipulation' }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 text-[#03150F] font-extrabold text-xs flex items-center justify-center gap-1.5 shadow active:scale-95 transition-[transform] duration-150 shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Auto-Generate PIN Pengurus Kosong</span>
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={pengurusSearch}
            onChange={(e) => setPengurusSearch(e.target.value)}
            placeholder="Cari nama pengurus, jabatan, atau mapel..."
            className="w-full bg-[#03150F] border border-emerald-400/25 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder:text-emerald-300/40 focus:outline-none focus:border-amber-300"
          />
        </div>

        <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
          {filteredPengurus.map((p) => {
            const draft = pengurusPinDrafts[p.id] ?? p.pin ?? '';
            const valid = isSixDigitPin(p.pin);
            const waMsg = `Assalamu'alaikum ${p.nama}.\n\nBerikut PIN Akses 6 Digit untuk masuk ke Portal Pengurus ${settings.nama_pesantren || 'Pondok Pesantren Salaf Al-Maliki'}:\n\nPIN Akses: *${draft || '(Belum Diatur)'}*\n\nMohon jaga kerahasiaan PIN Anda.`;
            return (
              <div
                key={p.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-[#03150F] border border-emerald-400/15"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate flex items-center gap-2">
                    <span>{p.nama}</span>
                    {valid ? (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                        Aktif
                      </span>
                    ) : (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                        Belum Diatur
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-emerald-300/75 truncate">
                    {p.jabatan} • {p.mapel || 'Kitab Kuning'}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={draft}
                    onChange={(e) =>
                      setPengurusPinDrafts(prev => ({
                        ...prev,
                        [p.id]: e.target.value.replace(/\D/g, '').slice(0, 6),
                      }))
                    }
                    placeholder="6 digit"
                    className="w-24 bg-[#072B20] border border-amber-300/35 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-center tracking-widest text-white focus:outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const used = collectUsedPins(`pengurus:${p.id}`);
                      setPengurusPinDrafts(prev => ({ ...prev, [p.id]: generateUniquePin(used) }));
                    }}
                    title="Acak PIN Unik"
                    style={{ touchAction: 'manipulation' }}
                    className="p-1.5 rounded-lg bg-[#072B20] border border-emerald-400/25 text-emerald-200 hover:text-amber-300 active:scale-95 transition-[transform,color] duration-150"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveSinglePengurusPin(p)}
                    style={{ touchAction: 'manipulation' }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-[#03150F] font-extrabold text-[11px] flex items-center gap-1 active:scale-95 transition-[transform] duration-150"
                  >
                    <Save className="w-3 h-3" />
                    <span>Simpan</span>
                  </button>
                  {isSixDigitPin(draft) && (
                    <a
                      href={formatWaLink(p.noWa, waMsg)}
                      target="_blank"
                      rel="noreferrer"
                      title="Kirim PIN ke WA"
                      style={{ touchAction: 'manipulation' }}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 active:scale-95 transition-[transform,background-color] duration-150"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span className="hidden md:inline">Kirim WA</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
          {filteredPengurus.length === 0 && (
            <p className="text-center text-xs text-emerald-300/70 py-4">Tidak ada pengurus yang sesuai pencarian.</p>
          )}
        </div>
      </div>

      {/* 3. PIN SANTRI / WALISANTRI (6 DIGIT) */}
      <div className="card-3d-deep rounded-2xl p-4 sm:p-5 border border-amber-300/30 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-amber-300" />
            <div>
              <h5 className="text-xs sm:text-sm font-black text-white uppercase tracking-wide">
                3. PIN Akses Walisantri per Santri ({santriList.length})
              </h5>
              <p className="text-[11px] text-emerald-300/80">
                Buat PIN 6 digit unik untuk setiap wali santri dan bagikan langsung melalui WhatsApp.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="auto-generate-santri-pin-btn"
            onClick={handleAutoGenerateSantriPins}
            style={{ touchAction: 'manipulation' }}
            className="btn-3d-gold px-4 py-2.5 rounded-xl text-black font-extrabold text-xs flex items-center justify-center gap-1.5 shadow active:scale-95 transition-[transform] duration-150 shrink-0"
          >
            <Sparkles className="w-4 h-4 text-black" />
            <span>Auto-Generate PIN 6 Digit Unik</span>
          </button>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={santriSearch}
              onChange={(e) => {
                setSantriSearch(e.target.value);
                setSantriPage(1);
              }}
              placeholder="Cari nama atau NIS santri..."
              className="w-full bg-[#03150F] border border-emerald-400/25 rounded-xl pl-10 pr-3 py-2 text-xs text-white placeholder:text-emerald-300/40 focus:outline-none focus:border-amber-300"
            />
          </div>

          <select
            value={santriKelasFilter}
            onChange={(e) => {
              setSantriKelasFilter(e.target.value);
              setSantriPage(1);
            }}
            className="bg-[#03150F] border border-emerald-400/25 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-300"
          >
            {kelasOptions.map(k => (
              <option key={k} value={k}>
                {k === 'SEMUA' ? 'Semua Kelas / Angkatan' : k}
              </option>
            ))}
          </select>

          <select
            value={santriPinStatusFilter}
            onChange={(e) => {
              setSantriPinStatusFilter(e.target.value as 'all' | 'set' | 'unset');
              setSantriPage(1);
            }}
            className="bg-[#03150F] border border-emerald-400/25 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-300"
          >
            <option value="all">Semua Status PIN</option>
            <option value="set">Sudah Ada PIN 6 Digit</option>
            <option value="unset">Belum Ada PIN</option>
          </select>
        </div>

        {/* Santri List */}
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {pagedSantri.map((s) => {
            const draft = santriPinDrafts[s.id] ?? s.pin ?? '';
            const hasSavedPin = isSixDigitPin(s.pin);
            const waMsg = `Assalamu'alaikum Wali Santri dari *${s.nama}* (NIS: ${s.id}, Kelas: ${s.kelas}).\n\nBerikut PIN Akses 6 Digit untuk masuk ke Portal Walisantri ${settings.nama_pesantren || 'Pondok Pesantren Salaf Al-Maliki'}:\n\nPIN Akses: *${draft}*\n\nMohon simpan PIN ini dan tidak dibagikan kepada pihak lain.`;
            return (
              <div
                key={s.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-[#03150F] border border-emerald-400/15"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate flex items-center gap-2">
                    <span>{s.nama}</span>
                    {hasSavedPin ? (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                        PIN Aktif
                      </span>
                    ) : (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                        Belum Diatur
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-emerald-300/75 truncate">
                    NIS: <span className="font-mono text-amber-200">{s.id}</span> • {s.kelas}
                    {s.namaOrangTua ? ` • Wali: ${s.namaOrangTua}` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={draft}
                    onChange={(e) =>
                      setSantriPinDrafts(prev => ({
                        ...prev,
                        [s.id]: e.target.value.replace(/\D/g, '').slice(0, 6),
                      }))
                    }
                    placeholder="6 digit"
                    className="w-24 bg-[#072B20] border border-amber-300/35 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-center tracking-widest text-white focus:outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const used = collectUsedPins(`santri:${s.id}`);
                      setSantriPinDrafts(prev => ({ ...prev, [s.id]: generateUniquePin(used) }));
                    }}
                    title="Acak PIN Unik"
                    style={{ touchAction: 'manipulation' }}
                    className="p-1.5 rounded-lg bg-[#072B20] border border-emerald-400/25 text-emerald-200 hover:text-amber-300 active:scale-95 transition-[transform,color] duration-150"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveSingleSantriPin(s)}
                    style={{ touchAction: 'manipulation' }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-[#03150F] font-extrabold text-[11px] flex items-center gap-1 active:scale-95 transition-[transform] duration-150"
                  >
                    <Save className="w-3 h-3" />
                    <span>Simpan</span>
                  </button>
                  <a
                    href={formatWaLink(undefined, waMsg)}
                    target="_blank"
                    rel="noreferrer"
                    aria-disabled={!isSixDigitPin(draft)}
                    onClick={(e) => {
                      if (!isSixDigitPin(draft)) {
                        e.preventDefault();
                        showToast('err', `Atur PIN 6 digit untuk ${s.nama} terlebih dahulu sebelum mengirim ke WA.`);
                      }
                    }}
                    style={{ touchAction: 'manipulation' }}
                    className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 active:scale-95 transition-[transform,background-color] duration-150 ${
                      isSixDigitPin(draft)
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-[#072B20] text-emerald-400/50 border border-emerald-500/20'
                    }`}
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>Kirim PIN ke WA</span>
                  </a>
                </div>
              </div>
            );
          })}
          {pagedSantri.length === 0 && (
            <p className="text-center text-xs text-emerald-300/70 py-6">
              Tidak ada data santri yang cocok dengan filter.
            </p>
          )}
        </div>

        {/* Pagination */}
        {totalSantriPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-emerald-400/15 text-xs">
            <span className="text-emerald-300/80">
              Halaman {Math.min(santriPage, totalSantriPages)} dari {totalSantriPages} ({filteredSantri.length} santri)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={santriPage <= 1}
                onClick={() => setSantriPage(p => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg bg-[#03150F] border border-emerald-400/25 text-emerald-200 disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={santriPage >= totalSantriPages}
                onClick={() => setSantriPage(p => Math.min(totalSantriPages, p + 1))}
                className="px-3 py-1 rounded-lg bg-[#03150F] border border-emerald-400/25 text-emerald-200 disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
