import React, { useRef, useState } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import {
  Clock,
  Download,
  MapPin,
  Printer,
  QrCode,
  ShieldCheck,
  Users,
  Calendar,
  Settings,
} from 'lucide-react';
import { AppSettings, JadwalPelajaran, KelasMadrasah, Santri } from '../types';
import { resolveLogos } from '../brand';
import {
  ALL_6_CLASSES,
  encodeClassQrPayload,
  getLevelQrConfig,
  isAliyahClass,
  normalizeKelasLabel,
} from '../lib/qrAttendanceService';
import { DEFAULT_GEOFENCE_ZONE } from '../lib/geofencing';

interface TabQrKelasAdminProps {
  settings: AppSettings;
  santriList: Santri[];
  jadwalList: JadwalPelajaran[];
  onOpenQrConfig?: () => void;
}

export const TabQrKelasAdmin: React.FC<TabQrKelasAdminProps> = ({
  settings,
  santriList,
  jadwalList,
  onOpenQrConfig,
}) => {
  const [downloadStatus, setDownloadStatus] = useState<string>('');
  const canvasWrapperRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const logos = resolveLogos(settings);
  const logoSrc = logos.pondok || logos.madrasah;
  const namaPondok = settings.nama_pondok || 'Pondok Pesantren Salaf Al-Maliki';
  const namaMadrasah = settings.nama_madrasah || 'Madrasah Diniyah Salafiyah';
  const tsConfig = getLevelQrConfig(settings, 'TSANAWIYAH');
  const alConfig = getLevelQrConfig(settings, 'ALIYAH');
  const geoEnabled = settings.geofencing_enabled !== false;
  const geoRadius = settings.geofencing_radius_meters ?? DEFAULT_GEOFENCE_ZONE.radiusMeters;

  const handlePrintAllQr = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    document.body.classList.add('qr-printing-mode');
    const cleanup = () => {
      document.body.classList.remove('qr-printing-mode');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 80);
  };

  const handleDownloadCardPng = (kelas: KelasMadrasah) => {
    const wrapper = canvasWrapperRefs.current[kelas];
    const qrCanvas = wrapper?.querySelector('canvas');
    if (!qrCanvas) return;

    const lvlCfg = getLevelQrConfig(settings, isAliyahClass(kelas) ? 'ALIYAH' : 'TSANAWIYAH');

    // Render kartu PNG siap tempel (ukuran tajam 900x1140px)
    const outCanvas = document.createElement('canvas');
    outCanvas.width = 900;
    outCanvas.height = 1140;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

    ctx.strokeStyle = '#065f46';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, outCanvas.width - 48, outCanvas.height - 48);

    ctx.fillStyle = '#042218';
    ctx.fillRect(24, 24, outCanvas.width - 48, 175);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(namaMadrasah.toUpperCase(), outCanvas.width / 2, 85);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`${namaPondok.toUpperCase()} PEKALONGAN`, outCanvas.width / 2, 125);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('KARTU QR CODE ABSENSI TERPADU TANPA LOGIN', outCanvas.width / 2, 165);

    ctx.fillStyle = '#064e3b';
    ctx.font = '900 54px sans-serif';
    ctx.fillText(kelas, outCanvas.width / 2, 275);

    const qrSize = 530;
    const qrX = (outCanvas.width - qrSize) / 2;
    const qrY = 315;
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(
      `KBM J1: ${lvlCfg.jam1KbmMulai}-${lvlCfg.jam1KbmSelesai} WIB  |  KBM J2: ${lvlCfg.jam2KbmMulai}-${lvlCfg.jam2KbmSelesai} WIB`,
      outCanvas.width / 2,
      905
    );

    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(
      `Scan Tepat: J1 ${lvlCfg.jam1ScanMulai}-${lvlCfg.jam1TepatAkhir} • J2 ${lvlCfg.jam2ScanMulai}-${lvlCfg.jam2TepatAkhir} WIB`,
      outCanvas.width / 2,
      942
    );

    ctx.fillStyle = '#475569';
    ctx.font = '600 19px sans-serif';
    ctx.fillText(
      geoEnabled
        ? `Validasi GPS Aktif (Radius Maks. ${geoRadius}m) • Kode: ${encodeClassQrPayload(kelas)}`
        : `Kode Kelas: ${encodeClassQrPayload(kelas)}`,
      outCanvas.width / 2,
      985
    );

    ctx.fillStyle = '#047857';
    ctx.font = 'italic 18px sans-serif';
    ctx.fillText('Tempel di dinding kelas. Scan via menu "Scan QR Kelas" di Login / Dashboard Pengurus.', outCanvas.width / 2, 1040);

    const dataUrl = outCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `QR-ABSENSI-${kelas.replace(/\s+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setDownloadStatus(`QR Code kelas ${kelas} berhasil diunduh (.png)`);
    window.setTimeout(() => setDownloadStatus(''), 4000);
  };

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header Kontrol QR Code 6 Kelas */}
      <div className="no-print bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 rounded-3xl p-5 sm:p-6 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#106B4E] to-[#084230] border border-emerald-200/40 flex items-center justify-center text-emerald-50 shrink-0 shadow-lg">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-extrabold text-white tracking-tight">
                Generator Kartu QR Code 6 Kelas Siap Cetak
              </h2>
              <p className="text-xs text-emerald-200/85 mt-1 leading-relaxed">
                1 Barcode untuk 1 kelas (6 Angkatan). Membaca jadwal &amp; jam KBM Tsanawiyah/Aliyah secara otomatis beserta pilihan Pengampu Asli atau Badal (Pengganti).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenQrConfig && (
              <button
                type="button"
                onClick={onOpenQrConfig}
                className="btn-pill-dark-3d min-h-[44px] px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 whitespace-nowrap"
              >
                <Settings className="w-4 h-4 text-emerald-300" />
                <span>Atur Jam &amp; Geofencing</span>
              </button>
            )}
            <button
              type="button"
              data-testid="btn-print-all-qr-kelas"
              onClick={handlePrintAllQr}
              className="btn-pill-gold-3d min-h-[44px] px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Unduh Semua QR Kelas</span>
            </button>
          </div>
        </div>

        {/* Ringkasan Konfigurasi Terhubung Option Panel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-emerald-400/20">
          <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl px-4 py-3 flex items-center gap-3">
            <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-emerald-300/80 block font-bold">
                Jam Tsanawiyah (Pagi)
              </span>
              <span className="text-xs font-mono font-bold text-white tabular-nums block truncate">
                J1: {tsConfig.jam1KbmMulai}-{tsConfig.jam1KbmSelesai} • J2: {tsConfig.jam2KbmMulai}-{tsConfig.jam2KbmSelesai}
              </span>
            </div>
          </div>

          <div className="bg-[#02110C] border border-[#d4af37]/30 rounded-2xl px-4 py-3 flex items-center gap-3">
            <Clock className="w-4 h-4 text-[#d4af37] shrink-0" />
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-amber-300/85 block font-bold">
                Jam Aliyah (Malam)
              </span>
              <span className="text-xs font-mono font-bold text-white tabular-nums block truncate">
                J1: {alConfig.jam1KbmMulai}-{alConfig.jam1KbmSelesai} • J2: {alConfig.jam2KbmMulai}-{alConfig.jam2KbmSelesai}
              </span>
            </div>
          </div>

          <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl px-4 py-3 flex items-center gap-3">
            <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-emerald-300/80 block font-bold">
                Geofencing Madrasah
              </span>
              <span className="text-xs font-semibold text-white tabular-nums block truncate">
                {geoEnabled ? `Aktif (Radius ${geoRadius} meter)` : 'Nonaktif (Mode Bebas)'}
              </span>
            </div>
          </div>
        </div>

        {downloadStatus && (
          <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-400/45 text-emerald-100 text-xs font-semibold">
            {downloadStatus}
          </div>
        )}
      </div>

      {/* GRID 6 KARTU QR CODE SIAP CETAK */}
      <div
        id="qr-print-sheet"
        data-testid="qr-6-classes-grid"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
      >
        {ALL_6_CLASSES.map((kelas, index) => {
          const payload = encodeClassQrPayload(kelas);
          const isAliyah = isAliyahClass(kelas);
          const lvlCfg = isAliyah ? alConfig : tsConfig;
          const santriCount = santriList.filter((s) => normalizeKelasLabel(s.kelas) === kelas).length;
          const jadwalCount = jadwalList.filter((j) => normalizeKelasLabel(j.kelas) === kelas).length;

          return (
            <div
              key={kelas}
              data-testid={`qr-card-${kelas.replace(/\s+/g, '-')}`}
              className="qr-print-card bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/35 border-b-2 border-r border-black/80 rounded-3xl p-5 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8)] flex flex-col justify-between gap-4"
            >
              {/* Kop Mini Kartu QR */}
              <div className="flex items-center gap-3 pb-3 border-b border-emerald-400/20">
                <img
                  src={logoSrc}
                  alt={namaPondok}
                  className="w-11 h-11 rounded-full object-contain border border-emerald-300/45 bg-[#02110C] p-0.5 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/90 truncate">
                    {namaMadrasah}
                  </div>
                  <div className="text-xs font-extrabold text-white truncate">
                    {namaPondok}
                  </div>
                </div>
                <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-[#02110C] border border-emerald-400/30 text-emerald-200 tabular-nums shrink-0">
                  #{index + 1}
                </span>
              </div>

              {/* Nama Kelas Besar */}
              <div className="text-center space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300/80">
                  {isAliyah ? 'Jenjang Aliyah' : 'Jenjang Tsanawiyah'} • Kartu Absensi Kelas
                </div>
                <h3 className="text-xl sm:text-2xl font-black tracking-wide text-white uppercase">
                  {kelas}
                </h3>
              </div>

              {/* Bingkai QR Code Kontras Tinggi */}
              <div className="mx-auto bg-white p-4 rounded-2xl border-4 border-emerald-400/40 shadow-inner flex items-center justify-center">
                <QRCodeSVG
                  value={payload}
                  size={188}
                  level="H"
                  bgColor="#ffffff"
                  fgColor="#022c22"
                  includeMargin={false}
                />
              </div>

              {/* Canvas Tersembunyi Resolusi Tinggi untuk Export PNG */}
              <div
                ref={(el) => {
                  canvasWrapperRefs.current[kelas] = el;
                }}
                className="hidden"
                aria-hidden="true"
              >
                <QRCodeCanvas
                  value={payload}
                  size={540}
                  level="H"
                  bgColor="#ffffff"
                  fgColor="#022c22"
                  includeMargin={true}
                />
              </div>

              {/* Detail Sinkronisasi & Statistik Kelas */}
              <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-3 space-y-2 text-[11px]">
                <div className="flex items-center justify-between text-emerald-200/90">
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Santri Terdaftar</span>
                  </span>
                  <span className="font-mono font-bold text-white tabular-nums">{santriCount} Santri</span>
                </div>
                <div className="flex items-center justify-between text-emerald-200/90">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Slot Jadwal</span>
                  </span>
                  <span className="font-mono font-bold text-white tabular-nums">{jadwalCount} Sesi</span>
                </div>
                <div className="flex items-center justify-between text-emerald-200/90 pt-1 border-t border-emerald-400/15">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>KBM J1 / J2</span>
                  </span>
                  <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                    {lvlCfg.jam1KbmMulai}-{lvlCfg.jam1KbmSelesai} / {lvlCfg.jam2KbmMulai}-{lvlCfg.jam2KbmSelesai}
                  </span>
                </div>
                <div className="flex items-center justify-between text-emerald-200/80 text-[10px]">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3 h-3 text-amber-300" />
                    <span>Scan Tepat</span>
                  </span>
                  <span className="font-mono text-amber-200 tabular-nums">
                    {lvlCfg.jam1ScanMulai}-{lvlCfg.jam1TepatAkhir} &amp; {lvlCfg.jam2ScanMulai}-{lvlCfg.jam2TepatAkhir}
                  </span>
                </div>
              </div>

              {/* Payload & Tombol Unduh PNG Individual */}
              <div className="no-print flex items-center justify-between gap-2 pt-1">
                <code className="text-[10px] font-mono text-emerald-300/75 truncate bg-[#02110C] px-2.5 py-1.5 rounded-lg border border-emerald-400/15 flex-1">
                  {payload}
                </code>
                <button
                  type="button"
                  data-testid={`btn-download-qr-${kelas.replace(/\s+/g, '-')}`}
                  onClick={() => handleDownloadCardPng(kelas)}
                  className="btn-pill-dark-3d min-h-[38px] px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Unduh PNG</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
