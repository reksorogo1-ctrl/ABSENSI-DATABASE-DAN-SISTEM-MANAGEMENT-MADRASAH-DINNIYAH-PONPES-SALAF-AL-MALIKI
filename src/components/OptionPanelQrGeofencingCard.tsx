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
} from 'lucide-react';
import { AppSettings } from '../types';
import { DEFAULT_GEOFENCE_ZONE } from '../lib/geofencing';

interface OptionPanelQrGeofencingCardProps {
  visualForm: AppSettings;
  setVisualForm: React.Dispatch<React.SetStateAction<AppSettings>>;
  onSaveSettings: (settings: AppSettings) => void;
  onOpenQrTab?: () => void;
}

export const OptionPanelQrGeofencingCard: React.FC<OptionPanelQrGeofencingCardProps> = ({
  visualForm,
  setVisualForm,
  onSaveSettings,
  onOpenQrTab,
}) => {
  const [gpsLoading, setGpsLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  };

  const handleSaveConfig = () => {
    const updated: AppSettings = {
      ...visualForm,
      qr_jam_1_mulai: (visualForm.qr_jam_1_mulai || '15:30').trim(),
      qr_jam_1_selesai: (visualForm.qr_jam_1_selesai || '16:30').trim(),
      qr_jam_2_mulai: (visualForm.qr_jam_2_mulai || '16:30').trim(),
      qr_jam_2_selesai: (visualForm.qr_jam_2_selesai || '17:30').trim(),
      geofencing_enabled: visualForm.geofencing_enabled !== false,
      geofencing_latitude: Number(visualForm.geofencing_latitude ?? DEFAULT_GEOFENCE_ZONE.latitude),
      geofencing_longitude: Number(visualForm.geofencing_longitude ?? DEFAULT_GEOFENCE_ZONE.longitude),
      geofencing_radius_meters: Math.max(5, Number(visualForm.geofencing_radius_meters ?? 50)),
    };
    setVisualForm(updated);
    onSaveSettings(updated);
    showNotice('ok', 'Konfigurasi Jam Mengajar & Geofencing QR berhasil disimpan real-time ke Supabase!');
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
        const updated: AppSettings = {
          ...visualForm,
          geofencing_latitude: lat,
          geofencing_longitude: lng,
        };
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
              Konfigurasi Jam Mengajar &amp; Geofencing QR
            </h4>
            <p className="text-[11px] text-emerald-200/80 mt-0.5">
              Sinkronisasi otomatis dengan Scanner QR 6 Kelas &amp; validasi radius GPS di halaman depan (Supabase Real-Time).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      {/* Grid Utama: Kiri Jam Pelajaran 1 & 2, Kanan Geofencing Madrasah */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Blok 1: Rentang Waktu Jam Pelajaran 1 & 2 */}
        <div className="bg-[#02110C] border border-emerald-400/20 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-emerald-400/15 pb-2">
            <span className="text-xs font-extrabold text-emerald-200 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Rentang Waktu Jam Pelajaran 1 &amp; 2 (WIB)</span>
            </span>
            <span className="text-[10px] font-mono text-emerald-300/80">Auto Sync QR</span>
          </div>

          {/* Jam Pelajaran 1 */}
          <div className="p-3 rounded-xl bg-[#041D15] border border-emerald-400/20 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Jam Pelajaran 1</span>
              <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                {visualForm.qr_jam_1_mulai || '15:30'} – {visualForm.qr_jam_1_selesai || '16:30'} WIB
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-emerald-200/80 block mb-1">Jam Mulai</label>
                <input
                  type="time"
                  data-testid="input-qr-jam1-mulai"
                  value={visualForm.qr_jam_1_mulai || '15:30'}
                  onChange={(e) => setVisualForm((prev) => ({ ...prev, qr_jam_1_mulai: e.target.value }))}
                  className="w-full min-h-[42px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[11px] text-emerald-200/80 block mb-1">Jam Selesai</label>
                <input
                  type="time"
                  data-testid="input-qr-jam1-selesai"
                  value={visualForm.qr_jam_1_selesai || '16:30'}
                  onChange={(e) => setVisualForm((prev) => ({ ...prev, qr_jam_1_selesai: e.target.value }))}
                  className="w-full min-h-[42px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
            </div>
          </div>

          {/* Jam Pelajaran 2 */}
          <div className="p-3 rounded-xl bg-[#041D15] border border-emerald-400/20 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Jam Pelajaran 2</span>
              <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                {visualForm.qr_jam_2_mulai || '16:30'} – {visualForm.qr_jam_2_selesai || '17:30'} WIB
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-emerald-200/80 block mb-1">Jam Mulai</label>
                <input
                  type="time"
                  data-testid="input-qr-jam2-mulai"
                  value={visualForm.qr_jam_2_mulai || '16:30'}
                  onChange={(e) => setVisualForm((prev) => ({ ...prev, qr_jam_2_mulai: e.target.value }))}
                  className="w-full min-h-[42px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[11px] text-emerald-200/80 block mb-1">Jam Selesai</label>
                <input
                  type="time"
                  data-testid="input-qr-jam2-selesai"
                  value={visualForm.qr_jam_2_selesai || '17:30'}
                  onChange={(e) => setVisualForm((prev) => ({ ...prev, qr_jam_2_selesai: e.target.value }))}
                  className="w-full min-h-[42px] bg-[#02110C] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Blok 2: Pengaturan Geofencing Madrasah */}
        <div className="bg-[#02110C] border border-emerald-400/20 rounded-xl p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-emerald-400/15 pb-2">
            <span className="text-xs font-extrabold text-emerald-200 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>Pengaturan Geofencing Madrasah</span>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <label className="text-[11px] font-semibold text-emerald-200 block mb-1">
                Radius Toleransi (Meter)
              </label>
              <input
                type="number"
                min={5}
                max={5000}
                data-testid="input-qr-geo-radius"
                value={visualForm.geofencing_radius_meters ?? 50}
                onChange={(e) =>
                  setVisualForm((prev) => ({
                    ...prev,
                    geofencing_radius_meters: Math.max(5, parseInt(e.target.value, 10) || 50),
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
              <span>{gpsLoading ? 'Membaca GPS...' : 'Ambil Lokasi GPS Saya Saat Ini'}</span>
            </button>
          </div>

          <p className="text-[11px] text-emerald-300/75 leading-relaxed">
            Saat pengajar memindai QR Code kelas dari halaman depan, sistem otomatis menghitung jarak GPS perangkat terhadap koordinat pusat di atas. Jika jarak melebihi radius toleransi, absensi ditolak secara otomatis.
          </p>
        </div>
      </div>
    </div>
  );
};
