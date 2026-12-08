import React, { useState } from 'react';
import {
  Clock,
  Crosshair,
  MapPin,
  QrCode,
  Save,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { AppSettings } from '../types';
import { DEFAULT_GEOFENCE_ZONE } from '../lib/geofencing';
import { getLevelQrConfig } from '../lib/qrAttendanceService';

interface OptionPanelQrGeofencingCardProps {
  visualForm: AppSettings;
  setVisualForm: React.Dispatch<React.SetStateAction<AppSettings>>;
  onSaveSettings: (settings: AppSettings) => void;
  onOpenQrTab?: () => void;
}

const OFFICIAL_QR_DEFAULTS = {
  qr_tsanawiyah_1_scan_mulai: '08:00',
  qr_tsanawiyah_1_tepat_akhir: '08:15',
  qr_tsanawiyah_1_kbm_mulai: '08:30',
  qr_tsanawiyah_1_kbm_selesai: '09:45',
  qr_tsanawiyah_2_scan_mulai: '09:45',
  qr_tsanawiyah_2_tepat_akhir: '10:15',
  qr_tsanawiyah_2_kbm_mulai: '10:15',
  qr_tsanawiyah_2_kbm_selesai: '11:30',
  qr_aliyah_1_scan_mulai: '19:00',
  qr_aliyah_1_tepat_akhir: '19:15',
  qr_aliyah_1_kbm_mulai: '19:30',
  qr_aliyah_1_kbm_selesai: '21:00',
  qr_aliyah_2_scan_mulai: '21:00',
  qr_aliyah_2_tepat_akhir: '21:30',
  qr_aliyah_2_kbm_mulai: '21:30',
  qr_aliyah_2_kbm_selesai: '23:00',
};

export const OptionPanelQrGeofencingCard: React.FC<OptionPanelQrGeofencingCardProps> = ({
  visualForm,
  setVisualForm,
  onSaveSettings,
  onOpenQrTab,
}) => {
  const [gpsLoading, setGpsLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const tsanawiyahCfg = getLevelQrConfig(visualForm, 'TSANAWIYAH');
  const aliyahCfg = getLevelQrConfig(visualForm, 'ALIYAH');

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  };

  const buildSyncedSettings = (source: AppSettings): AppSettings => {
    const ts = getLevelQrConfig(source, 'TSANAWIYAH');
    const al = getLevelQrConfig(source, 'ALIYAH');

    return {
      ...source,
      qr_tsanawiyah_1_scan_mulai: ts.jam1ScanMulai,
      qr_tsanawiyah_1_tepat_akhir: ts.jam1TepatAkhir,
      qr_tsanawiyah_1_kbm_mulai: ts.jam1KbmMulai,
      qr_tsanawiyah_1_kbm_selesai: ts.jam1KbmSelesai,
      qr_tsanawiyah_2_scan_mulai: ts.jam2ScanMulai,
      qr_tsanawiyah_2_tepat_akhir: ts.jam2TepatAkhir,
      qr_tsanawiyah_2_kbm_mulai: ts.jam2KbmMulai,
      qr_tsanawiyah_2_kbm_selesai: ts.jam2KbmSelesai,
      qr_aliyah_1_scan_mulai: al.jam1ScanMulai,
      qr_aliyah_1_tepat_akhir: al.jam1TepatAkhir,
      qr_aliyah_1_kbm_mulai: al.jam1KbmMulai,
      qr_aliyah_1_kbm_selesai: al.jam1KbmSelesai,
      qr_aliyah_2_scan_mulai: al.jam2ScanMulai,
      qr_aliyah_2_tepat_akhir: al.jam2TepatAkhir,
      qr_aliyah_2_kbm_mulai: al.jam2KbmMulai,
      qr_aliyah_2_kbm_selesai: al.jam2KbmSelesai,
      // Sinkronkan juga kunci jam presensi reguler agar konsisten 100% di seluruh modul
      jam_tsanawiyah_1_mulai: ts.jam1ScanMulai,
      jam_tsanawiyah_1_batas_hadir: ts.jam1TepatAkhir,
      jam_tsanawiyah_1_selesai: ts.jam1KbmSelesai,
      jam_tsanawiyah_2_mulai: ts.jam2ScanMulai,
      jam_tsanawiyah_2_batas_hadir: ts.jam2TepatAkhir,
      jam_tsanawiyah_2_selesai: ts.jam2KbmSelesai,
      jam_aliyah_1_mulai: al.jam1ScanMulai,
      jam_aliyah_1_batas_hadir: al.jam1TepatAkhir,
      jam_aliyah_1_selesai: al.jam1KbmSelesai,
      jam_aliyah_2_mulai: al.jam2ScanMulai,
      jam_aliyah_2_batas_hadir: al.jam2TepatAkhir,
      jam_aliyah_2_selesai: al.jam2KbmSelesai,
      qr_jam_1_mulai: ts.jam1KbmMulai,
      qr_jam_1_selesai: ts.jam1KbmSelesai,
      qr_jam_2_mulai: ts.jam2KbmMulai,
      qr_jam_2_selesai: ts.jam2KbmSelesai,
      geofencing_enabled: source.geofencing_enabled !== false,
      geofencing_latitude: Number(source.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude),
      geofencing_longitude: Number(source.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude),
      geofencing_radius_meters: Math.max(5, Number(source.geofencing_radius_meters ?? 100)),
    };
  };

  const handleSaveConfig = () => {
    const updated = buildSyncedSettings(visualForm);
    setVisualForm(updated);
    onSaveSettings(updated);
    showNotice('ok', 'Konfigurasi Jam Mengajar Tsanawiyah & Aliyah, Batas Scan QR, serta Geofencing berhasil disimpan real-time ke Supabase!');
  };

  const handleResetOfficialDefaults = () => {
    const resetMerged: AppSettings = {
      ...visualForm,
      ...OFFICIAL_QR_DEFAULTS,
    };
    const synced = buildSyncedSettings(resetMerged);
    setVisualForm(synced);
    onSaveSettings(synced);
    showNotice('ok', 'Jam Mengajar & Batas Scan QR dikembalikan ke standar resmi Pondok Pesantren Salaf Al-Maliki dan tersimpan ke Supabase.');
  };

  const handleCaptureGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showNotice('err', 'Browser atau perangkat ini tidak mendukung deteksi GPS Geolocation.');
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const updated: AppSettings = buildSyncedSettings({
          ...visualForm,
          geofencing_latitude: lat,
          geofencing_longitude: lng,
        });
        setVisualForm(updated);
        onSaveSettings(updated);
        showNotice(
          'ok',
          `Lokasi GPS saat ini (${lat}, ${lng}, akurasi ~${Math.round(pos.coords.accuracy)}m) berhasil diambil dan disimpan!`
        );
      },
      (err) => {
        setGpsLoading(false);
        showNotice('err', `Gagal mengambil GPS: ${err.message}. Pastikan izin lokasi aktif.`);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const isGeoEnabled = visualForm.geofencing_enabled !== false;

  return (
    <div
      data-testid="qr-geofencing-config-card"
      className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-2xl p-4 sm:p-5 space-y-5 shadow-[0_16px_36px_-10px_rgba(0,0,0,0.7)]"
    >
      {/* Header Kartu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-400/20">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#106B4E] to-[#084230] border border-emerald-200/35 flex items-center justify-center text-emerald-50 shrink-0 shadow">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
              Konfigurasi Jam Mengajar &amp; Batas Scan QR (Tsanawiyah vs Aliyah)
            </h4>
            <p className="text-[11px] text-emerald-200/80 mt-0.5">
              Edit manual jam KBM, jam buka scan tepat waktu, dan batas akhir scan per jenjang. Tersimpan real-time ke Supabase &amp; langsung mengontrol pemindai QR 6 kelas.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetOfficialDefaults}
            className="btn-pill-dark-3d min-h-[40px] px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            <span>Standar Resmi</span>
          </button>
          {onOpenQrTab && (
            <button
              type="button"
              onClick={onOpenQrTab}
              className="btn-pill-dark-3d min-h-[40px] px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-300" />
              <span>Lihat QR 6 Kelas</span>
            </button>
          )}
          <button
            type="button"
            data-testid="btn-save-qr-geofencing"
            onClick={handleSaveConfig}
            className="btn-pill-gold-3d min-h-[40px] px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Konfigurasi QR</span>
          </button>
        </div>
      </div>

      {/* Inline Status Notice */}
      {notice && (
        <div
          role="status"
          className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
            notice.type === 'ok'
              ? 'bg-emerald-950/90 border-emerald-400/45 text-emerald-100'
              : 'bg-rose-950/90 border-rose-400/45 text-rose-100'
          }`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Grid 2 Jenjang: Tsanawiyah (Kiri) & Aliyah (Kanan) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* JENJANG TSANAWIYAH */}
        <div className="bg-[#02110C] border border-emerald-400/25 rounded-2xl p-4 space-y-3.5">
          <div className="flex items-center justify-between border-b border-emerald-400/15 pb-2.5">
            <span className="text-xs font-extrabold text-emerald-200 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-400" />
              <span>Jenjang Tsanawiyah (1, 2, &amp; 3 Tsanawiyah)</span>
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-500/30">
              Sesi Pagi / Siang
            </span>
          </div>

          {/* Tsanawiyah Jam Ke-1 */}
          <div className="p-3.5 rounded-xl bg-[#041D15] border border-emerald-400/20 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-white">Jam Ke-1 Tsanawiyah</span>
              <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                KBM: {tsanawiyahCfg.jam1KbmMulai}–{tsanawiyahCfg.jam1KbmSelesai} WIB
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[10px] text-emerald-200/80 block mb-1">Scan Dibuka</label>
                <input
                  type="time"
                  data-testid="input-qr-ts-1-scan-mulai"
                  value={tsanawiyahCfg.jam1ScanMulai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_tsanawiyah_1_scan_mulai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-amber-300 block mb-1">Batas Tepat Waktu</label>
                <input
                  type="time"
                  data-testid="input-qr-ts-1-tepat-akhir"
                  value={tsanawiyahCfg.jam1TepatAkhir}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_tsanawiyah_1_tepat_akhir: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-amber-400/45 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-amber-200 focus:outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-emerald-200/80 block mb-1">KBM Mulai</label>
                <input
                  type="time"
                  data-testid="input-qr-ts-1-kbm-mulai"
                  value={tsanawiyahCfg.jam1KbmMulai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_tsanawiyah_1_kbm_mulai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-rose-300 block mb-1">Selesai / Tutup Scan</label>
                <input
                  type="time"
                  data-testid="input-qr-ts-1-kbm-selesai"
                  value={tsanawiyahCfg.jam1KbmSelesai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_tsanawiyah_1_kbm_selesai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-rose-400/40 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-rose-300"
                />
              </div>
            </div>
            <p className="text-[10px] text-emerald-300/85">
              Tepat waktu (Hadir): <span className="font-mono font-bold">{tsanawiyahCfg.jam1ScanMulai}–{tsanawiyahCfg.jam1TepatAkhir}</span> • Lewat {tsanawiyahCfg.jam1TepatAkhir} s/d {tsanawiyahCfg.jam1KbmSelesai}: <span className="text-amber-300 font-bold">Terlambat</span>.
            </p>
          </div>

          {/* Tsanawiyah Jam Ke-2 */}
          <div className="p-3.5 rounded-xl bg-[#041D15] border border-emerald-400/20 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-white">Jam Ke-2 Tsanawiyah</span>
              <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                KBM: {tsanawiyahCfg.jam2KbmMulai}–{tsanawiyahCfg.jam2KbmSelesai} WIB
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[10px] text-emerald-200/80 block mb-1">Scan Dibuka</label>
                <input
                  type="time"
                  data-testid="input-qr-ts-2-scan-mulai"
                  value={tsanawiyahCfg.jam2ScanMulai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_tsanawiyah_2_scan_mulai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-amber-300 block mb-1">Batas Tepat Waktu</label>
                <input
                  type="time"
                  data-testid="input-qr-ts-2-tepat-akhir"
                  value={tsanawiyahCfg.jam2TepatAkhir}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_tsanawiyah_2_tepat_akhir: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-amber-400/45 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-amber-200 focus:outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-emerald-200/80 block mb-1">KBM Mulai</label>
                <input
                  type="time"
                  data-testid="input-qr-ts-2-kbm-mulai"
                  value={tsanawiyahCfg.jam2KbmMulai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_tsanawiyah_2_kbm_mulai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-rose-300 block mb-1">Selesai / Tutup Scan</label>
                <input
                  type="time"
                  data-testid="input-qr-ts-2-kbm-selesai"
                  value={tsanawiyahCfg.jam2KbmSelesai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_tsanawiyah_2_kbm_selesai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-rose-400/40 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-rose-300"
                />
              </div>
            </div>
            <p className="text-[10px] text-emerald-300/85">
              Tepat waktu (Hadir): <span className="font-mono font-bold">{tsanawiyahCfg.jam2ScanMulai}–{tsanawiyahCfg.jam2TepatAkhir}</span> • Lewat {tsanawiyahCfg.jam2TepatAkhir} s/d {tsanawiyahCfg.jam2KbmSelesai}: <span className="text-amber-300 font-bold">Terlambat</span>.
            </p>
          </div>
        </div>

        {/* JENJANG ALIYAH */}
        <div className="bg-[#02110C] border border-[#d4af37]/30 rounded-2xl p-4 space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-2.5">
            <span className="text-xs font-extrabold text-[#faebaa] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#d4af37]" />
              <span>Jenjang Aliyah (1, 2, &amp; 3 Aliyah)</span>
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-950/70 text-amber-200 border border-[#d4af37]/35">
              Sesi Malam
            </span>
          </div>

          {/* Aliyah Jam Ke-1 */}
          <div className="p-3.5 rounded-xl bg-[#041D15] border border-[#d4af37]/25 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-white">Jam Ke-1 Aliyah</span>
              <span className="text-[11px] font-mono text-amber-300 tabular-nums">
                KBM: {aliyahCfg.jam1KbmMulai}–{aliyahCfg.jam1KbmSelesai} WIB
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[10px] text-emerald-200/80 block mb-1">Scan Dibuka</label>
                <input
                  type="time"
                  data-testid="input-qr-al-1-scan-mulai"
                  value={aliyahCfg.jam1ScanMulai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_aliyah_1_scan_mulai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-amber-300 block mb-1">Batas Tepat Waktu</label>
                <input
                  type="time"
                  data-testid="input-qr-al-1-tepat-akhir"
                  value={aliyahCfg.jam1TepatAkhir}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_aliyah_1_tepat_akhir: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-amber-400/45 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-amber-200 focus:outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-emerald-200/80 block mb-1">KBM Mulai</label>
                <input
                  type="time"
                  data-testid="input-qr-al-1-kbm-mulai"
                  value={aliyahCfg.jam1KbmMulai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_aliyah_1_kbm_mulai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-rose-300 block mb-1">Selesai / Tutup Scan</label>
                <input
                  type="time"
                  data-testid="input-qr-al-1-kbm-selesai"
                  value={aliyahCfg.jam1KbmSelesai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_aliyah_1_kbm_selesai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-rose-400/40 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-rose-300"
                />
              </div>
            </div>
            <p className="text-[10px] text-amber-200/85">
              Tepat waktu (Hadir): <span className="font-mono font-bold">{aliyahCfg.jam1ScanMulai}–{aliyahCfg.jam1TepatAkhir}</span> • Lewat {aliyahCfg.jam1TepatAkhir} s/d {aliyahCfg.jam1KbmSelesai}: <span className="text-amber-300 font-bold">Terlambat</span>.
            </p>
          </div>

          {/* Aliyah Jam Ke-2 */}
          <div className="p-3.5 rounded-xl bg-[#041D15] border border-[#d4af37]/25 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-white">Jam Ke-2 Aliyah</span>
              <span className="text-[11px] font-mono text-amber-300 tabular-nums">
                KBM: {aliyahCfg.jam2KbmMulai}–{aliyahCfg.jam2KbmSelesai} WIB
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[10px] text-emerald-200/80 block mb-1">Scan Dibuka</label>
                <input
                  type="time"
                  data-testid="input-qr-al-2-scan-mulai"
                  value={aliyahCfg.jam2ScanMulai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_aliyah_2_scan_mulai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-amber-300 block mb-1">Batas Tepat Waktu</label>
                <input
                  type="time"
                  data-testid="input-qr-al-2-tepat-akhir"
                  value={aliyahCfg.jam2TepatAkhir}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_aliyah_2_tepat_akhir: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-amber-400/45 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-amber-200 focus:outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-emerald-200/80 block mb-1">KBM Mulai</label>
                <input
                  type="time"
                  data-testid="input-qr-al-2-kbm-mulai"
                  value={aliyahCfg.jam2KbmMulai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_aliyah_2_kbm_mulai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[10px] text-rose-300 block mb-1">Selesai / Tutup Scan</label>
                <input
                  type="time"
                  data-testid="input-qr-al-2-kbm-selesai"
                  value={aliyahCfg.jam2KbmSelesai}
                  onChange={(e) =>
                    setVisualForm((prev) => ({ ...prev, qr_aliyah_2_kbm_selesai: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[#02110C] border border-rose-400/40 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-rose-300"
                />
              </div>
            </div>
            <p className="text-[10px] text-amber-200/85">
              Tepat waktu (Hadir): <span className="font-mono font-bold">{aliyahCfg.jam2ScanMulai}–{aliyahCfg.jam2TepatAkhir}</span> • Lewat {aliyahCfg.jam2TepatAkhir} s/d {aliyahCfg.jam2KbmSelesai}: <span className="text-amber-300 font-bold">Terlambat</span>.
            </p>
          </div>
        </div>
      </div>

      {/* Blok Geofencing Madrasah */}
      <div className="bg-[#02110C] border border-emerald-400/20 rounded-xl p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-400/15 pb-2">
          <span className="text-xs font-extrabold text-emerald-200 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <span>Validasi Geofencing GPS Madrasah</span>
          </span>

          <button
            type="button"
            data-testid="toggle-qr-geofencing-enabled"
            onClick={() =>
              setVisualForm((prev) => ({
                ...prev,
                geofencing_enabled: prev.geofencing_enabled === false ? true : false,
              }))
            }
            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap border transition-colors ${
              isGeoEnabled
                ? 'bg-emerald-700/90 border-emerald-300/45 text-white'
                : 'bg-slate-900 border-slate-600 text-slate-300'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isGeoEnabled ? 'Geofencing Aktif' : 'Geofencing Nonaktif'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Latitude Madrasah
            </label>
            <input
              type="number"
              step="0.000001"
              data-testid="input-qr-geo-lat"
              value={visualForm.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude}
              onChange={(e) =>
                setVisualForm((prev) => ({
                  ...prev,
                  geofencing_latitude: parseFloat(e.target.value) || 0,
                }))
              }
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300 tabular-nums"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Longitude Madrasah
            </label>
            <input
              type="number"
              step="0.000001"
              data-testid="input-qr-geo-lng"
              value={visualForm.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude}
              onChange={(e) =>
                setVisualForm((prev) => ({
                  ...prev,
                  geofencing_longitude: parseFloat(e.target.value) || 0,
                }))
              }
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300 tabular-nums"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
              Radius Toleransi (Meter)
            </label>
            <input
              type="number"
              min={5}
              max={5000}
              data-testid="input-qr-geo-radius"
              value={visualForm.geofencing_radius_meters ?? 100}
              onChange={(e) =>
                setVisualForm((prev) => ({
                  ...prev,
                  geofencing_radius_meters: Math.max(5, parseInt(e.target.value, 10) || 100),
                }))
              }
              className="w-full min-h-[42px] bg-[#041D15] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-100 focus:outline-none focus:border-emerald-300 tabular-nums"
            />
          </div>

          <button
            type="button"
            data-testid="btn-ambil-gps-saat-ini"
            onClick={handleCaptureGps}
            disabled={gpsLoading}
            className="btn-pill-dark-3d min-h-[42px] px-3.5 py-2 rounded-xl text-xs flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {gpsLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-300" />
            ) : (
              <Crosshair className="w-4 h-4 text-emerald-300" />
            )}
            <span>{gpsLoading ? 'Membaca GPS...' : 'Ambil Lokasi GPS Saya'}</span>
          </button>
        </div>

        <p className="text-[11px] text-emerald-300/75 leading-relaxed">
          Saat pengajar memindai barcode kelas (baik melalui Dashboard Login maupun Dashboard Pengurus), sistem memvalidasi radius lokasi GPS dan memeriksa jam Tsanawiyah/Aliyah yang berlaku.
        </p>
      </div>
    </div>
  );
};
