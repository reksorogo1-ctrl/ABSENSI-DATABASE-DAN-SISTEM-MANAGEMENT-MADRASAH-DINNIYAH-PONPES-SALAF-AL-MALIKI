import React, { useMemo, useRef, useState } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Download, Lock, Package, Printer, ShieldCheck, X } from 'lucide-react';
import { AppSettings, KurikulumKitabRecord, UjianExamGlobalConfig } from '../types';
import { resolveLogos } from '../brand';
import {
  KELAS_MADRASAH_LIST,
  encodeEnvelopeQrPayload,
  getJadwalUjianForKelas
} from '../lib/ujianExamHelpers';

interface QrAmplopSoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: UjianExamGlobalConfig;
  settings: AppSettings;
  kurikulumList?: KurikulumKitabRecord[];
}

export const QrAmplopSoalModal: React.FC<QrAmplopSoalModalProps> = ({
  isOpen,
  onClose,
  config,
  settings,
  kurikulumList = []
}) => {
  const [downloadMsg, setDownloadMsg] = useState<string>('');
  const canvasRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const subjectsByClass = useMemo(() => {
    const out: Record<string, string[]> = {};
    KELAS_MADRASAH_LIST.forEach((kelas) => {
      const list: string[] = [];
      kurikulumList
        .filter((k) => (k.kelas || '').trim().toUpperCase() === kelas)
        .forEach((k) => {
          if (k.mapel?.trim()) list.push(k.mapel.trim());
        });
      const sched = getJadwalUjianForKelas(config, kelas, kurikulumList);
      sched.jadwalTulis.forEach((slot) => {
        if (slot.jam1Mapel?.trim()) list.push(slot.jam1Mapel.trim());
        if (slot.jam2Mapel?.trim()) list.push(slot.jam2Mapel.trim());
      });
      const unique = Array.from(new Set(list));
      out[kelas] = unique.length > 0 ? unique : ['Nahwu', 'Fiqih', 'Tauhid'];
    });
    return out;
  }, [config, kurikulumList]);

  const [selectedMapelByClass, setSelectedMapelByClass] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const getMapelForClass = (kelas: string): string => {
    const picked = selectedMapelByClass[kelas];
    if (picked) return picked;
    return subjectsByClass[kelas]?.[0] || 'Nahwu';
  };

  const logos = resolveLogos(settings);
  const logoSrc = logos.madrasah || logos.pondok;
  const isExamActive = config.modeUjianAktif !== false && settings.mode_ujian_aktif !== false;
  const tahunPelajaran =
    config.tahunPelajaranUjian || settings.tahun_pelajaran_ujian || settings.tahun_ajaran || '2026/2027';

  const handlePrintAllEnvelopes = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    document.body.classList.add('qr-amplop-printing-mode');
    const cleanup = () => {
      document.body.classList.remove('qr-amplop-printing-mode');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 80);
  };

  const handleDownloadEnvelopePng = (kelas: string) => {
    const mapel = getMapelForClass(kelas);
    const payload = encodeEnvelopeQrPayload(kelas, mapel);
    const wrapper = canvasRefs.current[kelas];
    const qrCanvas = wrapper?.querySelector('canvas');
    if (!qrCanvas) return;

    const out = document.createElement('canvas');
    out.width = 820;
    out.height = 1020;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 12;
    ctx.strokeRect(20, 20, out.width - 40, out.height - 40);

    ctx.fillStyle = '#042218';
    ctx.fillRect(20, 20, out.width - 40, 155);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('QR BELAKANG AMPLOP SOAL UJIAN', out.width / 2, 74);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText((settings.nama_pondok || 'PONDOK PESANTREN SALAF AL MALIKI').toUpperCase(), out.width / 2, 114);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '600 17px sans-serif';
    ctx.fillText(`TAHUN PELAJARAN ${tahunPelajaran}`, out.width / 2, 148);

    ctx.fillStyle = '#064e3b';
    ctx.font = '900 44px sans-serif';
    ctx.fillText(kelas, out.width / 2, 236);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(`MAPEL: ${mapel.toUpperCase()}`, out.width / 2, 280);

    const qrSize = 480;
    ctx.drawImage(qrCanvas, (out.width - qrSize) / 2, 315, qrSize, qrSize);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(payload, out.width / 2, 855);

    ctx.fillStyle = '#334155';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('Scan QR ini untuk langsung membuka Input Nilai Mapel tersebut.', out.width / 2, 910);

    const link = document.createElement('a');
    link.href = out.toDataURL('image/png');
    link.download = `QR-AMPLOP-${kelas.replace(/\s+/g, '-')}-${mapel.replace(/\s+/g, '-')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadMsg(`QR Amplop Soal ${kelas} (${mapel}) berhasil diunduh.`);
    window.setTimeout(() => setDownloadMsg(''), 3200);
  };

  return (
    <div className="fixed inset-0 z-[10004] bg-black/85 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-5xl bg-[#041D15] border border-emerald-400/35 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        <div className="no-print px-5 py-4 bg-[#072E21] border-b border-emerald-400/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/35 flex items-center justify-center text-emerald-300">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white">
                QR Belakang Amplop Soal (6 Kelas Lengkap)
              </h3>
              <p className="text-xs text-emerald-200/80">
                Pilih Mata Pelajaran tiap kelas. Kode QR berformat <code className="text-emerald-300">AMPLOP|[KELAS]|[MAPEL]</code> dan langsung menyorot kolom mapel saat dipindai.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                isExamActive
                  ? 'bg-emerald-950/90 border-emerald-400/40 text-emerald-200'
                  : 'bg-rose-950/90 border-rose-400/40 text-rose-200'
              }`}
            >
              {isExamActive ? <ShieldCheck className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>Mode Ujian: {isExamActive ? 'AKTIF (ON)' : 'TERKUNCI (OFF)'}</span>
            </div>

            <button
              type="button"
              onClick={handlePrintAllEnvelopes}
              className="btn-3d-gold px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Semua (6 Amplop)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-[#02110C] border border-emerald-400/25 text-emerald-200 hover:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {downloadMsg && (
          <div className="no-print mx-5 mt-3 px-4 py-2 rounded-xl bg-emerald-950 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
            {downloadMsg}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#02110C]">
          <div id="qr-amplop-print-sheet" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {KELAS_MADRASAH_LIST.map((kelas) => {
              const mapel = getMapelForClass(kelas);
              const payload = encodeEnvelopeQrPayload(kelas, mapel);
              const options = subjectsByClass[kelas] || [];
              return (
                <div
                  key={kelas}
                  className="qr-amplop-card bg-white text-black rounded-2xl border-2 border-emerald-900 overflow-hidden shadow-lg flex flex-col justify-between break-inside-avoid"
                >
                  <div className="bg-[#042218] text-white px-4 py-3 flex items-center gap-2.5 border-b-2 border-emerald-700">
                    <img src={logoSrc} alt="Logo" className="w-9 h-9 object-contain shrink-0 bg-white rounded-full p-0.5" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">
                        QR BELAKANG AMPLOP SOAL
                      </div>
                      <div className="text-xs font-black truncate">
                        {settings.nama_madrasah || 'Madrasah Diniyah Al-Maliki'}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col items-center text-center gap-2">
                    <div className="text-lg font-black text-emerald-950 tracking-wide">
                      {kelas}
                    </div>
                    <div className="text-xs font-extrabold text-emerald-900 uppercase">
                      Mapel: {mapel}
                    </div>
                    <div className="no-print w-full">
                      <select
                        value={mapel}
                        onChange={(e) =>
                          setSelectedMapelByClass((prev) => ({
                            ...prev,
                            [kelas]: e.target.value
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-100 border border-zinc-400 text-xs font-bold text-zinc-900"
                      >
                        {options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="p-2.5 bg-white border-2 border-zinc-800 rounded-xl">
                      <QRCodeSVG value={payload} size={160} level="H" includeMargin={false} />
                    </div>
                    <div
                      ref={(el) => {
                        canvasRefs.current[kelas] = el;
                      }}
                      className="hidden"
                    >
                      <QRCodeCanvas value={payload} size={512} level="H" includeMargin />
                    </div>
                    <div className="font-mono text-[10px] font-extrabold text-zinc-900 bg-zinc-100 px-2.5 py-1 rounded border border-zinc-300 break-all">
                      {payload}
                    </div>
                    <p className="text-[10px] text-zinc-600 leading-snug">
                      Tempel di belakang amplop soal {kelas}. Pindai saat koreksi untuk membuka Input Nilai {mapel}.
                    </p>
                  </div>

                  <div className="no-print px-4 py-2.5 bg-zinc-100 border-t border-zinc-300 flex justify-center">
                    <button
                      type="button"
                      onClick={() => handleDownloadEnvelopePng(kelas)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh PNG</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

